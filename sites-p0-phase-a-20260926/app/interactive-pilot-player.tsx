'use client';
import {useState} from 'react';
import {useBrowserSpeech,BrowserSpeechButton} from './browser-speech';
import {GapFilling,ErrorDetective,EvidenceSelection,SentenceBuilderPractice,ConnectMatchingPractice,CategorySorting} from './interactive-practice';
import {encodePilotValue,decodePilotRepair,type IndependentInteraction,type GuidedInteraction,type GuidedDialogue} from '../domain/interactive-pilot-runtime';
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
export function BranchingDialogue({group,showVi,spokenTurns=false}:{group:GuidedDialogue;showVi:boolean;spokenTurns?:boolean}){
 const {message,speak,stop}=useBrowserSpeech();
 const [turnId,setTurnId]=useState(group.start),[history,setHistory]=useState<{staff:string;answer:string;feedback:string}[]>([]),[selected,setSelected]=useState<string|null>(null);
 const turn=group.turns.find(t=>t.id===turnId),choice=turn?.choices.find(c=>c.id===selected);
 const partner=group.id.endsWith('-GUIDED-DIALOGUE-01')&&group.lessonId!=='SPE-A2-02'?'Partner':'Staff';
 function advance(){if(!turn||!choice?.next)return;stop();setHistory(old=>[...old,{staff:turn.staff,answer:choice.text,feedback:choice.feedback}]);setTurnId(choice.next);setSelected(null)}
 function reset(){stop();setTurnId(group.start);setHistory([]);setSelected(null)}
 return <section className="foundation-question sle-branching-dialogue" aria-label="Interactive dialogue">
  <h4>{group.prompt}</h4><p>{group.situation}</p>
  {history.map((h,i)=><div className="sle-dialogue-turn" key={i}><p><strong>{partner}:</strong> {h.staff}</p><p><strong>You:</strong> {h.answer}</p><p className="muted">{h.feedback}</p></div>)}
  {turnId==='end'?<><p><strong>{partner}:</strong> {group.end}</p><p role="status">Conversation complete.</p>{group.transfer&&<p><strong>Try it yourself (optional).</strong> {group.transfer}</p>}<button type="button" className="secondary-button" onClick={reset}>Practise again</button></>:turn?<><p><strong>{partner}:</strong> {turn.staff} {spokenTurns&&<BrowserSpeechButton label={partner==='Staff'?'Listen to the staff member':'Listen to the partner'} onSpeak={()=>speak(turn.staff)}/>}</p>{spokenTurns&&message&&<p role="status">Browser voice is unavailable. Read the displayed words instead.</p>}<fieldset className="sle-dialogue-options"><legend>What would you say?</legend>{turn.choices.map(c=><button type="button" key={c.id} className="secondary-button" aria-pressed={selected===c.id} disabled={!!choice?.next} onClick={()=>setSelected(c.id)}>{c.text}</button>)}</fieldset>{choice&&<div role="status" className="sle-interaction-feedback">{choice.feedback}{!choice.next&&<p>Try again.</p>}</div>}{choice?.next&&<>{spokenTurns&&<p>Try saying your reply aloud. <BrowserSpeechButton label="Listen to your reply" onSpeak={()=>speak(choice.text)}/></p>}<button type="button" className="secondary-button" onClick={advance}>Continue conversation</button></>}{showVi&&<p lang="vi" className="muted">Chọn một câu phù hợp để tiếp tục hội thoại.</p>}</>:<p role="alert">This conversation is unavailable.</p>}
 </section>
}
function GuidedGroup({group,showVi}:{group:Exclude<GuidedInteraction,GuidedDialogue>;showVi:boolean}){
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
  {groups===null?<button type="button" className="secondary-button" disabled={busy} onClick={()=>void open()}>{busy?'Loading…':'Open guided practice'}</button>:groups.map(g=>g.kind==='dialogue'?<BranchingDialogue key={g.id} group={g} showVi={showVi}/>:<GuidedGroup key={g.id} group={g} showVi={showVi}/>)}
  {error&&<p role="alert">{error}</p>}
 </section>
}
