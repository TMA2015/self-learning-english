'use client';
import {useEffect,useRef,useState} from 'react';
import {activeModelSentence,activeModelWord,sentenceStop,syncDurationMatches,type LexiVoiceSync} from '../domain/lexivoice-model-sync';
import type {ModelAudio} from '../domain/spe-pro-phase2';
type Mode={kind:'once'|'repeat'|'shadow'|'shadow-ready';index:number}|null;
export function SyncedModelAudio({audio,sync}:{audio:ModelAudio;sync:LexiVoiceSync}){
 const ref=useRef<HTMLAudioElement>(null),modeRef=useRef<Mode>(null),playGeneration=useRef(0);
 const [mode,setMode]=useState<Mode>(null),[open,setOpen]=useState(false),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[playError,setPlayError]=useState(false),[selected,setSelected]=useState(0),[time,setTime]=useState(0);
 function setPractice(next:Mode){modeRef.current=next;setMode(next)}
 function stop(){playGeneration.current++;setPractice(null);ref.current?.pause()}
 function checkMedia(){const a=ref.current;if(a){const matches=syncDurationMatches(a.duration,sync);setReady(matches);if(!matches&&modeRef.current)stop()}}
 function play(a:HTMLAudioElement){const generation=++playGeneration.current;setPlayError(false);void a.play().catch(()=>{if(playGeneration.current===generation){setPractice(null);setPlayError(true)}})}
 function start(kind:'once'|'repeat'|'shadow',index:number){const a=ref.current,s=sync.sentences[index];if(!a||!s||!ready||failed)return;setSelected(index);setPractice({kind,index});a.currentTime=s.speechStartSec;setTime(s.speechStartSec);play(a)}
 function finish(a:HTMLAudioElement,m:NonNullable<Mode>){
  if(m.kind==='repeat'){a.currentTime=sync.sentences[m.index].speechStartSec;setTime(a.currentTime);if(a.paused)play(a);return}
  if(m.kind==='shadow')setPractice({kind:'shadow-ready',index:m.index});else setPractice(null);
  a.pause();
 }
 function tick(){const a=ref.current;if(!a)return;setTime(a.currentTime);const m=modeRef.current;
  if(m&&m.kind!=='shadow-ready'&&!a.paused&&!a.seeking&&a.currentTime>=sentenceStop(sync.sentences[m.index],a.duration))finish(a,m)
 }
 function seeking(){const a=ref.current,m=modeRef.current;if(a&&m){const s=sync.sentences[m.index];if(m.kind==='shadow-ready'||a.currentTime<s.speechStartSec-.05||a.currentTime>sentenceStop(s,a.duration)+.05)setPractice(null)}tick()}
 useEffect(()=>{let frame=0;const animate=()=>{const a=ref.current;if(a&&!a.paused&&!a.seeking)tick();frame=requestAnimationFrame(animate)};frame=requestAnimationFrame(animate);const a=ref.current;const visibility=()=>{if(document.hidden&&modeRef.current)stop()};document.addEventListener('visibilitychange',visibility);return()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);playGeneration.current++;modeRef.current=null;a?.pause()}},[sync]);
 const current=ready&&!failed?activeModelSentence(sync,time):-1;
 return <>
 <audio ref={ref} src={audio.url} controls preload="metadata" style={{maxWidth:'100%'}} onLoadedMetadata={checkMedia} onDurationChange={checkMedia} onCanPlay={()=>{setFailed(false);checkMedia()}} onError={()=>{setFailed(true);setReady(false);stop()}} onTimeUpdate={tick} onSeeking={seeking} onEnded={()=>{const a=ref.current,m=modeRef.current;if(a&&m&&m.kind!=='shadow-ready')finish(a,m);else setPractice(null)}}/>
 {failed&&<p role="status">Model audio is unavailable. You can still read the dialogue.</p>}
 <details onToggle={e=>{const next=e.currentTarget.open;setOpen(next);if(!next)stop()}}>
 <summary>Practise with the recording</summary>
 {open&&<div aria-label="Synchronized model practice">
 <p className="muted">Follow the recording, replay a sentence or listen and repeat aloud. Word highlighting is approximate. This is optional practice, not a score.</p>
 {!ready&&!failed&&<p role="status">Sentence controls require matching audio duration. Play the full recording if unavailable.</p>}
 <label className="field">Sentence<select aria-label="Model sentence" style={{maxWidth:'100%'}} value={selected} onChange={e=>{stop();setSelected(Number(e.target.value))}}>{sync.sentences.map(s=><option key={s.index} value={s.index}>{s.index+1}. {s.speaker}: {s.text}</option>)}</select></label>
 <div className="learning-choices">
 <button type="button" className="secondary-button" disabled={!ready||failed} onClick={()=>{const a=ref.current;if(a){setPractice(null);a.currentTime=0;play(a)}}}>Play full model</button>
 <button type="button" className="secondary-button" disabled={!ready||failed} onClick={()=>start('once',selected)}>Play sentence</button>
 <button type="button" className="secondary-button" disabled={!ready||failed} aria-pressed={mode?.kind==='repeat'} onClick={()=>mode?.kind==='repeat'?stop():start('repeat',selected)}>Repeat sentence</button>
 <button type="button" className="secondary-button" disabled={!ready||failed} onClick={()=>start('shadow',selected)}>Shadow sentence</button>
 {mode&&<button type="button" className="secondary-button" onClick={stop}>Stop practice</button>}
 </div>
 {playError&&<p role="status">Playback was interrupted. Select a playback button to retry.</p>}
 {mode?.kind==='shadow-ready'&&<div role="status"><p>Now say the sentence aloud.</p>{mode.index+1<sync.sentences.length?<button type="button" className="secondary-button" onClick={()=>start('shadow',mode.index+1)}>Next shadow sentence</button>:<p>Last sentence. Repeat it if you like.</p>}</div>}
 <ol style={{paddingInlineStart:'1.4rem'}}>{sync.sentences.map(s=><li key={s.index} aria-current={current===s.index?'true':undefined} style={{marginBlock:'.45rem'}}><strong>{s.speaker}: </strong>{s.words.map((w,i)=><span key={i}>{current===s.index&&activeModelWord(s,time)===i?<mark data-model-active-word="true">{w.text}</mark>:w.text}{' '}</span>)}</li>)}</ol>
 </div>}
 </details>
 </>
}
