'use client';
import {useId,useState} from 'react';
import {focusedTransferComplete,focusedTransferAnchors,type FocusedTransfer} from '../domain/curriculum1-focused-transfer';

type Submitted={fields:string[];modelViewed:boolean};
/** Fallback while eligible marking delivery is unavailable. No fake /6 score,
 * no provider call, no claim of persistence or independent proficiency.
 * Keep prior submissions in this mounted session when revising. */
export function FocusedTransferPractice({task,showVi,modelVi,originalCriteria}:{task:FocusedTransfer;showVi:boolean;modelVi?:string;originalCriteria?:string}){
 const id=useId();
 const [draft,setDraft]=useState<string[]>(()=>task.fields.map(()=>''));
 const [submitted,setSubmitted]=useState<Submitted[]>([]);
 const [revealed,setRevealed]=useState(false);
 const [editing,setEditing]=useState(true);
 const ready=focusedTransferComplete(draft,task.fields.length);
 const submit=()=>{if(!editing||!ready)return;setSubmitted(old=>[...old,{fields:[...draft],modelViewed:old.some(s=>s.modelViewed)}]);setEditing(false);setRevealed(false)};
 const compare=()=>{if(editing||!submitted.length)return;setRevealed(true);setSubmitted(old=>old.map((s,i)=>i===old.length-1?{...s,modelViewed:true}:s))};
 return <article className="sle-ms-panel sle-voc-task" data-focused-transfer={task.id}>
  <p className="sle-voc-copy">{task.prompt.en}</p>
  {showVi&&task.prompt.vi&&<p lang="vi" className="sle-voc-vi">{task.prompt.vi}</p>}
  {task.fields.map((label,i)=><div key={label}><label htmlFor={id+'-'+i}>{label}</label><textarea id={id+'-'+i} rows={task.fields.length===4?2:4} readOnly={!editing} value={draft[i]} onChange={e=>setDraft(old=>old.map((v,j)=>i===j?e.target.value:v))}/></div>)}
  {originalCriteria&&<p className="sle-voc-copy">{originalCriteria}</p>}
  <strong>Formative criteria · /{task.maxScore}</strong><ul>{task.criteria.map(c=><li key={c}>{c}</li>)}</ul>
  <details><summary>How the criteria are assessed</summary><ul>{Object.entries(focusedTransferAnchors).map(([band,text])=><li key={band}>{band}: {text}</li>)}</ul></details>
  <div className="sle-ms-controls">
   {editing?<button type="button" disabled={!ready} onClick={submit}>Finish response</button>:<><button type="button" disabled={revealed} onClick={compare}>Compare with model</button><button type="button" onClick={()=>{setEditing(true);setRevealed(false)}}>Revise response</button></>}
  </div>
  {!editing&&<p role="status">Response retained in this session. Validated marking is not available; not assessed. No score has been assigned.</p>}
  {!editing&&revealed&&<div className="sle-voc-feedback"><strong>Model and repair guidance · self-comparison, not a mark</strong>{task.feedback.split('\\n\\n').map((p,i)=><p key={i}>{p}</p>)}{showVi&&modelVi&&<p lang="vi">{modelVi}</p>}</div>}
  {submitted.length>(editing?0:1)&&<details><summary>Earlier responses ({submitted.length-(editing?0:1)})</summary>{submitted.slice(0,editing?submitted.length:-1).map((s,i)=><div key={i}><strong>Response {i+1} · not assessed{s.modelViewed?' · model viewed':''}</strong>{s.fields.map((f,j)=><p key={j}>{task.fields[j]}: {f}</p>)}</div>)}</details>}
  <p className="sle-ms-hint">No proficiency or oral score. Responses are retained only while this exercise is open; copy before leaving.</p>
 </article>;
}
