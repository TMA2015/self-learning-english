'use client';
import {useEffect,useRef,useState} from 'react';
import type {SeedLesson} from '../domain/academic';
import type {SpeakingPracticeR31} from '../domain/speaking-practice-r31';
import {createBrowserVoiceSession,type BrowserVoiceState} from '../domain/browser-voice-session';
import {createContinuousCapture,defaultVoicePreference,englishVoices,isAppleMobile,loadVoicePreference,recognitionConstructor,saveVoicePreference,selectVoice,type VoicePreference} from '../domain/speaking-practice-voice';
import {TeachingBlocks} from './teaching-blocks';
import {modelSync} from '../domain/lexivoice-model-sync';
import {SyncedModelAudio} from './synced-model-audio';
import './speaking-practice-r31.css';

const steps=['Model','Check','Echo','Guided','Role-play'] as const;
const btn='secondary-button';
const fmt=(s:number)=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function ModelPlayer({data}:{data:SpeakingPracticeR31}){const sync=modelSync(data.audio);return sync?<SyncedModelAudio audio={data.audio} sync={sync}/>:<SyncedModelAudio audio={data.audio} speakingSegments={data.echo.segments}/>;}
function Checks({items}:{items:readonly string[]}){
 const [done,setDone]=useState<string[]>([]);
 return <div className="sle-r31-checks">{items.map(c=><label key={c}><input type="checkbox" checked={done.includes(c)} onChange={e=>setDone(d=>e.target.checked?[...d,c]:d.filter(x=>x!==c))}/>{c}</label>)}</div>;
}
function Recorder({label}:{label:string}){
 const [recording,setRecording]=useState(false),[pending,setPending]=useState(false),[url,setUrl]=useState(''),[error,setError]=useState('');
 const container=useRef<HTMLDivElement>(null),media=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),urlRef=useRef(''),mounted=useRef(true),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(timer.current)clearTimeout(timer.current);if(media.current?.state==='recording'){media.current.onstop=null;media.current.stop()}stream.current?.getTracks().forEach(t=>t.stop());if(urlRef.current)URL.revokeObjectURL(urlRef.current)}},[]);
 async function start(){
  if(pending||recording)return;container.current?.closest('.sle-r31')?.querySelectorAll('audio').forEach(a=>a.pause());setError('');setPending(true);
  try{if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('Recording is unavailable. Practise aloud instead.');const s=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current){s.getTracks().forEach(t=>t.stop());return}stream.current=s;const r=new MediaRecorder(s),chunks:BlobPart[]=[];media.current=r;
   r.ondataavailable=e=>chunks.push(e.data);r.onerror=()=>{if(mounted.current)setError('Recording failed. You can practise aloud.')};r.onstop=()=>{s.getTracks().forEach(t=>t.stop());if(timer.current)clearTimeout(timer.current);timer.current=null;if(!mounted.current)return;setRecording(false);if(urlRef.current)URL.revokeObjectURL(urlRef.current);urlRef.current=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}));setUrl(urlRef.current)};r.start();setRecording(true);timer.current=setTimeout(()=>{if(r.state==='recording')r.stop()},95000)
  }catch(e){stream.current?.getTracks().forEach(t=>t.stop());if(mounted.current)setError(e instanceof Error?e.message:'Recording unavailable.')}finally{if(mounted.current)setPending(false)}
 }
 return <div ref={container} className="sle-r31-recorder"><div className="learning-choices"><button type="button" className={btn} disabled={pending} onClick={()=>recording?media.current?.stop():void start()}>{recording?'Stop recording':pending?'Waiting for microphone…':label}</button>{url&&!recording&&<button type="button" className={btn} onClick={()=>{URL.revokeObjectURL(urlRef.current);urlRef.current='';setUrl('')}}>Delete recording</button>}</div>{url&&!recording&&<audio controls src={url}/>}<small>Private practice on this device · not saved or scored.</small>{error&&<p role="status">{error}</p>}</div>
}
function Guided({data,showVi}:{data:SpeakingPracticeR31;showVi:boolean}){
 const [support,setSupport]=useState('frames'),[note,setNote]=useState(''),[seconds,setSeconds]=useState(0),[running,setRunning]=useState(false);
 useEffect(()=>{if(!running)return;const t=setInterval(()=>setSeconds(s=>s+1),1000);return()=>clearInterval(t)},[running]);
 return <section className="sle-overview-card"><h3>Guided Speaking</h3><TeachingBlocks text={data.activity.prompt}/><div className="learning-choices" aria-label="Support">{[['frames','Full frames'],['keywords','Keywords only'],['independent','Independent']].map(([id,label])=><button key={id} type="button" className={support===id?'primary-button':btn} aria-pressed={support===id} onClick={()=>setSupport(id)}>{label}</button>)}</div>
 {support==='frames'&&<div className="sle-r31-chips">{data.guided.frames.map(f=><span key={f}>{f}</span>)}</div>}
 {support!=='independent'&&<div className="sle-r31-chips keywords">{data.guided.keywords.map(f=><span key={f}>{f}</span>)}</div>}
 {showVi&&data.guided.vi&&<p className="sle-overview-vi" lang="vi">{data.guided.vi}</p>}
 <label className="field">Optional keyword notes<textarea rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="3–5 keywords (optional)…"/></label>
 <div className="learning-choices"><span className="sle-r31-timer">{fmt(seconds)} · guide {data.aid.pace_hint}</span><button type="button" className={btn} onClick={()=>setRunning(v=>!v)}>{running?'Pause':'Start'}</button><button type="button" className={btn} onClick={()=>{setRunning(false);setSeconds(0)}}>Reset</button></div>
 <Recorder label="Record my speaking"/><h4>Optional self-check</h4><Checks items={data.guided.checks}/></section>
}
function ScriptedRole({data}:{data:SpeakingPracticeR31}){
 const [scenarioIndex,setScenario]=useState(0),[roleIndex,setRole]=useState(0),[restart,setRestart]=useState(0),[autoplay,setAutoplay]=useState(true);
 const [pref,setPref]=useState<VoicePreference>(defaultVoicePreference),[voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[ios,setIOS]=useState(false),[voicePanel,setVoicePanel]=useState(false);
 useEffect(()=>{setPref(loadVoicePreference());setIOS(isAppleMobile(navigator.userAgent,navigator.platform,navigator.maxTouchPoints));const syn=window.speechSynthesis;if(!syn)return;const refresh=()=>setVoices(englishVoices(syn.getVoices()));refresh();syn.addEventListener('voiceschanged',refresh);return()=>syn.removeEventListener('voiceschanged',refresh)},[]);
 function update(p:VoicePreference){setPref(p);saveVoicePreference(p)}
 const scenario=data.scenarios[scenarioIndex],role=scenario.roles[roleIndex];
 return <section className="sle-overview-card sle-r31-role">
 <div className="sle-r31-toolbar"><label className="field">Choose scenario<select value={scenarioIndex} onChange={e=>{setScenario(Number(e.target.value));setRole(0)}}>{data.scenarios.map((s,i)=><option key={s.id} value={i}>{i+1}. {s.title}</option>)}</select></label><button type="button" className={btn} aria-pressed={voicePanel} onClick={()=>setVoicePanel(v=>!v)}>Voice</button><button type="button" className={btn} aria-pressed={autoplay} onClick={()=>setAutoplay(v=>!v)}>Auto-play: {autoplay?'On':'Off'}</button></div>
 <small>Scripted · No AI · Practice only</small>
 <RoleSession key={scenario.id+role.id+restart} {...{data,scenarioIndex,roleIndex,autoplay,pref,voices,ios,voicePanel,update}} onRole={setRole} onRestart={()=>setRestart(n=>n+1)}/>
 </section>
}
function RoleSession({data,scenarioIndex,roleIndex,autoplay,pref,voices,ios,voicePanel,update,onRole,onRestart}:{data:SpeakingPracticeR31;scenarioIndex:number;roleIndex:number;autoplay:boolean;pref:VoicePreference;voices:SpeechSynthesisVoice[];ios:boolean;voicePanel:boolean;update:(p:VoicePreference)=>void;onRole:(n:number)=>void;onRestart:()=>void}){
 const scenario=data.scenarios[scenarioIndex],role=scenario.roles[roleIndex],turns=data.rolesByScenario[scenario.id][role.id];
 const [index,setIndex]=useState(0),[replies,setReplies]=useState<string[]>([]),[draft,setDraft]=useState(''),[listening,setListening]=useState(false),[status,setStatus]=useState(''),[consent,setConsent]=useState(false),[notice,setNotice]=useState(false),[mic,setMic]=useState(false),[voiceState,setVoiceState]=useState<BrowserVoiceState>({status:'idle',message:''});
 const prefRef=useRef(pref),iosRef=useRef(ios);prefRef.current=pref;iosRef.current=ios;
 const [voice]=useState(()=>createBrowserVoiceSession(setVoiceState,false,v=>selectVoice(v,prefRef.current,iosRef.current)));
 const capture=useRef<ReturnType<typeof createContinuousCapture>|null>(null),log=useRef<HTMLDivElement>(null),lock=useRef(false);
 useEffect(()=>{setMic(!!recognitionConstructor());return()=>{capture.current?.dispose();voice.dispose()}},[voice]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[index]);
 function startMic(){const ctor=recognitionConstructor();if(!ctor){setStatus('Speech recognition is unavailable. You can type instead.');return}voice.stop();capture.current?.dispose();capture.current=createContinuousCapture(ctor,setDraft,(a,s)=>{setListening(a);setStatus(s)});capture.current.start(draft,pref.lang==='auto'?'en-US':pref.lang)}
 function send(){if(lock.current||listening||!draft.trim()||index>=turns.length)return;lock.current=true;voice.stop();const next=index+1;setReplies(r=>[...r,draft.trim()]);setDraft('');setStatus('');setIndex(next);if(autoplay&&turns[next]?.partner)voice.speak(turns[next].partner!);queueMicrotask(()=>{lock.current=false})}
 const done=index>=turns.length,choice=selectVoice(voices,pref,ios);
 return <>
 {voicePanel&&<div className="sle-r31-voice"><label className="field">Voice mode<select value={pref.mode} onChange={e=>update({...pref,mode:e.target.value as VoicePreference['mode']})}><option value="browser-default">Browser Default{ios?' (Enhanced auto on iOS)':''}</option><option value="natural">Natural / Enhanced</option><option value="manual">Manual choice</option></select></label><label className="field">Locale<select value={pref.lang} onChange={e=>update({...pref,lang:e.target.value as VoicePreference['lang']})}><option>en-GB</option><option>en-US</option><option value="auto">Auto</option></select></label>{pref.mode==='manual'&&<label className="field">English voice<select value={pref.voiceURI} onChange={e=>update({...pref,voiceURI:e.target.value,voiceName:voices.find(v=>v.voiceURI===e.target.value)?.name??''})}><option value="">Choose English voice…</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang}){v.localService?'':' · Online'}</option>)}</select></label>}<button className={btn} type="button" disabled={listening} onClick={()=>voice.speak('Hello! Let’s practise speaking English.')}>Test voice</button><small>Active: {choice.voice?.name??'Browser Default'} · Saved on this device.</small>{ios&&!voices.some(v=>/enhanced|premium/i.test(v.name+' '+v.voiceURI))&&<small>iPhone/iPad: download an Enhanced English voice in Settings → Accessibility → Spoken Content → Voices, then reload Safari.</small>}</div>}
 <div className="learning-choices" aria-label="Role">{scenario.roles.map((r,i)=><button type="button" key={r.id} className={roleIndex===i?'primary-button':btn} aria-pressed={roleIndex===i} onClick={()=>onRole(i)}>{r.label}</button>)}<button className={btn} type="button" onClick={onRestart}>Restart</button></div>
 <details className="sle-conversation-card"><summary>Role &amp; situation details</summary>{scenario.shared.map((s,i)=><p key={i}>{s}</p>)}<div className="sle-r31-rolecards">{scenario.roles.map(r=><div key={r.id}><strong>{r.label}{r.id===role.id?' · You':''}</strong><p>{r.card}</p></div>)}</div></details>
 <p className="muted">Turn {Math.min(index+1,turns.length)}/{turns.length}</p>
 <div ref={log} className="sle-conversation-messages sle-r31-log" role="log" aria-label="Conversation messages">{turns.slice(0,index+1).map((t,i)=><div key={i}>{t.partner&&<div className="sle-r31-bubble"><p className="sle-conversation-partner"><strong>{t.partner_label}</strong><span>{t.partner}</span></p><button type="button" className={btn} aria-label={'Listen to reply '+(i+1)} disabled={listening} onClick={()=>voice.speak(t.partner!)}>▶</button></div>}{i<replies.length&&<p className="sle-conversation-you"><strong>You</strong><span>{replies[i]}</span></p>}</div>)}</div>
 {voiceState.status==='playing'&&<button className={btn} type="button" onClick={voice.stop}>Stop playback</button>}{voiceState.message&&<p role="status">{voiceState.message}</p>}
 {done?<div className="notice"><strong>Conversation complete.</strong> Practised {turns.length} turns — no automatic score.<div className="learning-choices"><button className={btn} type="button" onClick={onRestart}>Try again</button><button className="primary-button" type="button" onClick={()=>onRole(roleIndex===0?1:0)}>Swap to {scenario.roles[roleIndex===0?1:0].label}</button></div></div>:<>
 <div className="sle-r31-guidance"><strong>Your goal:</strong> {turns[index].goal}<details><summary>Hints (optional)</summary><div className="sle-r31-chips">{turns[index].hints.map(h=><span key={h}>{h}</span>)}</div></details></div>
 {notice&&<div className="notice"><p>Browser Speech Recognition may process audio using your browser’s speech service. Speak, stop, review and send only fictional, non-private information.</p><div className="learning-choices"><button type="button" className="primary-button" onClick={()=>{setConsent(true);setNotice(false);startMic()}}>Use mic</button><button className={btn} type="button" onClick={()=>setNotice(false)}>Type instead</button></div></div>}
 <p role="status" className="muted">{status}</p><div className="sle-r31-composer">{mic&&<button className={btn} type="button" aria-pressed={listening} onClick={()=>listening?capture.current?.stop():consent?startMic():setNotice(true)}>{listening?'Stop':'Mic'}</button>}<input aria-label="Review or type your reply" value={draft} maxLength={300} disabled={listening} placeholder="Tap mic to speak continuously, or type…" onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/><button type="button" className="primary-button" disabled={listening||!draft.trim()} onClick={send}>Send</button></div>
 </>}
 <h4>Checklist: {role.label}</h4><Checks items={role.criteria}/><h4>Quick reflection</h4><div className="sle-r31-rolecards"><label className="field">What went well?<textarea rows={2}/></label><label className="field">Try next time?<textarea rows={2}/></label></div>
 </>
}
export function SpeakingPracticeR31View({lesson,data,showVi,onCheck,checkLabel,busy,step,onStep,onFinish}:{lesson:SeedLesson;data:SpeakingPracticeR31;showVi:boolean;onCheck:()=>void;checkLabel:string;busy:boolean;step:number;onStep:(step:number)=>void;onFinish:()=>void}){
 const visited=useRef(new Set<number>());visited.current.add(step);
 return <section className="sle-r31 sle-overview" aria-label="Speaking practice">
 <p className="muted">{data.aid.unit_label} · {lesson.estimated_minutes} min</p><p>{data.aid.real_life_goal}</p>
 <nav className="sle-r31-steps" aria-label="Lesson steps">{steps.map((label,i)=><button type="button" key={label} aria-current={i===step?'step':undefined} className={i===step?'active':visited.current.has(i)?'visited':''} onClick={()=>onStep(i)}><span>{i+1}</span>{label}</button>)}</nav>
 {step===0&&<><div className="sle-overview-card" aria-label="Speaking model audio"><h3>Model conversation</h3><p className="muted">Click any turn to listen.</p><ModelPlayer data={data}/></div><div className="sle-overview-card"><h3>What to notice</h3>{data.aid.notice_cues.map(c=><div key={c.en} className="sle-r31-cue"><p>{c.en}</p>{showVi&&<p className="sle-overview-vi" lang="vi">{c.vi}</p>}</div>)}</div><div className="sle-overview-card"><h3>Knowledge &amp; objectives</h3><TeachingBlocks text={lesson.explanation.en}/>{showVi&&lesson.explanation.vi&&<p className="sle-overview-vi" lang="vi">{lesson.explanation.vi}</p>}<h4>Objectives</h4><ul>{lesson.objectives.map(o=><li key={o}>{o}</li>)}</ul></div></>}
 {step===1&&<section className="sle-overview-card"><h3>Check speaking choices</h3><p>Choice check only — not a speaking or CEFR score. Use the lesson’s existing practice questions and submit your work for feedback.</p><button className="primary-button" type="button" disabled={busy} onClick={onCheck}>{checkLabel}</button></section>}
 {step===2&&<section className="sle-overview-card"><h3>Listen &amp; Echo</h3><p>Play a turn, pause, repeat aloud.</p><ModelPlayer data={data}/><Recorder label="Record my echo"/><h4>Listen back for</h4><Checks items={data.echo.checks}/></section>}
 {step===3&&<Guided data={data} showVi={showVi}/>}
 {step===4&&<ScriptedRole data={data}/>}
 <div className="sle-r31-footer"><button className={btn} type="button" disabled={step===0} onClick={()=>onStep(step-1)}>← Previous</button>{step<4?<button className="primary-button" type="button" onClick={()=>onStep(step+1)}>Next: {steps[step+1]} →</button>:<button className="primary-button" type="button" onClick={onFinish}>Finish</button>}</div>
 </section>
}
