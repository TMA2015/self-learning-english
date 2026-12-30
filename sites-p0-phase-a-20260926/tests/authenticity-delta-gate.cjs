'use strict';
// Exact independent-review delta AND service compatibility: no new scope, no real learner data.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const args=process.argv.slice(2);
assert(args.length===0||(args.length===1&&args[0]==='--source-only'),'Invalid authenticity QA mode');
const {source:activeSource,manifest}=require('../scripts/active-release.cjs').verifyActiveRelease();
const grammarSuccessor=['1.43.0','1.43.1','1.43.2'].includes(manifest.version);
const source=grammarSuccessor?require('../content/curriculum-1.42.1-candidate.json'):activeSource;
if(grammarSuccessor){
 assert.deepEqual(activeSource.lessons.slice(0,source.lessons.length),source.lessons);
 assert.deepEqual(activeSource.course.sequence.filter(id=>source.course.sequence.includes(id)),source.course.sequence);
 assert.deepEqual(activeSource.rubrics,source.rubrics);
 const counts=['1.43.1','1.43.2'].includes(manifest.version)?[291,1881]:[276,1764];assert.deepEqual([manifest.lessons,manifest.activities],counts);
}
const base=require('../content/curriculum-1.42.0-candidate.json'), oldConv=require('../content/speaking-conversation-r1.json');
const deltaPath=require.resolve('../content/review-packets/SLE_1.0_AUTHENTICITY_20261219_R0_delta.json');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(deltaPath)).digest('hex'),'22423bc7da55ec5621b167d62c5530927faed1c1032b39162910b4cedefeccc9');
const delta=require(deltaPath), expected=structuredClone(base),conversations=structuredClone(oldConv);
assert.equal(delta.operations.length,48);const touched=new Set();
for(const o of delta.operations){
 const [kind,id,...parts]=o.path;let p=(kind==='lessons'?expected.lessons:conversations.scenarios).find(x=>x.id===id);
 assert(p);touched.add(id);for(const k of parts.slice(0,-1))p=p[k];const key=parts.at(-1);
 assert.deepEqual(p[key],o.before,JSON.stringify(o.path));p[key]=o.after;
}
assert.equal(touched.size,20);assert.equal(expected.lessons.filter((l,i)=>JSON.stringify(l)!==JSON.stringify(base.lessons[i])).length,19);
expected.schema_version='1.42.1';conversations.version='1.42.1';conversations.academicPackets.push(delta.packet);
assert.deepEqual(source,expected);assert.deepEqual(require('../content/speaking-conversation-1.42.1.json'),conversations);
assert.equal(source.schema_version,'1.42.1');assert.equal(source.lessons.length,265);assert.equal(source.lessons.flatMap(l=>l.activities).length,1678);if(!grammarSuccessor)assert.equal(manifest.version,'1.42.1');
for(const [i,l] of source.lessons.entries()){
 const b=base.lessons[i];assert.equal(l.id,b.id);
 for(const [j,q] of l.activities.entries()){
  const r=b.activities[j];
  for(const k of ['id','type','answer','skill_tags','evidence_weight','rubric_id','review_mode'])assert.deepEqual(q[k],r[k],q.id+' '+k);
  if(q.options)assert.deepEqual(q.options.map(o=>o.id),r.options.map(o=>o.id));
 }
}
const prevBinding=require('../content/interactive-1.42.0.json'),binding=require('../content/interactive-1.42.1.json');
assert.deepEqual(binding.manifest,{...prevBinding.manifest,baseVersion:'1.42.0',baseDigest:prevBinding.packageDigest,version:'1.42.1'});
if(!grammarSuccessor)assert.equal(binding.packageDigest,manifest.canonicalSha256);else assert.equal(binding.packageDigest,crypto.createHash('sha256').update(JSON.stringify(canonical(source))).digest('hex'));
// The production authorization preflight precedes the frozen dependency
// install. Verify the whole reviewed source delta there, then require the
// runtime contract in the unflagged post-install L3/scoped activation gate.
if(args[0]==='--source-only'){
 console.log(JSON.stringify({gate:'AUTHENTICITY_SOURCE_DELTA',result:'PASS',fields:48,lessonsUpdated:19,roleCards:1,runtime:'REQUIRED_AFTER_INSTALL'}));
 process.exit(0);
}
const ts=require('typescript');
require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
const {academicService,sourceDigest}=require('../application/academic-service.ts');
const {mapSeed,validateSeed}=require('../domain/academic.ts');
const {interactiveReleases,verifyInteractiveRecord}=require('../domain/interactive-release.ts');
const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts');
const {resolvePilotLesson,pilotEvidenceDisposition}=require('../domain/interactive-pilot-runtime.ts');
const {stage3SupportFor,stage3TransferForUnit}=require('../domain/curriculum2-stage3-delivery.ts');
const {conversationsFor}=require('../domain/speaking-conversation-pilot.ts');
(async()=>{
 assert.deepEqual(validateSeed(source),[]);
 const prior={id:base.package_id,version:base.schema_version,digest:await sourceDigest(base),source:base,bundle:mapSeed(base),at:1};
 const rows=[prior],attempts=new Map(),owner='synthetic-authenticity';
 const repo={packages:async()=>rows.slice(),addPackage:async p=>rows.push(p),attempts:async()=>Array.from(attempts.values()),start:async(_,a)=>attempts.set(a.id,a),saveDraft:async(_,id,patch)=>attempts.set(id,{...attempts.get(id),...patch})};
 const svc=academicService(repo,{},owner,interactiveReleases);
 const oldView=await svc.lesson('VOC-A1-02',prior.version);
 const draft=await svc.start('VOC-A1-02','old-authenticity-draft-01');
 await svc.draft(draft.id,{'VOC-A1-02-Q4':'C'});
 const oldAttempts=structuredClone(await repo.attempts(owner));
 const preview=await svc.preview(source);
 assert.deepEqual(preview.errors,[]);assert.deepEqual(preview.counts,{add:0,update:19,skip:246,conflict:0});
 const tampered=structuredClone(source);tampered.lessons[0].title+=' tampered';await assert.rejects(()=>svc.preview(tampered));
 await svc.importPackage(source,preview.token,true);
 const current=rows.at(-1);await verifyInteractiveRecord(current,sourceDigest);await verifyInteractiveRecord(prior,sourceDigest);
 assert.deepEqual(await repo.attempts(owner),oldAttempts);assert.deepEqual(await svc.lesson('VOC-A1-02',prior.version),oldView);
 const cat=await svc.catalog(),guide=unitGuideForCatalog(cat.lessons,cat.course.sequence,cat.curriculum1Projection);
 assert.equal(cat.version,'1.42.1');assert.equal(cat.curriculum1Projection,cat.version);assert.equal(guide.mappedLessonCount,265);assert.equal(guide.units.filter(u=>u.available).length,60);
 assert.equal(unitGuideForCatalog(cat.lessons,cat.course.sequence,cat.version,null).mappedLessonCount<265,true);
 // Check all 41 Listening, five Pronunciation and six Speaking lesson views retain previous media and guidance.
 for(const l of source.lessons.filter(l=>['listening','speaking','pronunciation'].includes(l.module))){
  const a=await svc.lesson(l.id,prior.version),b=await svc.lesson(l.id,cat.version);
  for(const k of ['audio','pronunciationAudio'])assert.deepEqual(b[k],a[k],l.id+' '+k);
  for(const k of ['phase1Speaking','phase2Speaking','phase1Pronunciation','phase2Pronunciation','interactivePractice','hasGuidedPractice','stage3PrePlayback'])assert.deepEqual(b.lesson[k],a.lesson[k],l.id+' '+k);
 }
 for(const g of Object.keys(require('../content/curriculum2-stage3-delivery.json').supports))assert.deepEqual(stage3SupportFor(g,cat.version),stage3SupportFor(g,prior.version));
 for(const t of Object.values(require('../content/curriculum2-stage3-delivery.json').transfers))assert.deepEqual(stage3TransferForUnit(t.unit,cat.version),stage3TransferForUnit(t.unit,prior.version));
 // Prior interaction exposure remains repeat practice, never fresh proficiency.
 const l=source.lessons.find(l=>l.id==='LIS-A1-07'),pilot=await resolvePilotLesson(interactiveReleases,current,l.id,sourceDigest);
 assert(pilot.priorVersions.includes(prior.version));assert(pilot.priorVersions.includes('1.41.0'));
 assert.equal(pilotEvidenceDisposition(pilot,{id:'retake-auth',version:cat.version,lessonId:l.id,packageId:current.id},l.activities[0],[{id:'previous-auth',version:prior.version,lessonId:l.id,packageId:current.id,status:'scored',results:[{id:l.activities[0].id}]}]),'repeat-practice');
 const conv=conversationsFor('SPE-A1-01',cat.version);assert.equal(conv.length,4);assert(conv.find(s=>s.id.endsWith('COWORKER')).roles[0].card.includes('ask one simple question'));
 assert.equal(conversationsFor('SPE-A1-01','1.99.0').length,0);
 // Rehearse automatic installation and the quota fallback using the actual
 // native-storage codec and browser repositories with an isolated fake origin.
 const {englishNativeBrowserStore}=require('../infrastructure/browser/lossless-browser-storage.ts');
 const {BrowserLocalAcademicRepository,BrowserLocalLearningRepository}=require('../infrastructure/storage/browser-local-repositories.ts');
 const runtime=require('../infrastructure/browser/local-runtime.ts');
 class SyntheticStorage {
  constructor(limit=5*1024*1024){this.map=new Map();this.limit=limit}
  get length(){return this.map.size}
  key(i){return [...this.map.keys()][i]??null}
  getItem(k){return this.map.get(k)??null}
  setItem(k,v){const next=new Map(this.map);next.set(k,String(v));if([...next].reduce((n,[key,value])=>n+2*(key.length+value.length),0)>this.limit){const e=Error('quota');e.name='QuotaExceededError';throw e}this.map=next}
  removeItem(){throw Error('No automatic deletion permitted')}
 }
 global.Storage=SyntheticStorage;
 const native=new SyntheticStorage(),store=englishNativeBrowserStore(native),browserRepo=new BrowserLocalAcademicRepository(store);
 await browserRepo.addPackage(prior);
 const browserSvc=academicService(browserRepo,new BrowserLocalLearningRepository(store),runtime.LOCAL_OWNER_ID,interactiveReleases);
 await browserSvc.start('VOC-A1-02','native-old-authenticity-draft');
 await browserSvc.draft('native-old-authenticity-draft',{'VOC-A1-02-Q4':'C'});
 const beforeNative=new Map(native.map),beforeAttempts=await browserRepo.attempts(runtime.LOCAL_OWNER_ID);
 const tight=new SyntheticStorage([...beforeNative].reduce((n,[k,v])=>n+2*(k.length+v.length),0)+1024);
 tight.map=new Map(beforeNative);global.window={localStorage:tight};
 const paused=await runtime.localAcademicRuntime();
 assert.match(paused.warning??'',/could not be saved/i);assert.equal((await paused.service.catalog()).version,'1.42.0');
 assert.deepEqual(tight.map,beforeNative);assert.deepEqual(await paused.academic.attempts(runtime.LOCAL_OWNER_ID),beforeAttempts);
 global.window={localStorage:native};
 let upgraded=await runtime.localAcademicRuntime(),explicitRetention=false;
 // The same 5 MiB native-shaped gate remains mandatory. If a cumulative
 // package cannot fit two full versions, a warning is NOT a successful install.
 // Exercise the approved backup-bound Retention V3 route before claiming fit.
 if(grammarSuccessor&&upgraded.warning){
  assert.match(upgraded.warning,/could not be saved/i);assert.equal((await upgraded.service.catalog()).version,'1.42.0');assert.deepEqual(native.map,beforeNative);
  const recovery=require('../infrastructure/browser/local-recovery.ts');
  const plan=await recovery.previewLocalRetentionV3();assert(plan.upgradeNeeded&&plan.canApply);assert.deepEqual(native.map,beforeNative);
  const backup=await recovery.exportLocalRecoveryV2();await recovery.verifyLocalRecoveryV2(backup.text);
  await assert.rejects(()=>recovery.applyLocalRetentionV3(plan.token,backup.text,false),/confirmation/i);assert.deepEqual(native.map,beforeNative);
  await recovery.applyLocalRetentionV3(plan.token,backup.text,true);explicitRetention=true;
  upgraded=await runtime.localAcademicRuntime();
 }
 assert.equal(upgraded.warning,undefined);assert.equal((await upgraded.service.catalog()).version,manifest.version);
 assert.deepEqual(await upgraded.academic.attempts(runtime.LOCAL_OWNER_ID),beforeAttempts);
 const oldSource=(await upgraded.academic.packages()).find(x=>x.version==='1.42.0');
 if(explicitRetention){assert(oldSource.archive);assert.deepEqual(oldSource.source.lessons,[base.lessons.find(l=>l.id==='VOC-A1-02')]);assert.deepEqual(oldSource.source.rubrics,base.rubrics);}
 else assert.deepEqual(oldSource.source,base);
 for(const [k,v] of beforeNative)if(!k.endsWith(':academic:packages'))assert.equal(native.getItem(k),v);
 const installed=new Map(native.map);await runtime.localAcademicRuntime();assert.deepEqual(native.map,installed);
 console.log(JSON.stringify({gate:'AUTHENTICITY_DELTA',result:'PASS',fields:48,lessonsUpdated:19,roleCards:1,preview:preview.counts,unitCount:60,previousDraft:'preserved',mediaAndGuidance:'unchanged',automaticUpgrade:explicitRetention?'PAUSED_SAFELY':'PASS',confirmedRetentionUpgrade:explicitRetention?'PASS':'NOT_NEEDED',quotaFallback:'PASS',reload:'idempotent'}));
})().catch(e=>{console.error(e);process.exitCode=1});
