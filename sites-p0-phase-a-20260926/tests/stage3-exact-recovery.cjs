'use strict';
// Exact 1.42.0 staging recovery lane. Default: real disposable Chromium.
// --simulate uses the identical test body with a conservative quota emulator;
// it is never evidence of a real browser or authorization to increase the cap.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.sites-runtime','stage3-exact-recovery');
const simulate=process.argv.includes('--simulate');
const old=require('../content/curriculum-1.40.1-candidate.json'),current=require('../content/curriculum-1.41.0-candidate.json');
const binding=require('../content/curriculum2-stage3-runtime.json');
function runPhase(load,fixtures,phase,backupTransport){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const equal=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
 const {BrowserLocalAcademicRepository,BrowserLocalLearningRepository}=load('infrastructure/storage/browser-local-repositories');
 const {academicService,sourceDigest}=load('application/academic-service');
 const {mapSeed,MAX_CURRICULUM_LESSONS,curriculumLessonLimit}=load('domain/academic');
 const {interactiveReleases}=load('domain/interactive-release');
 const {englishNativeBrowserStore,estimateEnglishLocalStorage}=load('infrastructure/browser/lossless-browser-storage');
 const recovery=load('infrastructure/browser/local-recovery');
 const {decodePackageDocument}=load('domain/storage-retention');
 const native=window.localStorage,storage=englishNativeBrowserStore(native),repo=new BrowserLocalAcademicRepository(native);
 const owner='synthetic-stage3-recovery',key='g-learning:english:v1:academic:packages';
 const stateKey='g-learning:english:v1:owner:'+owner+':learner:primary:state';
 const state=JSON.stringify({writing:'Synthetic draft',feedback:{note:'Synthetic feedback'}});
 const {old,current,exact,digest}=fixtures;
 const packageRow=async(s,at)=>({id:s.package_id,version:s.schema_version,digest:await sourceDigest(s),source:s,bundle:mapSeed(s),at});
 const attempts=[];
 const makeAttempts=(s,number,distinct,offset)=>{
  for(let i=0;i<number;i++){
   const l=s.lessons[i%distinct],q=l.activities[0],id='stage3-recovery-'+(offset+i);
   attempts.push({id,rootId:id,packageId:s.package_id,version:s.schema_version,lessonId:l.id,status:i%3===0?'started':'scored',answers:{[q.id]:'Synthetic response '+i},evidence:[],createdAt:1700000000000+offset+i,...(i%3===0?{}:{submittedAt:1700000100000+offset+i,results:[{id:q.id,correct:i%2===0,explanation:'Synthetic saved result',tags:q.skill_tags}]})});
  }
 };
 makeAttempts(old,100,50,0);makeAttempts(current,40,20,100);
 const verify=async()=>{
  // Compare persisted order and ALL answers, scores, feedback, version IDs.
  equal(await repo.attempts(owner),attempts,'140 exact prior attempts changed');
  equal(storage.getItem(stateKey),state,'Learner draft/feedback changed');
  const rows=decodePackageDocument(JSON.parse(storage.getItem(key))).records;
  check(rows.length===3,'Expected all three versions');
  equal(rows.find(r=>r.version===exact.schema_version).source,exact,'Exact current source differs');
  for(const [s,count] of [[old,50],[current,20]]){
   const row=rows.find(r=>r.version===s.schema_version);
   check(row.archive&&row.source.lessons.length===count,'Historical version must retain referenced lessons');
   equal(row.source.lessons,s.lessons.filter(l=>attempts.some(a=>a.version===s.schema_version&&a.lessonId===l.id)),'Historical lesson content changed');
  }
  return estimateEnglishLocalStorage(native);
 };
 return (async()=>{
  check(MAX_CURRICULUM_LESSONS===250&&curriculumLessonLimit('1.42.0')===265,'Unexpected capacity policy');
  check(exact.lessons.length===265&&exact.lessons.flatMap(l=>l.activities).length===1678,'Incorrect exact candidate counts');
  check(await sourceDigest(exact)===digest,'Incorrect exact candidate identity');
  if(phase===1){
   check(native.length===0,'Isolated origin must be empty');
   await repo.addPackage(await packageRow(old,1));
   for(const a of attempts.filter(a=>a.version===old.schema_version))await repo.start(owner,a);
   await repo.addPackage(await packageRow(current,2));
   for(const a of attempts.filter(a=>a.version===current.schema_version))await repo.start(owner,a);
   storage.setItem(stateKey,state);
   const proposal=await repo.previewRetention(3);
   await repo.compactRetention(proposal.token,true,3);
   const svc=academicService(repo,new BrowserLocalLearningRepository(native),owner,interactiveReleases);
   const preview=await svc.preview(exact);
   check(preview.errors.length===0&&preview.counts.add===15&&preview.counts.skip===250,'Exact candidate preview failed');
   const tampered=structuredClone(exact);tampered.lessons[0].title+=' changed';
   let rejected=false;try{await svc.preview(tampered)}catch{rejected=true}check(rejected,'Tampered candidate accepted');
   await svc.importPackage(exact,preview.token,true);
   check((await svc.catalog()).lessons.length===265,'Imported catalog incomplete');
   const before=await verify();
   const file=await recovery.exportLocalRecoveryV2();
   const verified=await recovery.verifyLocalRecoveryV2(file.text);
   check(verified.attempts===140&&verified.versions===3,'Incomplete recovery file');
   const portable=JSON.parse(JSON.parse(file.text).entries.find(x=>x.key===key).value);
   check(portable.schema===2,'Recovery must remain schema-2 compatible');
   const browserFile=new File([file.text],file.filename,{type:'application/json'});
   check((await recovery.verifyLocalRecoveryV2(await browserFile.text())).sha256===verified.sha256,'File read-back verification failed');
   check(!(await recovery.previewLocalRecoveryV2(file.text)).valid,'Recovery must not overwrite occupied learner');
   await backupTransport.put(file.text);
   return {phase,before,backupBytes:file.bytes,attempts:140,versions:3,sha256:verified.sha256};
  }
  if(phase===2){
   const persisted=await verify();
   const text=await backupTransport.get();
   // Only this disposable origin/profile. Backups are held by the local QA host,
   // not in localStorage, to avoid creating artificial quota pressure.
   native.clear();
   await repo.addPackage(await packageRow(current,2));
   const preview=await recovery.previewLocalRecoveryV2(text);
   check(preview.valid&&preview.attempts===140,'Recovery preview failed');
   await recovery.restoreLocalRecoveryV2(text,preview.token,true);
   const restored=await verify();
   check(native.getItem(recovery.RECOVERY_MARKER)===null,'Recovery marker must be cleared');
   check(!(await recovery.previewLocalRecoveryV2(text)).valid,'Recovery overwrote existing data');
   return {phase,persisted,restored,attempts:140,versions:3};
  }
  throw Error('Unknown phase');
 })();
}
(async()=>{
 cp.execFileSync(process.execPath,['scripts/compose-stage3-runtime.cjs'],{cwd:root,stdio:'inherit'});
 fs.rmSync(out,{recursive:true,force:true});
 cp.execFileSync(process.execPath,['node_modules/typescript/bin/tsc','application/academic-service.ts','infrastructure/storage/browser-local-repositories.ts','infrastructure/browser/local-recovery.ts','--outDir',out,'--rootDir','.','--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck','--lib','es2022,dom'],{cwd:root,stdio:'inherit'});
 fs.writeFileSync(path.join(out,'package.json'),'{"type":"commonjs"}');
 const exact=JSON.parse(fs.readFileSync(path.join(root,'.sites-runtime/curriculum2-stage3/runtime-candidate.json'),'utf8'));
 const fixtures={old,current,exact,digest:binding.packageDigest};
 let backup='';
 if(simulate){
  class QuotaStorage{
   constructor(){this.map=new Map()}
   get length(){return this.map.size}
   key(i){return [...this.map.keys()][i]??null}
   getItem(k){return this.map.get(k)??null}
   setItem(k,v){const next=new Map(this.map);next.set(k,String(v));if([...next].reduce((n,[a,b])=>n+2*(a.length+b.length),0)>5*1024*1024){const e=Error('quota exceeded');e.name='QuotaExceededError';throw e}this.map=next}
   removeItem(k){this.map.delete(k)}
   clear(){this.map.clear()}
  }
  global.Storage=QuotaStorage;global.window={localStorage:new QuotaStorage()};
  const load=name=>require(path.join(out,name+'.js')),transport={put:async t=>{backup=t},get:async()=>backup};
  const first=await runPhase(load,fixtures,1,transport);
  const second=await runPhase(load,fixtures,2,transport);
  console.log(JSON.stringify({result:'PASS_SCOPE_ONLY',nativeBrowser:false,quotaEmulator:'5 MiB UTF-16',first,second,legacyCap:250,exactCandidateCap:265,release:false}));
  return;
 }
 const modules={};
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,entry.name);if(entry.isDirectory())walk(f);else if(/\.(js|json)$/.test(f))modules['/'+path.relative(out,f).replaceAll(path.sep,'/')]=fs.readFileSync(f,'utf8')}}
 walk(out);
 function browserMain(MODULES,fixtures,runPhase){
  const cache={};
  function load(spec,id='/entry.js'){
   const partial=spec.startsWith('/')?spec:id.slice(0,id.lastIndexOf('/')+1)+spec;
   const parts=[];for(const s of partial.split('/')){if(s==='..')parts.pop();else if(s&&s!=='.')parts.push(s)}
   const base='/'+parts.join('/'),file=[base,base+'.js',base+'.json',base+'/index.js'].find(f=>Object.hasOwn(MODULES,f));
   if(!file)throw Error('Module missing: '+base);
   if(cache[file])return cache[file].exports;
   const module={exports:{}};cache[file]=module;
   if(file.endsWith('.json'))module.exports=JSON.parse(MODULES[file]);
   else new Function('require','module','exports',MODULES[file])(s=>load(s,file),module,module.exports);
   return module.exports;
  }
  const params=new URLSearchParams(location.search),token=params.get('token'),phase=Number(params.get('phase'));
  const send=async(route,body)=>{const r=await fetch(route+'?token='+encodeURIComponent(token),{method:'POST',body});if(!r.ok)throw Error('QA host rejected '+route);return r};
  Promise.resolve().then(()=>runPhase(load,fixtures,phase,{put:async t=>{await send('/backup',t)},get:async()=>{const r=await fetch('/backup?token='+encodeURIComponent(token));if(!r.ok)throw Error('Backup unavailable');return r.text()}}))
   .then(result=>send('/receipt',JSON.stringify({result:'PASS',...result})))
   .catch(e=>send('/receipt',JSON.stringify({result:'FAIL',message:String(e),stack:String(e?.stack).slice(0,900)})));
 }
 const bundle='('+browserMain.toString()+')('+JSON.stringify(modules)+','+JSON.stringify(fixtures)+','+runPhase.toString()+')';
 if(process.argv.includes('--bundle-only')){fs.writeFileSync(path.join(out,'browser-bundle.js'),bundle);new Function(bundle);console.log(JSON.stringify({result:'BUNDLE_ONLY',nativeBrowser:false,bytes:Buffer.byteLength(bundle)}));return}
 const bin=['google-chrome','google-chrome-stable','chromium','chromium-browser'].map(n=>{try{return cp.execFileSync('which',[n],{encoding:'utf8'}).trim()}catch{return ''}}).find(Boolean);
 if(!bin)throw Error('Native Chromium unavailable');
 const {randomUUID}=require('node:crypto'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-stage3-recovery-'));
 let active=null;
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(bundle)}
  if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<!doctype html><meta charset="utf-8"><script src="/bundle.js"></script>')}
  if(!active||url.searchParams.get('token')!==active.token)return res.writeHead(403).end();
  if(url.pathname==='/backup'&&req.method==='GET'&&active.phase===2&&backup){res.writeHead(200,{'Content-Type':'application/json'});return res.end(backup)}
  try{
   if(req.method!=='POST')throw Error('method');
   let size=0;const chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>25_000_000)throw Error('body too large');chunks.push(chunk)}
   const body=Buffer.concat(chunks).toString('utf8');
   if(url.pathname==='/backup'&&active.phase===1&&!backup){backup=body;return res.writeHead(204).end()}
   if(url.pathname==='/receipt'&&!active.receipt&&size<20000){active.receipt=JSON.parse(body);return res.writeHead(204).end()}
  }catch{}
  res.writeHead(400).end();
 });
 try{
  await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes)});
  const port=server.address().port;
  async function launch(phase){
   active={phase,token:randomUUID(),receipt:null};
   const child=cp.spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--disable-extensions','--disable-background-networking','--user-data-dir='+profile,'http://127.0.0.1:'+port+'/?phase='+phase+'&token='+active.token],{stdio:['ignore','ignore','pipe']});
   let stderr='',exited=false,error;
   const done=new Promise(resolve=>{child.once('close',()=>{exited=true;resolve()});child.once('error',e=>{error=e})});
   child.stderr.on('data',d=>{stderr=(stderr+String(d)).slice(-2000)});
   try{
    const deadline=Date.now()+180000;
    while(!active.receipt&&!exited&&!error&&Date.now()<deadline)await new Promise(r=>setTimeout(r,200));
    if(!active.receipt)throw Error('Native browser did not return a receipt: '+(error||stderr));
    assert.equal(active.receipt.result,'PASS',JSON.stringify(active.receipt));
    assert.equal(active.receipt.phase,phase);
    return active.receipt;
   }finally{
    if(!exited){child.kill('SIGTERM');const timer=setTimeout(()=>child.kill('SIGKILL'),5000);await done;clearTimeout(timer)}
   }
  }
  const first=await launch(1),second=await launch(2);
  console.log(JSON.stringify({result:'PASS',nativeBrowser:true,first,second,legacyCap:250,exactCandidateCap:265,release:false}));
 }finally{server.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
