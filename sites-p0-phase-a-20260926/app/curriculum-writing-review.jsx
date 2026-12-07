'use client';
import React,{useEffect,useRef,useState} from 'react';
const names={T:'Task, genre and audience',F:'Source fidelity',R:'Reasoning and development',O:'Organisation',L:'Language',V:'Revision reasoning'};
// Feedback classification comes from the already validated R1 record; do not infer a new error from a band.
const feedbackKinds={strength:'Strength',error:'Error to correct',improvement:'Possible improvement',missing:'Missing required point'};
const feedbackActions={strength:'Next step',error:'How to correct it',improvement:'How to improve',missing:'How to complete the requirement'};
const explanation={unavailable:'AI review is unavailable. Your submitted work and earlier feedback remain saved.','review-not-authorized':'AI review is not enabled for this saved task.','saved-context-changed':'The saved version or review conditions changed. Open the submitted version again.','storage-unavailable':'Feedback was received but could not be saved. Retry saving without requesting AI again.'};
function ComparisonEvidence({feedback}){return <p><strong>{feedback.evidence.requirement?'Required point:':'Evidence:'}</strong> {feedback.evidence.requirement??('“'+feedback.evidence.quote+'”')}</p>}
/** Shared result view; the caller must bind a trusted, version-specific session.
 * No direct provider, editable task, draft, policy or localStorage access here.
 * Presentational component also used in the isolated four-task browser pilot. */
