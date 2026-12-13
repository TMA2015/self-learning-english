'use client';
import {useEffect,useRef,useState} from 'react';
import {activeModelSentence,activeModelWord,sentenceStop,syncDurationMatches,type LexiVoiceSync} from '../domain/lexivoice-model-sync';
import type {ModelAudio} from '../domain/spe-pro-phase2';
type Mode={kind:'once'|'repeat'|'shadow'|'shadow-wait';index:number}|null;
const compact={minHeight:44,minWidth:44,padding:'4px 10px',fontSize:'inherit'} as const;

export function SyncedModelAudio({audio,sync}:{audio:ModelAudio;sync:LexiVoiceSync}){
 const ref=useRef<HTMLAudioElement>(null),modeRef=useRef<Mode>(null),playGeneration=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),delayRef=useRef(3);
 const [mode,setMode]=useState<Mode>(null),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[playError,setPlayError]=useState(false),[time,setTime]=useState(0),[delay,setDelay]=useState(3);
 function clearWait(){if(timer.current!==null){clearTimeout(timer.current);timer.current=null}}
 function setPractice(next:Mode){modeRef.current=next;setMode(next)}
 function cancel(){clearWait();playGeneration.current++;setPractice(null)}
 function stop(){cancel();ref.current?.pause()}
 function checkMedia(){const a=ref.current;if(a){const matches=syncDurationMatches(a.duration,sync);setReady(matches);if(!matches&&modeRef.current)stop()}}
 function play(a:HTMLAudioElement){const generation=++playGeneration.current;setPlayError(false);void a.play().catch(()=>{if(playGeneration.current===generation){stop();setPlayError(true)}})}
 function start(kind:'once'|'repeat'|'shadow',index:number){
  const a=ref.current,s=sync.sentences[index];if(!a||!s||a.error||!syncDurationMatches(a.duration,sync))return;
  clearWait();setPractice({kind,index});a.currentTime=s.speechStartSec;setTime(s.speechStartSec);play(a)
 }
 function finish(a:HTMLAudioElement,m:NonNullable<Mode>){
  if(m.kind==='repeat'){a.currentTime=sync.sentences[m.index].speechStartSec;setTime(a.currentTime);if(a.paused)play(a);return}
  if(m.kind==='shadow'){
   const waiting:NonNullable<Mode>={kind:'shadow-wait',index:m.index};
   setPractice(waiting);a.pause();clearWait();
   timer.current=setTimeout(()=>{
    timer.current=null;
    if(modeRef.current!==waiting||ref.current!==a)return;
    if(document.hidden||!syncDurationMatches(a.duration,sync)){stop();return}
    if(m.index+1<sync.sentences.length)start('shadow',m.index+1);else stop()
   },delayRef.current*1000);
  }else{setPractice(null);a.pause()}
 }
 function tick(){const a=ref.current;if(!a)return;setTime(a.currentTime);const m=modeRef.current;
  if(m&&m.kind!=='shadow-wait'&&!a.paused&&!a.seeking&&a.currentTime>=sentenceStop(sync.sentences[m.index],a.duration))finish(a,m)
 }
 function seeking(){const a=ref.current,m=modeRef.current;if(a&&m){const s=sync.sentences[m.index];if(m.kind==='shadow-wait'||a.currentTime<s.speechStartSec-.05||a.currentTime>sentenceStop(s,a.duration)+.05)cancel()}tick()}
 useEffect(()=>{let frame=0;const animate=()=>{const a=ref.current;if(a&&!a.paused&&!a.seeking)tick();frame=requestAnimationFrame(animate)};frame=requestAnimationFrame(animate);const a=ref.current;const visibility=()=>{if(document.hidden&&modeRef.current)stop()};document.addEventListener('visibilitychange',visibility);return()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);clearWait();playGeneration.current++;modeRef.current=null;a?.pause()}},[sync]);
 const current=ready&&!failed?activeModelSentence(sync,time):-1,shadowing=mode?.kind==='shadow'||mode?.kind==='shadow-wait',enabled=ready&&!failed;
 return <div aria-label="Synchronized model practice">
 <audio ref={ref} src={audio.url} controls preload="metadata" style={{width:'100%',maxWidth:'100%'}} onLoadedMetadata={checkMedia} onDurationChange={checkMedia} onCanPlay={()=>{setFailed(false);checkMedia()}} onError={()=>{setFailed(true);setReady(false);stop()}} onTimeUpdate={tick} onSeeking={seeking} onPlay={()=>{if(modeRef.current?.kind==='shadow-wait')cancel()}} onPause={()=>{const a=ref.current,m=modeRef.current;if(a?.paused&&!a.ended&&m&&m.kind!=='shadow-wait')cancel()}} onEnded={()=>{const a=ref.current,m=modeRef.current;if(a&&m&&m.kind!=='shadow-wait')finish(a,m)}}/>
 <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:'4px 12px',marginBlock:8}}>
 <button type="button" className="secondary-button" style={compact} disabled={!enabled} aria-pressed={!!shadowing} onClick={()=>shadowing?stop():start('shadow',0)}>{shadowing?'Stop shadowing':'Shadowing'}</button>
 <label style={{display:'inline-flex',alignItems:'center',gap:6,flexWrap:'wrap',minHeight:44}}>Pause <input aria-label="Shadowing pause" type="range" min={1} max={10} step={1} value={delay} disabled={!!mode} onChange={e=>{delayRef.current=Number(e.target.value);setDelay(delayRef.current)}} style={{width:96,maxWidth:'100%'}}/><span>{delay}s</span></label>
 {mode&&!shadowing&&<button type="button" className="secondary-button" style={compact} onClick={stop}>Stop</button>}
 </div>
 {mode?.kind==='shadow-wait'&&<span role="status">Your turn</span>}
 {failed&&<p role="status">Audio unavailable. Read the dialogue.</p>}
 {playError&&<p role="status">Playback interrupted. Try again.</p>}
 <ol style={{listStyle:'none',padding:0,marginBlock:'4px 8px'}}>{sync.sentences.map(s=>{
  const active=current===s.index||mode?.index===s.index,repeat=mode?.kind==='repeat'&&mode.index===s.index,word=current===s.index?activeModelWord(s,time):-1;
  return <li key={s.index} aria-current={active?'true':undefined} style={{display:'flex',alignItems:'center',gap:4,borderBottom:'1px solid #dce4eb',paddingBlock:2,background:active?'#e8f2fb':undefined,borderRadius:4}}>
  <button type="button" disabled={!enabled} aria-label={'Play sentence '+(s.index+1)} onClick={()=>start('once',s.index)} style={{flex:'1 1 0',minWidth:0,minHeight:44,textAlign:'left',border:0,background:'transparent',color:'inherit',font:'inherit',padding:'6px 4px',cursor:enabled?'pointer':'default',overflowWrap:'anywhere'}}><span aria-hidden="true">▶ </span><strong>{s.speaker}: </strong>{s.words.map((w,i)=><span key={i}>{word===i?<mark data-model-active-word="true">{w.text}</mark>:w.text}{' '}</span>)}</button>
  <button type="button" className="secondary-button" style={{...compact,flexShrink:0}} disabled={!enabled} aria-label={'Repeat sentence '+(s.index+1)} aria-pressed={!!repeat} title="Repeat" onClick={()=>repeat?stop():start('repeat',s.index)}>↻</button>
  </li>
 })}</ol>
 <small className="muted">Practice only · Approximate highlighting</small>
 </div>
}
