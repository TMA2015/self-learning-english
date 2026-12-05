// Run locally with a fresh Chromium profile. No active alias, public media or repository writes.
// --verify-held runs the existing staging and player checks in one isolated invocation.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {spawn,spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const manifest=require('../content/curriculum-working-media-integrated.json');
const verifyHeld=process.argv[2]==='--verify-held';
const verifyPackage=process.argv[2]==='--verify-package';
const verifyUnit=process.argv[2]==='--verify-unit-transfer';
const verifyC2=process.argv[2]==='--verify-c2-writing';
const verifyLinked=process.argv[2]==='--verify-linked-writing';
const verifyStudio=process.argv[2]==='--verify-curriculum-studio';
const verify=verifyHeld||verifyPackage||verifyUnit||verifyC2||verifyLinked||verifyStudio;
const python=process.env.PYTHON_BIN||(process.platform==='win32'?'python':'python3');
function run(command,args){
 console.log('QA:',command,...args);
 const result=spawnSync(command,args,{cwd:root,stdio:'inherit',timeout:600000});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('QA step failed: '+command+' '+args.join(' ')+' ('+result.status+')');
}
function preflight(){
 // Same composer/compiler sequence as package.json qa:typecheck, without a shell or global pnpm.
 const compiler=path.join(root,'node_modules/typescript/bin/tsc');
 if(!fs.existsSync(compiler))throw Error('Install the pinned dependencies in this checkout first: pnpm install --frozen-lockfile');
 run(python,['-c','import playwright.sync_api']);
 run(process.execPath,['scripts/compose-unit10-v121-candidate.cjs']);
 run(process.execPath,[compiler,'--noEmit','--incremental','false']);
 if(verifyUnit||verifyC2||verifyLinked||verifyStudio)run(process.execPath,['tests/audio-rights-release-gate.cjs','--require-clearance']);
 else run(process.execPath,['tests/current-curriculum-audio-readiness.cjs','--curriculum1-staging',path.join(root,'content/curriculum-working-1.0.json')]);
}
(async()=>{
 if(process.argv.length>(verify?3:2))throw Error('Usage: node tests/curriculum1-staged-player.cjs [--verify-held|--verify-package|--verify-unit-transfer]');
 if(verify)preflight();
 const {build}=await import('vite'),out=fs.mkdtempSync(path.join(os.tmpdir(),'sle-c1-player-'));
 const files=new Map([...manifest.staged_assets,...manifest.pending_assets].map(a=>['/'+a.target_path.slice(7),path.join(root,a.source_path)]));
 let server,smoke;
 const cleanup=()=>{if(smoke&&smoke.exitCode===null)smoke.kill();if(server){server.close();server.closeAllConnections();}fs.rmSync(out,{recursive:true,force:true});};
 try{
 await build({root,configFile:false,publicDir:false,logLevel:'error',esbuild:{jsx:'automatic'},define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_LEARNING_RUNTIME':'"browser"','process.env.NEXT_PUBLIC_BASE_PATH':'""','process.env':'{}'},plugins:[...((verifyLinked||verifyStudio)?[{name:'isolated-linked-writing-provider',enforce:'pre',resolveId(id,importer){if(id==='./firebase-ai-browser'&&importer?.endsWith('/infrastructure/browser/client-services.ts')||id==='../infrastructure/browser/firebase-ai-browser'&&importer?.endsWith('/app/english-lesson-tutor.tsx'))return '\0linked-qa-provider'},load(id){if(id==='\0linked-qa-provider')return `export function browserFormativeWritingProvider(){return window.sleQAFormativeProvider} export function browserTutorConfigured(){return false} export function browserTutorService(){throw Error('Unexpected tutor call')} export function readAIFailure(){return null} export function resetAIFailure(){} export async function explainEnglishLessonAI(){throw Error('Unexpected tutor call')}`}}]:[]),{name:'isolated-audio-manifest',enforce:'pre',resolveId(id){if(!verifyLinked&&!verifyStudio&&id==='../content/foundation-audio.json')return '\0qa-audio'},load(id){if(id==='\0qa-audio')return 'export default '+JSON.stringify(manifest.lesson_manifest)}}],build:{outDir:out,emptyOutDir:true,target:'es2022',minify:false,lib:{entry:path.join(__dirname,'curriculum1-staged-player-entry.mjs'),formats:['iife'],name:'QA',fileName:()=>'player.js'}}});
 server=http.createServer((req,res)=>{
 const u=req.url;
 // The held rehearsal selects its lesson using a query string.
 if(u==='/'||u?.startsWith('/?held=')||u?.startsWith('/?package=')||u?.startsWith('/?unit=')||u?.startsWith('/?writing-c2=')||u?.startsWith('/?linked-writing=')){res.setHeader('Content-Type','text/html;charset=utf-8');res.end('<meta charset=utf-8><link rel="stylesheet" href="/style.css"><p id=status>Starting</p><main id=app></main><script src=/player.js></script>');return}
 const css=fs.readdirSync(out).find(n=>n.endsWith('.css'));
 const actualPublic=(verifyUnit||verifyC2||verifyLinked||verifyStudio)&&/^\/foundation-audio\/[A-Z0-9-]+-v[1-9][0-9]*\.mp3$/.test(u??'')?path.join(root,'public',u.slice(1)):null;
 const file=(actualPublic&&fs.existsSync(actualPublic)?actualPublic:files.get(u))??(u==='/player.js'?path.join(out,'player.js'):u==='/style.css'&&css?path.join(out,css):null);
 if(!file){res.writeHead(404).end();return}
 res.setHeader('Content-Type',u.endsWith('.mp3')?'audio/mpeg':u.endsWith('.js')?'application/javascript':'text/css');res.setHeader('Content-Length',fs.statSync(file).size);fs.createReadStream(file).pipe(res);
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const url='http://127.0.0.1:'+server.address().port;
 console.log(url);
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{cleanup();process.exit(signal==='SIGINT'?130:143)});
 if(verify){
  await new Promise((resolve,reject)=>{
   smoke=spawn(python,[path.join(__dirname,'curriculum1-staged-player-smoke.py'),url,verifyStudio?'--curriculum-studio':verifyLinked?'--linked-writing':verifyC2?'--writing-c2':verifyUnit?'--unit-transfer':verifyPackage?'--package':'--held'],{cwd:root,stdio:'inherit'});
   const timer=setTimeout(()=>{smoke.kill();reject(Error('Held player rehearsal exceeded 60 minutes'))},3600000);
   smoke.once('error',e=>{clearTimeout(timer);reject(e)});
   smoke.once('exit',(code,signal)=>{clearTimeout(timer);code===0?resolve():reject(Error('Held player rehearsal failed: '+(signal??code)))});
  });
  cleanup();
  console.log(verifyStudio?'CURRICULUM1_STUDIO_QA_PASS: native browser, synthetic provider, Recovery V2.':verifyLinked?'CURRICULUM1_LINKED_WRITING_QA_PASS: actual browser and recovery; synthetic provider only.':verifyC2?'CURRICULUM1_C2_WRITING_QA_PASS: isolated candidate; no release or provider calls.':verifyUnit?'CURRICULUM1_UNIT_TRANSFER_QA_PASS: isolated candidate; no release.':verifyPackage?'CURRICULUM1_PACKAGE_QA_PASS: isolated full candidate only; no release.':'HELD_PLAYER_QA_PASS: isolated fixture only; no release or real score activation.');
 }
 }catch(e){cleanup();throw e}
})().catch(e=>{console.error(e);process.exitCode=1});
