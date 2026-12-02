import React,{useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CurriculumWritingReview} from '../app/curriculum-writing-review.jsx';
import {BrowserLocalAcademicRepository,BrowserLocalLearningRepository} from '../infrastructure/storage/browser-local-repositories';
import {academicService,sourceDigest} from '../application/academic-service';
import {mapSeed} from '../domain/academic';
import {englishLosslessStore} from '../infrastructure/browser/lossless-browser-storage';
import {createC2ReviewSession} from '../ai/writing-formative-c2-saved.mjs';
import {c2WritingContractIds,c2WritingSourceContract} from '../ai/writing-formative-c2-sources.mjs';
import {exportLocalRecoveryV2,verifyLocalRecoveryV2,previewLocalRecoveryV2,restoreLocalRecoveryV2} from '../infrastructure/browser/local-recovery';
// Test-only package derived from the pinned exact prompt and independent
// source projection. Not a complete authored lesson or an import/release.
const owner='synthetic-c2-owner',ids=c2WritingContractIds(),version='99.0.0',id='isolated-c2-fixture';
const text1='Earlier wording.',text2='Revised wording. I explain the change.';
const source={package_id:id,schema_version:version,course:{id,title:'Isolated C2 writing review pilot'},rubrics:{},lessons:ids.map(activityId=>{
 const t=c2WritingSourceContract(activityId);
 return {id:t.lessonId,module:'writing',cefr_target:'C2',title:t.lessonId,objectives:[],explanation:{en:'**CORE-3 — Independent source bundle (fictional).**\n'+t.sourceText+'\n**CORE-4 — Repair.**'},activities:[{id:activityId,type:'extended_response',prompt:t.prompt,answer:null,feedback:{pending_message:'Pending Review'},skill_tags:[],evidence_weight:0}]};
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
const makeSession=(attemptId,activityId)=>createC2ReviewSession(repo,owner,{attemptId,activityId},()=>policy,provider,()=>crypto.randomUUID());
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
 return <main><h1>Isolated C2 QA — {task.lessonId}</h1><details><summary>Task and sources</summary><p>{task.prompt}</p><p style={{whiteSpace:'pre-wrap'}}>{task.sourceText}</p></details>
 <label>Writing response<textarea aria-label="Fixture writing response" value={draft} onChange={e=>setDraft(e.target.value)}/></label>
 <button disabled={!draft.trim()} onClick={()=>void submit()}>{attemptId?'Submit revision':'Submit original'}</button>
 {error&&<p role="alert">{error}</p>}{session&&<CurriculumWritingReview key={attemptId} session={session}/>}</main>;
}
function type(value){const el=document.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));}
async function consent(){const box=await wait(()=>document.querySelector('section[aria-label="Curriculum Writing Review"] input[type="checkbox"]'),'consent');if(!box.checked)box.click();}
export async function runCurriculumFixture(phase,result){
 policy={packageVersion:version,packageDigest:await sourceDigest(source),providerEligible:true};
 const activityId=ids[0];
 if(phase==='curriculum-save'){
  await repo.addPackage({id,version,digest:policy.packageDigest,source,bundle:mapSeed(source),at:1});
  const root=createRoot(document.getElementById('app'));root.render(<Fixture activityId={activityId}/>);
  await wait(()=>document.querySelector('textarea'),'writing textarea');type(text1);await click('Submit original');
  await consent();assert(requests===0,'no automatic AI on submission');await click('Get Curriculum feedback');
  await wait(()=>document.body.textContent.includes('Text score: 60/100'),'V1 score');
  type(text2);await click('Submit revision');await consent();failSave=true;await click('Get Curriculum feedback');
  await wait(()=>button('Retry saving received feedback'),'retry save');assert(requests===2,'two explicit calls');
  failSave=false;await click('Retry saving received feedback');await wait(()=>document.body.textContent.includes('Text score: 80/100'),'V2 score');
  await wait(()=>document.querySelector('[aria-label="Curriculum revision comparison"]')?.textContent.includes('60/100 → 80/100'),'comparison');assert(requests===2,'no extra provider call on save retry');
  failProvider=true;await click('Request updated Curriculum feedback');await wait(()=>document.body.textContent.includes('AI review is unavailable'),'provider failure');assert(document.body.textContent.includes('Text score: 80/100'),'previous feedback preserved');
  const rows=await repo.attempts(owner);assert(rows.length===2&&rows.every(a=>a.formativeReviews?.length===1&&a.evidence.length===0),'both reviews retained; zero evidence');
  result.textContent='PASS_CURRICULUM_SAVE';
 }else if(phase==='curriculum-restore'){
  const rows=await repo.attempts(owner);assert(rows.length===2,'browser reload');
  const child=rows.find(a=>a.parentId);assert(child?.formativeReviews?.length===1,'restored review');
  const backup=await exportLocalRecoveryV2();assert((await verifyLocalRecoveryV2(backup.text)).attempts===2,'recovery checksum');
  // Disposable localhost test profile ONLY. Clear exact keys in the verified
  // fixture export, never Storage.clear(), and exercise actual Recovery V2.
  const envelope=JSON.parse(backup.text);
  for(const row of envelope.entries)realStore.removeItem(row.key);
  const preview=await previewLocalRecoveryV2(backup.text);assert(preview.valid,'empty target recovery');
  await restoreLocalRecoveryV2(backup.text,preview.token,true);
  const after=await repo.attempts(owner);assert(JSON.stringify(after)===JSON.stringify(rows),'exact attempt and feedback roundtrip');
  policy={...policy,providerEligible:false};
  createRoot(document.getElementById('app')).render(<Fixture activityId={activityId} initial={child.id}/>);
  await wait(()=>document.body.textContent.includes('Text score: 80/100'),'recovery UI readback');
  assert(document.body.textContent.includes('60/100 → 80/100'),'matched comparison restored');assert(requests===0,'no provider on reload or recovery');
  result.textContent='PASS_CURRICULUM_RESTORE';
 }else throw Error('Unknown curriculum phase');
}
