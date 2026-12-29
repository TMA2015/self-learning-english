'use client';
import {useEffect,useRef,useState} from 'react';
import {TeachingBlocks} from './teaching-blocks';
import {SyncedModelAudio} from './synced-model-audio';
import {fetchVerifiedWholeTrackBytes} from '../domain/listening-turn-replay';
import type {PronunciationFormativeLesson} from '../domain/pronunciation-formative-r1';
import './pronunciation-formative-r1.css';

const steps=['Learn & Listen','Hear the Difference','Say It Clearly'] as const;
function BlindPractice({lesson}:{lesson:PronunciationFormativeLesson}){
 const [index,setIndex]=useState(0),[choice,setChoice]=useState(''),[checked,setChecked]=useState(false),[heard,setHeard]=useState(false),[skipped,setSkipped]=useState(false);
 const [status,setStatus]=useState<'idle'|'loading'|'playing'|'failed'>('idle');
 const context=useRef<AudioContext|null>(null),buffer=useRef<AudioBuffer|null>(null),node=useRef<AudioBufferSourceNode|null>(null),pending=useRef<AbortController|null>(null),generation=useRef(0);
 function cancel(){
  generation.current++;pending.current?.abort();pending.current=null;
  if(node.current){node.current.onended=null;try{node.current.stop()}catch{}node.current.disconnect();node.current=null}
 }
 useEffect(()=>{
  const visibility=()=>{if(document.hidden){cancel();setStatus('idle')}};
  document.addEventListener('visibilitychange',visibility);
  return()=>{document.removeEventListener('visibilitychange',visibility);cancel();void context.current?.close().catch(()=>{});context.current=null;buffer.current=null};
 },[]);
 async function play(){
  if(status==='loading'||status==='playing'){cancel();setStatus('idle');return}
  cancel();const token=generation.current,controller=new AbortController();pending.current=controller;setStatus('loading');
  try{
   // Resume within the learner's explicit click. There is no native seek/whole-track player in blind mode.
   const c=context.current??new AudioContext();context.current=c;
   await c.resume();if(generation.current!==token)return;
   let decoded=buffer.current;
   if(!decoded){const bytes=await fetchVerifiedWholeTrackBytes(lesson.blind.url,lesson.blind,controller.signal,'pronunciation-audio');decoded=await c.decodeAudioData(bytes);if(generation.current!==token)return;
    if(Math.abs(decoded.duration-lesson.blind.duration)>.15)throw Error('Duration mismatch');
    buffer.current=decoded;
   }
   const [startMs,endMs]=lesson.blind.rangesMs[index],start=startMs/1000,end=Math.min(endMs/1000,decoded.duration);
   if(start<0||end-start<.3||generation.current!==token||c.state!=='running')throw Error('Cue unavailable');
   const source=c.createBufferSource();source.buffer=decoded;source.connect(c.destination);node.current=source;
   source.onended=()=>{if(generation.current!==token||node.current!==source)return;source.disconnect();node.current=null;setStatus('idle');setHeard(true)};
   // Web Audio schedules the exact duration, rather than waiting for a UI timeupdate that might leak the next cue.
   source.start(0,start,end-start);setStatus('playing');
  }catch{if(generation.current===token){cancel();setStatus('failed')}}
  finally{if(pending.current===controller)pending.current=null}
 }
 const item=lesson.items[index];
 function reset(next=index){cancel();setIndex(next);setChoice('');setChecked(false);setHeard(false);setSkipped(false);setStatus('idle')}
 if(!item)return <section className="panel pro-r1-panel"><h2>Hear the Difference</h2><p>Practice complete. No score or learner record has been saved.</p><button className="secondary-button" type="button" onClick={()=>reset(0)}>Try the items again</button></section>;
 return <section className="panel pro-r1-panel" aria-label="Hear the Difference">
  <h2>Hear the Difference</h2><TeachingBlocks text={lesson.hearDirection}/>
  <div className="pro-r1-item-head"><strong>Item {index+1} of {lesson.items.length}</strong></div>
  <progress aria-label="Item position" max={lesson.items.length} value={index+1}/>
  <div className="pro-r1-audio-controls">
   <button className="primary-button" type="button" aria-label={status==='playing'||status==='loading'?'Stop item audio':heard?'Replay this item':'Play this item'} onClick={()=>void play()} disabled={skipped}>{status==='loading'?'Stop loading':status==='playing'?'Stop':heard?'Replay item':'Play item'}</button>
   <span className="muted" role="status">{status==='failed'?'Audio unavailable. Retry or skip.':status==='loading'?'Preparing audio…':status==='playing'?'Playing…':heard?'Ready to check when you have chosen.':''}</span>
  </div>
  <fieldset className="pro-r1-choices" disabled={checked||skipped}><legend>Choose what you hear</legend>{item.options.map((text,i)=>{const key=i===0?'A':'B';return <label className={'foundation-option'+(choice===key?' pro-r1-selected':'')} key={key}><input type="radio" name={'pronunciation-'+item.id} checked={choice===key} onChange={()=>setChoice(key)}/><span><strong>{key}.</strong> {text}</span></label>})}</fieldset>
  <div className="learning-choices">
   {!checked&&!skipped&&<><button className="primary-button" type="button" disabled={!heard||!choice||status==='playing'||status==='loading'||status==='failed'} onClick={()=>setChecked(true)}>Check</button><button className="secondary-button" type="button" onClick={()=>{cancel();setStatus('idle');setSkipped(true)}}>Skip item</button></>}
   {(checked||skipped)&&<><button type="button" className="secondary-button" onClick={()=>reset()}>Try again</button><button type="button" className="primary-button" onClick={()=>reset(index+1)}>{index+1===lesson.items.length?'Finish items':'Next item'}</button></>}
  </div>
  {checked&&<div className={'pro-r1-feedback '+(choice===item.key?'is-correct':'is-incorrect')} role="status"><strong>{choice===item.key?'Correct':'Try again'}</strong><p>{item.feedback}</p></div>}
  {skipped&&<p role="status">Item skipped. No listening result recorded.</p>}
 </section>
}
export function PronunciationFormativeR1({lesson,showVi,backLabel,onBack}:{lesson:PronunciationFormativeLesson;showVi:boolean;backLabel:string;onBack:()=>void}){
 const [step,setStep]=useState(0);const heading=useRef<HTMLDivElement>(null);
 function move(next:number){setStep(next);heading.current?.scrollIntoView({block:'start'});}
 return <div ref={heading} className="pro-r1" data-pronunciation-formative={lesson.id}>
  <div className="foundation-player-nav"><button className="secondary-button" type="button" onClick={onBack}>← {backLabel}</button></div>
  <header className="sle-lesson-header"><p className="sle-lesson-kicker">Pronunciation</p><h2>{lesson.title}</h2><div className="sle-lesson-meta"><span className="sle-lesson-level">{lesson.level}</span><span>{lesson.minutes} min · Unscored practice</span></div></header>
  <div className="pro-r1-step-anchor"><nav aria-label="Lesson steps" className="pro-r1-steps">{steps.map((label,i)=><button key={label} type="button" aria-current={step===i?'step':undefined} className={step===i?'primary-button':'secondary-button'} onClick={()=>move(i)}><span>{i+1}.</span> {label}</button>)}</nav></div>
  {step===0&&<div className="pro-r1-learn"><section className="panel pro-r1-panel"><h2>Learn &amp; Listen</h2><TeachingBlocks text={lesson.learn}/>{showVi&&<div className="pro-r1-vi" lang="vi"><strong>Vietnamese help</strong><p>{lesson.vi}</p></div>}</section><section className="panel pro-r1-panel"><h2>Listen to the model</h2>{lesson.modelDirection&&<TeachingBlocks text={lesson.modelDirection}/>}<SyncedModelAudio audio={lesson.model} replay={lesson.model} compactExamples exampleFocus={lesson.model.focus}/></section></div>}
  {step===1&&<BlindPractice lesson={lesson}/>}
  {step===2&&<section className="panel pro-r1-panel"><h2>Say It Clearly</h2><TeachingBlocks text={lesson.sayBefore}/><fieldset className="pro-r1-self-check"><legend>Optional self-check</legend>{lesson.selfCheck.map(q=><label key={q}><input type="checkbox"/><span>{q}</span></label>)}</fieldset>{lesson.sayAfter&&<p className="muted">{lesson.sayAfter}</p>}</section>}
  <div className="pro-r1-bottom learning-choices">{step>0&&<button className="secondary-button" type="button" onClick={()=>move(step-1)}>← {steps[step-1]}</button>}{step<2?<button type="button" className="primary-button" onClick={()=>move(step+1)}>{steps[step+1]} →</button>:<button className="primary-button" type="button" onClick={onBack}>Back to {backLabel==='Back to Unit'?'Unit':'Pronunciation'}</button>}</div>
 </div>
}
