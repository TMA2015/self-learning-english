import {checkSpeakingConversation} from './speaking-conversation-checks';
import {foundationRequest} from '../infrastructure/browser/client-services';
import {exportLocalRecoveryV2,verifyLocalRecoveryV2} from '../infrastructure/browser/local-recovery';
import {FoundationDemo} from '../app/foundation';
import {ConversationStudio} from '../app/speaking-conversation';
import activeRelease from '../content/active-release.json';
import activeSource from '../content/active-curriculum.json';
import {Stage3Recall,Stage3TransferPractice} from '../app/curriculum2-stage3-practice';
import {stage3TransferForUnit} from '../domain/curriculum2-stage3-delivery';
import stage3Media from '../content/foundation-audio-1.42.0.json';
import {ListeningDictationPractice} from '../app/listening-dictation';
import {buildTurnDictationSheet,dictationDialogueExtension,dictationWholeTrackExtension,verifiedWholeTrackReplay} from '../domain/listening-dictation';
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
import {modelSync,activeModelSentence,activeModelWord,validateModelSync,sentenceStop} from '../domain/lexivoice-model-sync';
import {pronunciationModelReplay} from '../domain/pronunciation-model-replay';
import {resolveVocabularyGames} from '../domain/vocabulary-games';
import vocabularyGamesSource from '../content/vocabulary-knowledge-v23.json';
import {interactiveReleases} from '../domain/interactive-release';
import fixture from './fixtures/interactive-practice-pilot.json';
import '../app/globals.css';
import '../app/foundation-practice-compact.css';

