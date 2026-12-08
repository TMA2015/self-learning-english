'use client';
import {useState} from 'react';
import {CategorySorting} from './interactive-practice';
import x from '../content/interactive-pilot-argument-roles.json';

// Exact reviewer-approved R1 guided example; no draft fields, scores, AI or proficiency writes.
export function ArgumentRolesPractice({showVi=false}:{showVi?:boolean}){
 const [positions,setPositions]=useState<Record<string,string>>({});
 const [revealed,setRevealed]=useState(false);
 const complete=x.cards.every(c=>x.zones.some(z=>z.id===positions[c.id]));
 return <section className="fw-practice-card" aria-label="Guided paragraph roles">
  <p className="muted">Guided practice · Optional · Not saved or counted as a proficiency score.</p>
  <p>{x.task}</p><p><strong>{x.prompt}</strong></p>
  <CategorySorting cards={x.cards} zones={x.zones} value={positions}
   onChange={next=>{setPositions(next);setRevealed(false)}} disabled={revealed} showVi={showVi} hideCardIds/>
  {revealed&&<div className="sle-interaction-feedback" aria-live="polite">
   {x.cards.map(c=><p key={c.id}><strong>{positions[c.id]===x.key[c.id as keyof typeof x.key]?'Correct.':'Review this answer.'}</strong> {c.text} — {x.zones.find(z=>z.id===x.key[c.id as keyof typeof x.key])?.text}: {x.rationales[c.id as keyof typeof x.rationales]}</p>)}
   <p>{x.boundary}</p>
  </div>}
  {revealed?<button type="button" className="secondary-button" onClick={()=>{setPositions({});setRevealed(false)}}>Try again</button>:
   <button type="button" className="secondary-button" disabled={!complete} onClick={()=>{if(complete)setRevealed(true)}}>Check roles</button>}
  {revealed&&<p>{x.transfer}</p>}
 </section>;
}
