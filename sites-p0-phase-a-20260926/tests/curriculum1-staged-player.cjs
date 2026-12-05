// Run locally with a fresh Chromium profile. No active alias, public media or repository writes.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const root=path.resolve(__dirname,'..'),manifest=require('../content/curriculum-working-media-integrated.json');
(async()=>{
const {build}=await import('vite'),out=fs.mkdtempSync(path.join(os.tmpdir(),'sle-c1-player-'));
const files=new Map([...manifest.staged_assets,...manifest.pending_assets].map(a=>['/'+a.target_path.slice(7),path.join(root,a.source_path)]));
try{
await build({root,configFile:false,publicDir:false,logLevel:'error',esbuild:{jsx:'automatic'},define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_LEARNING_RUNTIME':'"browser"','process.env.NEXT_PUBLIC_BASE_PATH':'""','process.env':'{}'},plugins:[{name:'isolated-audio-manifest',enforce:'pre',resolveId(id){if(id==='../content/foundation-audio.json')return '\0qa-audio'},load(id){if(id==='\0qa-audio')return 'export default '+JSON.stringify(manifest.lesson_manifest)}}],build:{outDir:out,emptyOutDir:true,target:'es2022',minify:false,lib:{entry:path.join(__dirname,'curriculum1-staged-player-entry.mjs'),formats:['iife'],name:'QA',fileName:()=>'player.js'}}});
const server=http.createServer((req,res)=>{
const u=req.url;
if(u==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');res.end('<meta charset=utf-8><link rel="stylesheet" href="/style.css"><p id=status>Starting</p><main id=app></main><script src=/player.js></script>');return}
const css=fs.readdirSync(out).find(n=>n.endsWith('.css'));
const file=files.get(u)??(u==='/player.js'?path.join(out,'player.js'):u==='/style.css'&&css?path.join(out,css):null);
if(!file){res.writeHead(404).end();return}
res.setHeader('Content-Type',u.endsWith('.mp3')?'audio/mpeg':u.endsWith('.js')?'application/javascript':'text/css');res.setHeader('Content-Length',fs.statSync(file).size);fs.createReadStream(file).pipe(res);
});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
process.on('SIGTERM',()=>server.close(()=>{fs.rmSync(out,{recursive:true,force:true});process.exit()}));
}catch(e){fs.rmSync(out,{recursive:true,force:true});throw e}
})().catch(e=>{console.error(e);process.exitCode=1});
