'use strict';
// Exact independent-review delta AND service compatibility: no new scope, no real learner data.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const args=process.argv.slice(2);
assert(args.length===0||(args.length===1&&args[0]==='--source-only'),'Invalid authenticity QA mode');
const {source:activeSource,manifest}=require('../scripts/active-release.cjs').verifyActiveRelease();

// R2 exact guarded delta on the new immutable 1.43.3 package. Retain all
// earlier release checks against their original snapshots.
const cd=manifest.version==='1.43.4';
const r2=manifest.version==='1.43.3'||cd;
const r2Source=cd?require('../content/curriculum-1.43.3-candidate.json'):activeSource;
if(r2){
 const dPath=require.resolve('../content/review-packets/SLE-AUTHENTICITY-R2-guarded-delta.json');
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(dPath)).digest('hex'),'1cf28a4f5e11225ae712c94868aee308ae7521d98b54ebb043cf9d5078e8cd52');
 const d=require(dPath),hash=v=>crypto.createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
 const originals={
  "active-curriculum.json": "089f46cd76772fdae9699ff6175f297a4c7c625e4204f8b4bb5f65d985613f57",
  "speaking-practice-r31.json": "e3bfb591f6001722039bb483f541c2531ddc98fcfb5997dcd2c50ca7db63e75f",
  "speaking-r31-formative-20261227.json": "abcbb571009c2bce37f939d7ce18fb24fdba546b918b5fce872eb5b04acd09f9",
  "grammar-knowledge-v23-final.json": "0bcc54e7c2f6047895db072725e4feeeb3594876fd5aa32f718ca8701d7e8477",
  "vocabulary-knowledge-v23.json": "a9bad1930ff7ec4196282f39ebec4bcd43c7516ad573925382719ae74735b134",
  "reference-library-b04.json": "d1b80434dbc1da29f2c760137beee16a2dd07763511118e4dec948657768c798",
  "reference-library-v2-wave1-reviewed.json": "a70ceb61972324cdad5362159fff9a678ae5bbd81996218e2c27c5df0d70390a",
  "reference-library-v2-irregular-candidate.json": "38a2468f3606778214d63e3c504c560f0829824c260b1a15f5fe5a3d531da257",
  "reference-library-v2-grammar-writing-reviewed.json": "b645fc35b088e6a6a2af8e7f1c9151884c2587a76f2331b1f7a707f4c09aa0bc",
  "reference-library-v3-cross-skill-reviewed.json": "fea5ef793ff24ea868847dbba294c973b9c55dc5f8a48368004fd6b426693ff5"
};
 assert.equal(d.rows.length,105);assert.equal(new Set(d.rows.map(r=>r.file+JSON.stringify(r.path))).size,105);
 for(const [b,n] of Object.entries({B01:31,B02:13,B03:61}))assert.equal(d.rows.filter(r=>r.batch===b).length,n);
 for(const file of Object.keys(originals)){
  const historyFile=cd&&['speaking-r31-formative-20261227.json','vocabulary-knowledge-v23.json'].includes(file)?file.replace('.json','-1.43.3.json'):file;
  const now=structuredClone(file==='active-curriculum.json'?r2Source:require('../content/'+historyFile));
  if(file==='active-curriculum.json')now.schema_version='1.43.2';
  for(const r of d.rows.filter(r=>r.file===file)){
   let x=now;for(const k of r.path.slice(0,-1))x=x[k];const k=r.path.at(-1);
   if(r.mode==='substring'){assert.equal(x[k].split(r.after).length,2,file+JSON.stringify(r.path));x[k]=x[k].replace(r.after,r.before);}
   else{assert.deepEqual(x[k],r.after,file+JSON.stringify(r.path));x[k]=r.before;}
  }
  assert.equal(hash(now),originals[file],file+' only approved edits');
 }
 const old=require('../content/curriculum-1.43.2-candidate.json'),prev=require('../content/interactive-1.43.2.json'),next=require('../content/interactive-1.43.3.json');
 assert.equal(hash(old),prev.packageDigest);assert.equal(hash(r2Source),next.packageDigest);if(!cd)assert.equal(manifest.canonicalSha256,next.packageDigest);
 assert.deepEqual(next.manifest,{...prev.manifest,baseVersion:old.schema_version,baseDigest:prev.packageDigest,version:'1.43.3'});
 assert.equal(hash(next.manifest),next.manifestDigest);
 assert.deepEqual(next.lessonDigests,Object.fromEntries(r2Source.lessons.map(l=>[l.id,hash(l)])));
 assert.deepEqual(r2Source.lessons.map(l=>l.activities),old.lessons.map(l=>l.activities));
 assert.deepEqual(r2Source.course,old.course);assert.deepEqual(r2Source.rubrics,old.rubrics);
 for(const f of ['grammar-knowledge-v23-final','speaking-practice-r31','speaking-r31-formative-20261227','vocabulary-knowledge-v23']){
  const bytes=fs.readFileSync(require.resolve('../content/'+f+'-1.43.2.json'));
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),d.blobs[f+'.json']);
 }
 for(const f of ['reference-library-v2-wave1-reviewed','reference-library-v2-irregular-candidate','reference-library-v2-grammar-writing-reviewed','reference-library-v3-cross-skill-reviewed']){
  const bytes=fs.readFileSync(require.resolve('../content/review-packets/'+f+'-1.43.2.json'));
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),d.blobs[f+'.json']);
 }
 const grammar=require('../content/grammar-knowledge-v23-final.json');
 for(const [id,n] of Object.entries(grammar.lessons))assert.equal(n.baselineExplanation,r2Source.lessons.find(l=>l.id===id).explanation.en,id);
 console.log(JSON.stringify({gate:'AUTHENTICITY_R2_SOURCE_DELTA',result:'PASS',fields:105,sources:10,lessons:291,activities:1881,grammarMirrors:Object.keys(grammar.lessons).length}));
}
if(cd){
 const crypto=require('node:crypto'),hash=v=>crypto.createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
 const p=require.resolve('../content/review-packets/SLE-CD-PILOTS-R0-approved-deltas.json');
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),'183befc0196feed9e7559a972b943f5aebb4a0cab3420e89485844f00b55b7ae');
 const d=require(p),prev=require('../content/interactive-1.43.3.json'),next=require('../content/interactive-1.43.4.json');
 const expected=structuredClone(r2Source),i=expected.lessons.findIndex(l=>l.id===d.rea.lesson);
 assert.deepEqual(expected.lessons[i],d.rea.before);expected.lessons[i]=d.rea.after;expected.schema_version='1.43.4';assert.deepEqual(activeSource,expected);
 assert.equal(hash(activeSource),next.packageDigest);assert.equal(manifest.canonicalSha256,next.packageDigest);assert.equal(hash(next.manifest),next.manifestDigest);
 assert.deepEqual(next.manifest,{...prev.manifest,baseVersion:'1.43.3',baseDigest:prev.packageDigest,version:'1.43.4'});
 assert.deepEqual(next.lessonDigests,Object.fromEntries(activeSource.lessons.map(l=>[l.id,hash(l)])));assert.deepEqual(Object.keys(next.lessonDigests).filter(id=>next.lessonDigests[id]!==prev.lessonDigests[id]),['REA-B1-05']);
 const v=structuredClone(require('../content/vocabulary-knowledge-v23-1.43.3.json'));assert.deepEqual(v.lessons[d.voc.lesson].transfer,d.voc.before);v.lessons[d.voc.lesson].transfer=d.voc.after;assert.deepEqual(v,require('../content/vocabulary-knowledge-v23.json'));
 const sp=structuredClone(require('../content/speaking-r31-formative-20261227-1.43.3.json')),entry=sp.anchors.find(x=>x.lessonId===d.spe.lesson);entry.scenarios.push(d.spe.scenario);Object.assign(entry.rolesByScenario,d.spe.rolesByScenario);assert.deepEqual(sp,require('../content/speaking-r31-formative-20261227.json'));
 for(const [f,blob] of [['vocabulary-knowledge-v23-1.43.3.json','13459ed607083303c94259bd79ef2954141566e1'],['speaking-r31-formative-20261227-1.43.3.json','b960a2c3a46d5938cf04409ed10ffd7e71c4e55f']]){const b=fs.readFileSync(require.resolve('../content/'+f));assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),blob);}
 for(const [j,q] of d.rea.after.activities.entries()){const old=d.rea.before.activities[j];for(const k of ['id','type','evidence_weight','skill_tags'])assert.deepEqual(q[k],old[k]);assert.deepEqual(q.options.map(o=>o.id),old.options.map(o=>o.id));}
 console.log(JSON.stringify({gate:'CONTEXT_DIVERSITY_EXACT_DELTA',result:'PASS',pilots:3,changes:4,authenticity105Preserved:true}));
}
const sourceForHistory=r2?require('../content/curriculum-1.43.2-candidate.json'):activeSource;
const grammarSuccessor=['1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(manifest.version);
const source=grammarSuccessor?require('../content/curriculum-1.42.1-candidate.json'):activeSource;
if(grammarSuccessor){
 assert.deepEqual(sourceForHistory.lessons.slice(0,source.lessons.length),source.lessons);
 assert.deepEqual(activeSource.course.sequence.filter(id=>source.course.sequence.includes(id)),source.course.sequence);
 assert.deepEqual(activeSource.rubrics,source.rubrics);
 const counts=['1.43.1','1.43.2','1.43.3','1.43.4'].includes(manifest.version)?[291,1881]:[276,1764];assert.deepEqual([manifest.lessons,manifest.activities],counts);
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
 if(r2){
  // The immediate prior package and new candidate import must be exact.
  const previous=require('../content/curriculum-1.43.2-candidate.json');
  const n2=new SyntheticStorage(20*1024*1024),s2=englishNativeBrowserStore(n2),r=new BrowserLocalAcademicRepository(s2),lr=new BrowserLocalLearningRepository(s2),o2='synthetic-r2';
  const api=academicService(r,lr,o2,interactiveReleases);
  let pr=await api.preview(previous);await api.importPackage(previous,pr.token,true);
  const oldLesson=previous.lessons.find(l=>l.id==='GRA-A2-25'),answer=Object.fromEntries(oldLesson.activities.map(q=>[q.id,q.answer.correct_option_id??q.answer.accepted_answers[0]]));
  const oldView=await api.lesson(oldLesson.id,previous.schema_version);
  const old=await api.start(oldLesson.id,'r2-old-result');await api.draft(old.id,answer);const submitted=await api.submit(old.id);assert(submitted.results.every(x=>x.correct));
  const draft2=await api.start(oldLesson.id,'r2-old-draft');await api.draft(draft2.id,answer);
  const saved=structuredClone(await r.attempts(o2));
  pr=await api.preview(r2Source);assert.deepEqual(pr.errors,[]);assert.deepEqual(pr.counts,{add:0,update:15,skip:276,conflict:0});await api.importPackage(r2Source,pr.token,true);
  assert.deepEqual(await r.attempts(o2),saved);assert.deepEqual(await api.lesson(oldLesson.id,previous.schema_version),oldView);
  const currentView=await api.lesson(oldLesson.id,'1.43.3');assert.equal(currentView.lesson.explanation.en,r2Source.lessons.find(l=>l.id===oldLesson.id).explanation.en);
  const newly=await api.start(oldLesson.id,'r2-current-result');await api.draft(newly.id,answer);const result=await api.submit(newly.id);assert.equal(result.version,'1.43.3');assert.deepEqual(result.results,submitted.results);
  assert.deepEqual((await r.attempts(o2)).filter(a=>a.version===previous.schema_version),saved);
  console.log(JSON.stringify({gate:'AUTHENTICITY_R2_IMPORT_HISTORY',result:'PASS',preview:pr.counts,oldVersion:previous.schema_version,newVersion:'1.43.3',oldResultAndDraft:true,newScoreExact:true}));
 }
 if(cd){
  const n3=new SyntheticStorage(20*1024*1024),st=englishNativeBrowserStore(n3),r=new BrowserLocalAcademicRepository(st),lr=new BrowserLocalLearningRepository(st),o='synthetic-context-diversity',api=academicService(r,lr,o,interactiveReleases),lid='REA-B1-05';
  const previous=r2Source;let pr=await api.preview(previous);await api.importPackage(previous,pr.token,true);
  const answer=Object.fromEntries(previous.lessons.find(l=>l.id===lid).activities.map(q=>[q.id,'A']));
  const oldView=await api.lesson(lid,'1.43.3'),a=await api.start(lid,'cd-old-result-001');await api.draft(a.id,answer);const result=await api.submit(a.id);assert.equal(result.results.filter(x=>x.correct).length,8);
  const draft=await api.start(lid,'cd-old-draft-001');await api.draft(draft.id,answer);const saved=structuredClone(await r.attempts(o));
  pr=await api.preview(activeSource);assert.deepEqual(pr.errors,[]);assert.deepEqual(pr.counts,{add:0,update:1,skip:290,conflict:0});await api.importPackage(activeSource,pr.token,true);
  assert.deepEqual(await r.attempts(o),saved);assert.deepEqual(await api.lesson(lid,'1.43.3'),oldView);
  const view=await api.lesson(lid,'1.43.4');assert.notEqual(view.lesson.title,oldView.lesson.title);assert.notEqual(view.lesson.reading_asset.body,oldView.lesson.reading_asset.body);assert(view.lesson.activities.every(q=>!q.answer&&!q.feedback));
  const retake=await api.start(lid,'cd-old-retake-001',a.id);await api.draft(retake.id,answer);const oldRetake=await api.submit(retake.id);assert.equal(oldRetake.version,'1.43.3');assert.equal(oldRetake.results.filter(x=>x.correct).length,8);
  const fresh=await api.start(lid,'cd-fresh-all-a-001');await api.draft(fresh.id,answer);assert.equal((await api.submit(fresh.id)).results.filter(x=>x.correct).length,2);
  const correct=Object.fromEntries(activeSource.lessons.find(l=>l.id===lid).activities.map(q=>[q.id,q.answer.correct_option_id]));
  const newAttempt=await api.start(lid,'cd-correct-new-001');await api.draft(newAttempt.id,correct);const newly=await api.submit(newAttempt.id);assert.equal(newly.version,'1.43.4');assert.equal(newly.results.filter(x=>x.correct).length,8);
  assert.deepEqual((await r.attempts(o)).filter(x=>saved.some(y=>x.id===y.id)),saved);
  console.log(JSON.stringify({gate:'CONTEXT_DIVERSITY_READING_HISTORY',result:'PASS',preview:pr.counts,oldAllA:8,newAllA:2,newKey:8,oldRetake:8,oldDraftPreserved:true}));
 }
 console.log(JSON.stringify({gate:'AUTHENTICITY_DELTA',result:'PASS',fields:48,lessonsUpdated:19,roleCards:1,preview:preview.counts,unitCount:60,previousDraft:'preserved',mediaAndGuidance:'unchanged',automaticUpgrade:explicitRetention?'PAUSED_SAFELY':'PASS',confirmedRetentionUpgrade:explicitRetention?'PASS':'NOT_NEEDED',quotaFallback:'PASS',reload:'idempotent'}));
})().catch(e=>{console.error(e);process.exitCode=1});
