'use client';
import {useEffect,useRef,useState} from 'react';
import {activeModelSentence,activeModelWord,sentenceStop,syncDurationMatches,type LexiVoiceSync} from '../domain/lexivoice-model-sync';
import type {ModelAudio} from '../domain/spe-pro-phase2';
import type {PronunciationReplay} from '../domain/pronunciation-model-replay';
import {prepareVerifiedWholeTrackReplay} from '../domain/listening-turn-replay';
type Mode={kind:'once'|'repeat'|'shadow'|'shadow-wait';index:number}|null;
const compact={minHeight:44,minWidth:44,padding:'4px 10px',fontSize:'inherit'} as const;

type SpeakingSegments=readonly {text:string;start:number;end:number}[];
type Props={audio:ModelAudio;presentation?:"r31";segmentLabel?:"segment";numberedExamples?:boolean;compactExamples?:boolean;referenceCueIndex?:number;exampleFocus?:readonly string[]}&({sync:LexiVoiceSync;replay?:never;speakingSegments?:never}|{sync?:never;replay:PronunciationReplay;speakingSegments?:never}|{sync?:never;replay?:never;speakingSegments:SpeakingSegments});
export function SyncedModelAudio({audio,sync,replay,speakingSegments,presentation,segmentLabel,numberedExamples,compactExamples,referenceCueIndex,exampleFocus}:Props){
 const examples=!!replay,plain=examples||!!speakingSegments,label=segmentLabel??(examples?'example':speakingSegments?'turn':'sentence');
 const rows=sync?sync.sentences.map(s=>({index:s.index,text:s.text,speaker:s.speaker,start:s.speechStartSec,activeEnd:s.pauseEndSec,words:s.words})):
  speakingSegments?speakingSegments.map((s,index)=>({index,text:s.text,speaker:'',start:s.start,activeEnd:s.end,words:[]})):replay!.rangesMs.map(([start,end],i)=>({index:i,text:replay!.examples[i],speaker:'',start:start/1000,activeEnd:end/1000,words:[]}));
 const matches=(duration:number)=>sync?syncDurationMatches(duration,sync):Number.isFinite(duration)&&Math.abs(duration-(replay?.duration??audio.duration))<=.15;
 const stopAt=(index:number,duration:number)=>sync?sentenceStop(sync.sentences[index],duration):Math.min(duration,rows[index].activeEnd);
 const ref=useRef<HTMLAudioElement>(null),modeRef=useRef<Mode>(null),playGeneration=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),delayRef=useRef(3);
 const [rate,setRate]=useState(1),[running,setRunning]=useState(false);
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
 // WebKit may resolve a cached hidden audio element before React's media
 // event handlers see loadedmetadata (Model → Echo). Verify the existing
 // metadata at mount and on native media events; never loosen duration gates.
 useEffect(()=>{
  if(presentation!=='r31'&&referenceCueIndex===undefined)return;
  const a=ref.current;if(!a)return;
  let timer:ReturnType<typeof setInterval>|undefined;let tries=0;
  const mediaReady=()=>a.readyState>=1&&matches(a.duration)&&(!examples||a.seekable.length>0);
  const refresh=()=>{if(a.readyState>=1&&!a.error){setFailed(false);checkMedia();if(mediaReady()&&timer!==undefined){clearInterval(timer);timer=undefined}}};
  refresh();
  if(!mediaReady()){timer=setInterval(()=>{refresh();if(++tries>=60&&timer!==undefined){clearInterval(timer);timer=undefined}},250)}
  const events=['loadedmetadata','durationchange','loadeddata','canplay','progress'] as const;
  events.forEach(event=>a.addEventListener(event,refresh));
  return()=>{if(timer!==undefined)clearInterval(timer);events.forEach(event=>a.removeEventListener(event,refresh))};
 },[presentation,audio.url,referenceCueIndex]);
 const enabled=ready&&!failed&&verification==='ready',current=enabled?(sync?activeModelSentence(sync,time):rows.findIndex(s=>time>=s.start&&time<s.activeEnd)):-1,shadowing=mode?.kind==='shadow'||mode?.kind==='shadow-wait';
 const fmt=(v:number)=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
 if(referenceCueIndex!==undefined)return <div aria-label="Sound example playback">
 <audio ref={ref} src={audio.url} hidden preload="auto" onLoadedMetadata={checkMedia} onDurationChange={checkMedia} onProgress={checkMedia} onCanPlay={checkMedia} onError={()=>{setFailed(true);setReady(false);stop()}} onTimeUpdate={tick} onSeeking={seeking} onPlay={()=>setRunning(true)} onPause={()=>setRunning(false)} onEnded={()=>{setRunning(false);stop()}}/>
 <button type="button" className="secondary-button" disabled={!enabled} onClick={()=>running?stop():start('once',referenceCueIndex)}>{running?'Stop':'Play '+rows[referenceCueIndex]?.text}</button>
 {verification==='checking'&&<span role="status"> Preparing audio…</span>}{(verification==='unavailable'||failed||playError)&&<span role="status"> Audio unavailable. Use the written example. {verification==='unavailable'&&<button type="button" className="text-button" onClick={()=>setRetry(n=>n+1)}>Try again</button>}</span>}
 </div>;
 if(presentation==='r31')return <div aria-label="Synchronized model practice">
 <audio ref={ref} src={audio.url} hidden preload="metadata" style={{width:'100%',maxWidth:'100%'}} onLoadedMetadata={checkMedia} onDurationChange={checkMedia} onProgress={examples?checkMedia:undefined} onCanPlay={()=>{setFailed(false);checkMedia()}} onError={()=>{setRunning(false);setFailed(true);setReady(false);stop()}} onTimeUpdate={tick} onSeeking={seeking} onPlay={()=>{setRunning(true);if(modeRef.current?.kind==='shadow-wait')cancel()}} onPause={()=>{setRunning(false);const a=ref.current,m=modeRef.current;if(a?.paused&&!a.ended&&m&&m.kind!=='shadow-wait')cancel()}} onEnded={()=>{setRunning(false);const a=ref.current,m=modeRef.current;if(a&&m&&m.kind!=='shadow-wait')finish(a,m)}}/>
 <div className="audio-bar"><div className="audio-controls"><button type="button" className="btn btn-primary btn-sm" disabled={!enabled} onClick={()=>{const a=ref.current;if(!a)return;if(!a.paused){stop();return}cancel();if(a.ended)a.currentTime=0;play(a)}}>{running?'Pause':'Play model'}</button><button type="button" className="btn btn-sm" disabled={!enabled} onClick={()=>{const a=ref.current;if(a){cancel();a.currentTime=Math.max(0,a.currentTime-3);setTime(a.currentTime)}}}>−3s</button><button type="button" className="btn btn-sm" disabled={!enabled} onClick={()=>{const a=ref.current;if(a){cancel();a.currentTime=0;setTime(0);play(a)}}}>Restart</button><div className="speed-group" aria-label="Playback speed">{[.75,.9,1,1.15].map(v=><button key={v} type="button" className={'speed-btn'+(rate===v?' active':'')} aria-pressed={rate===v} onClick={()=>{if(ref.current){ref.current.playbackRate=v;setRate(v)}}}>{v}×</button>)}</div><span className="tag tag-canonical">Model audio</span></div>
 <div className="audio-progress"><input aria-label="Audio position" type="range" min={0} max={audio.duration} step={.01} value={Math.min(time,audio.duration)} disabled={!enabled} onChange={e=>{const a=ref.current;if(a){cancel();a.currentTime=Number(e.target.value);setTime(a.currentTime)}}}/><span className="time-readout">{fmt(time)} / {fmt(audio.duration)}</span></div></div>
 <div className="transcript-list">{rows.map(s=>{const active=((running||time>0)&&current===s.index)||mode?.index===s.index,word=sync&&active&&current===s.index?activeModelWord(sync.sentences[s.index],time):-1;return <div key={s.index} className={'seg-row'+(active?' active':'')} aria-current={active?'true':undefined}><button className="seg-play" type="button" disabled={!enabled} aria-label={'Play '+label+' '+(s.index+1)} onClick={()=>start('once',s.index)}><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg></button><div className="seg-text" aria-label={sync?s.speaker+': '+s.text:undefined}>{sync?.schema==='lexivoice-sync-v2-normalized'&&<strong>{s.speaker}: </strong>}{sync&&s.words.length?<>{s.words.map((w,i)=><span key={i}>{word===i?<mark data-model-active-word="true">{w.text}</mark>:w.text}{' '}</span>)}</>:s.text}</div><span className="seg-time">{fmt(s.start)}–{fmt(s.activeEnd)}</span><button type="button" className="seg-play seg-repeat" disabled={!enabled} aria-label={'Repeat '+label+' '+(s.index+1)} aria-pressed={mode?.kind==='repeat'&&mode.index===s.index} title="Repeat" onClick={()=>mode?.kind==='repeat'&&mode.index===s.index?stop():start('repeat',s.index)}><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M13 5.5A5.5 5.5 0 1 0 13.3 9"/><path d="M13 2.5v3.6H9.4"/></svg></button></div>})}</div>
 <details className="shadow-controls"><summary>Shadowing (optional)</summary><div className="compact-row"><button type="button" className="btn btn-sm" disabled={!enabled} aria-pressed={!!shadowing} onClick={()=>shadowing?stop():start('shadow',0)}>{shadowing?'Stop shadowing':'Shadowing'}</button><label>Pause <input aria-label="Shadowing pause" type="range" min={1} max={10} step={1} value={delay} disabled={!!mode} onChange={e=>{delayRef.current=Number(e.target.value);setDelay(delayRef.current)}} style={{width:96}}/>{delay}s</label>{mode?.kind==='shadow-wait'&&<span role="status">Your turn</span>}{mode&&!shadowing&&<button type="button" className="btn btn-sm" onClick={stop}>Stop</button>}</div></details>
 {failed&&<p role="status">Audio unavailable. Read the dialogue.</p>}{playError&&<p role="status">Playback interrupted. Try again.</p>}
 </div>;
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
  {compactExamples?<><button type="button" className="pro-model-round" disabled={!enabled} aria-label={'Play '+label+' '+(s.index+1)+': '+s.text} onClick={()=>start('once',s.index)}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg></button><span className="pro-model-text">{s.text}{exampleFocus?.[s.index]&&<small className="muted"> · {exampleFocus[s.index]}</small>}</span></>:<button type="button" disabled={!enabled} aria-label={'Play '+label+' '+(s.index+1)+(plain?': '+s.text:'')} onClick={()=>start('once',s.index)} style={{flex:'1 1 0',minWidth:0,minHeight:44,textAlign:'left',border:0,background:'transparent',color:'inherit',font:'inherit',padding:'6px 4px',cursor:enabled?'pointer':'default',overflowWrap:'anywhere'}}><span aria-hidden="true">{numberedExamples?<svg viewBox="0 0 16 16" width="16" height="16" style={{display:"inline-block",verticalAlign:"middle",color:"var(--primary)"}} focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>:<>▶ </>}</span>{plain?<>{numberedExamples&&<span className="muted">M{String(s.index+1).padStart(2,'0')} · </span>}{s.text}</>:<><strong>{s.speaker}: </strong>{s.words.map((w,i)=><span key={i}>{word===i?<mark data-model-active-word="true">{w.text}</mark>:w.text}{' '}</span>)}</>}</button>}
  <button type="button" className={compactExamples?"pro-model-round":"secondary-button"} style={compactExamples?undefined:{...compact,flexShrink:0}} disabled={!enabled} aria-label={'Repeat '+label+' '+(s.index+1)+(plain?': '+s.text:'')} aria-pressed={!!repeat} title="Repeat" onClick={()=>repeat?stop():start('repeat',s.index)}>↻</button>
  </li>
 })}</ol>
 <small className="muted">{plain?'Practice only · No pronunciation score':'Practice only · Approximate highlighting'}</small>
 </div>
}
