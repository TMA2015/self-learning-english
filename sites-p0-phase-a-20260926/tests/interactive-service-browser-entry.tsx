import {foundationRequest} from '../infrastructure/browser/client-services';
import {exportLocalRecoveryV2,verifyLocalRecoveryV2} from '../infrastructure/browser/local-recovery';
import {FoundationDemo} from '../app/foundation';
import {matchesCurriculum1Package,hasCurriculum1Projection} from '../domain/curriculum1-knowledge-projection';
import {unitGuideForCatalog} from '../domain/unit-guide-60';
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {academicService,sourceDigest} from '../application/academic-service';
import {validateSeed,type Seed,type AcademicAttempt} from '../domain/academic';
import {orderedOptions,validateOptionOrder} from '../domain/option-order';
import {compileInteractivePilot} from '../domain/interactive-pilot-contract.mjs';
import {encodePilotValue,type InteractiveManifest,type InteractivePilotBinding,type IndependentInteraction} from '../domain/interactive-pilot-runtime';
import {BrowserLocalAcademicRepository,BrowserLocalLearningRepository,type BrowserKeyValueStorage} from '../infrastructure/storage/browser-local-repositories';
import {NativeInteractiveQuestion} from '../app/interactive-pilot-player';
import {ProGuidedListen} from '../app/pro-guided-listen';
import {proGuidedListen} from '../domain/pro-guided-listen';
import source from '../content/curriculum-1.34.0-candidate.json';
import nextSource from '../content/curriculum-1.36.0-candidate.json';
import speProSource from '../content/curriculum-1.37.0-candidate.json';
import revisedSource from '../content/curriculum-1.38.0-candidate.json';
import phase1Source from '../content/curriculum-1.39.0-candidate.json';
import phase2Source from '../content/curriculum-1.40.0-candidate.json';
import q5Source from '../content/curriculum-1.40.1-candidate.json';
import q5Delta from '../content/spe-a2-02-q5-delta-r1.json';
import phase2Media from '../content/spe-pro-phase2-media.json';
import {phase2Guide} from '../domain/spe-pro-phase2';
import {Phase2GuidedListen} from '../app/spe-pro-phase2';
import type {SpeakingPilotAdapters} from '../app/speaking-conversation-pilot';
import {createPilotProvider,pilotCriteria,validatePilotReply,buildPilotRequest} from '../domain/speaking-conversation-pilot';
import type {Capture} from '../domain/speaking-recognition-pilot';
import {interactiveReleases} from '../domain/interactive-release';
import fixture from './fixtures/interactive-practice-pilot.json';
import '../app/globals.css';
import '../app/foundation-practice-compact.css';

