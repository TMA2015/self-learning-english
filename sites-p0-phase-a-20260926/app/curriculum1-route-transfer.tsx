'use client';
import {useId,useRef,useState} from 'react';
import {routePlaybackComplete,type Curriculum1RouteAudio} from '../domain/curriculum1-knowledge-projection';

function RouteMap(){
 return <svg viewBox="0 0 320 280" width="100%" role="img" aria-label="Fictional map: School west of Corner Shop; road continues east. Park west and Café east of the north branch; Sports Hall west and Library east of the south branch. All four are equally far from the crossing. North is at the top.">
  <rect width="320" height="280" rx="10" fill="#f8fafc"/>
  <path d="M20 140H300M160 15V265" stroke="#64748b" strokeWidth="20" strokeLinecap="round"/>
  <path d="M20 140H300M160 15V265" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="6 5"/>
  <g fill="#e2e8f0" stroke="#64748b">
   <rect x="20" y="98" width="74" height="28" rx="5"/>
   <rect x="174" y="98" width="94" height="28" rx="5"/>
   <rect x="35" y="43" width="106" height="34" rx="5"/>
   <rect x="179" y="43" width="106" height="34" rx="5"/>
   <rect x="35" y="203" width="106" height="34" rx="5"/>
   <rect x="179" y="203" width="106" height="34" rx="5"/>
  </g>
  <g fill="#0f172a" fontSize="11" textAnchor="middle" fontFamily="system-ui,sans-serif">
   <text x="57" y="116">School</text><text x="221" y="116">Corner Shop</text>
   <text x="88" y="64">Park</text><text x="232" y="64">Café</text>
   <text x="88" y="224">Sports Hall</text><text x="232" y="224">Library</text>
   <text x="296" y="21" fontWeight="bold">N</text>
  </g>
  <path d="M296 40V26M292 31L296 26L300 31" stroke="#0f172a" strokeWidth="1.5" fill="none"/>
 </svg>;
}
const questions=[{prompt:'What do you do at the shop?',options:['Turn left','Turn right','Go straight','Turn back']},{prompt:'Where do you arrive?',options:['Café','Library','Sports Hall','Park']}];
export function Curriculum1RouteTransfer({audio}:{audio:Curriculum1RouteAudio|null}){
 const id=useId(),player=useRef<HTMLAudioElement|null>(null),interrupted=useRef(false),started=useRef(false);
 const [playing,setPlaying]=useState(false),[verified,setVerified]=useState(false),[answers,setAnswers]=useState<Record<number,number>>({}),[revealed,setRevealed]=useState(false),[error,setError]=useState('');
 const complete=questions.every((_,i)=>Number.isInteger(answers[i]));
 function invalidate(message:string){interrupted.current=true;started.current=false;player.current?.pause();setPlaying(false);setVerified(false);setRevealed(false);setError(message);}
 async function play(){
  const el=player.current;if(!el||playing||revealed)return;
  setVerified(false);setError('');interrupted.current=false;started.current=false;setPlaying(true);
  // Reload to discard prior played ranges; no combining different plays.
  el.load();started.current=true;
  try{await el.play()}catch{invalidate('Audio unavailable. This activity remains unassessed.')}
 }
 function ended(){const el=player.current;setPlaying(false);if(!el||!audio||!started.current||!routePlaybackComplete(el.played,el.duration,audio.duration,interrupted.current)){invalidate('Play the full recording without skipping, then try again.');return}started.current=false;setVerified(true);setError('');}
 function reset(){started.current=false;player.current?.pause();setPlaying(false);setVerified(false);setRevealed(false);setAnswers({});setError('');interrupted.current=false;}
 return <section className="sle-ms-panel sle-voc-task" aria-label="Optional listening route practice">
  <h3>Follow spoken directions</h3>
  <article className="sle-ms-model"><p>Written example: “Start at the library. Go straight along King Street. Turn right at the bakery. The pool is on your left.”</p><p>Trace straight, then right, then the destination on your left.</p></article>
  {!audio?<p role="status">The separate listening activity is not available yet. No Listening score.</p>:<>
   <p>Start at School, facing east. Listen to the recording, then answer both questions.</p>
   <RouteMap/>
   <audio ref={player} src={audio.url} preload="metadata" onEnded={ended} onSeeking={()=>{if(started.current)invalidate('Playback skipped. Replay the full recording.')}} onError={()=>invalidate('Audio unavailable. This activity remains unassessed.')} onPause={()=>{const el=player.current;if(started.current&&el&&!el.ended){invalidate('Playback interrupted. Replay the full recording.')}}}/>
   <button type="button" className="secondary-button" disabled={playing||revealed} onClick={()=>void play()}>{playing?'Playing…':'Play full audio'}</button>
   <p role="status">{error|| (verified?'Full audio played.':playing?'Listen to the end.':'Play the full recording.')}</p>
   {questions.map((q,i)=><fieldset key={i} disabled={revealed}><legend>{q.prompt}</legend>{q.options.map((option,j)=><label key={j}><input type="radio" name={id+'-'+i} checked={answers[i]===j} onChange={()=>setAnswers(a=>({...a,[i]:j}))}/>{option}</label>)}</fieldset>)}
   <div className="sle-ms-controls"><button type="button" disabled={!verified||!complete||playing||revealed} onClick={()=>{if(verified&&complete&&!playing)setRevealed(true)}}>Check your answers</button><button type="button" className="secondary-button" disabled={playing} onClick={reset}>Try again</button></div>
   {revealed&&verified&&complete&&<div className="sle-voc-feedback" role="status"><p>{answers[0]===0?'Question 1: correct.':'Question 1: Turn left.'} {answers[1]===3?'Question 2: correct.':'Question 2: Park.'}</p><p>After turning left you face north. Your left is west; the Park is on that side.</p></div>}
  </>}
  <p className="sle-ms-hint">Optional practice · no saved score or Listening proficiency credit.</p>
 </section>;
}
