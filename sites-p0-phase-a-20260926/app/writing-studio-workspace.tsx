'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {WritingAIReview} from './writing-ai-review';
import {generateWritingStudioAdaptivePlan} from '../infrastructure/browser/firebase-ai-browser';
import type {AdaptivePlanResult} from '../domain/writing-studio-adaptive';
import {buildStudioDocument,readSubmittedStudioVersion,sameStudioReview,STUDIO_WORKSPACE_KEY,STUDIO_FEEDBACK_PREFIX,type StudioReviewSelection} from './writing-studio-document';

type StudioWindow=Window&{sleStudioOpenReview?:(candidate:StudioReviewSelection)=>void;sleStudioGenerateAdaptive?:(settings:unknown)=>Promise<AdaptivePlanResult>};
const CACHE_PREFIX='g-learning:english:ai-feedback:v1:'+STUDIO_FEEDBACK_PREFIX;

function savedVersion(n:number){
 try{return readSubmittedStudioVersion(localStorage.getItem(STUDIO_WORKSPACE_KEY),n)}catch{return null}
}

/** The source document is repository-owned and byte-pinned. The embedded
 * canvas is kept intact rather than reimplementing accepted pointer behavior.
 * It is not a security boundary against arbitrary scripts: no imported
 * or provider-supplied HTML is ever installed as srcDoc. */
export function WritingStudioWorkspace({showVi,onReturn}:{showVi:boolean;onReturn:()=>void}){
 const frame=useRef<HTMLIFrameElement>(null);
 const reviewPanel=useRef<HTMLElement>(null);
 const [epoch,setEpoch]=useState(0);
 const [selected,setSelected]=useState<StudioReviewSelection|null>(null);
 const [notice,setNotice]=useState('');
 const source=useMemo(buildStudioDocument,[]);
 function verifySaved(){
  return !!selected&&sameStudioReview(selected,savedVersion(selected.n));
 }
 function attach(){
  const win=frame.current?.contentWindow as StudioWindow|null;
  if(!win)return;
  win.sleStudioGenerateAdaptive=async settings=>{
   if(frame.current?.contentWindow!==win)return {status:'unavailable',reason:'Writing Studio was closed. Open it again to request a plan.'};
   const result=await generateWritingStudioAdaptivePlan(settings);
   return frame.current?.contentWindow===win?result:{status:'unavailable',reason:'Writing Studio was closed. No plan was applied.'};
  };
  win.sleStudioOpenReview=candidate=>{
   if(frame.current?.contentWindow!==win)return;
   const exact=savedVersion(candidate?.n);
   if(!sameStudioReview(candidate,exact)){
    setSelected(null);setNotice('The submitted version could not be read back. Export the project and save again before requesting feedback.');return;
   }
   setNotice('');setSelected(exact);
  };
 }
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
   localStorage.removeItem(STUDIO_WORKSPACE_KEY);
   setSelected(null);setNotice('Guided workspace cleared.');setEpoch(v=>v+1);
  }catch{setNotice('Could not clear all browser data. Use browser site-data settings if needed.');}
 }

 const eligible=!!selected&&selected.task.length<=2000&&selected.text.trim().length>=8&&selected.text.length<=7000&&verifySaved();
 return <section className="panel" aria-label="Guided Writing Studio">
  <div className="learning-choices">
   <button type="button" className="secondary-button" onClick={onReturn}>Return to direct writing</button>
   <button type="button" className="secondary-button" onClick={clearWorkspace}>Clear guided workspace</button>
  </div>
  <p className="muted">Guided Plan, Mind Map, Outline, Write and Notebook share one browser-local project. The original direct-writing draft is kept separately during this integration. Do not include personal information. Export a project to keep a backup.</p>
  <iframe key={epoch} ref={frame} title="Writing Studio planning and writing workspace" srcDoc={source}
   onLoad={attach} sandbox="allow-scripts allow-same-origin allow-modals allow-downloads" allow="clipboard-write"
   style={{display:'block',width:'100%',height:'min(86vh, 940px)',minHeight:'480px',border:'1px solid #c7d6e7',borderRadius:10}}/>
  {notice&&<p className="notice" role="status">{notice}</p>}
  {selected&&<section className="panel" ref={reviewPanel} aria-label="AI Tutor for submitted writing">
   <h2>AI Tutor · Submitted V{selected.n}</h2>
   <p className="muted">CEFR {selected.level} practice target · {new Date(selected.time).toLocaleString()} · Your submitted version is reviewed, not the current editable draft or notebook.</p>
   {!eligible&&<p className="notice">This version remains saved. AI feedback requires the exact saved version, a task of up to 2,000 characters and a response between 8 and 7,000 characters.</p>}
   <WritingAIReview key={selected.time+'-'+selected.n} reviewId={STUDIO_FEEDBACK_PREFIX+Date.parse(selected.time)+'-v'+selected.n}
    task={selected.task} fields={{draft:selected.text}} kind="draft" enabled={eligible} verifySaved={verifySaved}
    reviewMode="any-topic" reference={{kind:'cefr',level:selected.level}} responseLanguage={showVi?'vi':'en'}/>
   <div className="learning-choices"><button type="button" className="secondary-button" onClick={()=>{setSelected(null);frame.current?.scrollIntoView({block:'start'})}}>Return to writing</button></div>
  </section>}
 </section>;
}
