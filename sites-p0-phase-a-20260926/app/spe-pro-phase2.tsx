'use client';
import {useState} from 'react';
import type {SeedLesson} from '../domain/academic';
import {phase2Guide,type Phase2LessonFields,type Phase2Speaking,type ModelAudio} from '../domain/spe-pro-phase2';
import {TeachingBlocks} from './teaching-blocks';
import {BranchingDialogue} from './interactive-pilot-player';
import {ReviewedPronunciationModel} from './spe-pro-ux';
import {useBrowserSpeech} from './browser-speech';
import {modelSync} from '../domain/lexivoice-model-sync';
import {SyncedModelAudio} from './synced-model-audio';
export function Phase2Conversation({speaking,showVi,onOpen}:{speaking:Phase2Speaking;showVi:boolean;onOpen?:()=>void}){
 const [open,setOpen]=useState(false);
 return <section className="sle-overview-card" aria-label="Practise the conversation"><h4>Practise the conversation</h4><p>Read or listen to your partner, choose a reply, then try saying it aloud. This is optional practice, not a speaking test.</p>{open?<BranchingDialogue group={speaking.dialogue} showVi={showVi} spokenTurns/>:<button type="button" className="secondary-button" onClick={()=>{setOpen(true);onOpen?.()}}>Practise the conversation</button>}</section>;
}
export function Phase2Model({audio}:{audio:ModelAudio|null}){
 const [failed,setFailed]=useState(false);
 const sync=modelSync(audio);
 return <section className="sle-overview-card" aria-label="Speaking model audio"><h4>Listen to the model</h4>{audio&&sync?<SyncedModelAudio key={audio.url} audio={audio} sync={sync}/>:<>{audio&&<audio key={audio.url} src={audio.url} controls preload="none" onError={()=>setFailed(true)} onCanPlay={()=>setFailed(false)}/>} {(!audio||failed)&&<p role="status">Model audio is unavailable. You can still read the dialogue.</p>}</>}</section>;
}
export function Phase2Notes({lesson,audio,showVi,onConversationOpen}:{lesson:SeedLesson&Phase2LessonFields;audio:ModelAudio|null;showVi:boolean;onConversationOpen?:()=>void}){
 const modelStart=lesson.explanation.en.indexOf('**Worked model');
 return <section className="sle-overview" aria-label="Lesson notes"><div className="sle-overview-card"><h3>Learning goals</h3><ul>{lesson.objectives.map((o,i)=><li key={i}>{o}</li>)}</ul></div>
 <div className="sle-overview-card"><TeachingBlocks text={modelStart>=0?lesson.explanation.en.slice(0,modelStart):lesson.explanation.en}/></div>
 {lesson.phase2Speaking&&<><Phase2Model audio={lesson.phase2Speaking.modelAudio}/><div className="sle-overview-card"><TeachingBlocks text={modelStart>=0?lesson.explanation.en.slice(modelStart):''}/></div><Phase2Conversation speaking={lesson.phase2Speaking} showVi={showVi} onOpen={onConversationOpen}/></>}
 {lesson.phase2Pronunciation&&<ReviewedPronunciationModel audio={audio}/>}
 {showVi&&lesson.explanation.vi&&<div className="sle-overview-vi" lang="vi">{lesson.explanation.vi}</div>}
 </section>;
}
export function Phase2GuidedListen({lessonId,audio}:{lessonId:string;audio:ModelAudio|null}){
 const guide=phase2Guide(lessonId);
 const [open,setOpen]=useState(false),[index,setIndex]=useState(0),[choice,setChoice]=useState<string|null>(null),[checked,setChecked]=useState<string|null>(null);
 const {status,speak,stop}=useBrowserSpeech();
 const item=guide?.items[index],vowels=lessonId==='PRO-A2-01',options=vowels?['/iː/','/ɪ/']:['first','second'];
 const label=(key:string)=>vowels?key:key+' syllable';
 function move(next:number){stop();setChoice(null);setChecked(null);setIndex(next)}
 if(!guide)return null;
 if(guide.mode==='labelled-whole-track-fallback')return <section className="sle-overview-card" aria-label="Listen and notice (optional)"><h4>Listen and notice (optional)</h4>{audio?<><p>{guide.transfer}</p><p>This is whole-model rehearsal, not a listening quiz. No score or evidence is saved.</p></>:<p role="status">Model audio is unavailable. Skip this listening activity; review the written examples instead.</p>}</section>;
 const ready=status==='finished'&&choice!==null&&options.includes(choice)&&checked===null;
 return <section className="sle-overview-card" aria-label="Listen and choose (optional)"><h4>Listen and choose (optional)</h4><p>Play each word before choosing. Your browser voice may vary; replay or skip if needed. This is practice, not part of your score.</p>{!open?<button type="button" className="secondary-button" onClick={()=>setOpen(true)}>Start listening practice</button>:item?<><p className="muted">Word {index+1} of {guide.items.length}</p><button type="button" className="secondary-button" onClick={()=>speak(item.spoken)}>Listen to the word</button>{status==='playing'&&<p role="status">Playing…</p>}{status==='unavailable'&&<p role="status">Browser voice unavailable or interrupted. Try again or skip.</p>}
 <fieldset className="sle-oral-check"><legend>{vowels?'Which vowel do you hear?':'Which syllable is stronger?'}</legend>{options.map(key=><label key={key}><input type="radio" name={guide.id+'-'+item.id} value={key} disabled={status!=='finished'||checked!==null} checked={choice===key} onChange={()=>setChoice(key)}/>{label(key)}</label>)}</fieldset>
 {checked!==null?<><p role="status"><strong>{checked===item.key?'Correct.':'Not quite.'}</strong> {item.reveal}</p><button type="button" className="secondary-button" onClick={()=>move(index+1)}>Next word</button></>:<div className="learning-choices"><button type="button" className="secondary-button" disabled={!ready} onClick={()=>{if(ready)setChecked(choice)}}>Check answer</button><button type="button" className="secondary-button" onClick={()=>move(index+1)}>Skip this word</button></div>}</>:<><p role="status">Practice complete. {guide.transfer}</p><button type="button" className="secondary-button" onClick={()=>move(0)}>Practise again</button></>}</section>;
}
export function Phase2Rehearsal({lessonId,prompt,value,onChange,editable,audio,resultMessage}:{lessonId:string;prompt:string;value:string;onChange:(v:string)=>void;editable:boolean;audio:ModelAudio|null;resultMessage?:string}){
 return <div className="sle-oral-rehearsal">{lessonId.startsWith('PRO-')&&<ReviewedPronunciationModel audio={audio}/>}<TeachingBlocks text={prompt}/>{editable?<details className="sle-oral-note"><summary>Add a practice note (optional)</summary><label className="field">Practice note<textarea rows={3} value={value} onChange={e=>onChange(e.target.value)}/></label></details>:value.trim()?<details><summary>Saved practice note</summary><p>{value}</p></details>:null}<p className="muted">Optional rehearsal only. No automatic speaking, pronunciation or CEFR score is assigned.</p>{resultMessage&&<p role="status">{resultMessage}</p>}</div>;
}
