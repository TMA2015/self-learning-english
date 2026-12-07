'use client';
import {useEffect,useRef,useState} from 'react';
import {WritingAIReview} from './writing-ai-review';
import {makeStudioReviewRecord,readStudioReviewHistory,compareStudioReviews,type StudioReviewRecord} from './writing-studio-history';
import type {OnDemandWritingFeedback} from '../infrastructure/browser/client-services';
import {generateWritingStudioAdaptivePlan} from '../infrastructure/browser/firebase-ai-browser';
import type {AdaptivePlanResult} from '../domain/writing-studio-adaptive';
import {readSubmittedStudioVersion,sameStudioReview,STUDIO_WORKSPACE_KEY,STUDIO_FEEDBACK_PREFIX,type StudioReviewSelection} from './writing-studio-document';

import {mountStudioEngine,type StudioEngine} from './writing-studio-native';
type StudioWindow={showVi:()=>boolean;sleStudioOpenReview?:(candidate:StudioReviewSelection)=>void;sleStudioGenerateAdaptive?:(settings:unknown)=>Promise<AdaptivePlanResult>;sleStudioStoreReview?:(record:StudioReviewRecord)=>boolean;sleStudioReviewInfo?:(n:number)=>string|null;sleStudioCompareInfo?:(a:number,b:number)=>string|null;sleStudioRefreshHistory?:()=>void};
const CACHE_PREFIX='g-learning:english:ai-feedback:v1:'+STUDIO_FEEDBACK_PREFIX;

function workspaceRaw(){try{return localStorage.getItem(STUDIO_WORKSPACE_KEY)}catch{return null}}
function savedVersion(n:number){return readSubmittedStudioVersion(workspaceRaw(),n)}
function savedReviews(n:number){return readStudioReviewHistory(workspaceRaw(),n)}