export function CurriculumWritingReview({session,showVi=false}){
 const [history,setHistory]=useState(null),[selected,setSelected]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[pending,setPending]=useState(false),[consent,setConsent]=useState(false);
 const live=useRef(0),lock=useRef(false);
 async function refresh(token){
  try{
   const next=await session.load();
   if(live.current!==token)return;
   setHistory(next);setSelected(next.records.at(-1)?.id??'');
  }catch{if(live.current===token)setNotice('Could not read saved reviews. Your writing has not been changed.');}
 }
 useEffect(()=>{
  const token=++live.current;
  setHistory(null);setSelected('');setNotice('');setBusy(false);setPending(false);setConsent(false);lock.current=false;
  void refresh(token);
  return()=>{live.current++;session.invalidate();};
 },[session]);
 async function act(retry=false){
  if(lock.current||(!retry&&!consent))return;
  const token=live.current;lock.current=true;setBusy(true);setNotice('');
  try{
   const result=retry?await session.retrySave():await session.request(showVi?'vi':'en',true);
   if(live.current!==token)return;
   if(result.status==='saved'){setPending(false);setNotice('Feedback saved.');await refresh(token);}
   else if(result.status==='save-pending'){setPending(true);setNotice(explanation[result.reason]??'Feedback could not be saved. Retry saving, without another AI request.');}
   else setNotice(explanation[result.reason]??explanation.unavailable);
  }catch{if(live.current===token)setNotice(explanation.unavailable);}
  finally{if(live.current===token){lock.current=false;setBusy(false);}}
 }
 const record=history?.records.find(r=>r.id===selected),result=record?.result,score=result?.score,latest=history?.records.at(-1)?.id===selected;
 return <section className="writing-ai-review" aria-label="Curriculum Writing Review">
  <div className="writing-ai-review-heading"><strong>AI Tutor · Curriculum Writing</strong><span>Formative feedback · SLE-WRI-R1</span></div>
  <p>Review the submitted version only. Scores describe this task, not your English proficiency or an official CEFR result.</p>
  {history?.invalid>0&&<p className="notice" role="status">Some saved feedback could not be verified against its original writing. It has not been deleted.</p>}
  {!history&&<p role="status">Reading saved feedback…</p>}
  {history&&!score&&history.selfReview&&<details className="criterion-feedback"><summary>Check your own writing</summary><p>No AI score yet. Use the actual requirements of this task to check your saved writing before making a new version.</p><ul>{history.selfReview.requirements.map((requirement,i)=><li key={i}>{requirement} Ask yourself: where in my writing have I addressed this?</li>)}</ul><p>Mark any missing or unclear point in your own notes, then revise your writing. This self-review is not a score.</p></details>}
  {history?.records.length>0&&<div className="field"><span>Saved evaluations</span><div className="learning-choices">{history.records.map((r,i)=><button type="button" className="secondary-button" key={r.id} aria-pressed={selected===r.id} disabled={busy} onClick={()=>setSelected(r.id)}>Review {i+1} · {r.result.score.textScore}/100</button>)}</div></div>}
  {score&&<div aria-live="polite">
   <h3>Text score: {score.textScore}/100</h3>
   <p>{score.finalScore===null?'Revision pending — no final task score yet.':'Final task score: '+score.finalScore+'/100'}</p>
   <p className="muted">Target {score.level} · {result.model} · {new Date(record.reviewedAt).toLocaleString()} · {record.responseLanguage==='vi'?'Vietnamese feedback':'English feedback'}</p>
   {score.criteria.map(c=>{const f=result.feedback.find(x=>x.id===c.id);return <div className="criterion-feedback" key={c.id}><h4>{names[c.id]} — {c.band===null?'Pending':c.band+'/5'}{c.rawPoints!==null?' · '+c.rawPoints+'/'+c.weight+' weighted points':''}</h4>{f&&<><p><strong>{feedbackKinds[f.kind]??'Feedback'}:</strong> {f.reason}</p>{f.evidence.requirement?<p><strong>Required point:</strong> {f.evidence.requirement}</p>:f.evidence.before?<><p><strong>{result.provenance.revisionMode==="baseline"?"Lesson draft:":"Before:"}</strong> “{f.evidence.before.quote}”</p><p><strong>After:</strong> “{f.evidence.after.quote}”</p></>:<p><strong>{f.evidence.field==='revisionNote'?'From your revision note:':'From your writing:'}</strong> “{f.evidence.quote}”</p>}<p><strong>{feedbackActions[f.kind]??'Next step'}:</strong> {f.repair}</p></>}</div>})}
   {score.notApplicable.length>0&&<p className="muted">Not applicable: {score.notApplicable.map(k=>names[k]).join(', ')}.</p>}
   {latest&&history.comparison&&<section aria-label="Curriculum revision comparison"><h4>Compare matched text scores</h4><p>{history.comparison.before}/100 → {history.comparison.after}/100</p><p>{history.comparison.caution?'Model or feedback language differs; compare cautiously. ':''}Revision points are separate. This is task feedback, not a proficiency gain.</p><details><summary>Compare individual criteria and previous feedback</summary>{history.comparison.criteria.map(c=><div className="criterion-feedback" key={c.id}><h5>{names[c.id]} — {c.before}/5 → {c.after}/5</h5><div><strong>Previous review — {feedbackKinds[c.previousFeedback.kind]}</strong><ComparisonEvidence feedback={c.previousFeedback}/><p>{c.previousFeedback.reason}</p><p><strong>Previous suggested action:</strong> {c.previousAction}</p></div><div><strong>Current review — {feedbackKinds[c.currentFeedback.kind]}</strong><ComparisonEvidence feedback={c.currentFeedback}/><p>{c.currentFeedback.reason}</p><p><strong>{feedbackActions[c.currentFeedback.kind]}:</strong> {c.currentFeedback.repair}</p></div></div>)}<p>Use the evidence to check whether the earlier issue was addressed. A higher band alone does not prove a specific error was fixed.</p></details></section>}
  </div>}
  {notice&&<p role="status" className="notice">{notice}</p>}
  {pending?<div className="learning-choices"><button type="button" className="secondary-button" disabled={busy} onClick={()=>void act(true)}>Retry saving received feedback</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>{session.discard();setPending(false);setNotice('Unsaved feedback discarded. Earlier results remain.')}}>Discard unsaved feedback</button></div>:history?.eligible?<><label className="support-toggle"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> I agree to send this saved response and required task context for review.</label><button type="button" className="secondary-button" disabled={busy||!consent} onClick={()=>void act()}>{busy?'Reviewing…':score?'Request updated Curriculum feedback':'Get Curriculum feedback'}</button></>:<p className="muted">{history?.unavailableReason==="linked-media-not-verified"?"Review requires a completed Listening attempt linked when you submit this writing. Your writing remains saved.":"AI review is not available for this task at present. Saved feedback remains available."}</p>}
 </section>;
}
