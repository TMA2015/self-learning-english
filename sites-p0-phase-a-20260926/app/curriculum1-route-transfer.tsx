'use client';
import {useId,useRef,useState} from 'react';
import {routePlaybackComplete,type Curriculum1RouteAudio} from '../domain/curriculum1-knowledge-projection';
import {LearningVisual} from './learning-visual';

export function RouteMap(){
 return <LearningVisual kind="map" caption="North ↑ · Schematic, not to scale">
  <div className="sle-v-route" role="img" aria-label="Fictional map: School west of the Corner Shop crossing; road continues east. Park west and Café east of the north branch; Sports Hall west and Library east of the south branch. All four are equally far from the crossing. North is at the top.">
   <span aria-hidden="true" className="sle-v-road-h"/><span aria-hidden="true" className="sle-v-road-v"/><span aria-hidden="true" className="sle-v-crossing"/>
   <span className="sle-v-node sle-v-label sle-v-place sle-v-nw">Park</span>
   <span className="sle-v-node sle-v-label sle-v-place sle-v-ne">Café</span>
   <span className="sle-v-node sle-v-label sle-v-place sle-v-start">School</span>
   <span className="sle-v-node sle-v-label sle-v-place sle-v-junction">Corner Shop</span>
   <span className="sle-v-node sle-v-label sle-v-place sle-v-sw">Sports Hall</span>
   <span className="sle-v-node sle-v-label sle-v-place sle-v-se">Library</span>
  </div>
 </LearningVisual>;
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
