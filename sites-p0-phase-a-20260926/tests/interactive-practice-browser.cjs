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
 const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/interaction.css"></head><body><div id="app"></div><div id="sle-test-result">STARTED</div><div id="sle-test-errors" hidden></div><script>(()=>{const token=new URLSearchParams(location.search).get("receipt");const post=window.fetch.bind(window);const result=document.getElementById("sle-test-result");const errors=document.getElementById("sle-test-errors");let timer=null,sent=false,lastStage="";const send=(kind,status)=>post("/__sle_qa_receipt",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kind,token,status,errors:errors.textContent})});const inspect=()=>{if(!token||sent)return;const status=result.textContent||"";if(status.startsWith("QA_STAGE ")&&status!==lastStage&&!errors.textContent){lastStage=status;void send("stage",status).catch(()=>{})}if(timer!==null){clearTimeout(timer);timer=null}if(errors.textContent||status.startsWith("PASS_")||status.startsWith("FAIL_"))timer=setTimeout(()=>{sent=true;void send("terminal",result.textContent||"FAIL_MISSING_STATUS").catch(()=>{})},300)};window.addEventListener("error",e=>{errors.textContent+=e.message+"; ";inspect()});window.addEventListener("unhandledrejection",e=>{errors.textContent+=String(e.reason)+"; ";inspect()});new MutationObserver(inspect).observe(result,{childList:true,characterData:true,subtree:true});new MutationObserver(inspect).observe(errors,{childList:true,characterData:true,subtree:true});inspect()})()</script><script src="/bundle.js"></script></body></html>';
 // QA-only receipt route: one exact terminal status, never accepted from a different session.
 let activeReceipt=null;
 async function acceptReceipt(req,res,receipt){
  if(!receipt||req.method!=='POST'||req.headers['content-type']!=='application/json'){res.writeHead(400).end();return}
  let body='';try{for await(const chunk of req){body+=chunk;if(body.length>16384)throw Error('oversize')}
   const data=JSON.parse(body);
   if(data.token!==receipt.token||typeof data.status!=='string'||typeof data.errors!=='string'||receipt.terminal)throw Error('invalid receipt');
   if(data.kind==='stage'&&!data.errors&&data.status.startsWith('QA_STAGE ')){receipt.lastStage=data.status;console.log(data.status);res.writeHead(204).end();return}
   if(data.kind!=='terminal'||(!data.errors&&!data.status.startsWith('PASS_')&&!data.status.startsWith('FAIL_')))throw Error('nonterminal');
   receipt.terminal={status:data.status,errors:data.errors};res.writeHead(204).end();
  }catch{res.writeHead(400).end()}
 }
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/__sle_qa_receipt')return void acceptReceipt(req,res,activeReceipt);
  if(url.pathname==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(bundle)}
  if(url.pathname==='/interaction.css'){res.writeHead(200,{'Content-Type':'text/css'});return res.end(css)}
  if(serviceMode&&url.pathname==='/foundation-audio/LIS-B1-02-v2.mp3'){res.writeHead(404,{'Content-Type':'audio/mpeg'});return res.end()}
  if(serviceMode&&['/foundation-audio/SPE-A2-02-MODEL-01-v1.mp3','/pronunciation-audio/PRO-A2-03-v1.mp3',...require('../content/spe-pro-phase2-media.json').assets.map(a=>a.url),...Object.values(require('../content/pronunciation-audio.json')).map(a=>a.url),'/foundation-audio/LIS-A1-05-v1.mp3','/foundation-audio/LIS-B2-02-v1.mp3','/foundation-audio/LIS-A2-02-v2.mp3','/foundation-audio/LIS-B1-03-v1.mp3',...Object.values(require('../content/foundation-audio-1.42.0.json')).map(a=>a.url),...Object.values(require('../content/curriculum2-stage3-delivery.json').transfers).filter(t=>t.audio).map(t=>t.audio.url)].includes(url.pathname)){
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
  const receipt={token:require('node:crypto').randomBytes(24).toString('hex'),lastStage:'not started',terminal:null};
  activeReceipt=receipt;
  const target=new URL(url);target.searchParams.set('receipt',receipt.token);
  const dir=path.join(profile,'profile-'+width);fs.mkdirSync(dir,{recursive:true});
  const child=cp.spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage',
   '--disable-extensions','--disable-background-networking','--no-first-run','--autoplay-policy=no-user-gesture-required',
   '--window-size='+width+',900','--user-data-dir='+dir,target.href],{stdio:['ignore','ignore','pipe']});
  let stderr='',spawnError=null;child.stderr.on('data',d=>{stderr=(stderr+String(d)).slice(-2000)});child.on('error',e=>{spawnError=e});
  const deadline=Date.now()+240000; // Includes native full-track Stage 3 playback, not a synthetic end event.
  try{
   while(!receipt.terminal){
    if(spawnError)throw spawnError;
    if(child.exitCode!==null||child.signalCode)throw Error('Chromium exited; last stage '+receipt.lastStage+' '+stderr);
    if(Date.now()>deadline)throw Error('Chromium terminal receipt missing; last stage '+receipt.lastStage+' '+stderr);
    await delay(50);
   }
   assert.equal(receipt.terminal.errors,'','Browser errors: '+receipt.terminal.errors);
   assert.equal(receipt.terminal.status,'PASS_INTERACTIVE_SERVICE','last stage '+receipt.lastStage);
   return receipt.terminal.status;
  }finally{
   activeReceipt=null;
   if(child.exitCode===null&&!child.signalCode&&!spawnError){const closed=new Promise(resolve=>child.once('close',resolve));child.kill('SIGTERM');await Promise.race([closed,delay(2000)]);if(child.exitCode===null&&!child.signalCode){child.kill('SIGKILL');await Promise.race([closed,delay(1000)])}}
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
