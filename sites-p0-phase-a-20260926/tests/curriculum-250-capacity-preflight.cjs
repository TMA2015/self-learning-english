'use strict';
/**
 * Isolated v1.24 -> synthetic 250-lesson importer capacity preflight.
 * No source import/deploy; never touches private learner or Safari storage.
 * Synthetic lessons are clones ONLY to exercise bounds, never academic content.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),target='.sites-runtime/curriculum-250-bound';
execFileSync(process.execPath,[
 'node_modules/typescript/bin/tsc','infrastructure/browser/local-runtime.ts',
 '--outDir',target,'--rootDir','.','--module','commonjs','--target','es2022',
 '--resolveJsonModule','--esModuleInterop','--skipLibCheck','--lib','es2022,dom'
],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(root,target,'package.json'),'{"type":"commonjs"}\n');
const academic=require(path.join(root,target,'domain/academic.js'));
const {MAX_CURRICULUM_LESSONS,validateSeed,mapSeed}=academic;
const {validateContent}=require(path.join(root,target,'domain/content-model.js'));
const {BrowserLocalAcademicRepository,BrowserLocalLearningRepository}
 =require(path.join(root,target,'infrastructure/storage/browser-local-repositories.js'));
const {academicService,sourceDigest}
 =require(path.join(root,target,'application/academic-service.js'));
// Opt-in exact Batch 02 source/retention probe. No production import or cap change.
if(process.argv.includes('--batch02-exact')||process.argv.includes('--stage3-exact')){
 const {englishLosslessStore,estimateEnglishLocalStorage}=require(path.join(root,target,'infrastructure/browser/lossless-browser-storage.js'));
 const {decodePackageDocument,verifyRetainedPackageDigests}=require(path.join(root,target,'domain/storage-retention.js'));
 const stage3=process.argv.includes('--stage3-exact');
 const runtimeExact=stage3&&process.argv.includes('--runtime-exact');
 const targetCount=stage3?265:252, targetActivities=stage3?1678:1598;
 const deduplicated=process.argv.includes('--deduplicate');
 const format=deduplicated?3:2;
 const {interactiveReleases,verifyInteractiveRecord}=require(path.join(root,target,'domain/interactive-release.js'));
 const old=require('../content/curriculum-1.40.1-candidate.json');
 const current=require('../content/curriculum-1.41.0-candidate.json');
 const binding=require('../content/interactive-1.41.0.json');
 const oldBinding=require('../content/interactive-1.40.1.json');
 const key='g-learning:english:v1:academic:packages';
 const owner='synthetic-capacity',stateKey='g-learning:english:v1:owner:'+owner+':learner:primary:state';
 const size=m=>[...m].reduce((n,[k,v])=>n+2*(k.length+v.length),0);
 class QuotaStorage{
  constructor(){this.map=new Map();this.max=Infinity;this.writes=[]}
  get length(){return this.map.size}
  key(i){return [...this.map.keys()][i]??null}
  getItem(k){return this.map.get(k)??null}
  setItem(k,v){const next=new Map(this.map);next.set(k,String(v));
   if(size(next)>this.max){const e=Error('Browser quota exceeded');e.name='QuotaExceededError';throw e}
   this.map=next;this.writes.push(k)}
  removeItem(){throw Error('Deleting stored data is forbidden')}
 }
 const delta=require('../content/batches/curriculum2-b1-batch02-integration.json');
 const make=()=>{
  if(stage3){
   execFileSync(process.execPath,[runtimeExact?'scripts/compose-stage3-runtime.cjs':'scripts/compose-curriculum2-stage3.cjs'],{cwd:root,stdio:'inherit'});
   const s=JSON.parse(fs.readFileSync(path.join(root,runtimeExact?'.sites-runtime/curriculum2-stage3/runtime-candidate.json':'.sites-runtime/curriculum2-stage3/capacity-fixture.json'),'utf8'));
   assert.equal(s.status,runtimeExact?'STAGING_ONLY_NOT_RELEASED':'CAPACITY_QA_ONLY_NOT_FOR_RELEASE');
   assert.equal(s.lessons.length,targetCount);
   assert.equal(s.lessons.flatMap(l=>l.activities).length,targetActivities);
   assert.deepEqual(s.lessons.filter(l=>current.lessons.some(c=>c.id===l.id)),current.lessons);
   assert.deepEqual(validateContent(mapSeed(s)),[]);
   return s;
  }
  assert.equal(delta.baseCommit,'9afae98f7a755869a639451bc8ac21623a8a85c9');
  assert.equal(delta.importAuthorized,false);
  assert.equal(delta.releaseAuthorized,false);
  assert.equal(delta.plannedListeningManifest['LIS-B1-09'].rights_status,'APPROVED_EXACT_SLE_WEBSITE_USE');
  const s=structuredClone(current);s.schema_version='1.99.0';s.status='CAPACITY_QA_ONLY_NOT_FOR_RELEASE';
  for(const insertion of delta.insertions){
   const lesson=delta.lessons.find(l=>l.id===insertion.id);
   const at=s.lessons.findIndex(l=>l.id===insertion.after),seq=s.course.sequence.indexOf(insertion.after);
   assert(lesson&&at>=0&&seq>=0&&!s.lessons.some(l=>l.id===lesson.id));
   s.lessons.splice(at+1,0,structuredClone(lesson));
   s.course.sequence.splice(seq+1,0,lesson.id);
  }
  assert.equal(s.lessons.length,252);
  assert.equal(s.lessons.flatMap(l=>l.activities).length,1598);
  assert.equal(new Set(s.course.sequence).size,252);
  assert.deepEqual(s.lessons.filter(l=>!delta.lessons.some(n=>n.id===l.id)),current.lessons);
  assert.deepEqual(validateContent(mapSeed(s)),[]);
  return s;
 };
 (async()=>{
  assert.equal(MAX_CURRICULUM_LESSONS,250);
  assert.equal(old.lessons.length,244);assert.equal(current.lessons.length,250);
  assert.deepEqual(validateSeed(current),[]);assert.deepEqual(validateContent(mapSeed(current)),[]);
  assert.equal(await sourceDigest(old),oldBinding.packageDigest);
  assert.equal(await sourceDigest(current),binding.packageDigest);
  const native=new QuotaStorage(),storage=englishLosslessStore(native),repo=new BrowserLocalAcademicRepository(storage);
  const svc=academicService(repo,new BrowserLocalLearningRepository(storage),owner,interactiveReleases);
  const packageRow=async(s,at)=>({id:s.package_id,version:s.schema_version,digest:await sourceDigest(s),source:s,bundle:mapSeed(s),at});
  const oldRow=await packageRow(old,1),currentRow=await packageRow(current,2);
  await repo.addPackage(oldRow);
  const addAttempts=async(s,number,distinct,offset)=>{
   for(let i=0;i<number;i++){
    const l=s.lessons[i%distinct],q=l.activities[0],id='capacity-synthetic-'+(offset+i);
    await repo.start(owner,{id,rootId:id,packageId:s.package_id,version:s.schema_version,lessonId:l.id,status:i%3===0?'started':'scored',
     answers:{[q.id]:'Synthetic response '+i},evidence:[],createdAt:1700000000000+offset+i,
     ...(i%3===0?{}:{submittedAt:1700000100000+offset+i,results:[{id:q.id,correct:i%2===0,explanation:'Synthetic saved result',tags:q.skill_tags}]})});
   }
  };
  await addAttempts(old,100,50,0);
  storage.setItem(stateKey,JSON.stringify({writing:'Synthetic retained draft',feedback:{note:'Synthetic old feedback'}}));
  const preview=await svc.preview(current);assert.deepEqual(preview.errors,[]);assert.deepEqual(preview.counts,{add:6,update:0,skip:244,conflict:0});
  const before=new Map(native.map);native.max=size(before)+128;native.writes=[];
  await assert.rejects(()=>repo.addPackage(currentRow),/no storage space|quota/i);
  assert.deepEqual(native.map,before);assert.deepEqual(native.writes,[]);
  native.max=Infinity;await repo.addPackage(currentRow);await addAttempts(current,40,20,100);
  const history=await repo.attempts(owner),state=storage.getItem(stateKey);
  assert.equal(history.length,140);
  const legacy=estimateEnglishLocalStorage(native);
  const exact=make(),errors=validateSeed(exact);
  if(runtimeExact)assert.equal(await sourceDigest(exact),require('../content/curriculum2-stage3-runtime.json').packageDigest);
  assert(errors.some(x=>/250 lessons/.test(x)),'Existing importer must reject oversized fixture before storage');
  if(stage3){
   // Override only the compiled CommonJS export in this disposable test process.
   // Never change the source or activate the cap or candidate release binding.
   assert.deepEqual(errors,['Course sequence must list each imported lesson once.','Expected between 13 and 250 lessons.']);
   try{
    academic.MAX_CURRICULUM_LESSONS=targetCount;
    assert.deepEqual(validateSeed(exact),[],'Full schema/contract validation at test-only ceiling');
   }finally{academic.MAX_CURRICULUM_LESSONS=250}
   assert.equal(academic.MAX_CURRICULUM_LESSONS,250);
  }
  assert((await svc.preview(exact)).errors.length>0);
  const fixture=await packageRow(exact,3);
  // Storage-only probe after explicit importer rejection; never call the production import.
  const legacySim=new QuotaStorage();legacySim.map=new Map(native.map);
  const legacyRepo=new BrowserLocalAcademicRepository(englishLosslessStore(legacySim));
  const legacyBefore=new Map(legacySim.map);
  legacySim.max=5*1024*1024;legacySim.writes=[];
  let legacy252Fits=true;
  try{await legacyRepo.addPackage(fixture)}
  catch(e){assert.match(String(e),/no storage space|quota/i);assert.deepEqual(legacySim.map,legacyBefore);assert.deepEqual(legacySim.writes,[]);legacy252Fits=false;}
  const legacy252=estimateEnglishLocalStorage(legacySim);
  legacySim.max=Infinity;await legacyRepo.addPackage(fixture);
  const legacy252Unbounded=estimateEnglishLocalStorage(legacySim);
  assert.equal((await svc.catalog()).version,'1.41.0');
  const beforeRetention=new Map(native.map);
  const proposal=await repo.previewRetention(format);
  await assert.rejects(()=>repo.compactRetention(proposal.token,false,format));
  if(deduplicated)await assert.rejects(()=>repo.compactRetention(proposal.token,true,2),/Preview again/);
  assert.deepEqual(native.map,beforeRetention);
  await repo.compactRetention(proposal.token,true,format);
  assert.deepEqual(await repo.attempts(owner),history);assert.equal(storage.getItem(stateKey),state);
  const retained=estimateEnglishLocalStorage(native);
  const rawRetained=JSON.parse(storage.getItem(key));
  assert.equal(rawRetained.schema,format);
  await verifyRetainedPackageDigests(rawRetained);
  const records=decodePackageDocument(rawRetained).records;
  assert.equal(records.find(r=>r.version===old.schema_version).source.lessons.length,50);
  for(const row of records)await verifyInteractiveRecord(row,sourceDigest);
  const sim=new QuotaStorage();sim.map=new Map(native.map);
  const wrapped=englishLosslessStore(sim),r=new BrowserLocalAcademicRepository(wrapped);
  const retainedBefore=new Map(sim.map);sim.max=1;sim.writes=[];
  await assert.rejects(()=>r.addPackage(fixture),/no storage space|quota/i);
  assert.deepEqual(sim.map,retainedBefore);assert.deepEqual(sim.writes,[]);
  sim.max=5*1024*1024;await r.addPackage(fixture);
  assert.deepEqual(await r.attempts(owner),history);assert.equal(wrapped.getItem(stateKey),state);
  const rawData=JSON.parse(wrapped.getItem(key));
  assert.equal(rawData.schema,format);
  await verifyRetainedPackageDigests(rawData);
  const data=decodePackageDocument(rawData);
  assert.equal(data.records.find(row=>row.version===exact.schema_version).source.lessons.length,targetCount);
  for(const v of [old.schema_version,current.schema_version]){const row=data.records.find(x=>x.version===v);await verifyInteractiveRecord(row,sourceDigest)}
  assert.equal(data.records.find(row=>row.version===old.schema_version).source.lessons.length,50);
  assert.equal(data.records.find(row=>row.version===current.schema_version).source.lessons.length,20);
  for(const [k,v] of retainedBefore)if(k!==key)assert.equal(sim.getItem(k),v);
  assert.deepEqual(data.records.find(row=>row.version===exact.schema_version).source,exact);
  for(const [version,original] of [[old.schema_version,old],[current.schema_version,current]]){
   const saved=data.records.find(row=>row.version===version);
   assert.deepEqual(saved.source.lessons,original.lessons.filter(l=>history.some(a=>a.version===version&&a.lessonId===l.id)));
   assert.deepEqual(saved.source.rubrics,original.rubrics);
  }
  let uniqueLessonPayloads=null,logicalLessonReferences=null;
  if(deduplicated){
   uniqueLessonPayloads=Object.keys(rawData.lessonsByDigest).length;
   logicalLessonReferences=data.records.reduce((n,r)=>n+r.source.lessons.length,0);
   assert(uniqueLessonPayloads<logicalLessonReferences,'unchanged lessons share a digest');
   const wrong=structuredClone(rawData),ref=wrong.records[0].source.lessons[0];
   delete wrong.lessonsByDigest[ref];
   assert.throws(()=>decodePackageDocument(wrong),/Invalid retained/);
   const corrupted=structuredClone(rawData);
   corrupted.lessonsByDigest[ref].title+=' changed';
   await assert.rejects(()=>verifyRetainedPackageDigests(corrupted),/digest mismatch/);
   // Different content with the same stable lesson ID cannot collapse into one payload.
   const changed=structuredClone(exact),original=changed.lessons[0];
   original.title+=' (synthetic revision)';
   const changedRow={...fixture,version:'1.99.1',digest:await sourceDigest({...changed,schema_version:'1.99.1'}),source:{...changed,schema_version:'1.99.1'}};
   const {encodeRetainedPackages}=require(path.join(root,target,'domain/storage-retention.js'));
   const revisionDoc=await encodeRetainedPackages([fixture,changedRow]);
   assert.notEqual(revisionDoc.records[0].source.lessons[0],revisionDoc.records[1].source.lessons[0]);
   assert.equal(Object.keys(revisionDoc.lessonsByDigest).length,targetCount+1);
  }
  const retained252=estimateEnglishLocalStorage(sim);
  let withRawSupportReserve=null,withRuntimeDeliveryReserve=null;
  if(runtimeExact){
   const exactRuntimeReserve=JSON.stringify(require('../content/curriculum2-stage3-delivery.json'));
   const reserveSim=new QuotaStorage();reserveSim.map=new Map(sim.map);reserveSim.max=sim.max;
   reserveSim.setItem('SYNTHETIC_EXACT_RUNTIME_DELIVERY_RESERVE_ONLY',exactRuntimeReserve);
   withRuntimeDeliveryReserve={serializedUtf16:size(reserveSim.map)-retained252.utf16Bytes,totalSimulatedUtf16:size(reserveSim.map),keys:reserveSim.length};
   assert(withRuntimeDeliveryReserve.totalSimulatedUtf16<=reserveSim.max);
  }
  if(stage3){
   // Stress-only reserve for not-yet-integrated supplements: serialized
   // wrapper, all full transfer packets, and the full Batch02 staging delta.
   // Not an estimate of final runtime rendering/storage, nor a learner write.
   const wrapper=fs.readFileSync(path.join(root,'.sites-runtime/curriculum2-stage3/staging-wrapper.json'),'utf8');
   const meta=JSON.parse(wrapper);
   const sources=[...new Set(meta.transfers.map(t=>t.path)),meta.baseDelta];
   const reserve=JSON.stringify([wrapper,...sources.map(p=>fs.readFileSync(path.join(root,p),'utf8'))]);
   sim.setItem('SYNTHETIC_STAGE3_SUPPORT_RESERVE_ONLY',reserve);
   withRawSupportReserve={rawReserveUtf16:size(sim.map)-retained252.utf16Bytes,totalSimulatedUtf16:size(sim.map),keys:sim.length};
   assert(withRawSupportReserve.rawReserveUtf16>0);
   assert(withRawSupportReserve.totalSimulatedUtf16<=sim.max);
   assert.deepEqual(await r.attempts(owner),history);assert.equal(wrapped.getItem(stateKey),state);
  }
  console.log(JSON.stringify({gate:runtimeExact?'STAGE3_EXACT_RUNTIME_STORAGE_PREFLIGHT':stage3?'STAGE3_SOURCE_PROJECTION_STORAGE_PREFLIGHT':'EXACT_BATCH02_STORAGE_PREFLIGHT',targetCount,targetActivities,fullSchemaAtTestCeiling:stage3,result:'PASS_SCOPE_ONLY',legacy,retained,legacyTargetFits:legacy252Fits,legacyTarget:legacy252,legacyTargetUnbounded:legacy252Unbounded,retainedTarget:retained252,...(!stage3?{legacy252Fits,legacy252,legacy252Unbounded,retained252,importerRejected252:true}:{}),withRawSupportReserve,withRuntimeDeliveryReserve,attempts:history.length,format,uniqueLessonPayloads,logicalLessonReferences,quotaFailureAtomic:true,importerRejectedOversize:true,realBrowser:'NOT_TESTED',capUnchanged:250,release:false}));
 })().catch(e=>{console.error(e);process.exitCode=1});
 return;
}

const baseline=require('../content/curriculum-1.24.0-candidate.json');
assert.equal(MAX_CURRICULUM_LESSONS,250,'Ceiling must remain explicitly bounded at 250');
assert.equal(baseline.schema_version,'1.24.0');
assert.deepEqual([baseline.lessons.length,baseline.lessons.flatMap(l=>l.activities).length],[142,1085]);
assert.deepEqual(validateSeed(baseline),[],'Current released source must remain valid');
const originalIds=new Set(baseline.lessons.map(l=>l.id));
const prototype=baseline.lessons.find(l=>l.id==='REA-A1-07');
assert(prototype?.activities.length>=5);
const make=(number)=>{
 assert(number>=142&&number<=251);
 const next=structuredClone(baseline);
 next.schema_version='1.25.0';
 next.status='SYNTHETIC_CAPACITY_QA_ONLY_NOT_FOR_RELEASE';
 for(let i=0;i<number-142;i++){
  const id='REA-A1-'+String(i+100);
  assert(!originalIds.has(id));
  const l=structuredClone(prototype);
  l.id=id;l.title='Synthetic capacity fixture '+id;
  for(let j=0;j<l.activities.length;j++)l.activities[j].id=id+'-Q'+(j+1);
  next.lessons.push(l);next.course.sequence.push(id);
 }
 assert.equal(new Set(next.lessons.map(l=>l.id)).size,number);
 return next;
};
const bytes=s=>[...s.map].reduce((sum,[k,v])=>sum+2*(k.length+v.length),0);
class Storage{
 constructor(){this.map=new Map();this.max=Infinity;this.writes=[]}
 get length(){return this.map.size}
 key(i){return [...this.map.keys()][i]??null}
 getItem(k){return this.map.get(k)??null}
 setItem(k,v){
  const next=new Map(this.map);next.set(k,String(v));
  if([...next].reduce((total,[a,b])=>total+2*(a.length+b.length),0)>this.max){
   const err=Error('Browser quota exceeded');err.name='QuotaExceededError';throw err;
  }
  this.map=next;this.writes.push(k);
 }
 removeItem(){throw Error('Deleting stored records is forbidden in capacity QA')}
}
(async()=>{
 const accepted={};
 for(const n of [150,151,200,250]){
  const seed=make(n);
  assert.deepEqual(validateSeed(seed),[],n+'-lesson source must satisfy all existing checks');
  assert.deepEqual(validateContent(mapSeed(seed)),[],n+'-lesson bundle must pass content-model validation');
  assert.deepEqual(seed.lessons.slice(0,142),baseline.lessons);
  accepted[n]={lessons:n,activities:seed.lessons.flatMap(l=>l.activities).length};
 }
 const rejected=make(251),invalid=validateSeed(rejected);
 assert(invalid.some(s=>/250 lessons|Course sequence/.test(s)), '251 must fail BEFORE storage');
 const corrupted=make(151);corrupted.lessons[150].activities[0].evidence_weight=2;
 assert(validateSeed(corrupted).length>0,'Invalid evidence weight must still fail');
 const duplicate=make(151);duplicate.lessons[150].id=duplicate.lessons[149].id;
 assert(validateSeed(duplicate).length>0,'Duplicate IDs must still fail');
 const oversized=make(151);oversized.lessons[150].activities=Array.from({length:25},(_,i)=>({...oversized.lessons[150].activities[0],id:oversized.lessons[150].id+'-EX'+i}));
 assert(validateSeed(oversized).length>0,'25 activities per lesson must still fail');
 const secret=make(151);secret.lessons[150].profile={studentId:'FAKE'};
 assert(validateSeed(secret).length>0,'Learner fields must remain forbidden');

 const store=new Storage(),repo=new BrowserLocalAcademicRepository(store);
 const source=(s,at,digest)=>({id:s.package_id,version:s.schema_version,digest,source:s,bundle:mapSeed(s),at});
 const old=source(baseline,1,await sourceDigest(baseline));
 await repo.addPackage(old);
 // 73 synthetic attempts, not the owner's private device or backup.
 for(let i=0;i<73;i++){
  const l=baseline.lessons[i%baseline.lessons.length],q=l.activities[0],id='capacity-synthetic-'+String(i).padStart(3,'0');
  await repo.start('local-family',{
   id,rootId:id,packageId:baseline.package_id,version:'1.24.0',
   lessonId:l.id,status:i<52?'scored':'started',
   answers:{[q.id]:'unchanged-'+i},evidence:[],createdAt:1700000000000+i,
   ...(i<52?{submittedAt:1700000001000+i,results:[{id:q.id,correct:i%2===0,explanation:'Unchanged',tags:[...q.skill_tags]}]}:{})
  });
 }
 const history=await repo.attempts('local-family');
 const stateKey='g-learning:english:v1:owner:local-family:learner:primary:state';
 store.setItem(stateKey,JSON.stringify({writing:'Keep original Writing draft for all releases'}));
 const originalState=store.getItem(stateKey),before=new Map(store.map),beforeSize=bytes(store);
 const candidate=make(250),svc=academicService(repo,new BrowserLocalLearningRepository(store),'local-family');
 const preview=await svc.preview(candidate);
 assert.deepEqual(preview.errors,[]);
 assert.deepEqual(preview.counts,{add:108,update:0,skip:142,conflict:0});
 const next=source(candidate,2,await sourceDigest(candidate));
 store.max=beforeSize+128;store.writes=[];
 await assert.rejects(repo.addPackage(next),/no storage space|quota/i);
 assert.deepEqual([...store.map],[...before],'Quota failed transaction must be completely atomic');
 assert.deepEqual(store.writes,[],'Quota failure must make zero local writes');
 assert.deepEqual(await repo.attempts('local-family'),history);
 assert.equal(store.getItem(stateKey),originalState);
 assert.deepEqual((await repo.packages()).map(p=>p.version),['1.24.0']);
 // A 5 MiB quota is only a portable simulation, NOT actual Safari capacity.
 store.max=5*1024*1024;store.writes=[];
 let simulated5MiB='BLOCKED_BY_QUOTA';
 try{
  await repo.addPackage(next);
  simulated5MiB='FITS_SYNTHETIC_5MIB';
 }catch(e){
  assert.match(String(e),/no storage space|quota/i);
  assert.deepEqual([...store.map],[...before]);
  assert.deepEqual(store.writes,[]);
 }
 const after5MiB=bytes(store);
 if(simulated5MiB==='BLOCKED_BY_QUOTA'){
  store.max=Infinity;
  await repo.addPackage(next);
 }
 assert.deepEqual((await repo.packages()).map(p=>p.version),['1.24.0','1.25.0']);
 assert.deepEqual(await repo.attempts('local-family'),history);
 assert.equal(store.getItem(stateKey),originalState);
 assert.equal((await svc.catalog()).lessons.length,250);
 assert.equal((await svc.lesson('REA-A1-07','1.24.0')).version,'1.24.0');
 const retention=await repo.previewRetention();
 assert.equal(retention.activeVersion,'1.25.0');
 assert(retention.retainedVersions.includes('1.24.0'));
 assert(retention.retainedVersions.includes('1.25.0'));
 console.log(JSON.stringify({
  result:'PASS',gate:'CURRICULUM_250_CAP_NONDESTRUCTIVE_PREFLIGHT',
  releasedBaseline:142,maxLessonBound:MAX_CURRICULUM_LESSONS,accepted,
  rejects251:true,invalidEvidenceRejected:true,invalidLessonActivitiesRejected:true,
  duplicateIdRejected:true,learnerStateRejected:true,
  immutableOldLessons:true,syntheticAttemptCount:73,scoredPreserved:52,draftsPreserved:21,
  simulated5MiB,baselineBytes:beforeSize,after5MiBBytes:after5MiB,
  lowQuotaFailClosed:true,zeroDeletion:true,versionPinnedHistory:true,
  previewOnlyRetention:true,realSafari:'NOT_TESTED',realLearnerData:'NOT_ACCESSED',
  curriculumProductionImport:false,deploy:false
 }));
})().catch(err=>{console.error(err);process.exitCode=1});
