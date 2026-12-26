'use client';
import {useEffect,useRef,useState} from 'react';
import {activeModelSentence,activeModelWord,sentenceStop,syncDurationMatches,type LexiVoiceSync} from '../domain/lexivoice-model-sync';
import type {ModelAudio} from '../domain/spe-pro-phase2';
import type {PronunciationReplay} from '../domain/pronunciation-model-replay';
import {prepareVerifiedWholeTrackReplay} from '../domain/listening-turn-replay';
type Mode={kind:'once'|'repeat'|'shadow'|'shadow-wait';index:number}|null;
const compact={minHeight:44,minWidth:44,padding:'4px 10px',fontSize:'inherit'} as const;

type SpeakingSegments=readonly {text:string;start:number;end:number}[];
type Props={audio:ModelAudio}&({sync:LexiVoiceSync;replay?:never;speakingSegments?:never}|{sync?:never;replay:PronunciationReplay;speakingSegments?:never}|{sync?:never;replay?:never;speakingSegments:SpeakingSegments});
export function SyncedModelAudio({audio,sync,replay,speakingSegments}:Props){
 const examples=!!replay,plain=examples||!!speakingSegments,label=examples?'example':speakingSegments?'turn':'sentence';
 const rows=sync?sync.sentences.map(s=>({index:s.index,text:s.text,speaker:s.speaker,start:s.speechStartSec,activeEnd:s.pauseEndSec,words:s.words})):
  speakingSegments?speakingSegments.map((s,index)=>({index,text:s.text,speaker:'',start:s.start,activeEnd:s.end,words:[]})):replay!.rangesMs.map(([start,end],i)=>({index:i,text:replay!.examples[i],speaker:'',start:start/1000,activeEnd:end/1000,words:[]}));
 const matches=(duration:number)=>sync?syncDurationMatches(duration,sync):Number.isFinite(duration)&&Math.abs(duration-(replay?.duration??audio.duration))<=.15;
 const stopAt=(index:number,duration:number)=>sync?sentenceStop(sync.sentences[index],duration):Math.min(duration,rows[index].activeEnd);
 const ref=useRef<HTMLAudioElement>(null),modeRef=useRef<Mode>(null),playGeneration=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),delayRef=useRef(3);
 const [mode,setMode]=useState<Mode>(null),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[playError,setPlayError]=useState(false),[time,setTime]=useState(0),[delay,setDelay]=useState(3);
 const [verification,setVerification]=useState<'checking'|'ready'|'unavailable'>(replay?'checking':'ready'),[retry,setRetry]=useState(0);
 const verified=useRef(!replay);
 useEffect(()=>{
  if(!replay)return;
  const controller=new AbortController();verified.current=false;setVerification('checking');
  void prepareVerifiedWholeTrackReplay(audio.url,replay,controller.signal,'pronunciation-audio')
   .then(()=>{if(!controller.signal.aborted){verified.current=true;setVerification('ready')}})
   .catch(()=>{if(!controller.signal.aborted)setVerification('unavailable')});
  return ()=>controller.abort();
 },[replay,audio.url,retry]);
 function clearWait(){if(timer.current!==null){clearTimeout(timer.current);timer.current=null}}
 function setPractice(next:Mode){modeRef.current=next;setMode(next)}
 function cancel(){clearWait();playGeneration.current++;setPractice(null)}
 function stop(){cancel();ref.current?.pause()}
 function checkMedia(){const a=ref.current;if(a){const valid=matches(a.duration)&&(!examples||a.seekable.length>0);setReady(valid);if(!valid&&modeRef.current)stop()}}
 function play(a:HTMLAudioElement){const generation=++playGeneration.current;setPlayError(false);void a.play().catch(()=>{if(playGeneration.current===generation){stop();setPlayError(true)}})}
 function start(kind:'once'|'repeat'|'shadow',index:number){
  const a=ref.current,s=rows[index];if(!a||!s||a.error||!matches(a.duration)||(examples&&(!verified.current||!a.seekable.length)))return;
  clearWait();setPractice({kind,index});
  try{a.currentTime=s.start;setTime(s.start);play(a)}catch{stop();setPlayError(true)}
 }
 function finish(a:HTMLAudioElement,m:NonNullable<Mode>){
  if(m.kind==='repeat'){try{a.currentTime=rows[m.index].start;setTime(a.currentTime);if(a.paused)play(a)}catch{stop();setPlayError(true)}return}
  if(m.kind==='shadow'){
   const waiting:NonNullable<Mode>={kind:'shadow-wait',index:m.index};
   setPractice(waiting);a.pause();clearWait();
   timer.current=setTimeout(()=>{
    timer.current=null;
    if(modeRef.current!==waiting||ref.current!==a)return;
    if(document.hidden||!matches(a.duration)){stop();return}
    if(m.index+1<rows.length)start('shadow',m.index+1);else stop()
   },delayRef.current*1000);
  }else{setPractice(null);a.pause()}
 }
 function tick(){const a=ref.current;if(!a)return;setTime(a.currentTime);const m=modeRef.current;
  if(m&&m.kind!=='shadow-wait'&&!a.paused&&!a.seeking&&a.currentTime>=stopAt(m.index,a.duration))finish(a,m)
 }
 function seeking(){const a=ref.current,m=modeRef.current;if(a&&m){const s=rows[m.index];if(m.kind==='shadow-wait'||a.currentTime<s.start-.05||a.currentTime>stopAt(m.index,a.duration)+.05)cancel()}tick()}
 useEffect(()=>{let frame=0;const animate=()=>{const a=ref.current;if(a&&!a.paused&&!a.seeking)tick();frame=requestAnimationFrame(animate)};frame=requestAnimationFrame(animate);const a=ref.current;const visibility=()=>{if(document.hidden&&modeRef.current)stop()};document.addEventListener('visibilitychange',visibility);return()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);clearWait();playGeneration.current++;modeRef.current=null;a?.pause()}},[sync,replay,speakingSegments]);
 const enabled=ready&&!failed&&verification==='ready',current=enabled?(sync?activeModelSentence(sync,time):rows.findIndex(s=>time>=s.start&&time<s.activeEnd)):-1,shadowing=mode?.kind==='shadow'||mode?.kind==='shadow-wait';
 return <div aria-label={examples?"Pronunciation example practice":"Synchronized model practice"}>
 <audio ref={ref} src={audio.url} controls preload="metadata" style={{width:'100%',maxWidth:'100%'}} onLoadedMetadata={checkMedia} onDurationChange={checkMedia} onProgress={examples?checkMedia:undefined} onCanPlay={()=>{setFailed(false);checkMedia()}} onError={()=>{setFailed(true);setReady(false);stop()}} onTimeUpdate={tick} onSeeking={seeking} onPlay={()=>{if(modeRef.current?.kind==='shadow-wait')cancel()}} onPause={()=>{const a=ref.current,m=modeRef.current;if(a?.paused&&!a.ended&&m&&m.kind!=='shadow-wait')cancel()}} onEnded={()=>{const a=ref.current,m=modeRef.current;if(a&&m&&m.kind!=='shadow-wait')finish(a,m)}}/>
 <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:'4px 12px',marginBlock:8}}>
 <button type="button" className="secondary-button" style={compact} disabled={!enabled} aria-pressed={!!shadowing} onClick={()=>shadowing?stop():start('shadow',0)}>{shadowing?'Stop shadowing':examples?'Listen and repeat':'Shadowing'}</button>
 <label style={{display:'inline-flex',alignItems:'center',gap:6,flexWrap:'wrap',minHeight:44}}>Pause <input aria-label="Shadowing pause" type="range" min={1} max={10} step={1} value={delay} disabled={!!mode} onChange={e=>{delayRef.current=Number(e.target.value);setDelay(delayRef.current)}} style={{width:96,maxWidth:'100%'}}/><span>{delay}s</span></label>
 {mode&&!shadowing&&<button type="button" className="secondary-button" style={compact} onClick={stop}>Stop</button>}
 </div>
 {mode?.kind==='shadow-wait'&&<span role="status">Your turn</span>}
 {examples&&verification==='checking'&&<p role="status">Checking example replay…</p>}
 {examples&&verification==='unavailable'&&<p role="status">Example replay unavailable. Use the full recording. <button type="button" className="secondary-button" onClick={()=>setRetry(n=>n+1)}>Try again</button></p>}
 {failed&&<p role="status">Audio unavailable. {examples?"Review the written examples.":"Read the dialogue."}</p>}
 {playError&&<p role="status">Playback interrupted. Try again.</p>}
 <ol style={{listStyle:'none',padding:0,marginBlock:'4px 8px'}}>{rows.map(s=>{
  const active=current===s.index||mode?.index===s.index,repeat=mode?.kind==='repeat'&&mode.index===s.index,word=sync&&current===s.index?activeModelWord(sync.sentences[s.index],time):-1;
  return <li key={s.index} aria-current={active?'true':undefined} style={{display:'flex',alignItems:'center',gap:4,borderBottom:'1px solid #dce4eb',paddingBlock:2,background:active?'#e8f2fb':undefined,borderRadius:4}}>
  <button type="button" disabled={!enabled} aria-label={'Play '+label+' '+(s.index+1)+(plain?': '+s.text:'')} onClick={()=>start('once',s.index)} style={{flex:'1 1 0',minWidth:0,minHeight:44,textAlign:'left',border:0,background:'transparent',color:'inherit',font:'inherit',padding:'6px 4px',cursor:enabled?'pointer':'default',overflowWrap:'anywhere'}}><span aria-hidden="true">▶ </span>{plain?s.text:<><strong>{s.speaker}: </strong>{s.words.map((w,i)=><span key={i}>{word===i?<mark data-model-active-word="true">{w.text}</mark>:w.text}{' '}</span>)}</>}</button>
  <button type="button" className="secondary-button" style={{...compact,flexShrink:0}} disabled={!enabled} aria-label={'Repeat '+label+' '+(s.index+1)+(plain?': '+s.text:'')} aria-pressed={!!repeat} title="Repeat" onClick={()=>repeat?stop():start('repeat',s.index)}>↻</button>
  </li>
 })}</ol>
 <small className="muted">{plain?'Practice only · No pronunciation score':'Practice only · Approximate highlighting'}</small>
 </div>
}
