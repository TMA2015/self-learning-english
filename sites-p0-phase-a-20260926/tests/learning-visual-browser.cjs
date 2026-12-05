'use strict';
// One focused real React + native Chromium pilot using the existing Vite lane.
// No learner account, network service, media activation, or screenshot-as-PASS.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {build}=await import('vite');
 const {default:react}=await import('@vitejs/plugin-react');
 const out=path.join(root,'.sites-runtime/learning-visual-browser');
 await build({root,configFile:false,plugins:[react()],logLevel:'error',define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:out,emptyOutDir:true,target:'es2022',lib:{entry:path.join(root,'tests/learning-visual-browser-entry.tsx'),formats:['iife'],name:'SleVisualBrowser',fileName:()=> 'bundle.js'}}});
 const browser=['google-chrome','google-chrome-stable','chromium','chromium-browser'].map(x=>{try{return cp.execFileSync('which',[x],{encoding:'utf8'}).trim()}catch{return ''}}).find(Boolean);
 if(!browser)throw Error('Native Chromium unavailable');
 const base=fs.readFileSync(path.join(root,'app/globals.css'),'utf8'),start=base.indexOf(':root {');
 assert(start>=0,'actual base CSS');
 const css=base.slice(start)+'\n'+fs.readFileSync(path.join(root,'app/learning-visual.css'),'utf8')+'\n'+fs.readFileSync(path.join(root,'app/reading-knowledge-v23.css'),'utf8')+'\n'+fs.readFileSync(path.join(root,'app/grammar-a1-02-notes.css'),'utf8')+'\n'+fs.readFileSync(path.join(root,'app/grammar-knowledge-v23.css'),'utf8');
 const bundle=fs.readFileSync(path.join(out,'bundle.js'),'utf8');
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css.replaceAll('</style>','<\\/style>')+'</style><body style="margin:0"><div id="app" style="box-sizing:border-box;max-width:100%;padding:0 32px"></div><div id="sle-test-result">STARTED</div><script>window.process={env:{NODE_ENV:"production"}};</script><script>'+bundle.replaceAll('</script>','<\\/script>')+'</script>';
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-visual-'));
 let writes=0;const server=http.createServer((req,res)=>{if(req.method!=='GET'){writes++;res.writeHead(405).end();return}res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}).end(html)});
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const result=await new Promise((resolve,reject)=>{const child=cp.spawn(browser,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-extensions','--disable-background-networking','--no-first-run','--virtual-time-budget=10000','--dump-dom','--window-size=1600,1000','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],{stdio:['ignore','pipe','pipe']});let stdout='',stderr='';const timeout=setTimeout(()=>{child.kill('SIGKILL');reject(Error('Visual pilot timeout'))},30000);child.stdout.on('data',d=>stdout+=String(d));child.stderr.on('data',d=>stderr+=String(d));child.on('error',e=>{clearTimeout(timeout);reject(e)});child.on('close',code=>{clearTimeout(timeout);if(code!==0){reject(Error('Chromium exit '+code+' '+stderr.slice(-600)));return}resolve(stdout.match(/<div id="sle-test-result">([\s\S]*?)<\/div>/)?.[1]??'')})});
  assert.equal(result,'PASS_SLE_LEARNING_VISUAL_10');assert.equal(writes,0);
  console.log('PASS: real React visual pilot; 26 shared specimens (including 21 reviewed lesson visuals) plus seven retained SVGs, five content widths, two root font scales; synthetic data only. Not a full app/device test.');
 }finally{server.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
