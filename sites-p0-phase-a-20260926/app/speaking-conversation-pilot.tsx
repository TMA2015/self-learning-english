'use client';
import {useEffect,useRef,useState} from 'react';
import {LatestTutorRequest} from '../domain/tutor-request-gate';
import {MAX_LEARNER_TURNS,MAX_REPLY,hasContactText,validatePilotReply,type ConversationScenario,type PilotTurn,type PilotRequest,type PilotProvider,type PilotFeedback} from '../domain/speaking-conversation-pilot';
import type {Capture} from '../domain/speaking-recognition-pilot';
import {useBrowserSpeech} from './browser-speech';

type Props={scenarios:readonly ConversationScenario[];provider:PilotProvider;available:boolean;capture:Capture|null};
export function SpeakingConversationPilot({scenarios,provider,available,capture}:Props){
 const voice=useBrowserSpeech(true);
 const [scenarioId,setScenarioId]=useState(scenarios[0]?.id??''),[roleId,setRoleId]=useState('');
 const [started,setStarted]=useState(false),[consent,setConsent]=useState(false),[micConsent,setMicConsent]=useState(false);
 const [turns,setTurns]=useState<PilotTurn[]>([]),[text,setText]=useState(''),[pending,setPending]=useState(false),[listening,setListening]=useState(false);
 const [error,setError]=useState(''),[feedback,setFeedback]=useState<PilotFeedback|null>(null),[naturalEnd,setNaturalEnd]=useState(false);
 const gate=useRef(new LatestTutorRequest()),lock=useRef(false),captureRun=useRef<ReturnType<Capture>|null>(null),captureGeneration=useRef(0),requests=useRef(0);
 const scenario=scenarios.find(s=>s.id===scenarioId),role=scenario?.roles.find(r=>r.id===roleId),partner=scenario?.roles.find(r=>r.id!==roleId);
 const playing=voice.status==='playing';
 useEffect(()=>()=>{gate.current.invalidate();captureGeneration.current++;captureRun.current?.abort()},[]);
 function reset(keepConsent=false){
  voice.stop();gate.current.invalidate();captureGeneration.current++;captureRun.current?.abort();captureRun.current=null;lock.current=false;requests.current=0;
  setStarted(keepConsent);if(!keepConsent){setConsent(false);setMicConsent(false)}
  setTurns([]);setText('');setPending(false);setListening(false);setError('');setFeedback(null);setNaturalEnd(false);
 }
 function record(){
  if(!capture||!micConsent||lock.current||listening||playing||feedback||naturalEnd)return;
  setError('');setListening(true);const generation=++captureGeneration.current;
  const current=()=>generation===captureGeneration.current;
  const end=()=>{if(current()){captureGeneration.current++;setListening(false);captureRun.current=null}};
  try{const handle=capture(v=>{if(current())setText(v.slice(0,MAX_REPLY))},()=>{if(current())setError('Speech recognition did not return usable text. Type your reply or try again.')},end);if(current())captureRun.current=handle;else handle.abort()}
  catch{if(current()){end();setError('Microphone unavailable. Type your reply instead.')}}
 }
 async function request(kind:PilotRequest['kind']){
  const learner=kind==='exchange'?text.trim():'';
  if(!available||!consent||!started||!scenario||!role||lock.current||listening||playing||feedback)return;
  if(kind==='exchange'&&(!learner||learner.length>MAX_REPLY||naturalEnd||turns.length>=MAX_LEARNER_TURNS))return;
  if(kind==='review'&&!turns.length)return;
  if(hasContactText(learner)){setError('Use fictional details only. Remove contact information before sending.');return}
  if(requests.current>=9){setError('Request limit reached. Redo or end this conversation.');return}
  lock.current=true;requests.current++;setPending(true);setError('');const ticket=gate.current.begin();
  const input:PilotRequest={scenarioId:scenario.id,roleId:role.id,history:turns,kind,learner};
  try{
   const reply=validatePilotReply(await provider(input),input);if(!gate.current.isCurrent(ticket))return;
   if(!reply){setError('No usable response. Your conversation and unsent text are still here. Wait briefly and try again.');return}
   if(kind==='exchange'){setTurns(old=>[...old,{learner,partner:reply.reply}]);setText('')}
   setNaturalEnd(reply.naturalEnd);setFeedback(reply.feedback);
  }catch{if(gate.current.isCurrent(ticket))setError('Gemini is unavailable. Your conversation and unsent text are still here.')}
  finally{if(gate.current.isCurrent(ticket)){lock.current=false;setPending(false)}}
 }
 if(!scenario)return null;
 return <section className="sle-speaking-pilot" aria-label="AI conversation practice">
  {!started?<><label className="field">Situation<select value={scenarioId} onChange={e=>{setScenarioId(e.target.value);setRoleId('');setConsent(false)}}>{scenarios.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
   {scenario.shared.map((s,i)=><p key={i}>{s}</p>)}
   <fieldset className="sle-conversation-roles"><legend>Choose your role</legend>{scenario.roles.map(r=><label key={r.id}><input type="radio" name={'conversation-role-'+scenario.id} value={r.id} checked={roleId===r.id} onChange={()=>{setRoleId(r.id);setConsent(false)}}/> {r.label}</label>)}</fieldset>
   {role&&<div className="sle-conversation-card"><strong>Your role · {role.label}</strong><p>{role.card}</p><p><strong>Your goals</strong></p><ul>{role.criteria.map(c=><li key={c}>{c}</li>)}</ul></div>}
   <small>Optional practice. Use fictional details only. Confirmed text is sent to Gemini; this site does not save the conversation or give a speaking score. AI feedback can be wrong.</small>
   {!available?<p role="status">Gemini is not configured for this browser. You can still practise the guided and solo speaking activities.</p>:<><label className="sle-conversation-consent"><input type="checkbox" checked={consent} disabled={!role} onChange={e=>setConsent(e.target.checked)}/> I agree to send my confirmed fictional text to Gemini.</label>
    <button type="button" className="primary-button" disabled={!role||!consent} onClick={()=>setStarted(true)}>Start conversation</button></>}
  </>:role&&partner&&<>
   <details className="sle-conversation-card"><summary>Your role · {role.label}</summary><p>{role.card}</p><ul>{role.criteria.map(c=><li key={c}>{c}</li>)}</ul>{scenario.shared.map((s,i)=><p key={i}>{s}</p>)}</details>
   <p role="status">{turns.length} of {MAX_LEARNER_TURNS} replies · finish when the conversation feels complete</p>
   <div className="sle-conversation-messages" aria-label="Conversation messages" aria-live="polite"><p className="sle-conversation-partner"><strong>{partner.label}</strong><span>{partner.opening}</span></p>{turns.map((t,i)=><div key={i}><p className="sle-conversation-you"><strong>You</strong><span>{t.learner}</span></p><p className="sle-conversation-partner"><strong>{partner.label}</strong><span>{t.partner}</span></p></div>)}</div>
   <div className="learning-choices"><button type="button" className="secondary-button" disabled={listening||pending||playing} onClick={()=>voice.speak(turns.at(-1)?.partner??partner.opening)}>Listen to reply</button>{playing&&<button type="button" className="secondary-button" onClick={voice.stop}>Stop playback</button>}</div>{voice.message&&<p role="status">{voice.message}</p>}
   {!feedback&&!naturalEnd&&<>
    {capture&&<><label className="sle-conversation-consent"><input type="checkbox" checked={micConsent} disabled={listening||pending} onChange={e=>setMicConsent(e.target.checked)}/> Use browser speech recognition. Audio may be sent to the browser's speech service.</label><div className="learning-choices"><button type="button" className="secondary-button" disabled={!micConsent||pending||listening||playing||!!text.trim()} onClick={record}>Speak</button>{listening&&<button type="button" className="secondary-button" onClick={()=>captureRun.current?.stop()}>Stop listening</button>}</div>{!!text.trim()&&<small>Clear or edit your text before recording another reply.</small>}</>}
    <label className="field">Review or type your reply<textarea rows={3} maxLength={MAX_REPLY} value={text} disabled={pending||listening} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void request('exchange')}}}/></label>
    <button type="button" className="primary-button" disabled={!text.trim()||pending||listening||playing} onClick={()=>void request('exchange')}>Send</button>
   </>}
   {pending&&<p role="status">Waiting for Gemini…</p>}
   {!feedback&&turns.length>0&&<><button type="button" className="secondary-button" disabled={pending||listening||playing} onClick={()=>void request('review')}>Finish &amp; review</button>{text.trim()&&<small>Only sent replies are reviewed.</small>}{naturalEnd&&<p role="status">The conversation reached a natural close. Review your replies.</p>}</>}
   {error&&<p role="alert">{error}</p>}
   {feedback&&<section className="sle-conversation-feedback" aria-label="Conversation feedback"><h4>Feedback on your communication</h4><p>{feedback.summary}</p>{feedback.criteria.map((c,i)=><div key={c.criterion}><p><strong>{role.criteria[i]}</strong> · {c.status==='observed'?'Observed':c.status==='not-yet'?'Not yet shown':'Not observable'}</p>{c.evidence&&<blockquote>{c.evidence}</blockquote>}<p>{c.tip}</p></div>)}{feedback.corrections.length>0&&<><h4>Grammar and vocabulary</h4>{feedback.corrections.map((c,i)=><p key={i}><strong>{c.original}</strong> → {c.revised}. {c.why}</p>)}</>}<small>Formative text feedback only; not a pronunciation, fluency, CEFR or lesson score.</small></section>}
   <div className="learning-choices"><button type="button" className="secondary-button" onClick={()=>reset(true)}>Redo</button><button type="button" className="secondary-button" onClick={()=>reset()}>End conversation / change role</button></div>
  </>}
 </section>;
}