const check=(condition:unknown,message:string)=>{if(!condition)throw Error(message)};
async function rejects(action:()=>Promise<unknown>,message:string){let rejected=false;try{await action()}catch{rejected=true}check(rejected,message)}
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(predicate:()=>boolean,message:string){for(let i=0;i<200;i++){if(predicate())return;await pause(20)}throw Error(message)}
async function run(){
 const store=new Map<string,string>();
 const storage:BrowserKeyValueStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{store.set(k,v)},removeItem:k=>{store.delete(k)}};
 const owner='interactive-qa-owner';
 const repo=new BrowserLocalAcademicRepository(storage,'interactive-qa');
 const learning=new BrowserLocalLearningRepository(storage,'interactive-qa');
 const base=source as unknown as Seed,baseDigest=await sourceDigest(base);
 check(baseDigest===fixture.curriculumCanonicalSha256,'baseline digest');
 const compiled=compileInteractivePilot(base,fixture,baseDigest,'1.35.0');
 const candidate=compiled.source as Seed,manifest=compiled.manifest as unknown as InteractiveManifest;
 check(validateSeed(candidate).length===0,'candidate schema: '+validateSeed(candidate).slice(0,4).join('; '));
 const ids=[...new Set([...manifest.groups,...manifest.guidedGroups].map(g=>g.lessonId))];
 const lessonDigests:Record<string,string>={};
 for(const id of ids)lessonDigests[id]=await sourceDigest(candidate.lessons.find(l=>l.id===id));
 const binding:InteractivePilotBinding={manifest,packageDigest:await sourceDigest(candidate),manifestDigest:await sourceDigest(manifest),lessonDigests};
 const legacy=academicService(repo,learning,owner);
 const importSource=async(svc:ReturnType<typeof academicService>,seed:Seed)=>{
  const preview=await svc.preview(seed);check(!preview.errors.length,'preview: '+preview.errors.join('; '));await svc.importPackage(seed,preview.token,true);
 };
 await importSource(legacy,base);
 const baseCatalog=await legacy.catalog();
 const old=await legacy.start('GRA-A1-08','pilot-old-0001');
 const fullAnswers=(seed:Seed,id:string)=>Object.fromEntries(seed.lessons.find(l=>l.id===id)!.activities.map(q=>[q.id,q.answer?.correct_option_id??q.answer?.accepted_answers?.[0]??'']));
 await legacy.draft(old.id,fullAnswers(base,old.lessonId));
 const service=academicService(repo,learning,owner,binding);
 await importSource(service,candidate);
 const catalog=await service.catalog();
 check(baseCatalog.curriculum1Projection==='1.34.0'&&catalog.curriculum1Projection==='1.35.0','catalog version binding');
 check(!matchesCurriculum1Package('1.35.0',baseDigest)&&!matchesCurriculum1Package('1.34.0',binding.packageDigest)&&!matchesCurriculum1Package('1.36.0',binding.packageDigest),'cross-bound digest');
 const guide=(c:typeof catalog)=>unitGuideForCatalog(c.lessons!,c.course?.sequence,c.curriculum1Projection);
 check(JSON.stringify(guide(baseCatalog))===JSON.stringify(guide(catalog)),'unit navigation drift');
 for(const seed of [base,candidate]){
  const writing=(await service.lesson('WRI-A1-01',seed.schema_version)).lesson;
  check(hasCurriculum1Projection({...seed.lessons.find(l=>l.id===writing.id)!,curriculum1Projection:writing.curriculum1Projection},seed.schema_version),'Writing projection');
  check(JSON.stringify(seed.lessons.filter(l=>l.module==='writing'))===JSON.stringify(base.lessons.filter(l=>l.module==='writing')),'review source drift');
 }
 const task=candidate.lessons.find(l=>l.id==='WRI-A1-01')!.activities.find(q=>q.type==='extended_response')!;
 const plan=JSON.stringify({format:'SLE_WRITING_STUDIO_V1',task:task.prompt,template:'a1-free',draft:'',versions:[],groups:[{title:'Ideas',notes:['Synthetic']}]});
 const writingAttempt=await service.start('WRI-A1-01','pilot-writing-0001');
 await service.draft(writingAttempt.id,{},undefined,{[task.id]:plan});
 await rejects(()=>service.draft(writingAttempt.id,{},undefined,{[task.id]:plan.replace('a1-free','b1-free')}),'mismatched plan accepted');
 check((await repo.attempts(owner)).find(a=>a.id===writingAttempt.id)?.studioPlans?.[task.id]===plan,'plan not preserved');
 const oldView=await service.lesson(old.lessonId,old.version);
 check(!('interactivePractice' in oldView.lesson),'historical view unchanged');
 const oldResult=await service.submit(old.id);check(oldResult.version===base.schema_version&&oldResult.results?.every(x=>x.correct===true),'historical submit uses original source');
 const immutableOld=JSON.stringify(oldResult);
 await rejects(()=>legacy.lesson('GRA-A2-12',candidate.schema_version),'unbound interactive view');
 await rejects(()=>legacy.preview(candidate),'unbound import');
 const wrong=academicService(repo,learning,owner,{...binding,manifestDigest:'0'.repeat(64)});
 await rejects(()=>wrong.lesson('GRA-A2-12',candidate.schema_version),'wrong manifest digest accepted');
 await rejects(()=>wrong.start('GRA-A2-12','pilot-wrong-0001'),'wrong binding allowed start');
 const wrongLesson=academicService(repo,learning,owner,{...binding,lessonDigests:{...lessonDigests,'GRA-A2-12':'0'.repeat(64)}});
 await rejects(()=>wrongLesson.lesson('GRA-A2-12',candidate.schema_version),'wrong lesson digest accepted');
 const byLesson=(id:string)=>manifest.groups.filter(g=>g.lessonId===id);
 const resultRows:AcademicAttempt[]=[];
 for(const [index,id] of ids.entries()){
  const a=await service.start(id,'pilot-attempt-'+index.toString().padStart(4,'0'));
  const lesson=candidate.lessons.find(l=>l.id===id)!;
  validateOptionOrder(lesson.activities,a);
  const view=await service.lesson(id,a.version);
  const publicGroups=view.lesson.interactivePractice??[];
  check(publicGroups.length===byLesson(id).length,'public group mapping '+id);
  check(view.lesson.activities.every(q=>!('answer'in q)&&!('feedback'in q)),'answer leakage in lesson');
  check(publicGroups.every(g=>!('key'in g)&&!('accepted'in g)&&!('explanation'in g)),'answer leakage in group');
  check(!('guidedGroups'in view.lesson),'guided keys in lesson');
  await rejects(()=>service.guidedPractice(a.id),'guided key before submit');
  let answers=fullAnswers(candidate,id);
  for(const g of byLesson(id)){
   if(g.kind==='error'){
    answers[g.sourceIds[0]]=encodePilotValue(g,{id:'w2',repair:''});
    await service.draft(a.id,answers);
    const partial=(await repo.attempts(owner)).find(x=>x.id===a.id)!;
    check(partial.answers[g.sourceIds[0]]===answers[g.sourceIds[0]],'partial raw state preserved');
    await rejects(()=>service.checkFormat(a.id),'partial repair accepted by format check');
    await rejects(()=>service.submit(a.id),'partial repair submitted');
    const corrupt={...answers,[g.sourceIds[0]]:'{"id":"unknown","repair":"practice"}'};
    await rejects(()=>service.draft(a.id,corrupt),'invalid token draft accepted');
    check(JSON.stringify((await repo.attempts(owner)).find(x=>x.id===a.id)!.answers)===JSON.stringify(partial.answers),'invalid draft overwrote valid draft');
    answers[g.sourceIds[0]]=encodePilotValue(g,{id:'w2',repair:'practice'});
   }else if(g.kind==='evidence')answers[g.sourceIds[0]]=encodePilotValue(g,'s5');
   else{
    const q=lesson.activities.find(x=>x.id===g.sourceIds[0])!;
    const options=orderedOptions(q,a)!;
    check(options.map(o=>o.id).join(',')===a.optionOrder?.questions[q.id].join(','),'gap order is attempt-bound');
   }
  }
  const guided=manifest.guidedGroups.find(g=>g.lessonId===id);
  if(guided)await rejects(()=>service.draft(a.id,{...answers,[guided.id]:'invented'}),'guided ID admitted into academic attempt');
  await service.draft(a.id,answers);
  // Recreate service and repository objects to read the same persisted memory-backed store.
  const reloaded=academicService(new BrowserLocalAcademicRepository(storage,'interactive-qa'),learning,owner,binding);
  const saved=(await reloaded.catalog()).attempts.find(x=>x.id===a.id)!;
  check(JSON.stringify(saved.answers)===JSON.stringify(answers),'saved raw response changed');
  check(JSON.stringify(saved.optionOrder)===JSON.stringify(a.optionOrder),'option order changed');
  check((await reloaded.checkFormat(a.id)).ids.length===0,'complete response falsely rejected');
  const result=await reloaded.submit(a.id);
  resultRows.push(result);
  check(result.status==='scored'&&result.results?.every(x=>x.correct===true),'correct score '+id);
  check(JSON.stringify(result.answers)===JSON.stringify(answers),'submission overwrote raw response');
  check(JSON.stringify(await reloaded.submit(a.id))===JSON.stringify(result),'duplicate submit changed result');
  const after=await reloaded.guidedPractice(a.id);
  check(after.groups.length===Number(!!guided)&&after.groups.every(g=>g.evidence_weight===0),'guided post-submit scope');
  const repeat=await reloaded.start(id,'pilot-repeat-'+index.toString().padStart(4,'0'),a.id);
  await reloaded.draft(repeat.id,answers);
  const retake=await reloaded.submit(repeat.id);
  const related=[...byLesson(id).flatMap(g=>g.sourceIds),...(guided?.relatedSourceIds??[])];
  check(!retake.evidence.some(e=>related.includes(e.questionId??'')),'repeat evidence leaked');
  check(retake.results?.every(x=>x.correct===true),'repeat practice score lost');
 }
 const reading=resultRows.find(a=>a.lessonId==='REA-B1-01')!;
 check(reading.evidence.some(e=>e.questionId==='REA-B1-01-Q2'&&e.tag==='detail'),'reading retag not used');
 for(const id of ['GRA-B1-12-Q4','GRA-A1-12-Q1','GRA-A1-12-Q2','GRA-A1-12-Q3']){
  const row=resultRows.find(a=>a.results?.some(q=>q.id===id))!;
  check(!row.evidence.some(e=>e.questionId===id)&&row.results?.find(q=>q.id===id)?.evidenceDisposition==='model-overlap','taught example evidence leaked');
 }
 check(JSON.stringify((await repo.attempts(owner)).find(x=>x.id===old.id))===immutableOld,'old attempt changed');
 // Batch 02: import the isolated successor without modifying the bundled 1.35.0 baseline.
 const next=nextSource as unknown as Seed;
 const compatible=academicService(repo,learning,owner,interactiveReleases);
 const beforeUpgrade=JSON.stringify(await repo.attempts(owner));
 const adviceOld=await compatible.start('GRA-A2-12','pilot-136-old-draft');
 const adviceAnswers=fullAnswers(candidate,adviceOld.lessonId);
 const repair=byLesson(adviceOld.lessonId).find(g=>g.kind==='error')!;
 adviceAnswers[repair.sourceIds[0]]=encodePilotValue(repair,{id:'w2',repair:'practice'});
 await compatible.draft(adviceOld.id,adviceAnswers);
 const draftBefore=JSON.stringify((await repo.attempts(owner)).find(a=>a.id===adviceOld.id));
 await rejects(()=>service.preview(next),'1.36 import without its binding');
 check(validateSeed(next).length===0,'Batch 02 schema');
 await importSource(compatible,next);
 check((await compatible.catalog()).curriculum1Projection==='1.36.0','Batch 02 projection');
 check(JSON.stringify(guide(await compatible.catalog()))===JSON.stringify(guide(catalog)),'Batch 02 Unit mapping drift');
 check(JSON.stringify((await repo.attempts(owner)).find(a=>a.id===adviceOld.id))===draftBefore,'upgrade changed old draft');
 const oldAdviceResult=await compatible.submit(adviceOld.id);
 check(oldAdviceResult.version==='1.35.0'&&oldAdviceResult.results?.every(q=>q.correct===true),'old advice answer contract');
 const newAdvice=await compatible.start('GRA-A2-12','pilot-136-new-advice');
 const newAnswers=fullAnswers(next,newAdvice.lessonId);
 newAnswers[repair.sourceIds[0]]=encodePilotValue(repair,{id:'w2',repair:'practice'});
 check(newAnswers['GRA-A2-12-Q5']==='should take','new advice key');
 await compatible.draft(newAdvice.id,newAnswers);
 const newAdviceResult=await compatible.submit(newAdvice.id);
 check(newAdviceResult.version==='1.36.0'&&newAdviceResult.results?.every(q=>q.correct===true),'new advice answer contract');
 check(!newAdviceResult.evidence.some(e=>byLesson('GRA-A2-12').some(g=>g.sourceIds.includes(e.questionId??''))),'cross-version repeat evidence leaked');
 for(const id of ['GRA-A1-04','VOC-A2-03']){
  const oldView=await compatible.lesson(id,'1.35.0');
  check(!oldView.lesson.hasGuidedPractice,'new guided content leaked into old version');
  const fresh=await compatible.start(id,'pilot-136-'+id);
  const freshView=await compatible.lesson(id,'1.36.0');
  check(freshView.lesson.hasGuidedPractice&&!('guidedGroups' in freshView.lesson),'Batch 02 public route');
  await rejects(()=>compatible.guidedPractice(fresh.id),'Batch 02 pre-submit reveal');
  const answers=fullAnswers(next,id);
  await compatible.draft(fresh.id,answers);
  const result=await compatible.submit(fresh.id);
  const groups=(await compatible.guidedPractice(fresh.id)).groups;
  check(result.results?.length===next.lessons.find(l=>l.id===id)!.activities.length&&groups.length===1&&groups[0].evidence_weight===0&&!!groups[0].transfer,'guided group or denominator drift');
 }
 const spePro=speProSource as unknown as Seed;
 const oldSpePro:AcademicAttempt[]=[];
 for(const lessonId of ['SPE-A2-02','PRO-A2-03']){
  const oldAttempt=await compatible.start(lessonId,'pilot-137-old-'+lessonId);
  const oldAnswers=fullAnswers(next,lessonId);
  for(const q of next.lessons.find(l=>l.id===lessonId)!.activities)if(q.type==='extended_response')oldAnswers[q.id]='Synthetic practice note';
  await compatible.draft(oldAttempt.id,oldAnswers);
  oldSpePro.push(await compatible.submit(oldAttempt.id));
 }
 check(validateSeed(spePro).length===0,'SPE/PRO schema');
 await rejects(()=>service.preview(spePro),'1.37 without exact binding');
 await importSource(compatible,spePro);
 check((await compatible.catalog()).curriculum1Projection==='1.37.0','SPE/PRO projection');
 const writing137=(await compatible.lesson('WRI-A1-01','1.37.0')).lesson;
 check(hasCurriculum1Projection({...spePro.lessons.find(l=>l.id===writing137.id)!,curriculum1Projection:writing137.curriculum1Projection},'1.37.0'),'SPE/PRO Writing projection');
 check(JSON.stringify(guide(await compatible.catalog()))===JSON.stringify(guide(catalog)),'SPE/PRO Unit mapping drift');
 for(const lessonId of ['SPE-A2-02','PRO-A2-03']){
  const oldView=await compatible.lesson(lessonId,'1.36.0');
  check(!oldView.lesson.hasGuidedPractice,'SPE/PRO new guided practice leaked into old version');
  const view=await compatible.lesson(lessonId,'1.37.0');
  check(view.lesson.hasGuidedPractice&&!('guidedGroups' in view.lesson)&&view.lesson.activities.every(q=>!('answer' in q)&&!('feedback' in q)),'SPE/PRO key secrecy');
  if(lessonId==='PRO-A2-03')check(!!view.pronunciationAudio&&JSON.stringify(view.pronunciationAudio)===JSON.stringify(oldView.pronunciationAudio),'SPE/PRO model player binding');
  const fresh=await compatible.start(lessonId,'pilot-137-new-'+lessonId);
  await rejects(()=>compatible.guidedPractice(fresh.id),'SPE/PRO early guided reveal');
  const answers=fullAnswers(spePro,lessonId);
  await compatible.draft(fresh.id,answers);
  await rejects(()=>compatible.submit(fresh.id),'historical 1.37 blank note contract changed');
  for(const q of spePro.lessons.find(l=>l.id===lessonId)!.activities)if(q.type==='extended_response')answers[q.id]='Synthetic practice note';
  await compatible.draft(fresh.id,answers);
  const result=await compatible.submit(fresh.id);
  check(result.status==='scored'&&result.evidence.length===0&&result.results?.filter(q=>q.correct===true).length===(lessonId==='SPE-A2-02'?4:5)&&result.results?.filter(q=>q.correct===null).length===1,'SPE/PRO score/open evidence boundary');
  const groups=(await compatible.guidedPractice(fresh.id)).groups;
  check(groups.length===1&&groups[0].kind===(lessonId==='SPE-A2-02'?'sequence':'sort')&&groups[0].evidence_weight===0,'SPE/PRO guided binding');
  check(JSON.stringify(await compatible.submit(fresh.id))===JSON.stringify(result),'SPE/PRO guided changed saved result');
 }
 const currentAttempts=await repo.attempts(owner);
 const revised=revisedSource as unknown as Seed;
 check(validateSeed(revised).length===0,'1.38 schema');
 await rejects(()=>service.preview(revised),'1.38 without exact binding');
 await importSource(compatible,revised);
 check((await compatible.catalog()).curriculum1Projection==='1.38.0','revised projection');
 check(JSON.stringify(guide(await compatible.catalog()))===JSON.stringify(guide(catalog)),'revised Unit mapping drift');
 for(const lessonId of ['SPE-A2-02','PRO-A2-03']){
  const oldView=await compatible.lesson(lessonId,'1.37.0'),view=await compatible.lesson(lessonId,'1.38.0');
  check(view.lesson.hasGuidedPractice&&!('guidedGroups' in view.lesson)&&view.lesson.activities.every(q=>!('answer'in q)&&!('feedback'in q)),'revised key secrecy');
  if(lessonId==='PRO-A2-03')check(!!view.pronunciationAudio&&JSON.stringify(view.pronunciationAudio)===JSON.stringify(oldView.pronunciationAudio),'revised audio identity');
  const blank=await compatible.start(lessonId,'pilot-138-blank-'+lessonId);
  await rejects(()=>compatible.guidedPractice(blank.id),'revised early guided reveal');
  const answers=fullAnswers(revised,lessonId),open=revised.lessons.find(l=>l.id===lessonId)!.activities.at(-1)!;
  delete answers[open.id];
  const incomplete={...answers};delete incomplete[revised.lessons.find(l=>l.id===lessonId)!.activities[0].id];
  await compatible.draft(blank.id,incomplete);await rejects(()=>compatible.submit(blank.id),'missing objective accepted');
  await compatible.draft(blank.id,answers);
  const scored=await compatible.submit(blank.id),expected=lessonId==='SPE-A2-02'?4:5;
  check(scored.status==='scored'&&scored.evidence.length===0&&scored.results?.filter(q=>q.correct===true).length===expected&&scored.results?.find(q=>q.id===open.id)?.explanation===(lessonId==='SPE-A2-02'?'Speaking practice is ungraded.':'Pronunciation practice is ungraded.'),'blank oral rehearsal misreported');
  const groups=(await compatible.guidedPractice(blank.id)).groups;
  check(groups.length===(lessonId==='SPE-A2-02'?2:1)&&groups.every(g=>g.evidence_weight===0),'revised guided mapping');
  if(lessonId==='SPE-A2-02')check(groups.some(g=>g.kind==='dialogue')&&groups.some(g=>g.kind==='sequence'),'old and new dialogues preserved');
  const note=await compatible.start(lessonId,'pilot-138-note-'+lessonId);
  await compatible.draft(note.id,{...answers,[open.id]:'Synthetic optional note'});
  const noted=await compatible.submit(note.id);
  check(noted.answers[open.id]==='Synthetic optional note'&&noted.results?.find(q=>q.id===open.id)?.explanation===open.feedback.pending_message&&noted.evidence.length===0,'optional note contract');
 }
 const afterRevised=await repo.attempts(owner);
 check(currentAttempts.every(a=>JSON.stringify(afterRevised.find(b=>b.id===a.id))===JSON.stringify(a)),'revised import changed old attempts');
 check(oldSpePro.every(a=>JSON.stringify(currentAttempts.find(b=>b.id===a.id))===JSON.stringify(a)),'SPE/PRO old attempts changed');
 const phase1=phase1Source as unknown as Seed;
 check(validateSeed(phase1).length===0&&JSON.stringify({...phase1,schema_version:'1.38.0'})===JSON.stringify(revised),'Phase1 preserves exact academic source');
 await rejects(()=>service.preview(phase1),'1.39 without exact binding');
 await importSource(compatible,phase1);
 check((await compatible.catalog()).curriculum1Projection==='1.39.0','Phase1 exact projection');
 for(const lessonId of ['SPE-A2-02','PRO-A2-03']){
  const previous=await compatible.lesson(lessonId,'1.38.0'),current=await compatible.lesson(lessonId,'1.39.0');
  check(!('phase1Speaking' in previous.lesson)&&!('phase1Pronunciation' in previous.lesson),'Phase1 not leaked into old version');
  if(lessonId==='SPE-A2-02'){
   const rehearsal=current.lesson.phase1Speaking;
   check(rehearsal?.modelAudio?.url==='/foundation-audio/SPE-A2-02-MODEL-01-v1.mp3'&&rehearsal.modelAudio.duration===11.04&&rehearsal?.dialogue.id==='SPE-A2-02-GUIDED-DIALOGUE-02'&&rehearsal.dialogue.evidence_weight===0&&rehearsal.dialogue.relatedSourceIds.length===0,'standalone dialogue only');
  }else check(current.lesson.phase1Pronunciation===true&&JSON.stringify(previous.pronunciationAudio)===JSON.stringify(current.pronunciationAudio),'Phase1 PRO exact old model');
  check(current.lesson.activities.every(q=>!('answer' in q)&&!('feedback' in q)),'Phase1 independent key secrecy');
  const attempt=await compatible.start(lessonId,'phase1-optional-'+lessonId);
  await rejects(()=>compatible.guidedPractice(attempt.id),'scored repair stays gated');
  const answers=fullAnswers(phase1,lessonId);
  delete answers[phase1.lessons.find(l=>l.id===lessonId)!.activities.at(-1)!.id];
  await compatible.draft(attempt.id,answers);const result=await compatible.submit(attempt.id);
  check(result.version==='1.39.0'&&result.status==='scored'&&result.evidence.length===0&&result.results?.filter(r=>r.correct===true).length===(lessonId==='SPE-A2-02'?4:5),'Phase1 scores and optional rehearsal preserved');
 }
 const phase1Attempts=await repo.attempts(owner);
 check(afterRevised.every(a=>JSON.stringify(phase1Attempts.find(b=>b.id===a.id))===JSON.stringify(a)),'Phase1 historical preservation');
 const phase2=phase2Source as unknown as Seed;
 check(validateSeed(phase2).length===0,'1.40 schema: '+validateSeed(phase2).join('; '));
 await rejects(()=>service.preview(phase2),'1.40 without binding');await importSource(compatible,phase2);
 check((await compatible.catalog()).curriculum1Projection==='1.40.0','Phase2 projection');
 check(JSON.stringify(guide(await compatible.catalog()))===JSON.stringify(guide(catalog)),'Phase2 unit mapping');
 for(const lessonId of ["SPE-A1-01","SPE-A2-01","SPE-B1-01","SPE-B1-02","SPE-B1-03","PRO-A2-01","PRO-A2-02","PRO-B1-01","PRO-B1-02"]){
  const old=await compatible.lesson(lessonId,'1.39.0'),view=await compatible.lesson(lessonId,'1.40.0');
  check(!old.lesson.phase2Speaking&&!old.lesson.phase2Pronunciation,'Phase2 must not affect historical views');
  check(view.lesson.activities.every(q=>!('answer' in q)&&!('feedback' in q)),'Phase2 independent key secrecy');
  if(lessonId.startsWith('SPE-')){const a=phase2Media.assets.find(x=>x.lessonId===lessonId)!;check(view.lesson.phase2Speaking?.modelAudio?.url===a.url&&view.lesson.phase2Speaking?.dialogue.evidence_weight===0,'Phase2 exact SPE binding '+lessonId)}
  else check(view.lesson.phase2Pronunciation===true&&!!view.pronunciationAudio,'Phase2 PRO binding '+lessonId);
  const attempt=await compatible.start(lessonId,'phase2-optional-'+lessonId);
  const answers=fullAnswers(phase2,lessonId);delete answers[phase2.lessons.find(l=>l.id===lessonId)!.activities.at(-1)!.id];
  await compatible.draft(attempt.id,answers);const result=await compatible.submit(attempt.id);
  check(result.version==='1.40.0'&&result.status==='scored'&&result.evidence.length===0&&result.results?.filter(q=>q.correct===true).length===Object.keys(answers).length,'Phase2 optional ungraded rehearsal '+lessonId);
 }
 const retainedPhase1=await repo.attempts(owner);check(phase1Attempts.every(a=>JSON.stringify(retainedPhase1.find(b=>b.id===a.id))===JSON.stringify(a)),'Phase2 old history changed');
 const inheritedSpeaking=await compatible.lesson('SPE-A2-02','1.40.0'),inheritedPronunciation=await compatible.lesson('PRO-A2-03','1.40.0');
 check(!!inheritedSpeaking.lesson.phase1Speaking?.modelAudio&&inheritedPronunciation.lesson.phase1Pronunciation===true,'inherited Phase1 renderer paths');
 const q5Version=q5Source as unknown as Seed;
 check(validateSeed(q5Version).length===0,'1.40.1 schema');
 await rejects(()=>service.preview(q5Version),'1.40.1 without binding');
 const tampered=structuredClone(q5Version);
 tampered.lessons.find(l=>l.id==='SPE-A2-02')!.activities.find(q=>q.id==='SPE-A2-02-Q5')!.prompt=q5Delta.oldPrompt;
 await rejects(()=>compatible.preview(tampered),'1.40.1 rejects wrong exact source');
 const oldQ5Attempt=await compatible.start('SPE-A2-02','q5-historical-note');
 await compatible.draft(oldQ5Attempt.id,{...fullAnswers(phase2,'SPE-A2-02'),'SPE-A2-02-Q5':'Synthetic historical planning note'});
 const beforeQ5=await repo.attempts(owner);
 const q5Preview=await compatible.preview(q5Version);
 check(!q5Preview.errors.length&&q5Preview.counts.add===0&&q5Preview.counts.update===1&&q5Preview.counts.skip===243&&q5Preview.counts.conflict===0&&q5Preview.rows.find(r=>r.id==='SPE-A2-02')?.action==='update','Q5 exact import delta');
 await compatible.importPackage(q5Version,q5Preview.token,true);
 check((await compatible.catalog()).curriculum1Projection==='1.40.1','1.40.1 exact projection');
 const currentQ5=await compatible.lesson('SPE-A2-02','1.40.1'),historicalQ5=await compatible.lesson('SPE-A2-02','1.40.0');
 check(currentQ5.lesson.activities.find(q=>q.id==='SPE-A2-02-Q5')?.prompt===q5Delta.newPrompt&&historicalQ5.lesson.activities.find(q=>q.id==='SPE-A2-02-Q5')?.prompt===q5Delta.oldPrompt,'Q5 exact current and historical prompts');
 check(JSON.stringify(currentQ5.lesson.phase1Speaking)===JSON.stringify(historicalQ5.lesson.phase1Speaking),'Q5 inherits exact Phase1 media and dialogue');
 for(const lessonId of ["SPE-A1-01","SPE-A2-01","SPE-B1-01","SPE-B1-02","SPE-B1-03","PRO-A2-01","PRO-A2-02","PRO-B1-01","PRO-B1-02","PRO-A2-03"]){
  const old=await compatible.lesson(lessonId,'1.40.0'),fresh=await compatible.lesson(lessonId,'1.40.1');
  check(JSON.stringify(old.lesson.phase2Speaking)===JSON.stringify(fresh.lesson.phase2Speaking)&&old.lesson.phase2Pronunciation===fresh.lesson.phase2Pronunciation&&old.lesson.phase1Pronunciation===fresh.lesson.phase1Pronunciation&&JSON.stringify(old.pronunciationAudio)===JSON.stringify(fresh.pronunciationAudio),'Q5 inherits media and renderer '+lessonId);
 }
 const q5Attempt=await compatible.start('SPE-A2-02','q5-version-optional');
 const q5Answers=fullAnswers(q5Version,'SPE-A2-02');delete q5Answers['SPE-A2-02-Q5'];
 await compatible.draft(q5Attempt.id,q5Answers);const q5Result=await compatible.submit(q5Attempt.id);
 check(q5Result.version==='1.40.1'&&q5Result.status==='scored'&&q5Result.evidence.length===0&&q5Result.results?.filter(q=>q.correct===true).length===4,'Q5 optional no oral score/evidence');
 const afterQ5=await repo.attempts(owner);
 check(beforeQ5.every(a=>JSON.stringify(afterQ5.find(b=>b.id===a.id))===JSON.stringify(a)),'Q5 upgrade mutated historical attempts');
 const prior=JSON.parse(beforeUpgrade) as AcademicAttempt[];
 const final=await repo.attempts(owner);
 check(prior.every(a=>JSON.stringify(final.find(b=>b.id===a.id))===JSON.stringify(a)),'historical attempts changed');
 // Real browser runtime on the runner's temporary loopback origin only.
 check(location.hostname==='127.0.0.1'&&localStorage.length===0,'clean isolated profile required');
 const originalFetch=window.fetch;
 window.fetch=async()=>{throw Error('No network in pilot QA')};
 const request=(data?:unknown)=>foundationRequest('/api/foundation',data);
 const live=await request();
 check(live.version===q5Version.schema_version&&live.curriculum1Projection===live.version,'active Q5 bundle');
 // A practice preview and audio-only activity must not create persisted work.
 const previewId='autosave-listening-preview';
 const beforePreview=JSON.stringify(await request());
 const beforeStorage=localStorage.getItem('g-learning:english:v1:owner:local-family:academic-attempts');
 const preview=await request({action:'start',lessonId:'LIS-A2-01',id:previewId});
 check(preview.sessionOnly===true,'start must be temporary');
 check(JSON.stringify(await request())===beforePreview,'start changed catalog');
 await request({action:'play',id:previewId});
 await request({action:'draft',id:previewId,answers:{}});
 check(JSON.stringify(await request())===beforePreview&&localStorage.getItem('g-learning:english:v1:owner:local-family:academic-attempts')===beforeStorage,'audio-only/empty draft changed storage');
 const listening=phase1.lessons.find(l=>l.id==='LIS-A2-01')!;
 const first=listening.activities[0],response=first.options?.[0]?.id??'synthetic answer';
 const firstSave=await request({action:'draft',id:previewId,answers:{[first.id]:response}});
 check(firstSave.sessionOnly===false,'first answer must persist');
 const firstStored=(await request()).attempts.find((a:AcademicAttempt)=>a.id===previewId);
 check(firstStored?.answers[first.id]===response&&firstStored.version===preview.version&&firstStored.playbackCompleted===false,'first save must retain binding and incomplete playback');
 await rejects(()=>request({action:'submit',id:previewId}),'incomplete listening must stay unassessed');
 const priorSaved=JSON.stringify(firstStored);
 await request({action:'play',id:previewId});
 check(JSON.stringify((await request()).attempts.find((a:AcademicAttempt)=>a.id===previewId))===priorSaved,'replay alone must not write persisted draft');

 for(const row of resultRows){
  const id='browser-'+row.id;
  const start=await request({action:'start',lessonId:row.lessonId,id});
  check(start.version===live.version,'browser attempt version');
  await rejects(()=>foundationRequest('/api/foundation?guided='+id),'early guided response');
  const browserAnswers=row.lessonId==='GRA-A2-12'?{...row.answers,'GRA-A2-12-Q5':'should take'}:row.answers;
  await request({action:'draft',id,answers:browserAnswers});
  const restored=(await request()).attempts.find((a:AcademicAttempt)=>a.id===id);
  check(JSON.stringify(restored.answers)===JSON.stringify(browserAnswers),'browser restore');
  if(row.lessonId==='GRA-A2-12'||row.lessonId==='GRA-A1-08')continue;
  const scored=await request({action:'submit',id});
  check(JSON.stringify(scored.results?.map((r:{correct?:boolean})=>r.correct))===JSON.stringify(row.results?.map(r=>r.correct))&&scored.status==='scored','browser submit');
  const guided=await foundationRequest('/api/foundation?guided='+id);
  check(guided.groups.length===interactiveReleases.find(b=>b.manifest.version===live.version)!.manifest.guidedGroups.filter(g=>g.lessonId===row.lessonId).length,'browser guided');
 }
 for(const lessonId of ['GRA-A1-04','VOC-A2-03']){
  const id='browser-136-'+lessonId;
  const started=await request({action:'start',lessonId,id});
  check(started.version===live.version,'new guided browser version');
  await rejects(()=>foundationRequest('/api/foundation?guided='+id),'new guided answers before submission');
  await request({action:'draft',id,answers:fullAnswers(next,lessonId)});
  const scored=await request({action:'submit',id});
  const guided=await foundationRequest('/api/foundation?guided='+id);
  check(scored.results?.every((r:{correct?:boolean})=>r.correct)&&guided.groups.length===1&&guided.groups[0].evidence_weight===0&&!!guided.groups[0].transfer,'new guided browser route');
 }
 const mount=document.createElement('div');document.body.appendChild(mount);
 function Route({lesson,speakingPilot}:{lesson:string;speakingPilot?:SpeakingPilotAdapters}){const [id,setId]=useState(lesson);return <FoundationDemo speakingPilot={speakingPilot} skill={lesson.startsWith('SPE-')?'speaking':lesson.startsWith('PRO-')?'pronunciation':'grammar'} requestedLessonId={id} onRequestedLessonHandled={()=>setId('')}/>}
 const button=(text:string)=>Array.from(mount.querySelectorAll('button')).find(b=>b.textContent?.trim()===text&&!b.disabled);
 async function click(text:string){
  await until(()=>!!button(text),'Foundation: '+text+' '+mount.innerText.slice(-160));button(text)!.click();
 }
 for(const lesson of ['GRA-A2-12','GRA-A1-08']){
  const root=createRoot(mount);
  root.render(<Route lesson={lesson}/>);
  if(lesson==='GRA-A2-12'){
   await until(()=>!!mount.querySelector('[aria-label="Practice shortcut"] button'),'practice shortcut at lesson overview');
   check(!mount.innerText.includes('Independent transfer preparation — A2-U06-TRANSFER-01'),'technical transfer ID visible');
   await click('Resume practice');
   await until(()=>mount.querySelector<HTMLInputElement>('.sle-repair-label input')?.value==='practice','restore native repair');
   const wrong=[...mount.querySelectorAll<HTMLInputElement>('input[name="GRA-A2-12-Q3"]')].find(input=>!input.checked);
   check(!!wrong,'synthetic incorrect choice available');wrong!.click();
   await until(()=>wrong!.checked,'synthetic choice updated');
  }else await click('Continue saved draft');
  check(!button('Open guided practice'),'early guided button');
  await click('Submit my work');
  await until(()=>!!button('Retake lesson'),'submitted result available');
  const reviewed=[...mount.querySelectorAll<HTMLFieldSetElement>('fieldset.foundation-question')];
  const sourceLesson=next.lessons.find(l=>l.id===lesson)!;
  check(reviewed.length===sourceLesson.activities.length,'all original answer explanations remain available');
  if(lesson==='GRA-A2-12'){
   check(reviewed[0]?.querySelector('legend')?.textContent?.trim().startsWith('3.'),'incorrect question first, original number retained');
   check(reviewed[0]?.textContent?.includes('Incorrect · Review explanation'),'incorrect feedback remains available');
  }
  if(lesson==='GRA-A1-08'){
   const guidedPanel=mount.querySelector('[aria-label="Guided interactive repair"]');
   check(!!guidedPanel&&!!reviewed[0]&&!!(guidedPanel.compareDocumentPosition(reviewed[0])&Node.DOCUMENT_POSITION_FOLLOWING),'guided practice precedes long answer review');
   await click('Open guided practice');
   await until(()=>!!mount.querySelector('[data-sle-token]'),'guided sequence');
  }
  const savedBeforeRetake=JSON.stringify(await request());
  await click('Retake lesson');
  await until(()=>!!button('Submit my work'),'retake');
  await pause(1150); // longer than the autosave debounce: no first answer yet
  check(JSON.stringify(await request())===savedBeforeRetake,'retake preview must not create empty saved work');
  check(mount.innerText.includes('Practice · not saved'),'temporary retake state shown honestly');
  root.unmount();
 }
 for(const lessonId of ['SPE-A2-02','PRO-A2-03']){
  const id='browser-138-'+lessonId;
  await request({action:'start',lessonId,id});
  await rejects(()=>foundationRequest('/api/foundation?guided='+id),'pilot pre-submit guided response');
  const answers=fullAnswers(revised,lessonId);
  delete answers[revised.lessons.find(l=>l.id===lessonId)!.activities.at(-1)!.id];
  await request({action:'draft',id,answers});
  const root=createRoot(mount);root.render(<Route lesson={lessonId}/>);
  await until(()=>!!mount.querySelector('[aria-label="Practice shortcut"] button'),'pilot notes loaded');
  if(lessonId==='SPE-A2-02'){
   check(mount.innerText.includes('A locker that will not open')&&!!mount.querySelector('.sle-oral-language')&&!mount.innerText.includes('Room 18'),'current SPE teaching model');
   const model=mount.querySelector<HTMLAudioElement>('[aria-label="Speaking model audio"] audio')!;
   check(model?.getAttribute('src')==='/foundation-audio/SPE-A2-02-MODEL-01-v1.mp3','exact SPE model rendered');
   const asset=await originalFetch(model.src);check(asset.ok&&asset.headers.get('content-type')==='audio/mpeg','exact SPE model served');
   const audioBytes=await asset.arrayBuffer();
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',audioBytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
   check(audioBytes.byteLength===176640&&sha==='561ab68c3b884a50c2e51b43716f1a65fc9662b05ec13ccd3747a03d1a669f3e','real SPE audio bytes in browser');
   const before=JSON.stringify(await request());
   await click('Practise the conversation');await until(()=>!!mount.querySelector('[aria-label="Interactive dialogue"]'),'pre-challenge guided dialogue');
   check(!!mount.querySelector('[aria-label="Listen to the staff member"]'),'optional voice control');
   check(JSON.stringify(await request())===before,'pre-challenge practice must not write');
  }
  else{
   check(!!mount.querySelector('.gdp-table-scroll table')&&!!mount.querySelector('[aria-label="Pronunciation model audio"] audio')&&mount.innerText.includes('Notice voicing (optional)'),'PRO rule table, audio and disclosure');
   const optional=[...mount.querySelectorAll('details')].find(d=>d.querySelector('summary')?.textContent?.includes('Notice voicing'));check(optional&&!optional.open,'voicing collapsed');
   const audio=mount.querySelector<HTMLAudioElement>('[aria-label="Pronunciation model audio"] audio')!;check(audio.getAttribute('src')==='/pronunciation-audio/PRO-A2-03-v1.mp3','exact model in notes');
   const speech=window.speechSynthesis;if(speech&&typeof SpeechSynthesisUtterance!=='undefined'){
    let spoken='';const original=Object.getOwnPropertyDescriptor(speech,'speak');
    Object.defineProperty(speech,'speak',{configurable:true,value:(u:SpeechSynthesisUtterance)=>{spoken=u.text}});
    mount.querySelector<HTMLButtonElement>('[aria-label="Browser voice: wanted"]')!.click();
    await until(()=>spoken==='wanted','browser TTS requested exact approved word');
    if(original)Object.defineProperty(speech,'speak',original);else Reflect.deleteProperty(speech,'speak');
   }
  }
  await click('Resume practice');
  check(!button('Open guided practice'),'pilot guided UI before submission');
  if(lessonId==='SPE-A2-02'){
   const partA=mount.querySelector<HTMLElement>('[aria-label="Guided practice"]');
   const partB=mount.querySelector<HTMLElement>('.sle-speaking-independent-heading');
   check(!!partA&&!!partB&&partA.textContent?.includes('Part A. Guided practice')&&partB.textContent==='Part B. Speak on your own','Speaking two distinct parts');
   check(mount.innerText.includes('art workshop')&&!mount.innerText.includes('Which activity are you looking for?'),'Q5 revised scenario renders');
   const self=mount.querySelector<HTMLDetailsElement>('.sle-speaking-self-check');
   check(!!self&&!self.open,'Speaking checklist initially closed');
   check(self!.textContent?.includes('I responded appropriately to the help I received.'),'Q5 reviewed self-check rendered');
   const summary=self!.querySelector<HTMLElement>('summary')!;
   summary.click();await until(()=>self!.open,'Speaking checklist opens');
   const first=self!.querySelector<HTMLInputElement>('input[type=checkbox]')!;
   first.click();check(first.checked,'Speaking checklist interactive');
   summary.click();await until(()=>!self!.open,'Speaking checklist closes');
   summary.click();await until(()=>self!.open,'Speaking checklist reopens');
   check(first.checked,'Speaking checklist retains in-view choice');
  }
  if(lessonId==='PRO-A2-03'){
   await until(()=>!!mount.querySelector('[aria-label="Pronunciation model audio"] audio'),'approved PRO player');
   check(!!mount.querySelector('[aria-label="Listen and choose (optional)"]'),'formative PRO in real lesson');
  }
  await click('Submit my work');
  await until(()=>!!button('Open guided practice'),'pilot guided UI after objective submission');
  check(mount.innerText.includes(lessonId==='SPE-A2-02'?'Speaking practice is ungraded.':'Pronunciation practice is ungraded.')&&!mount.innerText.includes('saved as unassessed practice')&&!mount.innerText.includes('Your own response or planning note'),'blank oral practice label');
  const saved=(await request()).attempts.find((a:AcademicAttempt)=>a.id===id);
  check(saved?.status==='scored'&&saved.evidence.length===0&&saved.results?.filter((q:{correct:boolean|null})=>q.correct===true).length===(lessonId==='SPE-A2-02'?4:5),'pilot objective and no oral evidence');
  await click('Open guided practice');
  const binding=interactiveReleases.find(b=>b.manifest.version===live.version)!;
  const group=binding.manifest.guidedGroups.find(g=>g.lessonId===lessonId)!;
  if(group.kind==='sequence'){
   for(const token of group.accepted[0]){
    const selector='[data-sle-token="'+token+'"]';
    await until(()=>!!mount.querySelector(selector),'dialogue tile');
    (mount.querySelector(selector) as HTMLButtonElement).click();
    await until(()=>!!mount.querySelector(selector+'[data-sle-drop="tile"]'),'dialogue tile moved');
   }
  }else if(group.kind==='sort'){
   for(const card of group.items){
    const selector='[data-sle-card="'+card.id+'"]';
    await until(()=>!!mount.querySelector(selector),'sound card');
    (mount.querySelector(selector) as HTMLButtonElement).click();
    const zone='[data-sle-drop="zone"][data-drop-id="'+group.key[card.id]+'"]';
    await until(()=>!!mount.querySelector<HTMLButtonElement>(zone+' button.sle-zone-label:not(:disabled)'),'sound category enabled');
    mount.querySelector<HTMLButtonElement>(zone+' button.sle-zone-label')!.click();
    await until(()=>!!mount.querySelector(zone+' '+selector),'sound card assigned');
   }
  }else throw Error('Unexpected pilot interaction');
  await click('Check practice');
  await until(()=>!!button('Try again')&&mount.innerText.includes('Try it yourself (optional).'),'pilot feedback and transfer');
  if(lessonId==='SPE-A2-02'){
   const dialogue=mount.querySelector<HTMLElement>('[aria-label="Interactive dialogue"]')!;
   check(!!dialogue&&!dialogue.innerText.includes('Have you looked at the map?')&&!dialogue.innerText.includes('Do you have a map?'),'future turns hidden');
   const choose=async(text:string)=>{const b=[...dialogue.querySelectorAll('button')].find(x=>x.textContent?.trim()===text&&!x.disabled);check(!!b,'dialogue option '+text);b!.click();await pause(30)};
   await choose('I like reading books.');check(dialogue.innerText.includes('Try again.')&&!dialogue.innerText.includes('Have you looked at the map?'),'wrong answer stays on turn');
   await choose('Excuse me. I can\'t find the book stall.');await choose('Continue conversation');
   await until(()=>dialogue.innerText.includes('Have you looked at the map?'),'branch 2A');
   await choose('Yes, I have. Could you show me where the stall is?');await choose('Continue conversation');
   await choose('Thank you. That would be very helpful.');await choose('Continue conversation');
   await until(()=>dialogue.innerText.includes('Conversation complete.'),'dialogue completed');
   await choose('Practise again');
   await choose('Could you tell me where the book stall is, please?');await choose('Continue conversation');
   await until(()=>dialogue.innerText.includes('Of course. Do you have a map?'),'branch 2B');
   await choose('Yes. Could you mark the stall on it, please?');await choose('Continue conversation');
   await choose('Thanks! Could you take me there, please?');await choose('Continue conversation');
   await until(()=>dialogue.innerText.includes('Conversation complete.'),'alternate dialogue completed');
  }else{
   const self=mount.querySelector<HTMLElement>('.sle-oral-check')!;
   const choices=[...self.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];check(choices.length===4,'PRO self-check choices');
   choices[2].click();choices[3].click();await until(()=>choices[2].checked&&choices[3].checked,'self-check selected');
   const checkButton=[...self.querySelectorAll('button')].find(b=>b.textContent==='Check practice');checkButton!.click();
   await until(()=>self.innerText.includes('Want ends in /t/'),'PRO self-check feedback');
  }
  const after=(await request()).attempts.find((a:AcademicAttempt)=>a.id===id);
  check(JSON.stringify(saved)===JSON.stringify(after),'guided UI mutated stored attempt');
  await click('Retake lesson');
  await until(()=>!!button('Submit my work'),'pilot retake');
  check(!button('Open guided practice'),'guided not leaked into retake');
  root.unmount();
 }
 // Optional formative practice: real React DOM, mocked synthesis events only.
 if(typeof window.speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined'){
  const voice=window.speechSynthesis,oldSpeak=Object.getOwnPropertyDescriptor(voice,'speak'),oldCancel=Object.getOwnPropertyDescriptor(voice,'cancel');
  let utterance:SpeechSynthesisUtterance|undefined;
  const originalAttempts=JSON.stringify(await request());
  const root=createRoot(mount);
  try{
   Object.defineProperty(voice,'speak',{configurable:true,value:(u:SpeechSynthesisUtterance)=>{utterance=u}});
   Object.defineProperty(voice,'cancel',{configurable:true,value:()=>{}});
   root.render(<ProGuidedListen/>);
   await click('Start listening practice');
   await until(()=>mount.innerText.includes('Word 1 of 6'),'formative group begins');
   check(!button('Check answer')&&!mount.innerText.includes('stayed'),'no pre-play check or spelling cue');
   for(const item of proGuidedListen.items){
    await click('Listen to the word');
    await until(()=>utterance?.text===item.word,'exact browser voice request');
    check(!mount.innerText.toLowerCase().includes(item.word)&&!button('Check answer'),'hidden spelling and unfinished utterance');
    if(item.id.endsWith('-B')){
     utterance!.onerror?.call(utterance!,new Event('error') as SpeechSynthesisErrorEvent);
     await until(()=>mount.innerText.includes('Browser voice is unavailable or interrupted'),'honest audio error');
     check(!button('Check answer')&&!mount.innerText.includes(item.word),'failure remains unassessed');
     await click('Skip this word');utterance=undefined;continue;
    }
    utterance!.onend?.call(utterance!,new Event('end') as SpeechSynthesisEvent);
    const radio=Array.from(mount.querySelectorAll<HTMLInputElement>('input[type=radio]')).find(r=>r.value===item.key)!;
    await until(()=>!radio.disabled,'formative choice unlocked');
    radio.click();await click('Check answer');
    await until(()=>mount.innerText.includes(item.feedback),'exact formative feedback');
    check(mount.innerText.includes('Correct.'),'correct feedback');
    await click('Next word');utterance=undefined;
   }
   await until(()=>mount.innerText.includes('Practice complete.'),'formative finish');
   await click('Practise again');
   await until(()=>mount.innerText.includes('Word 1 of 6')&&!mount.innerText.includes('stayed'),'reset clears prior cue');
   check(JSON.stringify(await request())===originalAttempts,'formative practice must not mutate catalog or attempts');
  }finally{root.unmount();if(oldSpeak)Object.defineProperty(voice,'speak',oldSpeak);else Reflect.deleteProperty(voice,'speak');if(oldCancel)Object.defineProperty(voice,'cancel',oldCancel);else Reflect.deleteProperty(voice,'cancel')}
 }
 // Representative real route for new SPE, A2 PRO and B1 fallback; all source rows checked above.
 for(const lessonId of ['SPE-A1-01','PRO-A2-01','PRO-B1-02']){
  const before=JSON.stringify(await request());const root=createRoot(mount);root.render(<Route lesson={lessonId}/>);
  try{
   await until(()=>!!mount.querySelector('[aria-label="Lesson notes"]'),'Phase2 notes '+lessonId);
   if(lessonId.startsWith('SPE-')){
    const asset=phase2Media.assets.find(a=>a.lessonId===lessonId)!;
    const model=mount.querySelector<HTMLAudioElement>('[aria-label="Speaking model audio"] audio');
    check(model?.getAttribute('src')===asset.url,'Phase2 audio mapped');
    const response=await originalFetch(asset.url);check(response.ok&&response.headers.get('content-type')==='audio/mpeg','Phase2 audio served');
    const bytes=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
    check(hash===asset.sha256&&bytes.byteLength===asset.bytes,'Phase2 served exact audio');
    await click('Practise the conversation');await until(()=>!!mount.querySelector('[aria-label="Interactive dialogue"]'),'Phase2 dialogue mounted');
    const dlg=mount.querySelector<HTMLElement>('[aria-label="Interactive dialogue"]')!;
    const wrong=[...dlg.querySelectorAll<HTMLButtonElement>('fieldset button')][2];wrong.click();await until(()=>dlg.innerText.includes('Try again.'),'Phase2 wrong stays');
    const accepted=[...dlg.querySelectorAll<HTMLButtonElement>('fieldset button')][0];accepted.click();await click('Continue conversation');
    await until(()=>dlg.innerText.includes('What do you like reading?'),'Phase2 route branch');
   }
   check(JSON.stringify(await request())===before,'Phase2 notes and guided preview write nothing');
   await click('Start practice');await until(()=>!!button('Submit my work'),'Phase2 practice mounted');
   if(lessonId==='PRO-A2-01')check(!!mount.querySelector('[aria-label="Listen and choose (optional)"]'),'A2 guided listening real route');
   if(lessonId==='PRO-B1-02')check(!!mount.querySelector('[aria-label="Listen and notice (optional)"]')&&!mount.querySelector('[aria-label="Listen and choose (optional)"]'),'B1 no artificial segmented quiz');
   await pause(1150);check(JSON.stringify(await request())===before,'Phase2 view and no-op practice create no saved attempt');
  }finally{root.unmount()}
 }
 if(typeof window.speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined'){
  const voice=window.speechSynthesis,oldSpeak=Object.getOwnPropertyDescriptor(voice,'speak'),oldCancel=Object.getOwnPropertyDescriptor(voice,'cancel');
  const before=JSON.stringify(await request());let utterance:SpeechSynthesisUtterance|undefined;const root=createRoot(mount);
  try{
   Object.defineProperty(voice,'speak',{configurable:true,value:(u:SpeechSynthesisUtterance)=>{utterance=u}});Object.defineProperty(voice,'cancel',{configurable:true,value:()=>{}});
   root.render(<Phase2GuidedListen lessonId="PRO-A2-01" audio={null}/>);
   await click('Start listening practice');const item=phase2Guide('PRO-A2-01')!.items[0];await click('Listen to the word');
   await until(()=>utterance?.text===item.spoken,'Phase2 exact TTS request');
   check(!mount.innerText.includes(item.spoken)&&!button('Check answer'),'Phase2 no pre-end spelling or check');
   utterance!.onend?.call(utterance!,new Event('end') as SpeechSynthesisEvent);
   const radio=[...mount.querySelectorAll<HTMLInputElement>('input[type=radio]')].find(r=>r.value===item.key)!;await until(()=>!radio.disabled,'Phase2 choice enabled');radio.click();await click('Check answer');await until(()=>mount.innerText.includes(item.reveal),'Phase2 reviewed reveal');
   check(JSON.stringify(await request())===before,'Phase2 formative no persistence');
  }finally{root.unmount();if(oldSpeak)Object.defineProperty(voice,'speak',oldSpeak);else Reflect.deleteProperty(voice,'speak');if(oldCancel)Object.defineProperty(voice,'cancel',oldCancel);else Reflect.deleteProperty(voice,'cancel')}
 }
 // Isolated pilot: synthetic transcript and provider only. Never call real speech or Gemini.
 {
  const requestSample={history:[{learner:'I need help.',partner:'Yes?'},{learner:'I cannot find the room.',partner:'It is upstairs.'}],learner:'Thank you.',finish:true};
  const valid={reply:'You are welcome.',feedback:{summary:'You asked for help.',criteria:pilotCriteria.map((criterion,i)=>({criterion,status:i===0?'observed':'not-yet',evidence:i===0?'I need help.':'',tip:'Keep it clear.'})),corrections:[]}};
  check(!!validatePilotReply(valid,requestSample),'pilot valid feedback');
  check(!validatePilotReply({...valid,feedback:{...valid.feedback,score:10}},requestSample),'pilot rejects numerical score');
  check(!validatePilotReply({...valid,feedback:{...valid.feedback,criteria:valid.feedback.criteria.map((x,i)=>i===0?{...x,evidence:'invented evidence'}:x)}},requestSample),'pilot rejects invented evidence');
  check(!buildPilotRequest({...requestSample,history:[],finish:true}),'pilot rejects premature feedback');
  check(!buildPilotRequest({...requestSample,history:[...requestSample.history,...requestSample.history]}),'pilot turn cap');
  const before=JSON.stringify(await request());const root=createRoot(mount);let requests=0,captureCalls=0,failNext=false;
  const synth=window.speechSynthesis;const originals=['speak','cancel','getVoices'].map(name=>[name,Object.getOwnPropertyDescriptor(synth,name)] as const);const originalUtterance=Object.getOwnPropertyDescriptor(window,'SpeechSynthesisUtterance');let spoken:SpeechSynthesisUtterance|undefined;let localVoice=true;
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(public text:string){}}});
  Object.defineProperty(synth,'getVoices',{configurable:true,value:()=>localVoice?[{lang:'en-GB',localService:true} as SpeechSynthesisVoice]:[{lang:'en-GB',localService:false} as SpeechSynthesisVoice]});Object.defineProperty(synth,'speak',{configurable:true,value:(u:SpeechSynthesisUtterance)=>{spoken=u}});Object.defineProperty(synth,'cancel',{configurable:true,value:()=>{}});
  let finalCapture:((text:string)=>void)|null=null,finishCapture:(()=>void)|null=null;
  const capture:Capture=(onFinal,_onFailure,onEnd)=>{captureCalls++;finalCapture=onFinal;finishCapture=onEnd;return {stop:()=>onEnd(),abort:()=>{}}};
  const provider=createPilotProvider({available:true,model:'synthetic',async generateJSON(input){requests++;if(failNext){failNext=false;throw Error('synthetic unavailable')}const r=input.userPayload;const learner=String(r.learner);return {reply:'The art workshop is upstairs.',feedback:r.finish?{summary:'You asked for help.',criteria:pilotCriteria.map((criterion,i)=>({criterion,status:i===0?'observed':'not-yet',evidence:i===0?learner:'',tip:'Use a clear polite request.'})),corrections:[]}:null}}});
  try{
   root.render(<Route lesson="SPE-A2-02" speakingPilot={{provider,capture}}/>);
   await until(()=>!!mount.querySelector('[aria-label="Practice shortcut"] button'),'pilot route notes');
   check(!mount.querySelector('[aria-label="Optional AI conversation"]'),'pilot not in notes');
   await click('View saved result');await until(()=>!!button('Retake lesson'),'historical result still available');
   check(!mount.querySelector('[aria-label="Optional AI conversation"]'),'pilot not in submitted result');await click('Retake lesson');
   await until(()=>!!button('Practise with AI (optional)'),'pilot Part B route');await click('Practise with AI (optional)');
   const anyButton=(label:string)=>[...mount.querySelectorAll('button')].find(b=>b.textContent?.trim()===label);
   await until(()=>!!anyButton('Start conversation'),'pilot mounted');check(anyButton('Start conversation')?.disabled&&requests===0&&captureCalls===0,'no implicit consent or traffic');
   const consent=mount.querySelector<HTMLInputElement>('[aria-label="Speaking conversation pilot"] input[type=checkbox]')!;consent.click();await click('Start conversation');
   await until(()=>!!anyButton('Speak'),'pilot microphone option');check(anyButton('Speak')?.disabled,'mic consent separate');
   const panel=mount.querySelector<HTMLElement>('[aria-label="Speaking conversation pilot"]')!;panel.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
   localVoice=false;await click('Listen to staff');await until(()=>mount.innerText.includes('No local English voice is available.'),'pilot no cloud fallback');check(!spoken,'no remote synthesis request');localVoice=true;
   await click('Listen to staff');await until(()=>spoken?.text==='Hello! Can I help you?','pilot local opening voice');check(anyButton('Speak')?.disabled&&captureCalls===0,'mic blocked during playback');
   spoken!.onend?.call(spoken!,new Event('end') as SpeechSynthesisEvent);await click('Speak');check(captureCalls===1&&requests===0,'capture does not send');
   (finalCapture as unknown as (v:string)=>void)('Excuse me. I cannot find the art workshop.');(finishCapture as unknown as ()=>void)();
   await until(()=>!!panel.querySelector<HTMLTextAreaElement>('textarea')?.value.includes('art workshop'),'final transcript for confirmation');
   check(requests===0,'transcript not automatically sent');
   await click('Send confirmed reply');await until(()=>mount.innerText.includes('1 of 3 learner turns'),'first accepted turn');
   await click('Listen to staff');await until(()=>spoken?.text==='The art workshop is upstairs.','pilot reply voice');await click('Stop playback');
   for(const [index,value] of ['Could you tell me where it is?','Thank you for your help.'].entries()){
    await click('Speak');(finalCapture as unknown as (v:string)=>void)(value);(finishCapture as unknown as ()=>void)();await until(()=>panel.querySelector<HTMLTextAreaElement>('textarea')?.value===value,'next confirmed text');
    await click('Send confirmed reply');await until(()=>mount.innerText.includes((index+2)+' of 3 learner turns'),'reply settled');
   }
   await until(()=>!!mount.querySelector('[aria-label="Conversation feedback"]'),'final feedback');check(requests===3&&mount.innerText.includes('No pronunciation, fluency, CEFR or lesson score.'),'three bounded requests and explicit evidence boundary');
   check(JSON.stringify(await request())===before,'pilot must not write learner state');
   await click('End conversation / clear text');await until(()=>!!anyButton('Start conversation'),'pilot reset');check(!mount.innerText.includes('Thank you for your help.'),'pilot clears transcript');
   // Repeat with four typed turns and one provider failure. No microphone required.
   const select=panel.querySelector<HTMLElement>('select');
   if(!select)throw Error('pilot turn selector missing');
   const setSelect=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(select),'value')?.set;
   if(!setSelect)throw Error('native select value setter missing');
   setSelect.call(select,'4');select.dispatchEvent(new Event('change',{bubbles:true}));
   panel.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();await click('Start conversation');
   await until(()=>panel.innerText.includes('0 of 4 learner turns'),'four-turn selection');
   const typeReply=async(value:string)=>{
    const input=panel.querySelector<HTMLTextAreaElement>('textarea')!;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(input,value);
    input.dispatchEvent(new Event('input',{bubbles:true}));await until(()=>!!button('Send confirmed reply'),'typed reply ready');
   };
   failNext=true;await typeReply('Hello.');await click('Send confirmed reply');
   await until(()=>panel.innerText.includes('No usable reply was returned.'),'provider failure shown');
   check(panel.querySelector<HTMLTextAreaElement>('textarea')?.value==='Hello.'&&panel.innerText.includes('0 of 4 learner turns')&&!panel.querySelector('[aria-label="Conversation feedback"]'),'failure preserves text and turn; no invented feedback');
   await click('Send confirmed reply');await until(()=>panel.innerText.includes('1 of 4 learner turns'),'retry advances once');
   for(const [index,value] of ['Art workshop.','OK.','Yes, please.'].entries()){
    await typeReply(value);await click('Send confirmed reply');await until(()=>panel.innerText.includes((index+2)+' of 4 learner turns'),'four-turn reply settled');
   }
   await until(()=>!!panel.querySelector('[aria-label="Conversation feedback"]'),'four-turn feedback');
   check(requests===8&&captureCalls===3,'four typed turns plus one failed call, no new mic capture');
   check(panel.innerText.includes('Short answers are fine when they fit the conversation.'),'reviewer optional encouragement');
   check(JSON.stringify(await request())===before,'four-turn failure/retry no learner writes');
   await click('Return to solo practice');await until(()=>!mount.querySelector('[aria-label="Speaking conversation pilot"]'),'pilot unmounted; solo practice retained');
  }finally{root.unmount();for(const [name,desc] of originals){if(desc)Object.defineProperty(synth,name,desc);else Reflect.deleteProperty(synth,name)}if(originalUtterance)Object.defineProperty(window,'SpeechSynthesisUtterance',originalUtterance);else Reflect.deleteProperty(window,'SpeechSynthesisUtterance')}
 }
 const backup=await exportLocalRecoveryV2();
 await verifyLocalRecoveryV2(backup.text);
 mount.remove();window.fetch=originalFetch;
 // Native component serialization.
 const view=await service.lesson('GRA-A2-12',candidate.schema_version);
 const error=view.lesson.interactivePractice!.find(g=>g.kind==='error') as IndependentInteraction;
 let current='';
 function Harness(){const [raw,setRaw]=useState('');return <NativeInteractiveQuestion group={error} raw={raw} onChange={v=>{current=v;setRaw(v)}} disabled={false} showVi={true}/>}
 createRoot(document.getElementById('app')!).render(<Harness/>);
 await until(()=>!!Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='practises'),'native error repair did not mount');
 Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='practises')!.click();
 await until(()=>current.includes('w2')&&!!document.querySelector('input'),'native selection did not serialize');
 const input=document.querySelector('input')!;
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'practice');
 input.dispatchEvent(new Event('input',{bubbles:true}));
 await until(()=>current.includes('practice'),'native correction did not serialize');
 check(current===encodePilotValue(error,{id:'w2',repair:'practice'}),'native response contract');
}
run().then(()=>{document.getElementById('sle-test-result')!.textContent='PASS_INTERACTIVE_SERVICE'}).catch(e=>{document.getElementById('sle-test-result')!.textContent='FAIL_INTERACTIVE_SERVICE '+String(e)});
