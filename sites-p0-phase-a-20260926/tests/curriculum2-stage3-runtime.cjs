'use strict';
// Candidate integration only, not browser playback or release QA.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
execFileSync(process.execPath,['scripts/compose-stage3-runtime.cjs'],{cwd:root,stdio:'inherit'});
require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
const {academicService,sourceDigest}=require('../application/academic-service.ts');
const {mapSeed,validateSeed,MAX_CURRICULUM_LESSONS}=require('../domain/academic.ts');
const {validateContent}=require('../domain/content-model.ts');
const {interactiveReleases,requireBinding,verifyInteractiveRecord}=require('../domain/interactive-release.ts');
const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts');
const {todayLearningPath}=require('../domain/today-learning-path.ts');
const {resolvePilotLesson,pilotEvidenceDisposition}=require('../domain/interactive-pilot-runtime.ts');
const {resolveListeningAudio}=require('../domain/foundation-audio.ts');
const old=require('../content/curriculum-1.41.0-candidate.json'),source=require('../.sites-runtime/curriculum2-stage3/runtime-candidate.json');
const stage=require('../content/curriculum2-stage3-runtime.json'),bind=require('../content/interactive-1.42.0.json'),previous=require('../content/interactive-1.41.0.json');
const pkg=(s,d)=>({id:s.package_id,version:s.schema_version,digest:d,source:s,bundle:mapSeed(s),at:1});
(async()=>{
 assert.equal(MAX_CURRICULUM_LESSONS,250);
 assert(validateSeed(source).some(e=>e.includes('250 lessons')),'must still refuse production import');
 const before=pkg(old,previous.packageDigest),candidate=pkg(source,bind.packageDigest);
 assert.equal(candidate.bundle.lessons.length,265);assert.equal(candidate.bundle.exercises.length,1678);
 assert.deepEqual(validateContent(candidate.bundle),[]);
 assert.equal(await sourceDigest(source),stage.packageDigest);assert.equal(await sourceDigest(bind.manifest),bind.manifestDigest);
 assert.deepEqual(bind.manifest.groups,previous.manifest.groups);assert.deepEqual(bind.manifest.guidedGroups,previous.manifest.guidedGroups);
 assert.deepEqual(bind.manifest.phase1,previous.manifest.phase1);
 await verifyInteractiveRecord(candidate,sourceDigest);
 await assert.rejects(()=>verifyInteractiveRecord({...candidate,digest:'0'.repeat(64)},sourceDigest));
 await assert.rejects(()=>requireBinding(candidate.version,'0'.repeat(64),interactiveReleases,sourceDigest));
 const changed=structuredClone(source);changed.lessons.find(l=>l.id==='LIS-B2-05').title+=' altered';
 await assert.rejects(()=>verifyInteractiveRecord({...candidate,source:changed},sourceDigest));
 const rows=[before],attempts=new Map();
 const deny=()=>{throw Error('Unexpected data mutation')};
 const repo={packages:async()=>rows.slice(),addPackage:async()=>deny(),attempts:async()=>Array.from(attempts.values()),start:async(_,a)=>attempts.set(a.id,a),saveDraft:async(_,id,patch)=>attempts.set(id,{...attempts.get(id),...patch}),finish:async()=>deny(),approve:async()=>deny()};
 const service=academicService(repo,{},'synthetic-stage3',interactiveReleases);
 const previousView=await service.lesson('LIS-A1-07',old.schema_version);
 const priorCatalog=await service.catalog();
 assert.equal(unitGuideForCatalog(priorCatalog.lessons,priorCatalog.course.sequence,priorCatalog.curriculum1Projection).mappedLessonCount,250);
 const preview=await service.preview(source);assert(preview.errors.length);
 await assert.rejects(()=>service.importPackage(source,preview.token,true));
 rows.push(candidate);
 const catalog=await service.catalog();assert.equal(catalog.curriculum1Projection,stage.version);
 const guide=unitGuideForCatalog(catalog.lessons,catalog.course.sequence,catalog.curriculum1Projection);
 assert.equal(guide.mappedLessonCount,265);assert.equal(guide.unmappedLessons.length,0);assert.equal(guide.units.length,60);
 for(const [id,unit] of Object.entries(stage.navigation))assert(guide.units.find(u=>u.id===unit).lessons.some(l=>l.id===id),id);
 assert.equal(unitGuideForCatalog(catalog.lessons,catalog.course.sequence,old.schema_version).mappedLessonCount,250);
 const plan=todayLearningPath({...catalog,lessons:catalog.lessons.filter(l=>l.id==='LIS-B2-05')},'listening');
 assert.equal(plan.learn.lesson.id,'LIS-B2-05');assert.equal(plan.focusUnit,'B2-U04');
 assert.deepEqual(await service.lesson('LIS-A1-07',old.schema_version),previousView);
 assert.deepEqual((await service.lesson('LIS-A1-07',stage.version)).audio,previousView.audio);
 for(const id of ['SPE-A1-01','SPE-A2-02','PRO-A2-01','PRO-A2-03']){
  const a=await service.lesson(id,old.schema_version),b=await service.lesson(id,stage.version);
  for(const field of ['phase1Speaking','phase2Speaking','phase1Pronunciation','phase2Pronunciation','interactivePractice','hasGuidedPractice'])assert.deepEqual(b.lesson[field],a.lesson[field],id+' '+field);
 }
 // Existing reviewed repair cannot regain evidence just because of the package upgrade.
 const l=source.lessons.find(l=>l.id==='LIS-A1-07'),pilot=await resolvePilotLesson(interactiveReleases,candidate,l.id,sourceDigest);
 assert.equal(pilotEvidenceDisposition(pilot,{id:'retake',version:stage.version,lessonId:l.id,packageId:candidate.id},l.activities[0],[{id:'previous',version:old.schema_version,lessonId:l.id,packageId:candidate.id,status:'scored',results:[{id:l.activities[0].id}]}]),'repeat-practice');
 for(const [id,m] of Object.entries(require('../content/foundation-audio-1.42.0.json'))){
  const target=source.lessons.find(x=>x.id===id);
  assert.deepEqual(resolveListeningAudio(id,target.audio_asset.source_text,m),m);
  assert.equal(resolveListeningAudio(id,target.audio_asset.source_text+' ',m),null);
  const view=await service.lesson(id,stage.version);
  assert.deepEqual(view.audio,{url:m.url,duration:m.duration});
  assert(!Object.hasOwn(view.lesson,'audio_asset'));assert(!JSON.stringify(view).includes(target.audio_asset.source_text));
  assert(view.lesson.activities.every(q=>!Object.hasOwn(q,'answer')&&!Object.hasOwn(q,'feedback')));
  assert.equal(view.lesson.stage3PrePlayback,stage.prePlayback[id]);
  const a=await service.start(id,'test-stage3-'+id);
  assert.equal(a.version,stage.version);
  await service.draft(a.id,Object.fromEntries(target.activities.map(q=>[q.id,q.answer.correct_option_id])));
  await assert.rejects(()=>service.transcript(a.id));await assert.rejects(()=>service.guidedPractice(a.id));
  await assert.rejects(()=>service.submit(a.id),/audio playback/i);
  const {token}=await service.play(a.id);
  await assert.rejects(()=>service.play(a.id,token),/Playback was not completed/);
  await assert.rejects(()=>service.play(a.id,'forged'),/Playback was not completed/);
  assert.equal(attempts.get(a.id).playbackCompleted,false);
  assert.deepEqual(attempts.get(a.id).evidence,[]);
  // Fixture for already-submitted history only; not a claim of actual playback.
  attempts.set(a.id,{...attempts.get(a.id),status:'scored',playbackCompleted:true,results:target.activities.map(q=>({id:q.id,correct:true}))});
  assert.equal((await service.transcript(a.id)).text,m.source);
 }
 // New open Writing activities must have no objective answer/evidence.
 for(const id of ['WRI-B2-13','WRI-C1-08']){
  const q=source.lessons.find(l=>l.id===id).activities[0];
  assert.equal(q.evidence_weight,0);assert.equal(q.answer,null);
  const v=await service.lesson(id,stage.version);assert(!Object.hasOwn(v.lesson.activities[0],'answer'));
 }
 assert.equal(require('../content/active-release.json').version,'1.40.1');
 console.log(JSON.stringify({result:'PASS_NOT_RELEASE',scope:'candidate runtime binding and media service',lessons:265,activities:1678,units:60,newListening:2,productionImport:'BLOCKED',browser:'NOT_TESTED'}));
})().catch(e=>{console.error(e);process.exitCode=1});
