'use client';
import {useId,useRef,useState} from 'react';
import {formativeSupplement,formativeBinding,formativeTextSupplement} from '../domain/speaking-formative-r31';
import {FormativeSpeakingSupplement} from './speaking-practice-r31';
import {TeachingBlocks} from './teaching-blocks';
import {routePlaybackComplete} from '../domain/curriculum1-knowledge-projection';
import {stage3SupportFor,type GuidedSection,type Stage3Transfer} from '../domain/curriculum2-stage3-delivery';
const formatted=(text:string,showVi:boolean)=>text.replace(/^#{1,4} (.+)$/gm,'**$1**').split('\n').filter(s=>showVi||!/^Optional Vietnamese(?: task)? help/i.test(s)).join('\n');
function Content({text,showVi}:{text:string;showVi:boolean}){return <TeachingBlocks text={formatted(text,showVi)}/>}
function Guided({task,showVi,title,alreadyAttempted=false}:{task:GuidedSection;showVi:boolean;title:string;alreadyAttempted?:boolean}){
 const id=useId(),[response,setResponse]=useState(''),[aloud,setAloud]=useState(false),[revealed,setRevealed]=useState(false);
 const attempted=alreadyAttempted||!!response.trim()||aloud;
 return <section className="sle-ms-panel sle-voc-task" aria-label={title}>
  <h3>{title}</h3><Content text={task.prompt} showVi={showVi}/>
  {!alreadyAttempted&&<><label htmlFor={id}>Your response or notes</label><textarea id={id} rows={3} value={response} onChange={e=>{setResponse(e.target.value);setRevealed(false)}}/><label><input type="checkbox" checked={aloud} onChange={e=>{setAloud(e.target.checked);setRevealed(false)}}/> I have tried it aloud or in my own notes.</label></>}
  <div className="sle-ms-controls"><button type="button" className="secondary-button" disabled={!attempted||revealed} onClick={()=>{if(attempted)setRevealed(true)}}>{alreadyAttempted?'Review and repair':'Compare after trying'}</button>{!alreadyAttempted&&<button type="button" onClick={()=>{setResponse('');setAloud(false);setRevealed(false)}}>Try again</button>}</div>
  {revealed&&<div className="sle-voc-feedback" role="status"><Content text={task.feedback} showVi={showVi}/>{task.extra&&<Guided task={task.extra} showVi={showVi} title="Try the new situation"/>}</div>}
  <p className="sle-ms-hint">Guided self-practice · no automatic score or saved learner record.</p>
 </section>;
}
export function Stage3Recall({lessonId,projectionVersion,showVi}:{lessonId:string;projectionVersion?:string;showVi:boolean}){
 const task=stage3SupportFor(lessonId,projectionVersion);if(!task?.recall.length)return null;
 return <>{task.recall.map((r,i)=><Guided key={`${lessonId}@${projectionVersion}:${i}`} task={r} showVi={showVi} title="Try from memory"/>)}</>;
}
export function Stage3PostPractice({lessonId,projectionVersion,showVi}:{lessonId:string;projectionVersion?:string;showVi:boolean}){
 const task=stage3SupportFor(lessonId,projectionVersion);if(!task)return null;
 return <Guided task={task.post} showVi={showVi} title={task.post.savedWriting?'Review your draft':'Use it in a new situation'} alreadyAttempted={task.post.savedWriting}/>;
}
function TextSpeakingWarmup({text,showVi}:{text:string;showVi:boolean}){
 const [open,setOpen]=useState(false),[independent,setIndependent]=useState(false);
 // Separate the reviewed later information without changing it or the transfer.
 const [body,viTail]=text.split(' VI: ');
 const close=viTail?.match(/ (After warm-up|Then continue) /);
 const vi=close?viTail.slice(0,close.index):viTail;
 const tail=close?viTail.slice(close.index!+1):'';
 const boundary=body.search(/Customer clarifies:|Later photographer allows/);
 const initial=boundary<0?body:body.slice(0,boundary).trimEnd(),rest=boundary<0?'':body.slice(boundary);
 const check=rest.indexOf('Self-check:');
 const practice=check<0?rest:rest.slice(0,check).trimEnd(),selfCheck=check<0?'':rest.slice(check);
 const hasFrames=practice.includes('- Staff:');
 const framesStart=practice.indexOf('- Staff:'),framesEnd=practice.indexOf('Repeat with an alternative');
 const later=hasFrames?practice.slice(0,framesStart):practice;
 const frames=hasFrames?practice.slice(framesStart,framesEnd).trimEnd():'';
 const repeat=hasFrames?practice.slice(framesEnd):'';
 function collapse(){setOpen(false);setIndependent(false)}
 return <section className="panel" aria-label="Optional oral warm-up">
  <button type="button" className="secondary-button" aria-expanded={open} onClick={()=>open?collapse():setOpen(true)}>{open?'Hide':'Open'} optional Speaking warm-up</button>
  <p className="muted">Optional, unscored. Skip to the existing transfer below whenever ready.</p>
  {open&&<><Content text={initial} showVi={showVi}/>{rest&&<details><summary>Show the next supplied information</summary><Content text={later} showVi={showVi}/>{hasFrames&&<><button type="button" className="secondary-button" aria-pressed={independent} onClick={()=>setIndependent(v=>!v)}>{independent?'Show optional speaking frames':'Practise independently'}</button>{!independent&&<Content text={frames} showVi={showVi}/>}<Content text={repeat} showVi={showVi}/></>}{selfCheck&&<details><summary>Self-check</summary><Content text={selfCheck} showVi={showVi}/></details>}</details>}{showVi&&vi&&<p lang="vi">{vi}</p>}{tail&&<Content text={tail} showVi={showVi}/>}<button type="button" className="secondary-button" onClick={collapse}>Continue to transfer</button></>}
 </section>;
}
type Saved={responses:string[][];notes:string;revision:string[];supported:boolean};
const blank=(task:Stage3Transfer)=>task.steps.map(s=>s.fields.map(()=>''));
export function Stage3TransferPractice({task,showVi=false,projectionVersion}:{task:Stage3Transfer;showVi?:boolean;projectionVersion?:string}){
 const id=useId(),player=useRef<HTMLAudioElement|null>(null),started=useRef(false),interrupted=useRef(false);
 const [playing,setPlaying]=useState(false),[verified,setVerified]=useState(false),[audioError,setAudioError]=useState('');
 const [step,setStep]=useState(0),[responses,setResponses]=useState(()=>blank(task)),[aloud,setAloud]=useState(false),[notes,setNotes]=useState(''),[revision,setRevision]=useState(()=>task.revisionFields?.map(()=>'')??[]);
 const [saved,setSaved]=useState<Saved[]>([]),[editing,setEditing]=useState(true),[compared,setCompared]=useState(false),[supported,setSupported]=useState(false);
 const audio=task.audio;
 function invalidate(message:string){started.current=false;interrupted.current=true;player.current?.pause();setPlaying(false);setVerified(false);setAudioError(message)}
 async function play(){const el=player.current;if(!el||playing)return;setAudioError('');setVerified(false);started.current=false;interrupted.current=false;setPlaying(true);el.load();started.current=true;try{await el.play()}catch{invalidate('Recording unavailable. Your response remains unassessed.')}}
 function ended(){const el=player.current;setPlaying(false);if(!el||!audio||!started.current||!routePlaybackComplete(el.played,el.duration,audio.duration,interrupted.current)){invalidate('Play the entire recording without skipping, then try again.');return}started.current=false;setVerified(true);setAudioError('')}
 const hasResponse=responses[step].every(s=>s.trim())||(!!task.steps[step].allowAloud&&aloud),last=step===task.steps.length-1;
 const canFinish=editing&&(!audio||(verified&&!playing))&&(!saved.length||revision.every(r=>r.trim()));
 function advance(withSupport=false){if(!editing||!canFinish||(!hasResponse&&!withSupport))return;if(withSupport)setSupported(true);if(last){setSaved(old=>[...old,{responses:responses.map(row=>[...row]),notes,revision:[...revision],supported:supported||withSupport||old.length>0}]);setEditing(false);setCompared(false)}else{setStep(n=>n+1);setAloud(false)}}
 function revise(){setEditing(true);setCompared(false);setStep(0);setAloud(false);setSupported(true);setRevision(task.revisionFields?.map(()=> '')??[])}
 const optional=task.id==='B2-U08-TRANSFER-01'?formativeSupplement(task.unit,projectionVersion):undefined;const rehearsal=optional?formativeBinding(optional):null;
 const textWarmup=formativeTextSupplement(task.unit,task.id,projectionVersion);
 return <>{textWarmup&&<TextSpeakingWarmup key={task.id} text={textWarmup} showVi={showVi}/>}
 {rehearsal&&<FormativeSpeakingSupplement lesson={rehearsal.lesson} data={rehearsal.data} showVi={showVi}/>}<section className="panel sle-voc-task" aria-label="Independent Unit transfer" data-unit-transfer={task.id}>
  <h3>{task.title}</h3><p>Use the sources and respond in your own words. This is self-practice, not a scored assessment.</p>
  {task.teaching&&<details><summary>Learn the strategy and worked example</summary><Content text={task.teaching} showVi={showVi}/></details>}
  {task.context&&<Content text={task.context} showVi={showVi}/>}
  {audio&&<><Content text={task.orientation??''} showVi={showVi}/><audio ref={player} src={audio.url} preload="metadata" onEnded={ended} onSeeking={()=>{if(started.current)invalidate('Playback skipped. Replay the full recording.')}} onError={()=>invalidate('Recording unavailable. Your response remains unassessed.')} onPause={()=>{if(started.current&&!player.current?.ended)invalidate('Playback interrupted. Replay the full recording.')}}/><button type="button" className="secondary-button" disabled={playing} onClick={()=>void play()}>{playing?'Playing…':'Play full audio'}</button><p role="status">{audioError||(verified?'Full audio played.':playing?'Listen to the end.':'Play the full recording before finishing.')}</p><label htmlFor={id+'-notes'}>Your source notes</label><textarea id={id+'-notes'} rows={3} readOnly={!editing} value={notes} onChange={e=>setNotes(e.target.value)}/></>}
  {(!audio||verified||saved.length>0)&&<>{task.steps.slice(0,editing?step+1:task.steps.length).map((s,i)=><div key={i}><Content text={s.prompt} showVi={showVi}/>{s.fields.map((f,j)=><div key={j}><label htmlFor={`${id}-${i}-${j}`}>{f}</label><textarea id={`${id}-${i}-${j}`} rows={s.fields.length===1?5:4} readOnly={!editing||i!==step} value={responses[i][j]} onChange={e=>setResponses(old=>old.map((row,k)=>k===i?row.map((v,l)=>l===j?e.target.value:v):row))}/></div>)}</div>)}
  {editing&&task.steps[step].allowAloud&&<label><input type="checkbox" checked={aloud} onChange={e=>setAloud(e.target.checked)}/> I have rehearsed this response aloud.</label>}
  {editing&&saved.length>0&&task.revisionFields?.map((f,i)=><div key={f}><label htmlFor={`${id}-rev-${i}`}>{f}</label><textarea id={`${id}-rev-${i}`} rows={2} value={revision[i]} onChange={e=>setRevision(old=>old.map((v,j)=>j===i?e.target.value:v))}/></div>)}
  <div className="sle-ms-controls">{editing?<><button type="button" disabled={!canFinish||!hasResponse} onClick={()=>advance()}>{last?'Finish response':'Continue to next supplied message'}</button>{!last&&!audio&&<button type="button" className="secondary-button" disabled={!canFinish} onClick={()=>advance(true)}>Continue with support</button>}</>:<><button type="button" className="secondary-button" disabled={compared} onClick={()=>setCompared(true)}>Compare and repair</button><button type="button" onClick={revise}>Revise response</button></>}</div>
  {!editing&&compared&&<div className="sle-voc-feedback" role="status"><Content text={task.feedback} showVi={showVi}/>{task.extra&&<Guided task={task.extra} showVi={showVi} title="Try the changed situation"/>}</div>}
  </>}
  {saved.length>0&&<details><summary>Responses in this session ({saved.length})</summary>{saved.map((v,i)=><article key={i}><strong>Response {i+1} · not assessed{v.supported?' · supported practice':''}</strong>{v.notes&&<p style={{whiteSpace:'pre-wrap'}}>{v.notes}</p>}{v.responses.flat().map((r,j)=><p key={j} style={{whiteSpace:'pre-wrap'}}>{r}</p>)}{v.revision.map((r,j)=><p key={j} style={{whiteSpace:'pre-wrap'}}>{r}</p>)}</article>)}</details>}
  <p className="sle-ms-hint">No automatic score or oral proficiency assessment. Responses remain only while this activity is open; copy them before leaving.</p>
 </section></>;
}
