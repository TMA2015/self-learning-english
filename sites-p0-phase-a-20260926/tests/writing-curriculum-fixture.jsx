import React,{useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CurriculumWritingReview} from '../app/curriculum-writing-review.jsx';
import {FoundationDemo} from '../app/foundation';
import {LOCAL_OWNER_ID} from '../infrastructure/browser/local-runtime';
import {BrowserLocalAcademicRepository,BrowserLocalLearningRepository} from '../infrastructure/storage/browser-local-repositories';
import {academicService,sourceDigest} from '../application/academic-service';
import {mapSeed} from '../domain/academic';
import {englishLosslessStore} from '../infrastructure/browser/lossless-browser-storage';
import {createC2FoundationReviewSession} from '../ai/writing-formative-c2-saved.mjs';
import {c2WritingContractIds,c2WritingSourceContract} from '../ai/writing-formative-c2-sources.mjs';
import {exportLocalRecoveryV2,verifyLocalRecoveryV2,previewLocalRecoveryV2,restoreLocalRecoveryV2} from '../infrastructure/browser/local-recovery';
// Test-only package derived from the pinned exact prompt and independent
// source projection. Not a complete authored lesson or an import/release.
const owner='synthetic-c2-owner',ids=c2WritingContractIds().filter(id=>!c2WritingSourceContract(id).media),version='99.0.0',id='isolated-c2-fixture';
const text1='Earlier wording.',text2='Revised wording. I explain the change.';
const source={package_id:id,schema_version:version,course:{id,title:'Isolated C2 writing review pilot',sequence:ids.map(x=>c2WritingSourceContract(x).lessonId)},integrated_journey:{title:'Synthetic Writing',steps:[c2WritingSourceContract(ids[0]).lessonId]},rubrics:{},lessons:ids.map(activityId=>{
 const t=c2WritingSourceContract(activityId);
 return {id:t.lessonId,module:'writing',cefr_target:'C2',title:t.lessonId,estimated_minutes:15,objectives:[],examples:[],explanation:{en:'**CORE-3 — Independent source bundle (fictional).**\n'+t.sourceText+'\n**CORE-4 — Repair.**'},activities:[{id:activityId,type:'extended_response',prompt:t.prompt,answer:null,feedback:{pending_message:'Pending Review'},skill_tags:[],evidence_weight:0}]};
})};
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const wait=async(get,message)=>{for(let i=0;i<350;i++){const value=get();if(value)return value;await new Promise(r=>setTimeout(r,40));}throw Error('Timeout: '+message)};
const button=label=>Array.from(document.querySelectorAll('button')).find(b=>!b.disabled&&b.textContent?.trim()===label);
const click=async label=>{const b=await wait(()=>button(label),label);b.click()};
let requests=0,failProvider=false,failSave=false;
const realStore=localStorage,lossless=englishLosslessStore(realStore);
const storage={get length(){return lossless.length},key:i=>lossless.key(i),getItem:k=>lossless.getItem(k),setItem(k,v){if(failSave&&k.endsWith(':academic-attempts'))throw Error('Synthetic quota');lossless.setItem(k,v)},removeItem:k=>lossless.removeItem(k)};
const repo=new BrowserLocalAcademicRepository(storage);
const learning=new BrowserLocalLearningRepository(storage);
const service=academicService(repo,learning,owner);
let policy;
const provider={available:true,async generate(request){requests++;if(failProvider)return null;const i=request.input,band=i.revisionSubmitted?4:3;assert(i.draft===(i.revisionSubmitted?text2:text1),'exact saved text');assert(!i.revisionSubmitted||i.previousText===text1,'exact earlier response');return {provider:'firebase-ai-logic',model:'synthetic-browser-only',result:{provenance:i.provenance,criteria:i.active.map(k=>({id:k,band,kind:'strength',evidence:k==='V'?{before:{field:'previousText',quote:text1},after:{field:'draft',quote:'Revised wording.'}}:{field:'draft',quote:i.draft},reason:'Synthetic criterion observation',repair:'Synthetic next action'}))}}}};
const makeSession=(attemptId,activityId)=>createC2FoundationReviewSession(repo,owner,{attemptId,activityId},()=>({version:policy.packageVersion,canonicalSha256:policy.packageDigest}),provider,()=>crypto.randomUUID());
function Fixture({activityId,initial}){
 const [attemptId,setAttemptId]=useState(initial),[draft,setDraft]=useState(''),[error,setError]=useState('');
 const session=useMemo(()=>attemptId?makeSession(attemptId,activityId):null,[attemptId,activityId]);
 async function submit(){
  try{
   const a=await service.start(c2WritingSourceContract(activityId).lessonId,crypto.randomUUID(),attemptId||undefined);
   await service.draft(a.id,{[activityId]:draft});
   const saved=await service.submit(a.id);assert(saved.status==='pending_review','submitted');
   setDraft('');setAttemptId(saved.id);
  }catch(e){setError(String(e));}
 }
 const task=c2WritingSourceContract(activityId);
 return <main data-activity-id={activityId} data-attempt-id={attemptId??''}><h1>Isolated C2 QA — {task.lessonId}</h1><details><summary>Task and sources</summary><p>{task.prompt}</p><p style={{whiteSpace:'pre-wrap'}}>{task.sourceText}</p></details>
 <label>Writing response<textarea aria-label="Fixture writing response" value={draft} onChange={e=>setDraft(e.target.value)}/></label>
 <button disabled={!draft.trim()} onClick={()=>void submit()}>{attemptId?'Submit revision':'Submit original'}</button>
 {error&&<p role="alert">{error}</p>}{session&&<CurriculumWritingReview key={attemptId} session={session}/>}</main>;
}
function type(value){const el=document.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));}
async function consent(){const box=await wait(()=>document.querySelector('section[aria-label="Curriculum Writing Review"] input[type="checkbox"]'),'consent');if(!box.checked)box.click();}
export async function runCurriculumFixture(phase,result){
 policy={packageVersion:version,packageDigest:await sourceDigest(source),providerEligible:true};
 if(phase==='foundation-route'){
  // Real FoundationDemo + client-services + local-runtime, using a disposable
  // browser profile and a test-only release declaration/provider at the boundary.
  await repo.addPackage({id,version,digest:policy.packageDigest,source,bundle:mapSeed(source),at:1});
  window.sleQARelease={version,canonicalSha256:policy.packageDigest};
  window.sleQAFormativeProvider=provider;
  const activityId=ids[0],lessonId=c2WritingSourceContract(activityId).lessonId;
  const root=createRoot(document.getElementById('app'));
  root.render(<FoundationDemo skill="writing"/>);
  const entry=await wait(()=>Array.from(document.querySelectorAll('section[aria-label="Course catalog"] button')).find(b=>b.textContent.includes(lessonId)&&!b.disabled),'actual lesson catalog');
  entry.click();await click('Start practice');
  const write=async value=>{
   const el=await wait(()=>document.querySelector('fieldset:not(:disabled) textarea'),'actual practice textarea');
   Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,value);
   el.dispatchEvent(new Event('input',{bubbles:true}));
   await wait(()=>el.value===value,'draft input');
   await click('Submit my work');
   await consent();
  };
  await write(text1);assert(requests===0,'no automatic review on actual Foundation submission');
  await click('Get Curriculum feedback');
  await wait(()=>document.body.textContent.includes('Text score: 60/100'),'actual Foundation V1');
  await click('Start a revision');
  await write(text2);assert(requests===1,'no automatic review on actual Foundation revision');
  await click('Get Curriculum feedback');
  await wait(()=>document.querySelector('[aria-label="Curriculum revision comparison"]')?.textContent.includes('60/100 → 80/100'),'actual Foundation V2 comparison');
  const comparison=document.querySelector('[aria-label="Curriculum revision comparison"]');
  assert(comparison.querySelector('details summary').textContent==='Compare individual criteria and previous feedback','criteria disclosure present');
  comparison.querySelector('summary').click();
  assert(comparison.querySelector('details').open&&comparison.textContent.includes('Task, genre and audience — 3/5 → 4/5')&&comparison.textContent.includes('Previous suggested action: Synthetic next action'),'grounded comparison by criterion');
  assert(comparison.textContent.includes('Previous review — Strength')&&comparison.textContent.includes('Current review — Strength')&&comparison.textContent.includes(text1)&&comparison.textContent.includes(text2),'exact previous and current feedback evidence');
  const review=document.querySelector('[aria-label="Curriculum Writing Review"]');
  assert(review.textContent.includes('Strength: Synthetic criterion observation')&&review.textContent.includes('Next step: Synthetic next action'),'validated kind visible');

  const rows=await repo.attempts(LOCAL_OWNER_ID),first=rows.find(a=>!a.parentId),second=rows.find(a=>a.parentId===first?.id);
  assert(rows.length===2&&first?.answers[activityId]===text1&&second?.answers[activityId]===text2,'actual saved immutable pair');
  assert(rows.every(a=>a.formativeReviews?.length===1&&a.evidence.length===0)&&requests===2,'actual review persistence and evidence isolation');
  result.textContent='PASS_FOUNDATION_CURRICULUM';
 }else if(phase==='curriculum-save'){
  await repo.addPackage({id,version,digest:policy.packageDigest,source,bundle:mapSeed(source),at:1});
  const root=createRoot(document.getElementById('app'));
  for(const activityId of ids){
   const lesson=c2WritingSourceContract(activityId).lessonId;
   const before=requests;
   failProvider=false;failSave=false;
   root.render(<Fixture key={activityId} activityId={activityId}/>);
   await wait(()=>document.querySelector('main')?.dataset.activityId===activityId&&document.querySelector('textarea'),'writing '+lesson);
   type(text1);await click('Submit original');await consent();
   const selfCheck=await wait(()=>[...document.querySelectorAll('section[aria-label="Curriculum Writing Review"] summary')].find(el=>el.textContent==='Check your own writing'),'local self-review');selfCheck.click();assert(selfCheck.parentElement.textContent.includes(c2WritingSourceContract(activityId).requirements[0])&&selfCheck.parentElement.textContent.includes('not a score'),'exact task guidance without invented score');
   assert(requests===before,'no automatic AI on submission');
   await click('Get Curriculum feedback');
   await wait(()=>document.body.textContent.includes('Text score: 60/100'),'V1 score '+lesson);
   const firstId=document.querySelector('main').dataset.attemptId;
   assert(firstId,'first submitted ID');
   type(text2);await click('Submit revision');
   await wait(()=>{const current=document.querySelector('main')?.dataset.attemptId;return current&&current!==firstId;},'new submitted revision '+lesson);
   await consent();failSave=true;await click('Get Curriculum feedback');
   await wait(()=>button('Retry saving received feedback'),'retry save '+lesson);assert(requests===before+2,'two explicit calls');
   failSave=false;await click('Retry saving received feedback');
   await wait(()=>document.body.textContent.includes('Text score: 80/100'),'V2 score '+lesson);
   await wait(()=>document.querySelector('[aria-label="Curriculum revision comparison"]')?.textContent.includes('60/100 → 80/100'),'comparison '+lesson);assert(requests===before+2,'no extra provider call on save retry');
   failProvider=true;await click('Request updated Curriculum feedback');
   await wait(()=>document.body.textContent.includes('AI review is unavailable'),'provider failure '+lesson);assert(document.body.textContent.includes('Text score: 80/100'),'previous feedback preserved');
  }
  const rows=await repo.attempts(owner);assert(rows.length===2*ids.length&&rows.every(a=>a.formativeReviews?.length===1&&a.evidence.length===0),'all four pairs retained; zero evidence');
  result.textContent='PASS_CURRICULUM_SAVE';
 }else if(phase==='curriculum-restore'){
  const rows=await repo.attempts(owner);assert(rows.length===2*ids.length,'browser reload all four pairs');
  const children=rows.filter(a=>a.parentId);assert(children.length===ids.length&&children.every(a=>a.formativeReviews?.length===1),'restored review pairs');
  const backup=await exportLocalRecoveryV2();assert((await verifyLocalRecoveryV2(backup.text)).attempts===2*ids.length,'recovery checksum');
  // Disposable localhost test profile ONLY. Clear exact keys in the verified
  // fixture export, never Storage.clear(), and exercise actual Recovery V2.
  const envelope=JSON.parse(backup.text);
  for(const row of envelope.entries)realStore.removeItem(row.key);
  const preview=await previewLocalRecoveryV2(backup.text);assert(preview.valid,'empty target recovery');
  await restoreLocalRecoveryV2(backup.text,preview.token,true);
  const after=await repo.attempts(owner);assert(JSON.stringify(after)===JSON.stringify(rows),'exact attempt and feedback roundtrip');
  policy={...policy,providerEligible:false};provider.available=false;
  const root=createRoot(document.getElementById('app'));
  for(const activityId of ids){
   const child=children.find(a=>a.lessonId===c2WritingSourceContract(activityId).lessonId);
   assert(child,'restored child');
   root.render(<Fixture key={activityId} activityId={activityId} initial={child.id}/>);
   await wait(()=>document.querySelector('main')?.dataset.activityId===activityId&&document.body.textContent.includes('Text score: 80/100'),'recovery UI readback '+activityId);
   assert(document.body.textContent.includes('60/100 → 80/100'),'matched comparison restored');
  }
  assert(requests===0,'no provider on reload or recovery');
  result.textContent='PASS_CURRICULUM_RESTORE';
 }else throw Error('Unknown curriculum phase');
}
