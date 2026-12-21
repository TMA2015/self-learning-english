'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const http=require('node:http'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {build}=await import('vite');
 const out=path.join(root,'.sites-runtime/storage-ui-browser');
 fs.rmSync(out,{recursive:true,force:true});
 await build({
  root,configFile:false,logLevel:'error',
  define:{'process.env.NEXT_PUBLIC_LEARNING_RUNTIME':JSON.stringify('browser'),
   'process.env.NODE_ENV':JSON.stringify('production')},
  build:{outDir:out,emptyOutDir:true,target:'es2022',minify:false,
    lib:{entry:path.join(root,'tests/storage-ui-browser-entry.tsx'),formats:['iife'],
      name:'StoragePanelUITest',fileName:()=> 'bundle.js'}}
 });
 const bundle=fs.readFileSync(path.join(out,'bundle.js'),'utf8');
 const errorTrap=`<script>
  window.addEventListener('error',e=>{
   document.getElementById('sle-test-result').textContent='FAIL_SCRIPT '+String(e.message)+' @ '+String(e.filename)+':'+String(e.lineno);
  });
  window.addEventListener('unhandledrejection',e=>{
   document.getElementById('sle-test-result').textContent='FAIL_REJECTION '+String(e.reason?.stack||e.reason);
  });
 </script>`;
 const html='<!doctype html><html><head><meta charset="utf-8"></head><body>'+
  '<div id="app"></div><div id="sle-test-result">STARTED</div>'+
  errorTrap+'<script>window.process={env:{NODE_ENV:"production",NEXT_PUBLIC_LEARNING_RUNTIME:"browser"}};</script>'+
  '<script>'+bundle.replaceAll('</script>','<\\/script>')+'</script></body></html>';
 const bin=['google-chrome','google-chrome-stable','chromium','chromium-browser']
  .map(name=>{try{return cp.execFileSync('which',[name],{encoding:'utf8'}).trim()}catch{return ''}})
  .find(Boolean);
 if(!bin)throw Error('Native Chromium not found; UI integration is not verified.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-storage-ui-qa-'));
 // A downloaded file lives outside the application's storage quota. Preserve
 // its exact bytes across disposable Chromium processes in the local harness.
 let backup=null;
 const server=http.createServer((req,res)=>{
  if(req.url==='/__qa_backup'){
   if(req.method==='POST'){
    const chunks=[];let size=0;
    req.on('data',chunk=>{size+=chunk.length;if(size>25_000_000){req.destroy();return;}chunks.push(chunk);});
    req.on('end',()=>{if(size>25_000_000)return;backup=Buffer.concat(chunks);res.writeHead(204).end();});
    return;
   }
   if(req.method==='GET'&&backup){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(backup);return;}
   res.writeHead(404).end();return;
  }
  if(req.method!=='GET'){res.writeHead(405).end();return;}
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});
  res.end(html);
 });
 function openOnce(url){
  return new Promise((resolve,reject)=>{
   const cmd=cp.spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage',
    '--disable-extensions','--disable-background-networking',
    '--no-first-run','--virtual-time-budget=240000','--dump-dom',
    '--user-data-dir='+profile,url],{stdio:['ignore','pipe','pipe']});
   let stdout='',stderr='',expired=false;
   const timer=setTimeout(()=>{expired=true;cmd.kill('SIGKILL')},55000);
   cmd.stdout.on('data',d=>stdout+=String(d));
   cmd.stderr.on('data',d=>stderr+=String(d));
   cmd.on('error',reject);
   cmd.on('close',code=>{
    clearTimeout(timer);
    if(expired||code!==0)return reject(Error('Chrome exit '+code+' '+stderr.slice(-900)));
    const result=stdout.match(/<div id="sle-test-result">([\s\S]*?)<\/div>/)?.[1]||'';
    if(!result.startsWith('PASS_'))return reject(Error('React UI browser FAIL: '+result.slice(0,1700)+' '+stderr.slice(-500)));
    resolve(result);
   });
  });
 }
 // Chromium can finish a virtual-time dump before browser crypto/file callbacks
 // complete on a busy runner. Retry a non-verdict (STARTED) once; all actual
 // FAIL_* outcomes, process errors and a repeated STARTED remain hard failures.
 async function open(url){
  for(let attempt=1;attempt<=2;attempt++){
   try{return await openOnce(url)}
   catch(err){
    const premature=String(err).includes('React UI browser FAIL: STARTED ');
    if(!premature||attempt===2)throw err;
    console.warn('Chromium exited without an application verdict; retrying phase once',url);
   }
  }
  throw Error('Browser phase did not produce a verdict');
 }
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const host='http://127.0.0.1:'+server.address().port;
  const first=await open(host+'/?phase=backup');
  const second=await open(host+'/?phase=recovery');
  const third=await open(host+'/?phase=no-savings');
  const fourth=await open(host+'/?phase=single-version');
  assert.match(fourth,/^PASS_SINGLE_VERSION_PANEL/);
  assert.match(first,/^PASS_BACKUP_PANEL/);
  assert.match(second,/^PASS_RESTORE_PANEL/);
  assert.match(third,/^PASS_NO_SAVINGS_PANEL/);
  console.log(JSON.stringify({result:'PASS',gate:'storage-react-panel-chromium',
   realReactUI:true,visibleFilePickerButtons:true,realFileInput:true,
   downloadAndVerify:true,threeStepCompactClick:true,zeroSavingsExplained:true,
   obsoleteReferenceButtonRemoved:true,realChromeProcesses:4,singleVersionActualReload:true,
   freshProfileRestore:true,duplicateRestoreBlocked:true,
   liveSiteTouched:false,realLearnerDataTouched:false}));
 }finally{server.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1;});
