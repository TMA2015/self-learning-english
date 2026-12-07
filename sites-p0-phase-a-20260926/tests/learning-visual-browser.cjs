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
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css.replaceAll('</style>','<\\/style>')+'</style><body style="margin:0"><div id="app" style="box-sizing:border-box;max-width:100%;padding:0 32px"></div><div id="sle-test-result">STARTED</div><div id="sle-test-errors" hidden></div><script>window.process={env:{NODE_ENV:"production"}};function recordError(message){document.getElementById("sle-test-errors").textContent+=message+"; ";document.getElementById("sle-test-result").textContent=message;}window.addEventListener("error",e=>recordError("FAIL_SCRIPT "+e.message));window.addEventListener("unhandledrejection",e=>recordError("FAIL_REJECTION "+e.reason));</script><script>'+bundle.replaceAll('</script>','<\\/script>')+'</script>';
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-visual-'));
 let writes=0;const server=http.createServer((req,res)=>{if(req.method!=='GET'){writes++;res.writeHead(405).end();return}res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}).end(html)});
// Normal animation frames; virtual-time dump-dom can finish while RAF is pending.
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const run=async(url)=>{
  const dir=path.join(profile,'profile');fs.mkdirSync(dir,{recursive:true});
  const child=cp.spawn(browser,['--headless=new','--no-sandbox','--disable-dev-shm-usage',
   '--disable-extensions','--disable-background-networking','--no-first-run',
   '--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--window-size=1600,1000',
   '--user-data-dir='+dir,url],{stdio:['ignore','ignore','pipe']});
  let stderr='',spawnError=null,ws;
  child.stderr.on('data',d=>{stderr=(stderr+String(d)).slice(-2000)});
  child.on('error',e=>{spawnError=e});
  const deadline=Date.now()+38000;
  const healthy=()=>{if(spawnError)throw spawnError;if(child.exitCode!==null)throw Error('Chromium exited '+child.exitCode+' '+stderr);if(Date.now()>deadline)throw Error('Visual Chromium real-time deadline '+stderr)};
  const until=async(fn)=>{for(;;){healthy();const value=await fn();if(value)return value;await delay(50)}};
  try{
   const port=await until(()=>{try{return Number(fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0])||null}catch{return null}});
   const target=await until(async()=>{try{const res=await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1500)});if(!res.ok)return null;return (await res.json()).find(t=>t.type==='page'&&t.url===url&&t.webSocketDebuggerUrl)}catch{return null}});
   ws=new WebSocket(target.webSocketDebuggerUrl);
   await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('CDP connect timeout')),3000);ws.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});ws.addEventListener('error',()=>{clearTimeout(timer);reject(Error('CDP connection failed'))},{once:true})});
   let seq=0;
   const read=()=>new Promise((resolve,reject)=>{
    const id=++seq;
    const clean=()=>{clearTimeout(timer);ws.removeEventListener('message',onMessage)};
    const onMessage=event=>{const m=JSON.parse(event.data);if(m.id!==id)return;clean();if(m.error||m.result?.exceptionDetails)reject(Error('CDP evaluation failed '+JSON.stringify(m)));else resolve(m.result?.result?.value)};
    const timer=setTimeout(()=>{clean();reject(Error('CDP evaluation timeout'))},2000);
    ws.addEventListener('message',onMessage);
    ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:"JSON.stringify({status:document.getElementById('sle-test-result')?.textContent,errors:document.getElementById('sle-test-errors')?.textContent})",returnByValue:true}}));
   });
   const snapshot=async()=>JSON.parse(await read());
   const validate=value=>{if(value.errors)throw Error('Visual Chromium persistent errors: '+value.errors);if(value.status?.startsWith('FAIL'))throw Error('Visual real Chromium: '+value.status);return value};
   const status=await until(async()=>{const value=validate(await snapshot());return value.status==='PASS_SLE_LEARNING_VISUAL_10'?value.status:null});
   // Check delayed observer errors after the fixture has completed.
   await delay(300);const final=validate(await snapshot());
   assert.equal(final.errors,'');assert.equal(final.status,status);
   return status;
  }finally{
   if(ws)ws.close();
   if(child.exitCode===null&&!spawnError){const closed=new Promise(resolve=>child.once('close',resolve));child.kill('SIGTERM');await Promise.race([closed,delay(2000)]);if(child.exitCode===null){child.kill('SIGKILL');await Promise.race([closed,delay(1000)])}}
  }
 };
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const result=await run('http://127.0.0.1:'+server.address().port+'/');
  assert.equal(result,'PASS_SLE_LEARNING_VISUAL_10');assert.equal(writes,0);
  console.log('PASS: real React visual pilot; 26 shared specimens (including 21 reviewed lesson visuals) plus seven retained SVGs, five content widths, two root font scales; synthetic data only. Not a full app/device test.');
 }finally{server.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
