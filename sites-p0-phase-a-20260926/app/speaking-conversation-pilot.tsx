'use client';
import {useEffect,useRef,useState} from 'react';
import {LatestTutorRequest} from '../domain/tutor-request-gate';
import {MAX_LEARNER_TURNS,MAX_REPLY,hasContactText,validatePilotReply,type ConversationScenario,type PilotTurn,type PilotRequest,type PilotProvider,type PilotFeedback} from '../domain/speaking-conversation-pilot';
import type {Capture} from '../domain/speaking-recognition-pilot';
import {createBrowserVoiceSession,type BrowserVoiceState} from '../domain/browser-voice-session';
import {defaultVoicePreference,englishVoices,isAppleMobile,loadVoicePreference,saveVoicePreference,selectVoice,type VoicePreference} from '../domain/speaking-practice-voice';
import {Icon} from './speaking-practice-r31';

type Props={scenarios:readonly ConversationScenario[];provider:PilotProvider;available:boolean;capture:Capture|null};
export function SpeakingConversationPilot({scenarios,provider,available,capture}:Props){
 const [pref,setPref]=useState<VoicePreference>(defaultVoicePreference),[voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[ios,setIOS]=useState(false),[voiceState,setVoiceState]=useState<BrowserVoiceState>({status:'idle',message:''});
 const prefRef=useRef(pref),iosRef=useRef(ios);prefRef.current=pref;iosRef.current=ios;
 // Use the exact Role-play selector, including the browser's default
 // and automatic iOS Enhanced/Premium voices. No silent compact-voice fallback.
 const [session]=useState(()=>createBrowserVoiceSession(setVoiceState,false,pool=>selectVoice(pool,prefRef.current,iosRef.current)));
 const [browserReplyVoice,setBrowserReplyVoice]=useState(false);
 const browserReplyVoiceRef=useRef(false);
 const voice={...voiceState,speak:session.speak,stop:session.stop};
 function updateBrowserReplyVoice(allowed:boolean){session.stop();browserReplyVoiceRef.current=allowed;setBrowserReplyVoice(allowed)}
 function speakAIReply(line:string){session.speak(line,!browserReplyVoiceRef.current)}
 useEffect(()=>{setPref(loadVoicePreference());setIOS(isAppleMobile(navigator.userAgent,navigator.platform,navigator.maxTouchPoints));const syn=window.speechSynthesis;if(!syn)return;const refresh=()=>setVoices(englishVoices(syn.getVoices()));refresh();syn.addEventListener('voiceschanged',refresh);return()=>syn.removeEventListener('voiceschanged',refresh)},[]);
 const choice=selectVoice(voices,pref,ios);
 useEffect(()=>()=>session.dispose(),[session]);
 function updateVoice(p:VoicePreference){session.stop();setPref(p);saveVoicePreference(p)}

 const [scenarioId,setScenarioId]=useState(scenarios[0]?.id??''),[roleId,setRoleId]=useState('');
 const [autoPlay,setAutoPlay]=useState(false),[voicePanel,setVoicePanel]=useState(false);
 const [started,setStarted]=useState(false),[consent,setConsent]=useState(false),[micConsent,setMicConsent]=useState(false);
 const [turns,setTurns]=useState<PilotTurn[]>([]),[text,setText]=useState(''),[pending,setPending]=useState(false),[listening,setListening]=useState(false);
 const [error,setError]=useState(''),[feedback,setFeedback]=useState<PilotFeedback|null>(null),[naturalEnd,setNaturalEnd]=useState(false);
 const studioLog=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(studioLog.current)studioLog.current.scrollTop=studioLog.current.scrollHeight},[turns,started]);
 const gate=useRef(new LatestTutorRequest()),lock=useRef(false),captureRun=useRef<ReturnType<Capture>|null>(null),captureGeneration=useRef(0),requests=useRef(0);
 const scenario=scenarios.find(s=>s.id===scenarioId),role=scenario?.roles.find(r=>r.id===roleId),partner=scenario?.roles.find(r=>r.id!==roleId);
 const playing=voice.status==='playing';
 useEffect(()=>()=>{gate.current.invalidate();captureGeneration.current++;captureRun.current?.abort()},[]);
 function reset(keepConsent=false){
  voice.stop();gate.current.invalidate();captureGeneration.current++;captureRun.current?.abort();captureRun.current=null;lock.current=false;requests.current=0;
  setStarted(keepConsent);if(!keepConsent){setConsent(false);setMicConsent(false);updateBrowserReplyVoice(false)}
  setTurns([]);setText('');setPending(false);setListening(false);setError('');setFeedback(null);setNaturalEnd(false);
 }
 function record(){
  if(!capture||!micConsent||lock.current||listening||playing||feedback||naturalEnd)return;
  setError('');setListening(true);const generation=++captureGeneration.current;
  const current=()=>generation===captureGeneration.current;
  const end=()=>{if(current()){captureGeneration.current++;setListening(false);captureRun.current=null}};
  try{const handle=capture(v=>{if(current())setText(v.slice(0,MAX_REPLY))},()=>{if(current())setError('Speech recognition did not return usable text. Type your reply or try again.')},end,pref.lang==='auto'?'en-GB':pref.lang);if(current())captureRun.current=handle;else handle.abort()}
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
   if(kind==='exchange'){setTurns(old=>[...old,{learner,partner:reply.reply}]);setText('');if(autoPlay&&!reply.feedback)speakAIReply(reply.reply)}
   setNaturalEnd(reply.naturalEnd);setFeedback(reply.feedback);
  }catch{if(gate.current.isCurrent(ticket))setError('Gemini is unavailable. Your conversation and unsent text are still here.')}
  finally{if(gate.current.isCurrent(ticket)){lock.current=false;setPending(false)}}
 }
 if(scenario)return <section className="chat-shell" aria-label="AI conversation practice">
 <div className="chat-controls-bar"><select className="chat-select" aria-label="Choose scenario" value={scenarioId} disabled={pending||listening||started} onChange={e=>{setScenarioId(e.target.value);setRoleId('');setConsent(false)}}>{scenarios.map(s=><option key={s.id} value={s.id}>[{s.level}] {s.title}</option>)}</select><span className="tag tag-weight0">AI Conversation</span><div className="chat-voice-controls"><button className="pill-toggle" aria-pressed={voicePanel} onClick={()=>setVoicePanel(v=>!v)}>Voice</button><button className="pill-toggle" aria-pressed={autoPlay} onClick={()=>{setAutoPlay(v=>!v);if(autoPlay)voice.stop()}}>Auto-play: {autoPlay?'On':'Off'}</button></div></div>
 {voicePanel&&<div className="voice-panel voice-panel-row"><label>Voice mode<select value={pref.mode} onChange={e=>updateVoice({...pref,mode:e.target.value as VoicePreference['mode']})}><option value="browser-default">Browser Default{ios?' (Enhanced auto on iOS)':''}</option><option value="natural">Natural / Enhanced</option><option value="manual">Manual choice</option></select></label><label>Locale<select value={pref.lang} onChange={e=>updateVoice({...pref,lang:e.target.value as VoicePreference['lang']})}><option>en-GB</option><option>en-US</option><option value="auto">Auto</option></select></label>{pref.mode==='manual'&&<label>English voice<select value={pref.voiceURI} onChange={e=>updateVoice({...pref,voiceURI:e.target.value,voiceName:voices.find(v=>v.voiceURI===e.target.value)?.name??''})}><option value="">Choose English voice…</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang}){v.localService?'':' · Online'}</option>)}</select></label>}<button className="btn btn-sm" disabled={pending||listening||playing} onClick={()=>voice.speak('Hello! Let’s practise speaking English.')}>Test voice</button><small>Active: {choice.voice?.name??'Browser Default'} · Saved on this device.</small>{ios&&!voices.some(v=>/enhanced|premium/i.test(v.name+' '+v.voiceURI))&&<small>iPhone/iPad: download an Enhanced English voice in Settings → Accessibility → Spoken Content → Voices, then reload Safari.</small>}<label className="check-item"><input type="checkbox" checked={browserReplyVoice} disabled={pending||listening} onChange={e=>updateBrowserReplyVoice(e.target.checked)}/> Allow browser voice for AI replies. Reply text may be sent to the browser’s speech service.</label><small>Without this permission, AI replies use the selected voice only when it is confirmed local. The fixed opening and test phrase use the same voice as Role-play.</small>{!started&&voice.message&&<p role="status">{voice.message}</p>}</div>}
 <div className="chat-role-bar"><div className="compact-row" aria-label="Role"><span className="sub-note"><strong>Role:</strong></span>{scenario.roles.map(r=><button type="button" key={r.id} disabled={started} aria-pressed={roleId===r.id} className={'btn btn-sm'+(roleId===r.id?' btn-primary':'')} onClick={()=>{setRoleId(r.id);setConsent(false)}}>{r.label}</button>)}</div><div className="compact-row"><span className="sub-note">{turns.length}/{MAX_LEARNER_TURNS} replies</span><button type="button" className="btn btn-sm" onClick={()=>reset(started)}>Restart</button></div></div>
 <details className="role-details"><summary>Role &amp; situation details ▾</summary><div className="rd-body">{scenario.shared.map((s,i)=><p key={i}>{s}</p>)}{role&&<div className="rd-card mine"><strong>{role.label} · You</strong><p>{role.card}</p><ul>{role.criteria.map(c=><li key={c}>{c}</li>)}</ul></div>}</div></details>
 <div ref={studioLog} className="chat-messages" role="log" aria-label="Conversation messages" aria-live="polite">
 {!started?<div className="msg-row system"><div className="msg-bubble">Choose a role and confirm before starting. No AI request is sent until you send your reply.</div></div>:role&&partner&&<>{[partner.opening,...turns.map(t=>t.partner)].map((line,i)=><div key={i} style={{display:'contents'}}>{i>0&&<div className="msg-row learner"><div className="msg-meta">You</div><div className="msg-bubble">{turns[i-1].learner}</div></div>}<div className="msg-row partner"><div className="msg-meta">{partner.label}</div><div className="msg-bubble-wrap"><div className="msg-bubble">{line}</div><button className="tts-btn" type="button" aria-label={'Listen to reply '+(i+1)} disabled={pending||listening||playing} onClick={()=>i===0?voice.speak(line):speakAIReply(line)}><Icon kind="speaker"/></button></div></div></div>)}</>}
 </div>
 {!started?<><div className="chat-guidance"><p className="sub-note">Optional practice. Use fictional details only. Confirmed text is sent to Gemini; this site does not save the conversation or give a speaking score. AI feedback can be wrong.</p>{!available?<p role="status">Gemini is not configured for this browser. Scripted Role-play is available in Speaking lessons.</p>:<><label className="check-item"><input type="checkbox" checked={consent} disabled={!role} onChange={e=>setConsent(e.target.checked)}/> I agree to send my confirmed fictional text to Gemini.</label><button className="btn btn-primary" disabled={!role||!consent} onClick={()=>setStarted(true)}>Start conversation</button></>}</div><div className="chat-composer" aria-label="Reply unavailable before consent"><button type="button" className="icon-btn" aria-label="Microphone unavailable before start" disabled><Icon kind="mic"/></button><input className="chat-input" aria-label="Reply unavailable before start" placeholder="Choose a role and start to reply…" disabled/><button type="button" className="icon-btn send-btn" aria-label="Send unavailable before start" disabled><Icon kind="send"/></button></div></>:<>
 <div className="chat-guidance"><span>{turns.length} of {MAX_LEARNER_TURNS} replies · finish when the conversation feels complete.</span>{playing&&<button className="btn btn-sm" type="button" onClick={voice.stop}>Stop playback</button>}{voice.message&&<p role="status">{voice.message}</p>}</div>
 {!feedback&&!naturalEnd&&<>{capture&&<label className="stt-privacy-box"><input type="checkbox" checked={micConsent} disabled={listening||pending} onChange={e=>setMicConsent(e.target.checked)}/> Use browser speech recognition. Audio may be sent to the browser’s speech service.</label>}
 <div className="chat-composer">{capture&&<button type="button" className={listening?'stop-chip-btn':'icon-btn'} aria-label={listening?'Stop listening':'Speak'} disabled={!listening&&(!micConsent||pending||playing||!!text.trim())} onClick={listening?()=>captureRun.current?.stop():record}>{listening?'■ Stop':<Icon kind="mic"/>}</button>}<input className="chat-input" aria-label="Review or type your reply" placeholder="Review or type your reply…" maxLength={MAX_REPLY} value={text} disabled={pending||listening} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();void request('exchange')}}}/><button className="icon-btn send-btn" type="button" aria-label="Send" disabled={!text.trim()||pending||listening||playing} onClick={()=>void request('exchange')}><Icon kind="send"/></button></div></>}
 {pending&&<div className="chat-status-line" role="status">Waiting for Gemini…</div>}{error&&<div className="chat-status-line err" role="alert">{error}</div>}
 {!feedback&&turns.length>0&&<div className="chat-guidance"><button type="button" className="btn btn-sm" disabled={pending||listening||playing} onClick={()=>void request('review')}>Finish &amp; review</button>{text.trim()&&<small> Only sent replies are reviewed.</small>}{naturalEnd&&<p role="status">The conversation reached a natural close. Review your replies.</p>}</div>}
 {feedback&&role&&<section className="chat-guidance" aria-label="Conversation feedback"><h4>Feedback on your communication</h4><p>{feedback.summary}</p>{feedback.criteria.map((c,i)=><div key={c.criterion}><p><strong>{role.criteria[i]}</strong> · {c.status==='observed'?'Observed':c.status==='not-yet'?'Not yet shown':'Not observable'}</p>{c.evidence&&<blockquote>{c.evidence}</blockquote>}<p>{c.tip}</p></div>)}{feedback.corrections.length>0&&<h4>Grammar and vocabulary</h4>}{feedback.corrections.map((c,i)=><p key={i}><strong>{c.original}</strong> → {c.revised}. {c.why}</p>)}<small>Formative text feedback only; not a pronunciation, fluency, CEFR or lesson score.</small></section>}
 <div className="chat-guidance compact-row"><button className="btn btn-sm" type="button" onClick={()=>reset(true)}>Redo</button><button className="btn btn-sm" type="button" onClick={()=>reset()}>End conversation / change role</button></div>
 </>}
 </section>;
 return null;
}
