'use strict';
// Focused real candidate regression; production codec + constrained synthetic
// localStorage. No student data, no destructive conversion or reset.
const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
const {academicService,sourceDigest}=require('../application/academic-service.ts');
const {mapSeed}=require('../domain/academic.ts');
const {interactiveReleases}=require('../domain/interactive-release.ts');
const {BrowserLocalAcademicRepository,BrowserLocalLearningRepository}=require('../infrastructure/storage/browser-local-repositories.ts');
const {englishNativeBrowserStore}=require('../infrastructure/browser/lossless-browser-storage.ts');
const {decodePackageDocument}=require('../domain/storage-retention.ts');
const recovery=require('../infrastructure/browser/local-recovery.ts'),runtime=require('../infrastructure/browser/local-runtime.ts');
const {emptyStudyNotebook,saveReviewedReference,markReview,upsertStudyNote}=require('../domain/study-notebook.ts');
const {STUDY_NOTEBOOK_KEY}=require('../infrastructure/browser/study-notebook-storage.ts');
const base=require('../content/curriculum-1.42.1-candidate.json'),current=require('../content/active-curriculum.json');
const pkgKey='g-learning:english:v1:academic:packages',quota=5*1024*1024,owner=runtime.LOCAL_OWNER_ID;
class NativeStorage{
 constructor(limit=quota){this.map=new Map();this.limit=limit;this.writes=[];this.removed=[];this.attempted=0}
 get length(){return this.map.size}key(i){return [...this.map.keys()][i]??null}getItem(k){return this.map.get(k)??null}
 used(){return [...this.map].reduce((n,[k,v])=>n+2*(k.length+v.length),0)}
 setItem(k,v){const next=new Map(this.map);next.set(k,String(v));this.attempted=[...next].reduce((n,[key,val])=>n+2*(key.length+val.length),0);if(this.attempted>this.limit){const e=Error('quota');e.name='QuotaExceededError';throw e}this.map=next;this.writes.push(k)}
 removeItem(k){this.removed.push(k);this.map.delete(k)}
}
const responses=l=>Object.fromEntries(l.activities.map(q=>[q.id,q.answer.correct_option_id??q.answer.accepted_answers[0]]));
const notebook=()=>{const ids=new Set(['REF-GRA-01']),stamp='2026-12-30T10:00:00.000Z';return upsertStudyNote(markReview(saveReviewedReference(emptyStudyNotebook(),'REF-GRA-01',ids),'REF-GRA-01','again',stamp),{id:'synthetic-note-01',referenceId:'REF-GRA-01',text:'Synthetic note — không phải dữ liệu học sinh.'},stamp,ids)};
async function fixture(){
 const native=new NativeStorage();global.Storage=NativeStorage;global.window={localStorage:native};
 const store=englishNativeBrowserStore(native),repo=new BrowserLocalAcademicRepository(store),learning=new BrowserLocalLearningRepository(store);
 await repo.addPackage({id:base.package_id,version:base.schema_version,digest:await sourceDigest(base),source:base,bundle:mapSeed(base),at:1});
 const svc=academicService(repo,learning,owner,interactiveReleases),other=academicService(repo,learning,'synthetic-second-owner',interactiveReleases);
 const lesson=base.lessons.find(l=>l.id==='VOC-A1-05');await svc.start(lesson.id,'retention-old-scored');await svc.draft('retention-old-scored',responses(lesson));const scored=await svc.submit('retention-old-scored');assert(scored.results.every(q=>q.correct));
 const scope={ownerId:owner,learnerId:'primary'};await learning.appendEvidence(scope,scored.evidence);const learner=require('../application/learning-service.ts').learningService(learning,scope);await learner.saveState(await learner.rebuild({}));
 await svc.start('GRA-A1-10','retention-old-draft');await svc.draft('retention-old-draft',{'GRA-A1-10-Q1':'B'});
 await other.start('GRA-A1-05','retention-second-owner');await other.draft('retention-second-owner',{'GRA-A1-05-Q1':'A'});
 native.setItem(STUDY_NOTEBOOK_KEY,JSON.stringify(notebook()));
 native.setItem('other-origin-like-app','untouched');
 const oldView=await svc.lesson(lesson.id,base.schema_version),oldDraft=await svc.lesson('GRA-A1-10',base.schema_version);
 return {native,store,repo,learning,svc,other,oldView,oldDraft,scored};
}
(async()=>{
 const f=await fixture(),{native,store,repo,learning,svc,other,oldView,oldDraft,scored}=f;
 const before=new Map(native.map);if(process.env.SLE_RETENTION_FIXTURE_PATH)fs.writeFileSync(process.env.SLE_RETENTION_FIXTURE_PATH,JSON.stringify(Object.fromEntries(before)));const oldAttempts=await repo.attempts(owner),secondAttempts=await repo.attempts('synthetic-second-owner');
 const beforeState=await learning.readState({ownerId:owner,learnerId:'primary'}),beforeEvidence=await learning.readEvidence({ownerId:owner,learnerId:'primary'});
 assert.equal((await repo.packages()).length,1);assert(beforeState&&beforeEvidence.length>0);
 const paused=await runtime.localAcademicRuntime();
 assert.match(paused.warning,/could not be saved/i);assert.equal((await paused.service.catalog()).version,base.schema_version);assert.deepEqual(native.map,before);const tooLarge=native.attempted;assert(tooLarge>quota);
 const plan=await recovery.previewLocalRetentionV3();assert(plan.upgradeNeeded&&plan.canApply);assert.equal(plan.currentVersion,base.schema_version);assert.equal(plan.targetVersion,current.schema_version);assert.equal(plan.protectedLessonCount,3);assert.equal(plan.attempts,3);assert.equal(plan.omittedHistoricalLessons,base.lessons.length-3);assert.deepEqual(native.map,before);
 assert(plan.afterBytes>plan.beforeBytes,'sole old package has no immediate savings; combined upgrade should be enabled anyway');
 const backup=await recovery.exportLocalRecoveryV2();const verified=await recovery.verifyLocalRecoveryV2(backup.text);assert.equal(verified.attempts,3);assert.deepEqual(verified.notebook,{cards:1,notes:1});assert.equal(verified.versions,1);
 const backupDoc=JSON.parse(backup.text);assert.deepEqual(decodePackageDocument(JSON.parse(backupDoc.entries.find(e=>e.key===pkgKey).value)).records[0].source,base,'external backup retains full old package');
 await assert.rejects(()=>recovery.applyLocalRetentionV3(plan.token,backup.text,false),/confirmation/i);assert.deepEqual(native.map,before);
 await assert.rejects(()=>recovery.applyLocalRetentionV3(plan.token,'{"bad":true}',true),/Unsupported|invalid/i);assert.deepEqual(native.map,before);
 const corrupt=JSON.parse(backup.text);corrupt.sha256='0'.repeat(64);await assert.rejects(()=>recovery.applyLocalRetentionV3(plan.token,JSON.stringify(corrupt),true),/checksum/i);assert.deepEqual(native.map,before);
 // Another tab changes a protected Notebook value. Stale preview/verified
 // file both fail closed; use the new preview and new backup after the change.
 const changed={...notebook(),revision:notebook().revision+1};native.setItem(STUDY_NOTEBOOK_KEY,JSON.stringify(changed));const changedMap=new Map(native.map);
 await assert.rejects(()=>recovery.applyLocalRetentionV3(plan.token,backup.text,true),/stale|changed/i);assert.deepEqual(native.map,changedMap);
 const fresh=await recovery.previewLocalRetentionV3();await assert.rejects(()=>recovery.applyLocalRetentionV3(fresh.token,backup.text,true),/backup does not match|changed/i);assert.deepEqual(native.map,changedMap);
 const finalBackup=await recovery.exportLocalRecoveryV2();await recovery.verifyLocalRecoveryV2(finalBackup.text);
 // Severe quota: even the retained document cannot fit. One failed atomic
 // write leaves old encoded bytes, all owner attempts, scores and Notebook.
 native.limit=native.used()+512;await assert.rejects(()=>recovery.applyLocalRetentionV3(fresh.token,finalBackup.text,true),/too full/i);assert.deepEqual(native.map,changedMap);assert.equal(native.removed.length,0);
 native.limit=quota;native.writes=[];const installed=await recovery.applyLocalRetentionV3(fresh.token,finalBackup.text,true);
 assert.equal(installed.version,current.schema_version);assert(installed.upgraded);assert.deepEqual(native.writes,[pkgKey]);assert.equal(native.removed.length,0);
 assert.equal(native.used(),fresh.afterBytes+2*('other-origin-like-app'.length+'untouched'.length));
 for(const [k,v] of changedMap)if(k!==pkgKey)assert.equal(native.getItem(k),v,k);
 const doc=JSON.parse(store.getItem(pkgKey));assert.equal(doc.schema,3);assert(doc.retention);const registered=decodePackageDocument(doc).records;assert.equal(registered.length,2);
 assert.deepEqual(registered.find(p=>p.version===current.schema_version).source,current);
 const archived=registered.find(p=>p.version===base.schema_version);assert(archived.archive);assert.deepEqual(archived.source.lessons,base.lessons.filter(l=>['VOC-A1-05','GRA-A1-10','GRA-A1-05'].includes(l.id)));assert.deepEqual(archived.source.rubrics,base.rubrics);
 const newRuntime=await runtime.localAcademicRuntime();assert(!newRuntime.warning);assert.equal((await newRuntime.service.catalog()).version,current.schema_version);
 assert.deepEqual(await newRuntime.academic.attempts(owner),oldAttempts);assert.deepEqual(await newRuntime.academic.attempts('synthetic-second-owner'),secondAttempts);assert.deepEqual(await newRuntime.service.lesson('VOC-A1-05',base.schema_version),oldView);assert.deepEqual(await newRuntime.service.lesson('GRA-A1-10',base.schema_version),oldDraft);
 assert.deepEqual(await learning.readState({ownerId:owner,learnerId:'primary'}),beforeState);assert.deepEqual(await learning.readEvidence({ownerId:owner,learnerId:'primary'}),beforeEvidence);
 const noOp=await recovery.previewLocalRetentionV3();assert(!noOp.canApply&&!noOp.upgradeNeeded);const stable=new Map(native.map);await runtime.localAcademicRuntime();assert.deepEqual(native.map,stable);
 // New score and resumable work use the current exact source without rewriting old history.
 const newLesson=current.lessons.find(l=>l.id==='GRA-B2-05');await newRuntime.service.start(newLesson.id,'retention-new-score');await newRuntime.service.draft('retention-new-score',responses(newLesson));assert((await newRuntime.service.submit('retention-new-score')).results.every(x=>x.correct));
 assert.deepEqual((await newRuntime.academic.attempts(owner)).filter(a=>a.version===base.schema_version),oldAttempts);
 const exported=await recovery.exportLocalRecoveryV2();const restoredFile=await recovery.verifyLocalRecoveryV2(exported.text);assert.equal(restoredFile.attempts,4);assert.equal(restoredFile.versions,2);assert(native.used()<quota);
 const fullBeforeRestore=JSON.parse(exported.text);assert(!exported.text.includes('~sle-lzw1~'));
 const empty=new NativeStorage();global.window={localStorage:empty};const restore=await recovery.previewLocalRecoveryV2(exported.text);assert(restore.valid);await recovery.restoreLocalRecoveryV2(exported.text,restore.token,true);
 const reopened=await runtime.localAcademicRuntime();assert.equal((await reopened.service.catalog()).version,current.schema_version);assert.deepEqual(await reopened.service.lesson('VOC-A1-05',base.schema_version),oldView);assert.deepEqual(await reopened.academic.attempts(owner),await newRuntime.academic.attempts(owner));assert.deepEqual(await reopened.academic.attempts('synthetic-second-owner'),secondAttempts);assert.equal(empty.getItem(STUDY_NOTEBOOK_KEY),JSON.stringify(changed));assert.equal(empty.getItem(recovery.RECOVERY_MARKER),null);assert(empty.used()<quota);
 assert(!(await recovery.previewLocalRecoveryV2(exported.text)).valid,'occupied profile rejects overwrite');
 // Fresh install, no retention conversion proposed or attempted.
 const clean=new NativeStorage();global.window={localStorage:clean};const boot=await runtime.localAcademicRuntime();assert.equal((await boot.service.catalog()).version,current.schema_version);assert(!(await recovery.previewLocalRetentionV3()).canApply);
 console.log(JSON.stringify({result:'PASS',gate:'RETENTION_V3_EXPLICIT_UPDATE',version:current.schema_version,legacyVersion:base.schema_version,quota,unretainedAttemptBytes:tooLarge,retainedBytes:fresh.afterBytes,restoredBytes:empty.used(),oldAttempts:3,newScored:1,protectedLessons:3,oneAtomicKey:true,invalidBackupRejected:true,declineNoWrites:true,staleBackupAndPreviewRejected:true,severeQuotaAtomic:true,masteryNotebookByteExact:true,restoreAndOldReview:true,freshInstall:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
