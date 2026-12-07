'use client';
import {useState} from 'react';
import {AnyTopicWritingReview} from './any-topic-writing-review';
import {WritingStudioWorkspace} from './writing-studio-workspace';
type Mode='home'|'assessment'|'guided'|'map';
const choices=[{id:'assessment',label:'AI Writing Assessment',description:'Write on any topic, save your draft and request optional personal feedback.'},{id:'guided',label:'Guided Writing',description:'Plan, outline, write and review your response step by step.'},{id:'map',label:'Mind Map',description:'Create and organise ideas independently; reuse them in Guided Writing.'}] as const;
export function WritingStudio({showVi=false}:{showVi?:boolean}){
 const [mode,setMode]=useState<Mode>('home');
 return <section aria-label="Writing Studio"><div className="page-heading"><div><h1>Writing Studio</h1><p>Develop ideas, write and improve your own work.</p></div></div>
 {mode==='home'?<div className="learning-choices" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, 230px),1fr))',gap:12}}>{choices.map(choice=><article className="panel" key={choice.id}><h2>{choice.label}</h2><p>{choice.description}</p><button type="button" className="primary-button" onClick={()=>setMode(choice.id)}>Open {choice.label}</button></article>)}</div>:<><nav className="learning-choices" aria-label="Writing Studio tools"><button type="button" className="secondary-button" onClick={()=>setMode('home')}>Writing Studio home</button>{choices.map(choice=><button key={choice.id} type="button" aria-current={mode===choice.id?'page':undefined} className={mode===choice.id?'primary-button':'secondary-button'} onClick={()=>setMode(choice.id)}>{choice.label}</button>)}</nav>{mode==='assessment'?<AnyTopicWritingReview showVi={showVi}/>:<WritingStudioWorkspace showVi={showVi} mode={mode}/>}</>}
 </section>;
}
