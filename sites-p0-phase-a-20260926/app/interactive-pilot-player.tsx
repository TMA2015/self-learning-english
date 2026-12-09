'use client';
import {useState} from 'react';
import {GapFilling,ErrorDetective,EvidenceSelection,SentenceBuilderPractice,ConnectMatchingPractice,CategorySorting} from './interactive-practice';
import {encodePilotValue,decodePilotRepair,type IndependentInteraction,type GuidedInteraction} from '../domain/interactive-pilot-runtime';
import {checkTileSequence,checkMatching} from '../domain/interactive-practice.mjs';
type Token={id:string;text:string};
export function NativeInteractiveQuestion({group,raw,onChange,options,disabled,showVi}:{group:IndependentInteraction;raw:string;onChange:(raw:string)=>void;options?:Token[];disabled:boolean;showVi:boolean}){
 const update=(v:string|{id:string;repair:string})=>onChange(encodePilotValue(group,v));
 if(group.kind==='gap'){
  // Use the original attempt-bound MCQ option order, not fixture order.
  if(!options||options.length!==group.options.length||options.some(o=>!group.options.some(x=>x.id===o.id&&x.text===o.text)))return <p role="alert">Saved option order is unavailable.</p>;
  return <GapFilling before={group.before} after={group.after} options={options} value={raw} onChange={update} disabled={disabled} showVi={showVi}/>;
 }
 if(group.kind==='error'){
  let value:{id:string;repair:string};
  try{value=decodePilotRepair(group,raw)}catch{return <p role="alert">Saved response is unavailable. Your draft is preserved.</p>}
  return <ErrorDetective words={group.words} value={value} onChange={update} disabled={disabled} showVi={showVi}/>;
 }
 return <EvidenceSelection sentences={group.sentences} value={raw} onChange={update} disabled={disabled} showVi={showVi}/>;
}
function GuidedGroup({group,showVi}:{group:GuidedInteraction;showVi:boolean}){
 const [sequence,setSequence]=useState<string[]>([]),[pairs,setPairs]=useState<Record<string,string>>({}),[revealed,setRevealed]=useState(false);
 const complete=group.kind==='sequence'?['correct','review'].includes(checkTileSequence(group.tiles.map(t=>t.id),sequence,group.accepted)):
 group.kind==='matching'?!!checkMatching(group.items.map(t=>t.id),group.options.map(t=>t.id),pairs,group.key)?.complete:
 group.items.every(t=>group.options.some(z=>z.id===pairs[t.id]));
 return <section className="foundation-question"><p><strong>{group.prompt}</strong></p>
  {group.kind==='sequence'?<SentenceBuilderPractice tiles={group.tiles} inline={group.inline} accepted={group.accepted} explanation={group.explanation} value={sequence} onChange={setSequence} revealed={revealed} showVi={showVi}/>:
   group.kind==='matching'?<ConnectMatchingPractice left={group.items} right={group.options} answer={group.key} explanations={group.explanations} value={pairs} onChange={setPairs} revealed={revealed} showVi={showVi}/>:
   <CategorySorting cards={group.items} zones={group.options} value={pairs} onChange={setPairs} disabled={revealed} showVi={showVi} hideCardIds/>}
  {revealed&&group.kind==='sort'&&<div className="sle-interaction-feedback" aria-live="polite"><p><strong>{group.items.filter(t=>pairs[t.id]===group.key[t.id]).length}/{group.items.length} correct</strong></p>{group.items.map(t=><p key={t.id}>{t.text}: {pairs[t.id]===group.key[t.id]?'Correct.':'Review this answer.'} {group.explanations[t.id]}</p>)}</div>}
  {revealed&&group.summary&&<p>{group.summary}</p>}
  {revealed&&group.transfer&&<p><strong>Try it yourself (optional).</strong> {group.transfer}</p>}
  {revealed?<button type="button" className="secondary-button" onClick={()=>{setRevealed(false);setSequence([]);setPairs({})}}>Try again</button>:<button type="button" className="secondary-button" disabled={!complete} onClick={()=>setRevealed(true)}>Check practice</button>}
 </section>
}
export function GuidedInteractiveRepair({attemptId,load,showVi}:{attemptId:string;load:()=>Promise<{attemptId:string;groups:GuidedInteraction[]}>;showVi:boolean}){
 const [groups,setGroups]=useState<GuidedInteraction[]|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function open(){setBusy(true);setError('');try{const value=await load();if(value.attemptId!==attemptId)throw Error('Attempt changed. Reopen guided practice.');setGroups(value.groups)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <section className="foundation-offline-review" aria-label="Guided interactive repair"><h3>Practise and repair</h3><p>Extra practice · Check your answers and learn from the feedback. Does not count toward your lesson score or level.</p>{showVi&&<p lang="vi">Luyện thêm, không tính vào điểm bài học hoặc cấp độ năng lực.</p>}
  {groups===null?<button type="button" className="secondary-button" disabled={busy} onClick={()=>void open()}>{busy?'Loading…':'Open guided practice'}</button>:groups.map(g=><GuidedGroup key={g.id} group={g} showVi={showVi}/>)}
  {error&&<p role="alert">{error}</p>}
 </section>
}
