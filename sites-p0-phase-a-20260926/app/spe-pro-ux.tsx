'use client';
import {useState} from 'react';
import type {SeedLesson} from '../domain/academic';
import type {Phase1LessonFields,Phase1Speaking} from '../domain/spe-pro-phase1';
import {BranchingDialogue} from './interactive-pilot-player';
import {TeachingBlocks} from './teaching-blocks';
import {useBrowserSpeech,BrowserSpeechButton} from './browser-speech';
import source from '../content/spe-pro-pilot-ux-02.json';

type ModelAudio={url:string;duration:number};
function sections(text:string){
 const blocks:{title:string;body:string}[]=[];let current={title:'',body:''};
 for(const line of text.split('\n')){
  const match=line.match(/^\*\*(.+?)\*\*(?: \(optional[^)]*\))?$/);
  if(match){if(current.title||current.body.trim())blocks.push({...current,body:current.body.trim()});current={title:match[1],body:''}}
  else current.body+=line+'\n';
 }
 if(current.title||current.body.trim())blocks.push({...current,body:current.body.trim()});return blocks;
}
function tableRows(body:string){return body.split('\n').filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(1,-1).map(x=>x.trim())).filter(row=>!row.every(cell=>/^:?-+:?$/.test(cell)))}
function modelPlayerText(){return 'Model audio is unavailable. You can still review the written examples.'}
export function ReviewedPronunciationModel({audio}:{audio:ModelAudio|null}){
 const [failed,setFailed]=useState(false);
 return <div className="sle-oral-model" aria-label="Pronunciation model audio"><p><strong>Listen to the model</strong></p>{audio?<audio key={audio.url} controls preload="none" src={audio.url} onError={()=>setFailed(true)} onCanPlay={()=>setFailed(false)}/>:null}{(!audio||failed)&&<p role="status">{modelPlayerText()}</p>}</div>
}
function PhraseButtons({phrases,speak}:{phrases:string[];speak:(word:string)=>void}){
 return <div className="sle-oral-phrases">{phrases.map(word=><span key={word} className="sle-oral-word">{word}<BrowserSpeechButton label={'Browser voice: '+word} onSpeak={()=>speak(word)}/></span>)}</div>
}
export function SpeakingModel({audio}:{audio:ModelAudio|null}){
 const [failed,setFailed]=useState(false);
 return <div className="sle-oral-model" aria-label="Speaking model audio"><p><strong>Listen to the model</strong></p><p>Listen to how the visitor explains the problem and asks for help. Read along if useful.</p>{audio?<audio key={audio.url} controls preload="none" src={audio.url} onError={()=>setFailed(true)} onCanPlay={()=>setFailed(false)}/>:null}{(!audio||failed)&&<p role="status">Model audio is unavailable. You can still review the dialogue.</p>}</div>;
}
export function SpeakingConversation({speaking,showVi,onOpen}:{speaking:Phase1Speaking;showVi:boolean;onOpen?:()=>void}){
 const [open,setOpen]=useState(false);
 return <section className="sle-overview-card" aria-label="Practise the conversation"><h4>Practise the conversation</h4><p>You are the visitor. Read or listen to the staff member, choose a reply, then try saying your reply aloud. You can try another reply or start again. This is practice, not a test of your speaking.</p>{showVi&&<p lang="vi">Thử đối đáp, đọc câu trả lời thành tiếng nếu muốn, rồi tự nói bằng lời của mình. Phần luyện hội thoại không tính điểm nói.</p>}{open?<BranchingDialogue group={speaking.dialogue} showVi={showVi} spokenTurns/>:<button type="button" className="secondary-button" onClick={()=>{setOpen(true);onOpen?.()}}>Practise the conversation</button>}<p><strong>Now try it yourself</strong> — Use your own words in the Speaking challenge. You do not need to copy a model or type everything you say.</p></section>;
}
export function RevisedPilotNotes({lesson,audio,showVi=false,onConversationOpen}:{lesson:SeedLesson&Phase1LessonFields;audio:ModelAudio|null;showVi?:boolean;onConversationOpen?:()=>void}){
 const {message,speak}=useBrowserSpeech();
 return <div className="sle-oral-notes">
 {sections(lesson.explanation.en).map(({title,body})=>{
  if(title==='Useful language'){
   const rows=tableRows(body);
   return <section className="sle-overview-card" key={title}><h4>{title}</h4><dl className="sle-oral-language">{rows.slice(1).map(([action,phrases])=><div key={action}><dt>{action}</dt><dd>{phrases.split(' / ').map(phrase=><span key={phrase}>{phrase}</span>)}</dd></div>)}</dl><TeachingBlocks text={body.split('\n').filter(l=>!l.startsWith('|')).join('\n').trim()}/></section>
  }
  if(title.startsWith('Worked model')){
   return <section className="sle-overview-card" key={title}><h4>{title}</h4>{lesson.phase1Speaking&&<SpeakingModel audio={lesson.phase1Speaking.modelAudio}/>} {tableRows(body).slice(1).map(([speaker,dialogue,note],i)=><div key={i} className={'sle-dialogue-turn '+(speaker==='Visitor'?'sle-dialogue-visitor':'sle-dialogue-staff')}><p><strong>{speaker}</strong>{note!=='—'&&<small>{note}</small>}</p><p>{dialogue}</p></div>)}</section>
  }
  if(title==='Listen and notice'){
   return <section className="sle-overview-card" key={title}><h4>{title}</h4><TeachingBlocks text={body.split('\n').filter(l=>!l.startsWith('|')).join('\n').trim()}/><p>Listen to the model. Notice which past-tense verbs have an extra syllable. Then read the rule below.</p><ReviewedPronunciationModel audio={audio}/><p className="muted">Browser voice · extra examples</p><div className="gdp-table-scroll" role="region" aria-label="Ending patterns" tabIndex={0}><table><thead><tr><th>Ending</th><th>Rule</th><th>Teaching examples</th></tr></thead><tbody>{tableRows(body).slice(1).map(([ending,rule,examples])=><tr key={ending}><th scope="row">{ending}</th><td>{rule}</td><td><PhraseButtons phrases={examples.split(', ')} speak={speak}/></td></tr>)}</tbody></table></div></section>
  }
  if(title==='Notice voicing')return <details className="sle-overview-card" key={title}><summary>Notice voicing (optional)</summary><TeachingBlocks text={body}/></details>;
  if(title==='Listen, then practise')return <section key={title} className="sle-overview-card"><h4>{title}</h4><p>Replay the model above if you need to. Use the extra examples to practise saying the phrases aloud.</p><p className="muted">Browser voice</p><PhraseButtons phrases={body.split('\n').filter(l=>l.startsWith('- ')).map(l=>l.slice(2))} speak={speak}/></section>;
  return <section className="sle-overview-card" key={title}><h4>{title}</h4><TeachingBlocks text={body}/></section>
 })}
 {lesson.phase1Speaking&&<SpeakingConversation speaking={lesson.phase1Speaking} showVi={showVi} onOpen={onConversationOpen}/>}
 {message&&<p role="status">Browser voice is unavailable on this device. Use the model above, or read the example.</p>}
 </div>
}
const proSelfCheck=source.proSelfCheck;
const planLabels=['Problem','Useful detail','Request'];
function parsePlan(value:string){if(!value)return ['','',''];const lines=value.split('\n');if(lines.length!==3||!lines.every((line,i)=>line.startsWith(planLabels[i]+': ')))return null;return lines.map((l,i)=>l.slice(planLabels[i].length+2))}
function OptionalNote({speaking,value,onChange,editable}:{speaking:boolean;value:string;onChange:(v:string)=>void;editable:boolean}){
 const plan=speaking?parsePlan(value):null;
 if(!editable)return value.trim()?<details><summary>{speaking?'Saved planning note':'Saved practice note'}</summary><p className="sle-oral-saved-note">{value}</p></details>:null;
 return <details className="sle-oral-note"><summary>{speaking?'Add a planning note (optional)':'Add a practice note (optional)'}</summary>{speaking&&plan?<div className="sle-oral-plan">{planLabels.map((label,i)=><label className="field" key={label}>{label}<input value={plan[i]} onChange={e=>{const next=plan.map((x,j)=>i===j?e.target.value:x);onChange(next.some(x=>x.trim())?next.map((x,j)=>planLabels[j]+': '+x).join('\n'):'')}}/></label>)}</div>:<label className="field">{speaking?'Planning note':'Practice note'}<textarea rows={3} value={value} onChange={e=>onChange(e.target.value)}/></label>}</details>
}
import {SpeakingConversationPilot,type SpeakingPilotAdapters} from './speaking-conversation-pilot';
export function RevisedRehearsal({lessonId,prompt,value,onChange,editable,audio,resultMessage,pilot}:{lessonId:string;prompt:string;value:string;onChange:(v:string)=>void;editable:boolean;audio:ModelAudio|null;resultMessage?:string;pilot?:SpeakingPilotAdapters}){
 const speaking=lessonId==='SPE-A2-02',parts=sections(prompt);
 const {message,speak}=useBrowserSpeech();const [selected,setSelected]=useState<string[]>([]),[revealed,setRevealed]=useState(false),[pilotOpen,setPilotOpen]=useState(false);
 const check=parts.find(x=>x.title.startsWith('Check yourself')||x.title.startsWith('Self-check'));
 // The source includes a trailing boundary sentence; render once below.
 const boundary=speaking?'Speaking practice is not automatically graded.':'Pronunciation practice is not automatically graded.';
 const strip=(s:string)=>s.replace(boundary,'').trim();
 return <div className="sle-oral-rehearsal">
 {parts.filter(x=>x!==check).map(x=>{const body=strip(x.body),idx=speaking?body.indexOf('**Speak:**'):-1;return <div key={x.title}>{idx>=0?<><TeachingBlocks text={body.slice(0,idx).trim()}/><OptionalNote speaking value={value} onChange={onChange} editable={editable}/><TeachingBlocks text={body.slice(idx)}/></>:<TeachingBlocks text={body}/>}</div>})}
 {speaking&&editable&&pilot&&<section aria-label="Optional AI conversation" className="sle-speaking-pilot-entry"><button type="button" className="secondary-button" aria-expanded={pilotOpen} onClick={()=>setPilotOpen(v=>!v)}>{pilotOpen?'Return to solo practice':'Practise with AI (optional)'}</button>{pilotOpen&&<SpeakingConversationPilot {...pilot}/>}</section>}
 {!speaking&&<><ReviewedPronunciationModel audio={audio}/><p className="muted">Browser voice · extra examples</p><PhraseButtons phrases={proSelfCheck.options} speak={speak}/>{message&&<p role="status">{message}</p>}</>}
 {check&&(speaking?<details className="sle-speaking-self-check"><summary>Check yourself (optional)</summary><fieldset className="sle-oral-check" aria-label="Check yourself (optional)">{check.body.split('\n').filter(l=>l.startsWith('- ')).map(l=><label key={l}><input type="checkbox"/>{l.slice(2)}</label>)}</fieldset></details>:<fieldset className="sle-oral-check"><legend>Self-check (optional)</legend><p>Which two phrases have an extra syllable in the past-tense verb?</p>{proSelfCheck.options.map(phrase=><label key={phrase}><input type="checkbox" checked={selected.includes(phrase)} onChange={e=>{setRevealed(false);setSelected(old=>e.target.checked?[...old,phrase]:old.filter(x=>x!==phrase))}}/>{phrase}</label>)}<div className="learning-choices"><button type="button" className="secondary-button" disabled={!selected.length||revealed} onClick={()=>setRevealed(true)}>Check practice</button>{revealed&&<button type="button" className="secondary-button" onClick={()=>{setSelected([]);setRevealed(false)}}>Try again</button>}</div>{revealed&&<p role="status">{proSelfCheck.feedback}</p>}</fieldset>)}
 {!speaking&&<OptionalNote speaking={false} value={value} onChange={onChange} editable={editable}/>}
 <p className="muted">{boundary}</p>{resultMessage&&<p role="status">{resultMessage}</p>}
 </div>
}
