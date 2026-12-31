'use client';
import {useId,useRef,useState} from 'react';
import {curriculum1BindingFor,routePlaybackComplete} from '../domain/curriculum1-knowledge-projection';
import approved from '../content/curriculum1-unit-transfer.json';
import {stage3TransferForUnit} from '../domain/curriculum2-stage3-delivery';
import {Stage3TransferPractice} from './curriculum2-stage3-practice';

type Task=(typeof approved.tasks)[number];
export function hasUnitTransferPractice(unitId:string,projectionVersion?:string){
 return !!curriculum1BindingFor(projectionVersion)&&!!(stage3TransferForUnit(unitId,projectionVersion)||approved.tasks.find(t=>t.unit===unitId));
}
export function UnitTransferPractice({unitId,projectionVersion,showVi=false}:{unitId:string;projectionVersion?:string;showVi?:boolean}){
 if(!curriculum1BindingFor(projectionVersion))return null;
 const stage3=stage3TransferForUnit(unitId,projectionVersion);
 if(stage3)return <Stage3TransferPractice key={stage3.id+'@'+projectionVersion} task={stage3} projectionVersion={projectionVersion} showVi={showVi}/>;
 const task=approved.tasks.find(t=>t.unit===unitId);
 if(unitId==='C2-U10')return <section className="panel" aria-label="Integrated transfer status"><h3>Integrated report and revision</h3><p>The reviewed report and separate interview are not available for practice yet. Writing delivery and validated review are pending. No score.</p></section>;
 return task?<Transfer key={task.id+'@'+projectionVersion} task={task}/>:null;
}
function Transfer({task}:{task:Task}){
 const id=useId(),player=useRef<HTMLAudioElement|null>(null),started=useRef(false),interrupted=useRef(false);
 const [playing,setPlaying]=useState(false),[verified,setVerified]=useState(false),[error,setError]=useState('');
 const [notes,setNotes]=useState(''),[draft,setDraft]=useState(''),[revisionLog,setRevisionLog]=useState(''),[verifyNote,setVerifyNote]=useState('');
 const [versions,setVersions]=useState<{notes:string;response:string;revisionLog:string;verifyNote:string}[]>([]),[editing,setEditing]=useState(true);
 const needsLog=task.unit==='C1-U10',needsReplay=task.unit==='C2-U03'&&versions.length>0;
 function invalidate(message:string){interrupted.current=true;started.current=false;player.current?.pause();setPlaying(false);setVerified(false);setError(message);}
 async function play(){const el=player.current;if(!el||playing)return;setVerified(false);setError('');interrupted.current=false;started.current=false;setPlaying(true);el.load();started.current=true;try{await el.play()}catch{invalidate('Recording unavailable. This transfer remains unassessed.');}}
 function ended(){const el=player.current;setPlaying(false);if(!el||!started.current||!routePlaybackComplete(el.played,el.duration,task.audio.duration,interrupted.current)){invalidate('Play the entire recording without skipping, then try again.');return}started.current=false;setVerified(true);setError('');}
 const ready=verified&&!playing&&editing&&draft.trim().length>0&&(!needsLog||(revisionLog.trim().length>0&&verifyNote.trim().length>0));
 function finish(){if(!ready)return;setVersions(old=>[...old,{notes,response:draft,revisionLog,verifyNote}]);setEditing(false);}
 return <section className="panel sle-voc-task" aria-label="Independent Unit transfer" data-unit-transfer={task.id}>
  <h3>Independent Unit transfer</h3>
  <p>Use a fresh recording and your own notes. This is qualitative self-practice, not a scored quiz.</p>
  {task.written.map(s=><article key={s.title} className="sle-ms-model"><h4>{s.title}</h4><p>{s.text}</p></article>)}
  {task.orientation&&<p>{task.orientation}</p>}
  {(!task.orientation||verified||versions.length>0)&&<p>{task.prompt}</p>}
  <audio ref={player} src={task.audio.url} preload="metadata" onEnded={ended} onSeeking={()=>{if(started.current)invalidate('Playback skipped. Replay the full recording.')}} onError={()=>invalidate('Recording unavailable. This transfer remains unassessed.')} onPause={()=>{const el=player.current;if(started.current&&el&&!el.ended)invalidate('Playback interrupted. Replay the full recording.')}}/>
  <button type="button" className="secondary-button" disabled={playing} onClick={()=>void play()}>{playing?'Playing…':'Play full audio'}</button>
  <p role="status">{error||(verified?'Full audio played.':playing?'Listen to the end.':'Play the full recording.')}</p>
  <label htmlFor={id+'-notes'}>Your attributed notes</label><textarea id={id+'-notes'} rows={3} value={notes} readOnly={!editing} onChange={e=>setNotes(e.target.value)}/>
  {(verified||versions.length>0)&&<><label htmlFor={id+'-response'}>Your response</label><textarea id={id+'-response'} rows={8} value={draft} readOnly={!editing} onChange={e=>setDraft(e.target.value)}/>
   {needsLog&&<><label htmlFor={id+'-log'}>Revision log · one source correction and one reasoning or structure change</label><textarea id={id+'-log'} rows={3} value={revisionLog} readOnly={!editing} onChange={e=>setRevisionLog(e.target.value)}/><label htmlFor={id+'-verify'}>One point to verify by replay or further evidence</label><textarea id={id+'-verify'} rows={2} value={verifyNote} readOnly={!editing} onChange={e=>setVerifyNote(e.target.value)}/></>}
  </>}
  {needsReplay&&editing&&!verified&&<p>Replay the recording before finishing your revised response.</p>}
  <div className="sle-ms-controls">{editing?<button type="button" disabled={!ready} onClick={finish}>Finish response</button>:<button type="button" onClick={()=>{setEditing(true);if(task.unit==='C2-U03')setVerified(false)}}>Revise response</button>}</div>
  {!editing&&versions.length>0&&<div role="status" className="sle-voc-feedback"><strong>Self-check · not assessed</strong><p>{task.feedback}</p></div>}
  {versions.length>0&&<details><summary>Responses in this session ({versions.length})</summary>{versions.map((v,i)=><article key={i}><strong>Response {i+1} · not assessed</strong><p style={{whiteSpace:'pre-wrap'}}>{v.notes}</p><p style={{whiteSpace:'pre-wrap'}}>{v.response}</p>{v.revisionLog&&<p>{v.revisionLog}</p>}{v.verifyNote&&<p>{v.verifyNote}</p>}</article>)}</details>}
  <p className="sle-ms-hint">No automatic semantic grading, proficiency score or saved learner record. Your responses remain only while this activity is open; copy them before leaving.</p>
 </section>;
}