const check=(condition:unknown,message:string)=>{if(!condition)throw Error(message)};
async function rejects(action:()=>Promise<unknown>,message:string){let rejected=false;try{await action()}catch{rejected=true}check(rejected,message)}
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(predicate:()=>boolean,message:string){for(let i=0;i<200;i++){if(predicate())return;await pause(20)}throw Error(message)}
const qaStage=(name:string)=>{document.getElementById('sle-test-result')!.textContent='QA_STAGE '+name};
async function run(){
 qaStage('service startup');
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
 check(live.version===activeRelease.version&&live.curriculum1Projection===live.version,'exact active bundle');
 check(live.lessons.length===activeRelease.lessons,'active catalog count');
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
 function Route({lesson}:{lesson:string}){const [id,setId]=useState(lesson);return <FoundationDemo skill={lesson.startsWith('SPE-')?'speaking':lesson.startsWith('PRO-')?'pronunciation':lesson.startsWith('VOC-')?'vocabulary':'grammar'} requestedLessonId={id} onRequestedLessonHandled={()=>setId('')}/>}
 const button=(text:string)=>Array.from(mount.querySelectorAll('button')).find(b=>(b.textContent?.trim()===text||b.getAttribute('aria-label')===text)&&!b.disabled);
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
  await until(()=>!!mount.querySelector(lessonId==='SPE-A2-02'?'[aria-label="Speaking practice"]':'[aria-label="Practice shortcut"] button'),'pilot notes loaded');
  if(lessonId==='SPE-A2-02'){
   check(mount.innerText.includes('locker')&&!!mount.querySelector('[aria-label="Lesson steps"]')&&!mount.innerText.includes('Room 18'),'current SPE teaching model');
   const model=mount.querySelector<HTMLAudioElement>('[aria-label="Speaking model audio"] audio')!;
   check(model?.getAttribute('src')==='/foundation-audio/SPE-A2-02-MODEL-01-v1.mp3','exact SPE model rendered');
   const asset=await originalFetch(model.src);check(asset.ok&&asset.headers.get('content-type')==='audio/mpeg','exact SPE model served');
   const audioBytes=await asset.arrayBuffer();
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',audioBytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
   check(audioBytes.byteLength===176640&&sha==='561ab68c3b884a50c2e51b43716f1a65fc9662b05ec13ccd3747a03d1a669f3e','real SPE audio bytes in browser');
   const before=JSON.stringify(await request());
   await click('Next: Check →');await click('Next: Echo →');await click('Next: Guided →');await until(()=>mount.innerText.includes('Guided Speaking'),'pre-challenge guided speaking');
   await click('Next: Role-play →');await until(()=>!!mount.querySelector('[aria-label="Conversation messages"]'),'scripted conversation');
   check(!!mount.querySelector('[aria-label="Reply"]')||!!mount.querySelector('[aria-label="Review or type your reply"]'),'optional typed control');
   const checkTab=mount.querySelectorAll<HTMLButtonElement>('[aria-label="Lesson steps"] button')[1];checkTab.click();await until(()=>mount.innerText.includes('Check speaking choices'),'return to canonical check');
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
  if(lessonId==='SPE-A2-02'){
   check(!button('Resume practice')&&!button('Go to practice')&&mount.querySelectorAll('.q-card input[type=radio]').length>0,'inline Check with no old page detour');
   check(!mount.querySelector('[aria-label="Guided practice"]')&&mount.textContent?.includes('Optional speaking note'),'canonical optional note without duplicate practice');
   const note=mount.querySelector<HTMLDetailsElement>('details.q-card')!;note.open=true;check(note.innerText.includes('art workshop')&&!note.innerText.includes('Which activity are you looking for?'),'Q5 revised canonical note renders');note.open=false;
   check(!mount.querySelector('.q-feedback')&&mount.querySelectorAll('.q-card input:checked').length===4,'restored exact draft without pre-submit feedback');
   await click('Next: Echo →');await click('Next: Guided →');
   const self=mount.querySelector<HTMLElement>('.check-list')!;
   check(self?.textContent?.includes('I responded appropriately to the help I received.'),'reviewed Guided self-check rendered');
   const first=self.querySelector<HTMLInputElement>('input[type=checkbox]')!;first.click();check(first.checked,'Speaking checklist interactive');
   mount.querySelectorAll<HTMLButtonElement>('[aria-label="Lesson steps"] button')[1].click();
   await until(()=>!!button('Submit my work'),'return to same canonical Check');
   check(mount.querySelectorAll('.q-card input:checked').length===4,'saved draft retained on step switch');
  }else await click('Resume practice');
  check(!button('Open guided practice'),'pilot guided UI before submission');
  if(lessonId==='PRO-A2-03'){
   await until(()=>!!mount.querySelector('[aria-label="Pronunciation model audio"] audio'),'approved PRO player');
   check(!!mount.querySelector('[aria-label="Listen and choose (optional)"]'),'formative PRO in real lesson');
  }
  await click('Submit my work');
  await until(()=>!!button('Open guided practice'),'pilot guided UI after objective submission');
  check((lessonId==='SPE-A2-02'?mount.textContent:mount.innerText)?.includes(lessonId==='SPE-A2-02'?'Speaking practice is ungraded.':'Pronunciation practice is ungraded.')&&!mount.innerText.includes('saved as unassessed practice')&&!mount.innerText.includes('Your own response or planning note'),'blank oral practice label');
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
 // LexiVoice pilot: all exact original assets and full metadata contract, no generated word alignment claim.
 let syncSentences=0,syncWords=0;
 for(const asset of phase2Media.assets){
  const sync=modelSync({url:asset.url,duration:asset.duration});check(!!sync,'LexiVoice exact model '+asset.assetId);if(!sync)throw Error('Missing sync');
  syncSentences+=sync.sentences.length;syncWords+=sync.sentences.reduce((n,s)=>n+s.words.length,0);
  check(!modelSync({url:asset.url,duration:asset.duration+1})&&!modelSync({url:asset.url+'?other',duration:asset.duration}),'LexiVoice wrong asset rejection');
  const response=await originalFetch(asset.url);const data=await response.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(n=>n.toString(16).padStart(2,'0')).join('');
  check(response.ok&&hash===asset.sha256&&data.byteLength===asset.bytes,'LexiVoice exact served MP3 '+asset.assetId);
  const invalid=JSON.parse(JSON.stringify(sync));invalid.sentences[0].words[0].endSec=999;
  check(!validateModelSync(invalid,asset.source,sync.settings.speed,asset.duration),'LexiVoice malformed timing rejected');
  for(const s of sync.sentences){check(activeModelSentence(sync,s.speechStartSec)===s.index&&activeModelWord(s,s.words[0].startSec)===0,'LexiVoice timeline');check(sentenceStop(s,asset.duration)<= (s.index===sync.sentences.length-1?asset.duration:s.pauseEndSec)&&sentenceStop(s,asset.duration)>=s.speechEndSec,'LexiVoice sentence stop');if(s.pauseEndSec>s.speechEndSec)check(activeModelWord(s,(s.speechEndSec+s.pauseEndSec)/2)===-1,'LexiVoice silence word highlight')}
 }
 check(syncSentences===39&&syncWords===269,'LexiVoice exact counts');
 console.log('PASS_LEXIVOICE_SYNC_5_MODELS_39_SENTENCES_269_ESTIMATED_WORDS');
 // Representative actual route for SPE and Pronunciation A2/B1. Only isolated original audio URLs allowed.
 const phase2BlockedFetch=window.fetch;
 for(const lessonId of ['SPE-A1-01','PRO-A2-01','PRO-B1-02']){
  const before=JSON.stringify(await request());const root=createRoot(mount);
  let wrongBytes=false,tamperedPro=false;
  if(lessonId.startsWith('PRO-'))window.fetch=async(input,init)=>{
   const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);
   if(url.origin!==location.origin||url.pathname!=='/pronunciation-audio/'+lessonId+'-v1.mp3')return phase2BlockedFetch(input,init);
   const response=await originalFetch(input,init);
   if(!wrongBytes||!response.ok)return response;
   const bytes=new Uint8Array(await response.arrayBuffer());check(bytes.length>=10000,'PRO exact recording bytes before fault injection');
   bytes[bytes.length-1]^=1;tamperedPro=true;return new Response(bytes,{status:200,headers:response.headers});
  };
  root.render(<Route lesson={lessonId}/>);
  try{
   await until(()=>!!mount.querySelector(lessonId.startsWith('SPE-')?'[aria-label="Speaking practice"]':'[aria-label="Lesson notes"]'),'Current notes '+lessonId);
   if(lessonId.startsWith('SPE-')){
    const asset=phase2Media.assets.find(a=>a.lessonId===lessonId)!;
    const model=mount.querySelector<HTMLAudioElement>('[aria-label="Speaking model audio"] audio');
    check(model?.getAttribute('src')===asset.url,'Phase2 audio mapped');
    const response=await originalFetch(asset.url);check(response.ok&&response.headers.get('content-type')==='audio/mpeg','Phase2 audio served');
    const bytes=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
    check(hash===asset.sha256&&bytes.byteLength===asset.bytes,'Phase2 served exact audio');
    const panel=mount.querySelector<HTMLElement>('[aria-label="Synchronized model practice"]')!;
    check(!!panel&&!panel.querySelector('select')&&panel.innerText.includes("I'm Alex."),'LexiVoice visible direct sentence controls');
    let simulatedTime=0,simulatedPaused=true;
    Object.defineProperties(model!,{duration:{configurable:true,get:()=>asset.duration},currentTime:{configurable:true,get:()=>simulatedTime,set:(v:number)=>{simulatedTime=v}},paused:{configurable:true,get:()=>simulatedPaused},seeking:{configurable:true,get:()=>false},play:{configurable:true,value:()=>{simulatedPaused=false;return Promise.resolve()}},pause:{configurable:true,value:()=>{simulatedPaused=true}}});
    model!.dispatchEvent(new Event('loadedmetadata'));
    const rowButton=(label:string)=>panel.querySelector<HTMLButtonElement>('button[aria-label="'+label+'"]')!;
    await until(()=>!!rowButton('Play sentence 1')&&!rowButton('Play sentence 1').disabled,'LexiVoice row controls enabled');
    rowButton('Play sentence 2').click();await until(()=>Math.abs(simulatedTime-.886)<.001&&!simulatedPaused,'LexiVoice direct second sentence');
    rowButton('Play sentence 1').click();await until(()=>simulatedTime===0&&!simulatedPaused,'LexiVoice first sentence starts');
    simulatedTime=.25;model!.dispatchEvent(new Event('timeupdate'));
    await until(()=>mount.querySelector('[data-model-active-word]')?.textContent==='Hi!','LexiVoice word highlight');
    simulatedTime=.6;model!.dispatchEvent(new Event('timeupdate'));await until(()=>simulatedPaused,'LexiVoice sentence stops');
    (panel.querySelector('.shadow-controls') as HTMLDetailsElement).open=true;rowButton('Repeat sentence 1').click();await until(()=>rowButton('Repeat sentence 1').getAttribute('aria-pressed')==='true','LexiVoice repeat active');
    simulatedTime=.6;model!.dispatchEvent(new Event('timeupdate'));await until(()=>simulatedTime===0&&!simulatedPaused,'LexiVoice repeat seeks');
    rowButton('Repeat sentence 1').click();await until(()=>simulatedPaused,'LexiVoice repeat toggle stops');
    const range=panel.querySelector<HTMLInputElement>('input[aria-label="Shadowing pause"]')!;check(range.value==='3'&&range.min==='1'&&range.max==='10','LexiVoice adjustable shadow pause');
    await click('Shadowing');simulatedTime=.6;model!.dispatchEvent(new Event('timeupdate'));await until(()=>panel.innerText.includes('Your turn')&&simulatedPaused,'LexiVoice shadow pauses');
    await pause(500);check(simulatedPaused,'LexiVoice does not advance early');
    await until(()=>Math.abs(simulatedTime-.886)<.001&&!simulatedPaused,'LexiVoice timed next sentence');
    const timeline=modelSync({url:asset.url,duration:asset.duration})!;
    simulatedTime=sentenceStop(timeline.sentences[1],asset.duration);model!.dispatchEvent(new Event('timeupdate'));await until(()=>panel.innerText.includes('Your turn')&&simulatedPaused,'LexiVoice second pause');
    await click('Stop shadowing');await pause(3200);check(simulatedPaused&&!panel.innerText.includes('Your turn'),'LexiVoice stop cancels pending advance');
    check(JSON.stringify(await request())===before,'LexiVoice practice no saved work');
    await click('Next: Check →');await until(()=>mount.innerText.includes('Check speaking choices'),'R3.1 Check uses existing practice entry');
    await click('Next: Echo →');await until(()=>mount.innerText.includes('Listen & Echo'),'R3.1 echo');
    await click('Next: Guided →');await until(()=>mount.innerText.includes('Guided Speaking'),'R3.1 guided');
    await click('Independent');await until(()=>!mount.querySelector('.frame-chips'),'independent hides hints');
    await click('Next: Role-play →');await until(()=>!!mount.querySelector('[role="log"][aria-label="Conversation messages"]'),'scripted role-play');
    await click('Auto-play: On');await click('Voice');await until(()=>mount.innerText.includes('Browser Default'),'voice mode');
    check(mount.querySelectorAll('.r31-role .chat-select')[0].querySelectorAll('option').length===4,'four scripted scenarios');
    const reply=mount.querySelector<HTMLInputElement>('input[aria-label="Review or type your reply"]')!;
    const inputSetter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!;
    inputSetter.call(reply,'Hello! I like taking photos.');reply.dispatchEvent(new Event('input',{bubbles:true}));
    await click('Send');await until(()=>!!mount.querySelector('[role="log"]')?.textContent?.includes('Hello! I like taking photos.'),'explicit typed send');
    await click('Restart');await until(()=>!mount.querySelector('[role="log"]')?.textContent?.includes('Hello! I like taking photos.'),'restart resets only local dialogue');
    check(JSON.stringify(await request())===before,'R3.1 unscored steps create no saved work');
   }
   if(lessonId.startsWith('PRO-')){
    qaStage('Pronunciation exact example replay '+lessonId);
    const panel=mount.querySelector<HTMLElement>('[aria-label="Pronunciation example practice"]')!;
    check(!!panel,'PRO original example controls in actual notes');
    const player=panel.querySelector<HTMLAudioElement>('audio')!;
    const prepared=await compatible.lesson(lessonId,'1.40.0');
    const replay=pronunciationModelReplay(prepared.pronunciationAudio)!;
    check(!!replay&&player.getAttribute('src')===replay.url&&player.controls,'PRO original model bound');
    const play=[...panel.querySelectorAll<HTMLButtonElement>('button[aria-label^="Play example "]')];
    const repeat=[...panel.querySelectorAll<HTMLButtonElement>('button[aria-label^="Repeat example "]')];
    const waitPro=async(predicate:()=>boolean,message:string)=>{const end=Date.now()+12000;while(!predicate()){if(Date.now()>end)throw Error(message+' '+panel.innerText.slice(0,250));await pause(20)}};
    await waitPro(()=>play.length>0&&play.every(b=>!b.disabled)&&repeat.every(b=>!b.disabled),'PRO exact verified MP3 and native seek readiness');
    check(play.length===replay.examples.length&&repeat.length===play.length&&play.every((b,i)=>b.textContent?.includes(replay.examples[i])),'PRO all exact labelled examples');
    check(!panel.querySelector('[data-model-active-word]')&&!panel.innerText.includes('Approximate highlighting'),'PRO no invented word timing');
    const [startMs,endMs]=replay.rangesMs[1],start=startMs/1000,end=endMs/1000;
    play[1].click();
    await waitPro(()=>!player.paused&&!player.seeking&&player.currentTime>start+.05&&player.currentTime<end,'PRO actual selected example playing');
    player.currentTime=end-.18;
    await waitPro(()=>player.paused,'PRO stops at verified pause');
    check(player.currentTime<=end+.15,'PRO no spill into following example');
    repeat[1].click();
    await waitPro(()=>!player.paused&&!player.seeking&&player.currentTime>start+.05&&player.currentTime<end,'PRO repeat starts');
    player.currentTime=end-.18;
    await waitPro(()=>!player.paused&&!player.seeking&&player.currentTime>=start&&player.currentTime<start+.6,'PRO repeat loops same example');
    repeat[1].click();await waitPro(()=>player.paused&&repeat[1].getAttribute('aria-pressed')==='false','PRO repeat stops');
    if(lessonId==='PRO-A2-01'){
     await click('Listen and repeat');
     await waitPro(()=>!player.paused&&!player.seeking,'PRO listen and repeat begins');
     player.currentTime=replay.rangesMs[0][1]/1000-.18;
     await waitPro(()=>player.paused&&panel.innerText.includes('Your turn'),'PRO pause for own voice');
     await click('Stop shadowing');await pause(100);
     check(player.paused&&!panel.innerText.includes('Your turn'),'PRO stop cancels pending advance');
    }
    wrongBytes=lessonId==='PRO-B1-02';
   }
   check(JSON.stringify(await request())===before,'Phase2 notes and guided preview write nothing');
   if(lessonId.startsWith('SPE-'))mount.querySelectorAll<HTMLButtonElement>('[aria-label="Lesson steps"] button')[1].click();else await click('Start practice');await until(()=>!!button('Submit my work'),'Phase2 practice mounted');
   if(wrongBytes){
    await until(()=>!!mount.querySelector('[aria-label="Pronunciation example practice"]'),'PRO rehearsal player rendered after navigation');
    const panel=mount.querySelector<HTMLElement>('[aria-label="Pronunciation example practice"]')!;
    await until(()=>tamperedPro&&panel.innerText.includes('Example replay unavailable'),'PRO changed bytes fail closed');
    const controls=[...panel.querySelectorAll<HTMLButtonElement>('button[aria-label^="Play example "],button[aria-label^="Repeat example "]')];
    check(controls.length===6&&controls.every(b=>b.disabled)&&!!panel.querySelector('audio[controls]'),'PRO full recording fallback with disabled segmented controls');
   }
   if(lessonId==='PRO-A2-01')check(!!mount.querySelector('[aria-label="Listen and choose (optional)"]'),'A2 guided listening real route');
   if(lessonId==='PRO-B1-02')check(!!mount.querySelector('[aria-label="Listen and notice (optional)"]')&&!mount.querySelector('[aria-label="Listen and choose (optional)"]'),'B1 no artificial segmented quiz');
   await pause(1150);check(JSON.stringify(await request())===before,'Phase2 view and no-op practice create no saved attempt');
  }finally{root.unmount();window.fetch=phase2BlockedFetch}
 }
 qaStage('AI Conversation role contract and actual route');
 {
  const before=JSON.stringify(await request());
  for(const id of ['SPE-A1-01','SPE-A2-01','SPE-A2-02','SPE-B1-01','SPE-B1-02','SPE-B1-03']){
   const root=createRoot(mount);
   try{
    root.render(<Route lesson={id}/>);
    await until(()=>!!mount.querySelector('[aria-label="Speaking practice"]'),'Speaking steps exist on '+id);
    check(mount.querySelectorAll('[aria-label="Lesson steps"] button').length===5,'R3.1 five steps '+id);
    check(!mount.querySelector('[aria-label="AI Conversation"]')&&!mount.querySelector('[aria-label="AI conversation practice"]'),'AI no longer embedded on '+id);
   }finally{root.unmount()}
  }
  const studioRoot=createRoot(mount);
  try{studioRoot.render(<ConversationStudio onBack={()=>{}}/>);await until(()=>!!mount.querySelector('[aria-label="Conversation Studio"]'),'standalone studio mounts');
   check(mount.querySelectorAll('select[aria-label="Choose scenario"] option').length===24&&!mount.querySelector('[aria-label="Review or type your reply"]'),'24 canonical situations; no request or composer starts before consent');
  }finally{studioRoot.unmount()}
  await checkSpeakingConversation(mount);
  check(JSON.stringify(await request())===before,'AI Conversation has no scored/persisted evidence');
 }
 qaStage('Vocabulary direct recall and focused transfer real lesson route');
 {
  const before=JSON.stringify(await request()),root=createRoot(mount);
  try{
   const id='VOC-B2-02',source=vocabularyGamesSource.lessons[id],task=source.recalls.find(t=>t.id===id+'-RECALL-02')!;
   root.render(<Route lesson={id}/>);
   await until(()=>!!mount.querySelector('#'+task.id),'Vocabulary B2 direct recall mounts on actual lesson');
   const field=mount.querySelector<HTMLTextAreaElement>('#'+task.id)!,panel=field.closest<HTMLElement>('article')!;
   const action=(scope:HTMLElement,text:string)=>[...scope.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.trim()===text)!;
   const setText=(input:HTMLTextAreaElement,value:string)=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}))};
   check(!panel.querySelector('.sle-voc-feedback')&&action(panel,'Compare with model').disabled,'Vocabulary model concealed before response');
   setText(field,'A recommendation is not yet an action.');
   await until(()=>!action(panel,'Compare with model').disabled,'Vocabulary recall response enables comparison');
   action(panel,'Compare with model').click();
   await until(()=>panel.querySelector('.sle-voc-feedback')?.textContent?.includes(task.model.en)===true,'Vocabulary exact reviewed prompt-specific model revealed');
   const feedback=panel.querySelector('.sle-voc-feedback')!;
   check(feedback.textContent?.includes(task.criteria)&&feedback.textContent?.includes('Self-comparison · no automatic grading')&&!feedback.textContent?.includes(source.worked.en),'Vocabulary specific self-check, not teaching-example fallback or semantic grade');
   action(panel,'Try again').click();
   await until(()=>!field.value&&!panel.querySelector('.sle-voc-feedback')&&action(panel,'Compare with model').disabled,'Vocabulary recall reset conceals model');
   const transfer=mount.querySelector<HTMLTextAreaElement>('#sle-voc-transfer')!,transferPanel=transfer.closest<HTMLElement>('article')!;
   check(transferPanel.textContent?.includes(source.transfer.prompt.en)&&transferPanel.textContent?.includes(source.transfer.criteria)&&!transferPanel.textContent?.includes(source.transfer.model.en),'Vocabulary revised contextual transfer and hidden model');
   setText(transfer,'assessment, recommendation, implemented');
   await until(()=>transfer.value==='assessment, recommendation, implemented','Vocabulary transfer input updates');
   action(transferPanel,'Show model').click();
   await until(()=>transferPanel.textContent?.includes(source.transfer.model.en)===true,'Vocabulary revised transfer exact reviewed model');
   setText(transfer,'assessment, recommendation, implemented measure');
   await until(()=>!transferPanel.textContent?.includes(source.transfer.model.en)&&!!action(transferPanel,'Show model'),'Vocabulary transfer edit conceals prior model');
   await pause(1150);
   check(JSON.stringify(await request())===before,'Vocabulary open recall and transfer never create attempts or proficiency evidence');
  }finally{root.unmount()}
 }
 qaStage('Vocabulary optional games real lesson route');
 {
  const before=JSON.stringify(await request()),root=createRoot(mount);
  try{
   const id='VOC-A1-03',games=resolveVocabularyGames(id,vocabularyGamesSource.lessons[id].cards);
   root.render(<Route lesson={id}/>);
   await until(()=>!!mount.querySelector('details[aria-label="Vocabulary games"]'),'Vocabulary games mounted in actual notes');
   const panel=mount.querySelector<HTMLDetailsElement>('details[aria-label="Vocabulary games"]')!;
   check(!panel.open&&!panel.querySelector('[aria-label="Memory game"]'),'Vocabulary games optional and unopened');
   panel.querySelector('summary')!.click();await until(()=>panel.open,'Open optional games');
   await click('Memory game');await until(()=>!!panel.querySelector('[aria-label="Memory game"]'),'Memory game opened');
   const memory=panel.querySelector<HTMLElement>('[aria-label="Memory game"]')!;
   const initialWords=[...memory.querySelectorAll<HTMLButtonElement>('button[data-kind="word"][aria-label$="face down"]')];
   check(initialWords.length===games.memory!.length&&[...memory.querySelectorAll('button[data-kind]')].every(b=>b.textContent==='?'),'Memory complete uniform concealed deck');
   initialWords[0].click();await until(()=>!!memory.querySelector('button[aria-label^="word: "]'),'Memory word revealed');
   initialWords[1].click();await until(()=>memory.innerText.includes('Not a pair'),'Memory mismatch feedback');
   check(initialWords[0].disabled&&initialWords[1].disabled,'Memory mismatched cards remain visible and locked temporarily');
   check(initialWords.slice(2).every(b=>b.disabled),'Memory third card locked while mismatch visible');
   check(![...memory.querySelectorAll('button')].some(b=>b.textContent==='Turn cards back'),'No manual closing step');
   initialWords[2].click();check(memory.querySelectorAll('button[aria-label^="word: "]').length===2,'No third tile can turn during mismatch');
   await until(()=>memory.querySelectorAll('button[data-kind="word"][aria-label$="face down"]').length===games.memory!.length,'Memory wrong pair automatically turns back');
   check(initialWords.every(b=>!b.disabled),'Memory available again after automatic close');
   const first=memory.querySelector<HTMLButtonElement>('button[data-kind="word"][aria-label$="face down"]')!,firstLabel=first.getAttribute('aria-label')!;
   const meaningLabels=[...memory.querySelectorAll<HTMLButtonElement>('button[data-kind="meaning"][aria-label$="face down"]')].map(b=>b.getAttribute('aria-label')!);
   for(const label of meaningLabels){
    memory.querySelector<HTMLButtonElement>('button[aria-label="'+firstLabel+'"]')!.click();
    await until(()=>!!memory.querySelector('button[aria-label^="word: "]'),'Memory first card flipped');
    memory.querySelector<HTMLButtonElement>('button[aria-label="'+label+'"]')!.click();
    await until(()=>memory.innerText.includes('Matched:')||memory.innerText.includes('Not a pair'),'Memory pair checked');
    if(memory.innerText.includes('Matched:'))break;
    await until(()=>!!memory.querySelector('button[aria-label="'+firstLabel+'"]'),'Memory wrong pair automatically hidden for retry');
   }
   check(memory.innerText.includes('1 / '+games.memory!.length+' pairs matched'),'Memory valid pair');
   check(memory.querySelectorAll('button[aria-label$="(matched)"]').length===2,'Memory correct pair remains visible');
   await click('New round');await until(()=>memory.innerText.includes('0 / '+games.memory!.length+' pairs matched'),'Memory redo');
   const resetWords=[...memory.querySelectorAll<HTMLButtonElement>('button[data-kind="word"][aria-label$="face down"]')];
   resetWords[0].click();await until(()=>memory.querySelectorAll('button[aria-label^="word: "]').length===1,'Memory reset race first card');
   resetWords[1].click();await until(()=>memory.innerText.includes('Not a pair'),'Memory reset during pending mismatch');
   await click('New round');await until(()=>memory.querySelectorAll('button[data-kind="word"][aria-label$="face down"]').length===games.memory!.length,'Memory reset clears pending mismatch');
   const nextWord=memory.querySelector<HTMLButtonElement>('button[data-kind="word"][aria-label$="face down"]')!;
   nextWord.click();await until(()=>memory.querySelectorAll('button[aria-label^="word: "]').length===1,'Memory select in new round');
   await pause(1800);
   check(memory.querySelectorAll('button[aria-label^="word: "]').length===1,'Previous round timeout cannot hide new selection');
   await click('Word search');await until(()=>!!panel.querySelector('[aria-label="Word search game"]'),'Word search opened');
   const search=panel.querySelector<HTMLElement>('[aria-label="Word search game"]')!;
   const word=games.wordSearch!.words[0];
   check(search.querySelectorAll('button[aria-label^="Show word for clue"]').length===games.wordSearch!.words.length&&search.querySelectorAll('li strong').length===0,'Word search clue-first, no answer list');
   search.querySelector<HTMLButtonElement>('button[aria-label="Show word for clue 2"]')!.click();await until(()=>search.querySelector('li strong')?.textContent?.includes(games.wordSearch!.words[1].card.term)===true,'Word search individual hint');
   const cell=(n:number)=>search.querySelectorAll<HTMLButtonElement>('button[aria-label^="Row "]')[n];
   cell(word.cells.at(-1)!).click();await until(()=>cell(word.cells.at(-1)!).getAttribute('aria-pressed')==='true','Word search reverse start');
   cell(word.cells[0]).click();await until(()=>search.innerText.includes('1 / '+games.wordSearch!.words.length+' found'),'Word search reverse path');
   check(search.querySelectorAll('button[aria-label*="(found)"]').length===word.cells.length&&search.innerText.includes(word.card.meaningEn),'Word search found highlight and meaning');
   const another=games.wordSearch!.words[1],board=cell(another.cells[0]).parentElement!;
   board.scrollIntoView({block:'center'});await pause(120);
   const point=(n:number)=>{const r=cell(n).getBoundingClientRect();return {clientX:r.x+r.width/2,clientY:r.y+r.height/2}};
   const firstCell=cell(another.cells[0]),lastCell=cell(another.cells.at(-1)!);
   firstCell.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,pointerId:42,pointerType:'touch',button:0,...point(another.cells[0])}));
   lastCell.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,isPrimary:true,pointerId:42,pointerType:'touch',...point(another.cells.at(-1)!)}));
   await until(()=>search.querySelectorAll('svg line').length===2,'Word search pointer preview on exact board geometry');
   lastCell.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,isPrimary:true,pointerId:42,pointerType:'touch',button:0,...point(another.cells.at(-1)!)}));
   await until(()=>search.innerText.includes('2 / '+games.wordSearch!.words.length+' found'),'Word search pointer drag in touch mode');
   check(new Set([...search.querySelectorAll('svg line')].map(l=>l.getAttribute('stroke'))).size===2,'Word search distinct found path colours');
   [...search.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent==='Try again')!.click();await until(()=>search.innerText.includes('0 / '+games.wordSearch!.words.length+' found'),'Word search reset');
   check(search.querySelectorAll('svg line').length===0&&search.querySelectorAll('li strong').length===0,'Search reset clears paths and hints');
   await click('Crossword');await until(()=>!!panel.querySelector('[aria-label="Crossword game"]'),'Crossword opened');
   const cross=panel.querySelector<HTMLElement>('[aria-label="Crossword game"]')!;
   const puzzle=games.crossword!,firstWord=puzzle.words[0],getCell=(n:number)=>[...cross.querySelectorAll<HTMLInputElement>('input')].find(b=>{const label='Row '+(Math.floor(n/puzzle.width)+1)+', column '+(n%puzzle.width+1);return b.getAttribute('aria-label')===label||b.getAttribute('aria-label')?.startsWith(label+' (')})!;
   const field=getCell(firstWord.cells[0]),nextField=getCell(firstWord.cells[1]);
   const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!;
   const wrong=firstWord.card.term[0].toUpperCase()==='Z'?'X':'Z';
   field.focus();setter.call(field,wrong);field.dispatchEvent(new Event('input',{bubbles:true}));
   await until(()=>field.value===wrong&&document.activeElement===nextField,'Crossword direct cell typing advances');check(!field.hasAttribute('aria-invalid'),'Crossword does not check while typing');
   const buttonIn=(scope:HTMLElement,label:string)=>[...scope.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent===label)!;
   buttonIn(cross,'Check puzzle').click();await until(()=>field.getAttribute('aria-invalid')==='true'&&cross.innerText.includes('1 incorrect letter'),'Crossword wrong letter marked only on whole check');
   const paste=(input:HTMLInputElement,value:string)=>{input.focus();const data=new DataTransfer();data.setData('text/plain',value);input.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))};
   paste(field,firstWord.card.term);await until(()=>firstWord.cells.every(n=>!!getCell(n).value),'Crossword word paste follows selected path');check(!field.hasAttribute('aria-invalid'),'Crossword edited cell clears wrong marker');
   buttonIn(cross,'Check puzzle').click();await until(()=>cross.innerText.includes('0 incorrect letters'),'Crossword corrected word');
   const clue=[...cross.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')][1];clue.click();await until(()=>clue.getAttribute('aria-pressed')==='true','Crossword select second clue');
   buttonIn(cross,'Reveal word').click();await until(()=>cross.innerText.includes('(1 word revealed)'),'Crossword reveal separately identified');
   for(const [i,w] of puzzle.words.entries()){[...cross.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')][i].click();await until(()=>[...cross.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')][i].getAttribute('aria-pressed')==='true','Crossword clue focus');paste(getCell(w.cells[0]),w.card.term);await until(()=>w.cells.every((n,j)=>getCell(n).value===w.card.term.replace(/ /g,'').toUpperCase()[j]),'Crossword shared cells and phrase input');}
   buttonIn(cross,'Check puzzle').click();await until(()=>cross.innerText.includes('Puzzle complete! All letters correct.'),'Crossword whole puzzle completed');
   buttonIn(cross,'Try again').click();await until(()=>[...cross.querySelectorAll<HTMLInputElement>('input')].every(n=>!n.value&&!n.hasAttribute('aria-invalid')),'Crossword reset clears values and markers');
   await click('Category sprint');await until(()=>!!panel.querySelector('[aria-label="Category sprint game"]'),'Category sprint opened');
   const sprint=panel.querySelector<HTMLElement>('[aria-label="Category sprint game"]')!;
   buttonIn(sprint,'Practice (no timer)').click();await until(()=>!!sprint.querySelector('div[style*="text-align"] strong'),'Category sprint active');
   const prompt=sprint.querySelector<HTMLElement>('div[style*="text-align"] strong')!.textContent!;
   const correctGroup=games.sprint!.find(g=>g.cards.some(c=>c.term===prompt))!.label;
   buttonIn(sprint,correctGroup).click();await until(()=>sprint.innerText.includes('Score: 10')&&sprint.innerText.includes('Correct!'),'Category sprint correct classification');
   await until(()=>!!buttonIn(sprint,games.sprint![0].label),'Category sprint advances once');
   const nextPrompt=sprint.querySelector<HTMLElement>('div[style*="text-align"] strong')!.textContent!;
   check(nextPrompt!==prompt,'Category sprint no immediate repeats');
   const wrongGroup=games.sprint!.find(g=>!g.cards.some(c=>c.term===nextPrompt))!.label;buttonIn(sprint,wrongGroup).click();await until(()=>sprint.innerText.includes('Not quite.')&&sprint.innerText.includes('Streak: 0'),'Category sprint wrong feedback and streak reset');
   buttonIn(sprint,'Restart 30s sprint').click();await until(()=>sprint.innerText.includes('30s left'),'Timed sprint begins');
   const realNow=Date.now;try{Date.now=()=>realNow()+31000;await until(()=>sprint.innerText.includes('Round finished:'),'Timed sprint ends at deadline');check(!buttonIn(sprint,games.sprint![0].label),'No late answers after deadline')}finally{Date.now=realNow}
   check(JSON.stringify(await request())===before,'Vocabulary games never create a learner attempt, score or evidence');
   panel.querySelector('summary')!.click();await until(()=>!panel.open&&!panel.querySelector('[aria-label="Category sprint game"]'),'Closing optional practice clears game session');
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
 // Reviewed Dictation extension: actual component, exact approved audio bytes,
 // post-submission source authorization checked against the real service.
 qaStage('R1 transcript guard and preparation');
 const dictationId='LIS-A1-05',dictationAttempt='dictation-r1-fixture';
 const dictationMeta=dictationDialogueExtension(dictationId)!;
 const dictationSource=(q5Source as unknown as Seed).lessons.find(l=>l.id===dictationId)!.audio_asset!.source_text;
 await request({action:'start',lessonId:dictationId,id:dictationAttempt});
 await rejects(()=>foundationRequest('/api/foundation?transcript='+dictationAttempt),'R1 transcript must remain gated before submission');
 const beforeDictation=JSON.stringify(await request());
 const dictationRoot=createRoot(mount);
 const blockedFetch=window.fetch;
 // Permit only this exact reviewed recording during Dictation preparation.
 window.fetch=(input,init)=>{const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);return url.origin===location.origin&&url.pathname===dictationMeta.url?originalFetch(input,init):blockedFetch(input,init)};
 try{
  dictationRoot.render(<ListeningDictationPractice attemptId="synthetic-post-submit-r1"
   lessonId={dictationId} transcript={dictationSource} audioUrl={dictationMeta.url} durationSeconds={dictationMeta.duration}/>);
  // Decode runs on a browser worker; wait for a terminal result on real time.
  qaStage('R1 original fetch, SHA and decode');
  const audioDeadline=Date.now()+15000;
  while(!mount.innerText.includes('✓ 9 turns ready')){
   const status=mount.querySelector('.sle-turn-media-status')?.textContent??'not mounted';
   if(status.includes('Full recording only'))throw Error('R1 audio preparation failed: '+mount.querySelector('.sle-turn-helper')?.textContent);
   if(Date.now()>audioDeadline)throw Error('R1 audio preparation timeout; status='+status);
   await pause(50);
  }
  qaStage('R1 fixed cuts ready; playback and feedback checks');
  const widget=mount.querySelector<HTMLElement>('[data-learning-interaction="ListeningDictation"]')!;
  check(!!widget&&widget.querySelectorAll('button.sle-turn-speaker-btn').length===9&&widget.querySelectorAll('button.sle-turn-repeat-btn').length===9,'R1 compact turn controls');
  const player=widget.querySelector<HTMLAudioElement>('audio')!;
  check(player?.getAttribute('src')===dictationMeta.url,'R1 exact source recording');
  const media=await originalFetch(player.src);check(media.ok&&media.headers.get('content-type')==='audio/mpeg','R1 actual MP3 served');
  const bytes=await media.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
  check(hash===dictationMeta.sha256,'R1 browser MP3 digest');
  // Exact original download/decode above; isolate deterministic media-clock events for repeat/stop checks.
  let clock=0,paused=true;
  Object.defineProperty(player,'currentTime',{configurable:true,get:()=>clock,set:(v:number)=>{clock=v}});
  Object.defineProperty(player,'paused',{configurable:true,get:()=>paused});
  Object.defineProperty(player,'play',{configurable:true,value:async()=>{paused=false}});
  Object.defineProperty(player,'pause',{configurable:true,value:()=>{paused=true}});
  const play=widget.querySelectorAll<HTMLButtonElement>('.sle-turn-speaker-btn');
  const repeats=widget.querySelectorAll<HTMLButtonElement>('.sle-turn-repeat-btn');
  play[1].click();await until(()=>!paused&&Math.abs(clock-2.978)<.001,'R1 direct second turn exact start');
  clock=7.185;player.dispatchEvent(new Event('timeupdate'));await until(()=>paused,'R1 one turn stops');
  repeats[1].click();await until(()=>!paused&&repeats[1].getAttribute('aria-pressed')==='true','R1 repeat starts');
  clock=7.185;player.dispatchEvent(new Event('timeupdate'));await until(()=>Math.abs(clock-2.978)<.001&&!paused,'R1 repeat returns to fixed start');
  repeats[1].click();await until(()=>paused&&repeats[1].getAttribute('aria-pressed')==='false','R1 repeat toggle stops');
  repeats[8].click();await until(()=>!paused&&Math.abs(clock-31.38)<.001,'R1 final turn start');
  clock=35.275;paused=true;player.dispatchEvent(new Event('ended'));await until(()=>!paused&&Math.abs(clock-31.38)<.001,'R1 final turn repeats after ended');
  await click('▶ Full recording');await until(()=>!paused&&clock===0&&repeats[8].getAttribute('aria-pressed')==='false','R1 full recording cancels repeat');
  await click('■ Stop');await until(()=>paused,'R1 stop full recording');
  const modes=[...widget.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button[aria-pressed]')];
  const inputs=widget.querySelectorAll<HTMLInputElement>('input.sle-turn-gap');
  const light=buildTurnDictationSheet(dictationSource,dictationId,'light');
  check(inputs.length===5&&light.gaps.length===5,'R1 Light count');
  const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!;
  setter.call(inputs[0],light.gaps[0].answer);inputs[0].dispatchEvent(new Event('input',{bubbles:true}));
  await click('✓ Check exact words');
  await until(()=>widget.innerText.includes('1/5 correct words'),'R1 literal word feedback');
  modes[1].click();await until(()=>widget.querySelectorAll('input.sle-turn-gap').length===9,'R1 Extra count');
  check(!widget.innerText.includes('Practice check'),'R1 switching clears result');
  await click('✓ Check exact words');
  await until(()=>widget.innerText.includes('0/9 correct words'),'R1 replay does not block checking');
  check(JSON.stringify(await request())===beforeDictation,'R1 practice mutated learner state');
 }finally{dictationRoot.unmount();window.fetch=blockedFetch}
 // R2 native whole-track seek with the exact approved monologue over HTTP ranges.
 qaStage('R2 original whole-track metadata, seek and feedback');
 const r2Id='LIS-B2-02',r2Meta=dictationWholeTrackExtension(r2Id)!;
 const r2Source=(q5Source as unknown as Seed).lessons.find(l=>l.id===r2Id)!.audio_asset!.source_text;
 await request({action:'start',lessonId:r2Id,id:'dictation-r2-fixture'});
 await rejects(()=>foundationRequest('/api/foundation?transcript=dictation-r2-fixture'),'R2 transcript must remain gated before submission');
 const r2Before=JSON.stringify(await request());
 const r2Root=createRoot(mount);
 try{
  r2Root.render(<ListeningDictationPractice attemptId="synthetic-post-submit-r2" lessonId={r2Id}
   transcript={r2Source} audioUrl={r2Meta.url} durationSeconds={r2Meta.duration}/>);
  await until(()=>!!mount.querySelector('audio.sle-whole-audio'),'R2 native player mount');
  const widget=mount.querySelector<HTMLElement>('[data-learning-interaction="ListeningDictation"]')!;
  const player=widget.querySelector<HTMLAudioElement>('audio')!;
  const seekBack=widget.querySelector<HTMLButtonElement>('[aria-label="Back 5 seconds"]')!;
  const seekForward=widget.querySelector<HTMLButtonElement>('[aria-label="Forward 5 seconds"]')!;
  const deadline=Date.now()+12000;
  while(seekBack.disabled||seekForward.disabled){
   if(player.error||Date.now()>deadline)throw Error('R2 actual media seek readiness: '+(player.error?.message??'timeout'));
   await pause(50);
  }
  check(player.controls&&Math.abs(player.duration-r2Meta.duration)<1.1,'R2 exact recording duration and native controls');
  check(!widget.querySelector('.sle-turn-line-controls'),'R2 no unverified segment controls');
  seekForward.click();
  await until(()=>!player.seeking&&Math.abs(player.currentTime-5)<.25,'R2 actual native seek forward');
  seekBack.click();
  await until(()=>!player.seeking&&player.currentTime<.25,'R2 actual native seek back');
  const inputs=widget.querySelectorAll<HTMLInputElement>('input.sle-turn-gap');
  check(inputs.length===6,'R2 Light reviewed count');
  const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!;
  setter.call(inputs[0],'alternative');inputs[0].dispatchEvent(new Event('input',{bubbles:true}));
  await click('✓ Check exact words');
  await until(()=>widget.innerText.includes('1/6 correct words'),'R2 literal feedback');
  const modes=widget.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button');
  modes[1].click();
  await until(()=>widget.querySelectorAll('input.sle-turn-gap').length===11,'R2 Extra count');
  await until(()=>!widget.innerText.includes('Practice check'),'R2 difficulty clears feedback');
  check([...widget.querySelectorAll<HTMLInputElement>('input.sle-turn-gap')].every(i=>!i.value),'R2 difficulty clears entered answers');
  await click('✓ Check exact words');
  await until(()=>widget.innerText.includes('0/11 correct words'),'R2 Extra exact feedback');
  check(JSON.stringify(await request())===r2Before,'R2 practice mutated learner state');
  qaStage('R2 verified original dialogue, native playback and repeat');
  const readyId='LIS-A2-02',readyMeta=dictationWholeTrackExtension(readyId)!;
  const readySource=(q5Source as unknown as Seed).lessons.find(l=>l.id===readyId)!.audio_asset!.source_text;
  const readyReplay=verifiedWholeTrackReplay(readyId,readySource,readyMeta.url)!;
  const badId='LIS-B1-03',badMeta=dictationWholeTrackExtension(badId)!;
  const badSource=(q5Source as unknown as Seed).lessons.find(l=>l.id===badId)!.audio_asset!.source_text;
  const badReplay=verifiedWholeTrackReplay(badId,badSource,badMeta.url)!;
  const missingMetaUrl=dictationWholeTrackExtension('LIS-B1-02')!.url;
  let tampered=false;
  window.fetch=async(input,init)=>{
   const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);
   if(url.origin!==location.origin||![readyMeta.url,badMeta.url,missingMetaUrl].includes(url.pathname))return blockedFetch(input,init);
   const response=await originalFetch(input,init);
   if(url.pathname!==badMeta.url||!response.ok)return response;
   const bytes=new Uint8Array(await response.arrayBuffer());
   check(bytes.length>=10000,'R2 full original bytes before fault injection');
   bytes[bytes.length-1]^=1;tampered=true;
   return new Response(bytes,{status:200,headers:response.headers});
  };
  const waitReplay=async(predicate:()=>boolean,message:string)=>{
   const deadline=Date.now()+12000;
   while(!predicate()){if(Date.now()>deadline)throw Error(message+' '+mount.innerText.slice(0,300));await pause(20)}
  };
  r2Root.render(<ListeningDictationPractice key={readyId} attemptId="synthetic-r2-verified" lessonId={readyId}
   transcript={readySource} audioUrl={readyMeta.url} durationSeconds={readyMeta.duration}/>);
  await waitReplay(()=>mount.innerText.includes('Speaker turns ready'),'R2 exact verified MP3 enables turn replay');
  const readyWidget=mount.querySelector<HTMLElement>('[data-learning-interaction="ListeningDictation"]')!;
  const readyPlayer=readyWidget.querySelector<HTMLAudioElement>('audio')!;
  const play=[...readyWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-speaker-btn')];
  const repeats=[...readyWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-repeat-btn')];
  check(readyPlayer.controls&&play.length===7&&play.length===readyReplay.rangesMs.length&&repeats.length===play.length&&[...play,...repeats].every(b=>!b.disabled),
   'R2 exact seven enabled speaker turns with native full recording');
  const [startMs,endMs]=readyReplay.rangesMs[1],start=startMs/1000,end=endMs/1000;
  play[1].click();
  await waitReplay(()=>!readyPlayer.paused&&!readyPlayer.seeking&&readyPlayer.currentTime>start+.05&&readyPlayer.currentTime<end,'R2 selected turn advances');
  check(readyPlayer.currentTime<start+2,'R2 starts at selected turn rather than recording start');
  readyPlayer.currentTime=end-.18;
  await waitReplay(()=>readyPlayer.paused&&!readyWidget.querySelector('.sle-turn-line.playing'),'R2 stops at verified end');
  check(readyPlayer.currentTime<=end+.15,'R2 no spill into next turn');
  repeats[1].click();
  await waitReplay(()=>!readyPlayer.paused&&!readyPlayer.seeking&&readyPlayer.currentTime>start+.05&&readyPlayer.currentTime<end,'R2 repeat starts');
  readyPlayer.currentTime=end-.18;
  await waitReplay(()=>!readyPlayer.paused&&!readyPlayer.seeking&&readyPlayer.currentTime>=start&&readyPlayer.currentTime<start+1.5,'R2 repeat loops to same turn');
  check(repeats[1].getAttribute('aria-pressed')==='true','R2 repeat status');
  repeats[1].click();
  await waitReplay(()=>readyPlayer.paused&&repeats[1].getAttribute('aria-pressed')==='false','R2 repeat toggles off');
  const readyModes=readyWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button');
  play[1].click();
  await waitReplay(()=>!readyPlayer.paused&&!readyPlayer.seeking,'R2 replay restarts');
  readyModes[1].click();
  await waitReplay(()=>readyPlayer.paused&&readyModes[1].getAttribute('aria-pressed')==='true','R2 mode change stops playback');
  qaStage('R2 wrong bytes disable replay and retain original whole-track player');
  r2Root.render(<ListeningDictationPractice key={badId} attemptId="synthetic-r2-wrong-sha" lessonId={badId}
   transcript={badSource} audioUrl={badMeta.url} durationSeconds={badMeta.duration}/>);
  await waitReplay(()=>tampered&&mount.innerText.includes('Turn replay unavailable'),'R2 altered verification bytes rejected');
  const badWidget=mount.querySelector<HTMLElement>('[data-learning-interaction="ListeningDictation"]')!;
  const badButtons=[...badWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-line-controls button')];
  check(badButtons.length===2*badReplay.rangesMs.length&&badButtons.every(b=>b.disabled),'R2 wrong SHA disables turn controls');
  const badPlayer=badWidget.querySelector<HTMLAudioElement>('audio')!;
  await waitReplay(()=>!!badPlayer.seekable.length&&!badPlayer.error,'R2 original native full-track fallback ready');
  check(badPlayer.controls,'R2 native whole-track controls retained');
  check(JSON.stringify(await request())===r2Before,'R2 verified replay or failed verification mutated learner state');
  qaStage('R2 inline dialogue, media fallback and transcript drift');
  const missingId='LIS-B1-02',missingMeta=dictationWholeTrackExtension(missingId)!;
  const missingSource=(q5Source as unknown as Seed).lessons.find(l=>l.id===missingId)!.audio_asset!.source_text;
  r2Root.render(<ListeningDictationPractice key={missingId} attemptId="synthetic-r2-missing" lessonId={missingId}
   transcript={missingSource} audioUrl={missingMeta.url} durationSeconds={missingMeta.duration}/>);
  await waitReplay(()=>mount.innerText.includes(missingId)&&!!mount.querySelector<HTMLAudioElement>('audio')?.error
   &&mount.innerText.includes('Full recording only')&&[...mount.querySelectorAll('button')].some(b=>b.textContent==='Try again'),'R2 missing-media and verification failure');
  const missingWidget=mount.querySelector<HTMLElement>('[data-learning-interaction="ListeningDictation"]')!;
  check(missingWidget.querySelectorAll('input.sle-turn-gap').length===5,'R2 inline dialogue Light count');
  const missingReplay=verifiedWholeTrackReplay(missingId,missingSource,missingMeta.url)!;
  const missingButtons=[...missingWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-line-controls button')];
  check(missingButtons.length===2*missingReplay.rangesMs.length&&missingButtons.every(b=>b.disabled),'R2 verified metadata never enables controls without exact media');
  const skipButtons=[...missingWidget.querySelectorAll<HTMLButtonElement>('[aria-label="Back 5 seconds"],[aria-label="Forward 5 seconds"]')];
  check(skipButtons.length===2&&skipButtons.every(b=>b.disabled),'R2 seek disabled on missing media');
  check(!![...missingWidget.querySelectorAll('button')].find(b=>b.textContent==='Retry audio'),'R2 explicit retry');
  r2Root.render(<ListeningDictationPractice key="r2-drift" attemptId="synthetic-r2-drift" lessonId={missingId}
   transcript={missingSource+' changed'} audioUrl={missingMeta.url} durationSeconds={missingMeta.duration}/>);
  await until(()=>mount.innerText.includes('practice is unavailable'),'R2 changed transcript rejected');
  check(!mount.querySelector('input.sle-turn-gap')&&!mount.querySelector('audio'),'R2 drift no stale practice or media');
  check(JSON.stringify(await request())===r2Before,'R2 fallback mutated learner state');
 }finally{r2Root.unmount();window.fetch=blockedFetch}
 // Activation must reach the actual learner renderer, media and service.
 if(['1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(live.version)){
  const waitFor=async(predicate:()=>boolean,message:string,ms=15000)=>{const deadline=Date.now()+ms;while(!predicate()){if(Date.now()>deadline)throw Error(message+' '+mount.innerText.slice(-250));await pause(50)}};
  const setText=(input:HTMLTextAreaElement,value:string)=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}))};
  const exactMedia=async(player:HTMLAudioElement,meta:{url:string;duration:number;sha256:string})=>{
   await waitFor(()=>player.readyState>=1||!!player.error,'Stage3 native metadata');
   check(!player.error&&player.getAttribute('src')===meta.url&&Math.abs(player.duration-meta.duration)<.25,'Stage3 exact native recording');
   const response=await originalFetch(player.src);check(response.ok&&response.headers.get('content-type')==='audio/mpeg','Stage3 served exact MP3');
   const bytes=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
   check(hash===meta.sha256,'Stage3 media bytes');
  };
  qaStage('Stage3 native listening full playback, submission, history');
  const active=activeSource as unknown as Seed;
  function ListeningRoute({lesson}:{lesson:string}){const [id,setId]=useState(lesson);return <FoundationDemo skill="listening" requestedLessonId={id} onRequestedLessonHandled={()=>setId('')}/>}
  for(const id of ['LIS-B1-09','LIS-B2-05'] as const){
   const root=createRoot(mount);
   try{
    root.render(<ListeningRoute lesson={id}/>);
    await click('Go to practice');
    await waitFor(()=>!!mount.querySelector('audio'),'Stage3 listening player');
    const player=mount.querySelector<HTMLAudioElement>('audio')!,meta=stage3Media[id],lesson=active.lessons.find(l=>l.id===id)!;
    await exactMedia(player,meta);
    check(!mount.innerText.includes(lesson.audio_asset!.source_text.slice(0,80)),'Stage3 transcript leaked before submit');
    for(const q of lesson.activities){const option=[...mount.querySelectorAll<HTMLInputElement>('input[type=radio]')].find(i=>i.name===q.id&&i.value===q.answer?.correct_option_id);check(option,'Stage3 missing option '+q.id);option!.click();await pause(30)}
    await click('Submit my work');
    await waitFor(()=>mount.innerText.includes('Play the full audio for this attempt before submitting'),'Stage3 incomplete audio must prevent submit');
    await click('Play full audio');
    await waitFor(()=>!player.paused&&player.currentTime>.2,'Stage3 real media started');
    if(id==='LIS-B2-05'){
     player.currentTime=player.duration-1;
     await waitFor(()=>mount.innerText.includes('Audio was interrupted or skipped'),'Stage3 seek cannot verify playback',10000);
     check(!mount.innerText.includes('Ready to submit this attempt.'),'Stage3 skipped recording marked ready');
    }else{
     await waitFor(()=>mount.innerText.includes('Ready to submit this attempt.'),'Stage3 real full listening verification',Math.ceil(meta.duration*1000)+12000);
     await click('Submit my work');
     await waitFor(()=>mount.innerText.includes('Your results are saved.'),'Stage3 scored result');
     const row=(await request()).attempts.find((a:AcademicAttempt)=>a.lessonId===id&&a.status==='scored');
     check(row?.version===live.version&&row.playbackCompleted&&row.results?.length===lesson.activities.length&&row.results.every((r:{correct?:boolean})=>r.correct===true),'Stage3 correct score and exact version');
    }
   }finally{root.unmount()}
  }
  qaStage('Stage3 recall and all six formative transfer interaction modes');
  const before=JSON.stringify(await request());
  const recallRoot=createRoot(mount);
  try{
   recallRoot.render(<Stage3Recall lessonId="VOC-A1-05" projectionVersion={live.version} showVi={false}/>);
   await waitFor(()=>!!mount.querySelector('textarea'),'Stage3 recall shown');
   check(!button('Compare after trying')&&!mount.querySelector('.sle-voc-feedback'),'Stage3 recall model hidden');
   setText(mount.querySelector('textarea')!,'Synthetic practice response');
   await click('Compare after trying');await waitFor(()=>!!mount.querySelector('.sle-voc-feedback'),'Stage3 recall feedback after attempt');
   await click('Try again');await waitFor(()=>!mount.querySelector('.sle-voc-feedback'),'Stage3 recall reset');
  }finally{recallRoot.unmount()}
  for(const unit of ['B2-U08','B2-U10','C1-U09','C2-U09','C2-U07','B1-U05']){
   const task=stage3TransferForUnit(unit,live.version)!;check(task,'Stage3 transfer missing '+unit);
   const root=createRoot(mount);
   try{
    root.render(<Stage3TransferPractice task={task}/>);
    await waitFor(()=>!!mount.querySelector('[data-unit-transfer]'),'Stage3 transfer mount '+unit);
    check(!mount.querySelector('.sle-voc-feedback'),'Stage3 premature model '+unit);
    if(task.audio){
     const player=mount.querySelector<HTMLAudioElement>('audio')!;
     await exactMedia(player,task.audio);
     check(!button('Finish response'),'Stage3 transfer audio guard');
     // Formative player has no scoring clock; accelerated *native* playback retains real played ranges.
     player.defaultPlaybackRate=4;await click('Play full audio');player.playbackRate=4;
     await waitFor(()=>mount.innerText.includes('Full audio played.'),'Stage3 exact transfer full playback '+unit,Math.ceil(task.audio.duration*1000)+10000);
    }
    for(let i=0;i<task.steps.length;i++){
     const labelText=task.steps[i].fields;
     for(const field of labelText){
      const label=[...mount.querySelectorAll<HTMLLabelElement>('label')].filter(l=>l.textContent===field).at(-1);
      const textarea=label&&document.getElementById(label.htmlFor) as HTMLTextAreaElement|null;
      check(textarea&&!textarea.readOnly,'Stage3 editable response '+unit+' '+field);
      setText(textarea!,'Synthetic response '+i);await pause(40)
     }
     await click(i===task.steps.length-1?'Finish response':'Continue to next supplied message');
    }
    check(!mount.querySelector('.sle-voc-feedback'),'Stage3 compare still closed');
    await click('Compare and repair');await waitFor(()=>!!mount.querySelector('.sle-voc-feedback'),'Stage3 compare after response '+unit);
    await click('Revise response');await waitFor(()=>!mount.querySelector('.sle-voc-feedback'),'Stage3 revise closes feedback');
   }finally{root.unmount()}
  }
  check(JSON.stringify(await request())===before,'Stage3 formative practice changed persisted catalog/attempts');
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