export function WritingStudioWorkspace({showVi,mode='guided'}:{showVi:boolean;mode?:'guided'|'map'}){
 const host=useRef<HTMLDivElement>(null);
 const engine=useRef<StudioEngine|null>(null);
 const bridge=useRef<StudioWindow|null>(null);
 const currentMode=useRef(mode);currentMode.current=mode;
 const language=useRef(showVi);language.current=showVi;
 const reviewPanel=useRef<HTMLElement>(null);
 const [epoch,setEpoch]=useState(0);
 const [selected,setSelected]=useState<StudioReviewSelection|null>(null);
 const [notice,setNotice]=useState('');
 const [,setHistoryRevision]=useState(0);

 function verifySaved(){
  return !!selected&&sameStudioReview(selected,savedVersion(selected.n));
 }
 useEffect(()=>{
  if(!host.current)return;
  const win:StudioWindow={showVi:()=>language.current};bridge.current=win;
  win.sleStudioGenerateAdaptive=async settings=>{
   if(bridge.current!==win)return {status:'unavailable',reason:'Writing Studio was closed. Open it again to request a plan.'};
   const result=await generateWritingStudioAdaptivePlan(settings);
   return bridge.current===win?result:{status:'unavailable',reason:'Writing Studio was closed. No plan was applied.'};
  };
  win.sleStudioReviewInfo=n=>{
   const records=savedReviews(n),latest=records.at(-1);
   return latest?'Saved AI feedback · '+latest.feedback.totalScore+'/30 · '+records.length+' review(s)':null;
  };
  win.sleStudioCompareInfo=(a,b)=>{
   const raw=workspaceRaw();
   const comparison=compareStudioReviews(readStudioReviewHistory(raw,a).at(-1),readStudioReviewHistory(raw,b).at(-1));
   return comparison?'Formative scores: '+comparison.before+'/30 → '+comparison.after+'/30. '+(comparison.differentModel||comparison.differentLanguage?'Model or feedback language differs; compare cautiously. ':'')+'Scores are not proficiency estimates.':null;
  };
  win.sleStudioOpenReview=candidate=>{
   if(bridge.current!==win)return;
   const exact=savedVersion(candidate?.n);
   if(!sameStudioReview(candidate,exact)){
    setSelected(null);setNotice('The submitted version could not be read back. Export the project and save again before requesting feedback.');return;
   }
   setNotice('');setSelected(exact);
  };
  try{engine.current=mountStudioEngine(host.current,win,STUDIO_WORKSPACE_KEY,currentMode.current);win.sleStudioRefreshHistory?.();}catch(error){console.error('Writing Studio initialization failed',error);setNotice('Could not open the writing workspace. Your saved project remains on this browser.');}
  return()=>{bridge.current=null;engine.current?.dispose();engine.current=null;};
 },[epoch]);
 useEffect(()=>{engine.current?.setMode(mode);setSelected(null);},[mode]);
 useEffect(()=>{engine.current?.setLanguage()},[showVi]);
 useEffect(()=>{
  const check=(event:StorageEvent)=>{
   if((event.key===STUDIO_WORKSPACE_KEY||event.key===null)&&selected&&!sameStudioReview(selected,savedVersion(selected.n))){
    setSelected(null);setNotice('The saved project changed. Select a saved version again.');
   }
  };
  window.addEventListener('storage',check);
  return()=>window.removeEventListener('storage',check);
 },[selected]);
 useEffect(()=>{if(selected)reviewPanel.current?.scrollIntoView({block:'start'});},[selected]);

 function clearWorkspace(){
  if(!window.confirm('Delete this guided workspace and its cached AI feedback from this browser? This does not delete the original Any Topic draft or other course records.'))return;
  try{
   const keys:string[]=[];
   for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k?.startsWith(CACHE_PREFIX))keys.push(k);
   }
   for(const k of keys)localStorage.removeItem(k);
   engine.current?.dispose();engine.current=null;
   localStorage.removeItem(STUDIO_WORKSPACE_KEY);
   setSelected(null);setNotice('Writing project cleared.');setEpoch(v=>v+1);
  }catch{setNotice('Could not clear all browser data. Use browser site-data settings if needed.');}
 }

 function persistFeedback(feedback:OnDemandWritingFeedback){
  if(!selected||!verifySaved())return false;
  const record=makeStudioReviewRecord(selected,feedback,showVi?'vi':'en');
  const win=bridge.current;
  if(!record||!win?.sleStudioStoreReview?.(record))return false;
  if(!savedReviews(selected.n).some(r=>JSON.stringify(r)===JSON.stringify(record)))return false;
  setHistoryRevision(n=>n+1);
  return true;
 }
 const records=selected?savedReviews(selected.n):[];
 const latest=records.at(-1);
 const comparison=selected&&selected.n>1?compareStudioReviews(savedReviews(selected.n-1).at(-1),latest):null;
 const eligible=!!selected&&selected.task.length<=2000&&selected.text.trim().length>=8&&selected.text.length<=7000&&verifySaved();
 return <section aria-label={mode==='map'?'Independent Mind Map':'Guided Writing Studio'}>
  <div className="learning-choices">
   <button type="button" className="secondary-button" onClick={clearWorkspace}>Clear writing project</button>
  </div>
  <p className="muted">Guided Writing and Mind Map share one project saved on this browser. Any Topic drafts are separate. Export a project for backup.</p>
  <div ref={host} data-writing-studio-native aria-label="Writing workspace"/>
  {notice&&<p className="notice" role="status">{notice}</p>}
  {selected&&<section className="panel" ref={reviewPanel} aria-label="AI Tutor for submitted writing">
   <h2>AI Tutor · Submitted V{selected.n}</h2>
   <p className="muted">CEFR {selected.level} practice target · {new Date(selected.time).toLocaleString()} · Your submitted version is reviewed, not the current editable draft or notebook.</p>
   {!eligible&&<p className="notice">This version remains saved. AI feedback requires the exact saved version, a task of up to 2,000 characters and a response between 8 and 7,000 characters.</p>}
   {latest&&<p className="muted">Saved local feedback · {latest.feedback.model} · {new Date(latest.feedback.reviewedAt).toLocaleString()} · {latest.feedback.rubricVersion} · {latest.responseLanguage.toUpperCase()}. Local/imported records are not signed provider receipts.</p>}
   <WritingAIReview key={selected.time+'-'+selected.n} reviewId={STUDIO_FEEDBACK_PREFIX+Date.parse(selected.time)+'-v'+selected.n}
    task={selected.task} fields={{draft:selected.text}} kind="draft" enabled={eligible} verifySaved={verifySaved} managedHistory={{load:()=>savedReviews(selected.n).at(-1)?.feedback??null,save:persistFeedback}}
    reviewMode="any-topic" reference={{kind:'cefr',level:selected.level}} responseLanguage={showVi?'vi':'en'}/>
   {comparison&&<section aria-label="Formative revision comparison"><h3>V{selected.n-1} → V{selected.n}: {comparison.before}/30 → {comparison.after}/30 ({comparison.delta>0?'+':''}{comparison.delta})</h3><p className="muted">Same task, target and rubric. Score changes are formative observations, not proof of increased proficiency.{comparison.differentModel||comparison.differentLanguage?' Model or feedback language differs; interpret cautiously.':''}</p><table><thead><tr><th>Criterion</th><th>Earlier /5</th><th>Later /5</th></tr></thead><tbody>{comparison.rows.map(row=><tr key={row.name}><th scope="row">{row.name}</th><td>{row.before}</td><td>{row.after}</td></tr>)}</tbody></table></section>}
   <div className="learning-choices"><button type="button" className="secondary-button" onClick={()=>{setSelected(null);host.current?.scrollIntoView({block:'start'})}}>Return to writing</button></div>
  </section>}
 </section>;
}
