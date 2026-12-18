'use strict';
/** Isolated real-Chromium smoke with a synthetic scored attempt and exact local MP3 fixtures. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
const path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {build}=await import('vite');
 const output=path.join(root,'.sites-runtime/listening-dictation-browser');
 fs.rmSync(output,{recursive:true,force:true});
 await build({root,configFile:false,logLevel:'error',
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  build:{outDir:output,emptyOutDir:true,target:'es2022',minify:false,
   lib:{entry:path.join(root,'tests/listening-dictation-browser-entry.tsx'),
    formats:['iife'],name:'SleListeningDictationBrowser',fileName:()=> 'bundle.js'}}});
 const bundle=fs.readFileSync(path.join(output,'bundle.js'),'utf8');
 assert(bundle.includes('Fill the gaps'),'Dictation React UI must be bundled');
 const chrome=['google-chrome','google-chrome-stable','chromium','chromium-browser']
  .map(c=>{try{return cp.execFileSync('which',[c],{encoding:'utf8'}).trim()}catch{return ''}})
  .find(Boolean);
 if(!chrome)throw Error('Native Chromium not installed — cannot claim browser PASS');
 const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+
  '<div id="app"></div><div id="sle-test-result">STARTED</div>'+
  '<script>window.process={env:{NODE_ENV:"production"}};window.addEventListener("error",e=>{document.getElementById("sle-test-result").textContent="FAIL_SCRIPT "+e.message});</script>'+
  '<script>'+bundle.replaceAll('</script>','<\\/script>')+'</script></body></html>';
 let writes=0;
 const audioFiles=new Map([
  ['/foundation-audio/LIS-A2-02-v2.mp3',false],
  ['/foundation-audio/LIS-B1-03-v1.mp3',true],
  ['/foundation-audio/LIS-A1-01-v2.mp3',false]
 ]);
 const payloads=new Map([...audioFiles].map(([url,corrupt])=>{
  const bytes=fs.readFileSync(path.join(root,'public'+url));
  if(corrupt)bytes[bytes.length-1]^=1;
  return [url,bytes];
 }));
 const server=http.createServer((request,response)=>{
  if(request.method!=='GET'){writes++;response.writeHead(405).end('No writes');return}
  if(request.url?.includes('.mp3')){
   const bytes=payloads.get(request.url);
   if(!bytes){response.writeHead(404,{'Content-Type':'audio/mpeg'}).end();return}
   const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Cache-Control':'no-store'};
   const range=request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
   if(range){
    const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),bytes.length-1):bytes.length-1;
    if(start> end||start>=bytes.length){response.writeHead(416,{'Content-Range':'bytes */'+bytes.length}).end();return}
    response.writeHead(206,{...headers,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+bytes.length}).end(bytes.subarray(start,end+1));return;
   }
   response.writeHead(200,{...headers,'Content-Length':bytes.length}).end(bytes);return;
  }
  response.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}).end(html);
 });
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-dictation-'));
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const addr=server.address();
  const url='http://127.0.0.1:'+addr.port+'/';
  // Real media playback cannot be verified on Chromium's virtual-time clock.
  // Use the existing native Chromium process over localhost DevTools, wait on
  // observable DOM state with wall-clock timing, and keep the isolated profile.
  let stderr='',exited=false,exitCode=null,launchError=null;
  const proc=cp.spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage',
   '--disable-extensions','--disable-background-networking','--no-first-run',
   '--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',
   '--disable-background-timer-throttling','--disable-renderer-backgrounding',
   '--window-size=375,920','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
  proc.stderr.on('data',d=>stderr=(stderr+String(d)).slice(-3000));
  proc.on('error',e=>{launchError=e;exited=true});
  proc.on('exit',code=>{exited=true;exitCode=code});
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  const deadline=Date.now()+60000;
  const alive=()=>{if(exited)throw Error('Chromium exited: '+(launchError??exitCode)+' '+stderr);if(Date.now()>deadline)throw Error('Chromium browser test exceeded 60s');};
  let socket;
  let outcome;
  try{
   const portFile=path.join(profile,'DevToolsActivePort');
   while(!fs.existsSync(portFile)){alive();await delay(80)}
   let port=fs.readFileSync(portFile,'utf8').split('\n')[0].trim();
   while(!/^\d+$/.test(port)){alive();await delay(80);port=fs.readFileSync(portFile,'utf8').split('\n')[0].trim()}
   let target;
   while(!target){
    alive();
    try{target=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page'&&t.webSocketDebuggerUrl)}catch{}
    if(!target)await delay(80);
   }
   socket=new WebSocket(target.webSocketDebuggerUrl);
   await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('DevTools connection timeout')),5000);socket.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});socket.addEventListener('error',()=>{clearTimeout(timer);reject(Error('DevTools connection failed'))},{once:true})});
   let seq=0;const pending=new Map();
   socket.addEventListener('message',event=>{const msg=JSON.parse(String(event.data));const call=pending.get(msg.id);if(!call)return;pending.delete(msg.id);clearTimeout(call.timer);if(msg.error)call.reject(Error(msg.error.message));else call.resolve(msg.result)});
   const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('DevTools timeout '+method))},5000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}))});
   await call('Page.navigate',{url});
   while(true){
    alive();
    try{
     const result=await call('Runtime.evaluate',{expression:`document.getElementById("sle-test-result")?.textContent || ""`,returnByValue:true});
     const value=result.result?.value??'';
     if(value==='PASS_DICTATION_BROWSER'){outcome=value;break}
     if(value.startsWith('FAIL'))throw Error(value.slice(0,1500));
    }catch(e){if(String(e).includes('FAIL'))throw e}
    await delay(120);
   }
  }finally{
   socket?.close();
   if(!exited){proc.kill('SIGTERM');for(let i=0;i<30&&!exited;i++)await delay(100);if(!exited)proc.kill('SIGKILL');}
  }
  assert.equal(outcome,'PASS_DICTATION_BROWSER');
  assert.equal(writes,0,'No real or synthetic learner state mutations');
  console.log(JSON.stringify({result:'PASS',gate:'SLE_DICTATION_REAL_CHROMIUM',
   source:'synthetic-scored-demo-and-exact-local-MP3',inputAndDifficulty:true,unverifiedSentenceDisabled:true,verifiedNativeTurnPlayAndStop:true,repeat:true,modeCancelsPlayback:true,shaMismatchFallback:true,
   noScoringOrAI:true,noWrites:true,physicalIPadSafari:'NOT_TESTED'}));
 }finally{server.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
