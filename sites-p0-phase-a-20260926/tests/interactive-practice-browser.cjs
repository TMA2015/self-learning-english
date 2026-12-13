'use strict';
// Reuse the repository's Vite + native Chromium browser-QA pattern.
// Isolated synthetic fixture, no app account, network calls, or release.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {build}=await import('vite');
 const serviceMode=process.argv.includes('--service');
 if(serviceMode&&(process.argv.includes('--offline-demo')||process.argv.includes('--demo')))throw Error('Service QA is isolated; no demo export.');
 const out=path.join(root,serviceMode?'.sites-runtime/interactive-service-browser':'.sites-runtime/interactive-practice-browser');
 fs.rmSync(out,{recursive:true,force:true});
 await build({root,configFile:false,publicDir:false,logLevel:'error',define:{'process.env':JSON.stringify({NODE_ENV:'production',NEXT_PUBLIC_LEARNING_RUNTIME:'browser'}),'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:out,emptyOutDir:true,target:'es2022',minify:false,lib:{entry:path.join(root,serviceMode?'tests/interactive-service-browser-entry.tsx':'tests/interactive-practice-browser-entry.tsx'),formats:['iife'],name:'SleInteractiveBrowser',fileName:()=> 'bundle.js',cssFileName:'interaction'}}});
 const bundle=fs.readFileSync(path.join(out,'bundle.js'),'utf8');
 const css=fs.readFileSync(path.join(out,'interaction.css'),'utf8');
 assert(serviceMode?bundle.includes('PASS_INTERACTIVE_SERVICE'):bundle.includes('Submit answers')&&bundle.includes('Practice result:'));
 if(process.argv.includes('--offline-demo')){
  const page='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SLE · Interactive practice</title><style>'+css+'</style><body><div id="app"></div><script>'+bundle.replaceAll('</script>','<\\/script>')+'</script></body></html>';
  fs.writeFileSync(path.join(out,'SLE-Interactive.html'),page);
  return;
 }
 const bin=['google-chrome','google-chrome-stable','chromium','chromium-browser'].map(n=>{try{return cp.execFileSync('which',[n],{encoding:'utf8'}).trim()}catch{return ''}}).find(Boolean);
 if(!bin)throw Error('Native Chromium missing');
 const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/interaction.css"></head><body><div id="app"></div><div id="sle-test-result">STARTED</div><div id="sle-test-errors" hidden></div><script>window.addEventListener("error",e=>{document.getElementById("sle-test-errors").textContent+=e.message+"; "});window.addEventListener("unhandledrejection",e=>{document.getElementById("sle-test-errors").textContent+=String(e.reason)+"; "});</script><script src="/bundle.js"></script></body></html>';
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(bundle)}
  if(url.pathname==='/interaction.css'){res.writeHead(200,{'Content-Type':'text/css'});return res.end(css)}
  if(serviceMode&&['/foundation-audio/SPE-A2-02-MODEL-01-v1.mp3','/pronunciation-audio/PRO-A2-03-v1.mp3',...require('../content/spe-pro-phase2-media.json').assets.map(a=>a.url),...Object.values(require('../content/pronunciation-audio.json')).map(a=>a.url),'/foundation-audio/LIS-A1-05-v1.mp3'].includes(url.pathname)){
   const bytes=fs.readFileSync(path.join(root,'public',url.pathname.slice(1)));
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
   if(range){
    const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),bytes.length-1):bytes.length-1;
    if(start>end||start>=bytes.length){res.writeHead(416,{'Content-Range':'bytes */'+bytes.length});return res.end()}
    res.writeHead(206,{'Content-Type':'audio/mpeg','Content-Length':end-start+1,'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+bytes.length});return res.end(bytes.subarray(start,end+1));
   }
   res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':bytes.length,'Accept-Ranges':'bytes'});return res.end(bytes);
  }
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(html);
 });
 // Optional local developer preview uses the exact same native bundle and original synthetic data.
 if(process.argv.includes('--demo')){
  const port=Number(process.env.SLE_INTERACTIVE_DEMO_PORT||4177);
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local demo port');
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)});
  console.log('Native pilot demo: http://127.0.0.1:'+port+' (local, synthetic, no production writes)');
  return;
 }
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-interactive-browser-'));
 // Service tests await genuine fetch, crypto and audio decode tasks. Use the existing
 // adaptive QA real-time CDP pattern, not virtual-time dump-dom polling.
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const runService=async(url,width)=>{
  const dir=path.join(profile,'profile-'+width);fs.mkdirSync(dir,{recursive:true});
  const child=cp.spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage',
   '--disable-extensions','--disable-background-networking','--no-first-run',
   '--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--window-size='+width+',900',
   '--user-data-dir='+dir,url],{stdio:['ignore','ignore','pipe']});
  let stderr='',spawnError=null,ws;
  child.stderr.on('data',d=>{stderr=(stderr+String(d)).slice(-2000)});
  child.on('error',e=>{spawnError=e});
  const deadline=Date.now()+120000;
  const healthy=()=>{if(spawnError)throw spawnError;if(child.exitCode!==null)throw Error('Chromium exited '+child.exitCode+' '+stderr);if(Date.now()>deadline)throw Error('Chromium real-time deadline '+width+' '+stderr)};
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
   const validate=value=>{if(value.errors)throw Error('Service Chromium persistent errors '+width+': '+value.errors);if(value.status?.startsWith('FAIL'))throw Error('Service real Chromium '+width+': '+value.status);return value};
   const status=await until(async()=>{const value=validate(await snapshot());return value.status==='PASS_INTERACTIVE_SERVICE'?value.status:null});
   // Check delayed observer errors after the fixture has completed.
   await delay(300);const final=validate(await snapshot());
   assert.equal(final.errors??'','');assert.equal(final.status,status);
   return status;
  }finally{
   if(ws)ws.close();
   if(child.exitCode===null&&!spawnError){const closed=new Promise(resolve=>child.once('close',resolve));child.kill('SIGTERM');await Promise.race([closed,delay(2000)]);if(child.exitCode===null){child.kill('SIGKILL');await Promise.race([closed,delay(1000)])}}
  }
 };
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const host='http://127.0.0.1:'+server.address().port+'/?qa=1';
  for(const width of serviceMode?[375]:[375,1280]){
   if(serviceMode){
    assert.equal(await runService(host,width),'PASS_INTERACTIVE_SERVICE');
    console.log('PASS_INTERACTIVE_SERVICE width='+width+' (real-time native Chromium, isolated fixture, no physical touch claim)');
    continue;
   }
   const dom=await new Promise((resolve,reject)=>{
    const child=cp.spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-extensions','--disable-background-networking','--no-first-run','--window-size='+width+',900','--virtual-time-budget=30000','--dump-dom','--user-data-dir='+profile,host],{stdio:['ignore','pipe','pipe']});
    // The service lane exercises six immutable curricula before reaching the React UI.
    const timeoutMs=serviceMode?120000:45000;
    let stdout='',stderr='',expired=false;const timer=setTimeout(()=>{expired=true;child.kill('SIGKILL')},timeoutMs);
    child.stdout.on('data',d=>stdout+=String(d));child.stderr.on('data',d=>stderr+=String(d));child.on('error',reject);
    child.on('close',code=>{clearTimeout(timer);if(expired||code!==0)return reject(Error((expired?'Chromium exceeded '+timeoutMs+'ms':'Chromium failed '+code)+' '+stderr.slice(-500)));resolve(stdout)});
   });
   const result=dom.match(/<div id="sle-test-result">([\s\S]*?)<\/div>/)?.[1];
   assert.equal(result,serviceMode?'PASS_INTERACTIVE_SERVICE':'PASS_INTERACTIVE_BROWSER','width '+width+' '+result);
   console.log((serviceMode?'PASS_INTERACTIVE_SERVICE':'PASS_INTERACTIVE_BROWSER')+' width='+width+' (isolated fixture, no physical touch claim)');
  }
 }finally{server.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
