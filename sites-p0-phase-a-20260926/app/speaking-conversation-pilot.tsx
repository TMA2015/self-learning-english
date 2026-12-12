'use client';
import {useEffect,useRef,useState} from 'react';
import {LatestTutorRequest} from '../domain/tutor-request-gate';
import {pilotScenario,pilotOpening,validatePilotReply,type PilotTurn,type PilotProvider,type PilotFeedback} from '../domain/speaking-conversation-pilot';
import type {Capture} from '../domain/speaking-recognition-pilot';
import {useBrowserSpeech} from './browser-speech';
export type SpeakingPilotAdapters={provider:PilotProvider;capture:Capture|null};
/** Isolated prototype only. No persistence or score/evidence API. Caller supplies an authorized provider/capture. */
export function SpeakingConversationPilot({provider,capture}:SpeakingPilotAdapters){
 const voice=useBrowserSpeech(true);
 const [started,setStarted]=useState(false),[consent,setConsent]=useState(false),[micConsent,setMicConsent]=useState(false),[turns,setTurns]=useState<PilotTurn[]>([]),[text,setText]=useState(''),[pending,setPending]=useState(false),[listening,setListening]=useState(false),[error,setError]=useState(''),[feedback,setFeedback]=useState<PilotFeedback|null>(null),[limit,setLimit]=useState<3|4>(3);
 const gate=useRef(new LatestTutorRequest()),lock=useRef(false),captureRun=useRef<ReturnType<Capture>|null>(null),captureGeneration=useRef(0),requests=useRef(0);
 useEffect(()=>()=>{gate.current.invalidate();captureGeneration.current++;captureRun.current?.abort()},[]);
 function reset(){voice.stop();gate.current.invalidate();captureGeneration.current++;captureRun.current?.abort();captureRun.current=null;lock.current=false;requests.current=0;setStarted(false);setConsent(false);setMicConsent(false);setTurns([]);setText('');setPending(false);setListening(false);setError('');setFeedback(null)}
 function record(){
  if(!capture||!micConsent||lock.current||listening||voice.status==='playing'||feedback)return;
  setError('');setListening(true);const generation=++captureGeneration.current;
  const current=()=>generation===captureGeneration.current;
  try{captureRun.current=capture(v=>{if(current())setText(v.slice(0,300))},()=>{if(current())setError('Speech recognition did not return usable text. Type your reply or try again.')},()=>{if(current()){captureGeneration.current++;setListening(false);captureRun.current=null}})}
  catch{if(current()){captureGeneration.current++;setListening(false);setError('Microphone unavailable. Type your reply instead.')}}
 }
 async function send(){
  const learner=text.trim();if(!consent||!started||!learner||learner.length>300||lock.current||listening||voice.status==='playing'||feedback||turns.length>=limit||requests.current>=6)return;
  lock.current=true;requests.current++;setPending(true);setError('');const ticket=gate.current.begin();const request={history:turns,learner,finish:turns.length+1===limit};
  try{const reply=validatePilotReply(await provider(request),request);if(!gate.current.isCurrent(ticket))return;if(!reply){setError('No usable reply was returned. Your text is still here. Try again or continue the solo practice.');return}setTurns(old=>[...old,{learner,partner:reply.reply}]);setText('');setFeedback(reply.feedback)}
  catch{if(gate.current.isCurrent(ticket))setError('Conversation unavailable. Your text is still here.')}
  finally{if(gate.current.isCurrent(ticket)){lock.current=false;setPending(false)}}
 }
 return <section className="sle-speaking-pilot" aria-label="Speaking conversation pilot">
 <h3>Practise a conversation (pilot)</h3><p>{pilotScenario}</p>
 {!started?<><p>Use fictional details only. This practice gives feedback on the words you choose, not pronunciation or a speaking score. No recording or conversation is saved by this pilot.</p><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I agree to send my confirmed text for AI conversation practice.</label><label className="field">Learner turns<select value={limit} onChange={e=>setLimit(e.target.value==='4'?4:3)}><option value="3">3 turns</option><option value="4">4 turns</option></select></label><button type="button" className="secondary-button" disabled={!consent} onClick={()=>setStarted(true)}>Start conversation</button></>:<>
 <p role="status">{turns.length} of {limit} learner turns</p><p><strong>Staff:</strong> {pilotOpening}</p>{turns.map((t,i)=><div key={i}><p><strong>You:</strong> {t.learner}</p><p><strong>Staff:</strong> {t.partner}</p></div>)}
 <div className="learning-choices"><button type="button" className="secondary-button" disabled={listening||pending||voice.status==='playing'} onClick={()=>voice.speak(turns[turns.length-1]?.partner??pilotOpening)}>Listen to staff</button>{voice.status==='playing'&&<button type="button" className="secondary-button" onClick={voice.stop}>Stop playback</button>}</div>{voice.message&&<p role="status">{voice.message}</p>}
 {!feedback&&<>{capture&&<><label><input type="checkbox" checked={micConsent} disabled={listening||pending} onChange={e=>setMicConsent(e.target.checked)}/> I agree to browser speech recognition, which may send audio to the browser's speech service.</label><button type="button" className="secondary-button" disabled={!micConsent||pending||listening||voice.status==='playing'} onClick={record}>Speak</button>{listening&&<button type="button" onClick={()=>captureRun.current?.stop()}>Stop listening</button>}</>}
 <label className="field">Review or type your reply<textarea rows={2} maxLength={300} value={text} disabled={pending||listening} onChange={e=>setText(e.target.value)}/></label><button type="button" className="secondary-button" disabled={!text.trim()||pending||listening||voice.status==='playing'||requests.current>=6} onClick={()=>void send()}>{pending?'Waiting for reply…':'Send confirmed reply'}</button>{requests.current>=6&&!pending&&<p role="status">Request limit reached. Return to solo practice or start over.</p>}</>}
 {error&&<p role="alert">{error}</p>}
 {feedback&&<section aria-label="Conversation feedback"><h4>Feedback on your words</h4><p>{feedback.summary}</p>{feedback.criteria.map(c=><div key={c.criterion}><p><strong>{c.criterion}</strong> — {c.status==='observed'?'Observed in your text':'Not yet shown in your text'}</p>{c.evidence&&<p>“{c.evidence}”</p>}<p>{c.tip}</p></div>)}{feedback.corrections.length>0&&<><h4>Grammar and vocabulary</h4>{feedback.corrections.map((c,i)=><p key={i}><strong>{c.original}</strong> → {c.revised}. {c.why}</p>)}</>}{feedback.criteria[2]?.status==='not-yet'&&<p>Short answers are fine when they fit the conversation. Next time, try making a polite request of your own.</p>}<p>Text-based formative feedback only. No pronunciation, fluency, CEFR or lesson score.</p></section>}
 <button type="button" className="secondary-button" onClick={reset}>End conversation / clear text</button></>}
 </section>
}
