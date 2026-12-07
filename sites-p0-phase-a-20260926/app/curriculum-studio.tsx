'use client';
import {useMemo,useRef,useState} from 'react';
import {buildCurriculumStudioDocument} from './writing-studio-document';
import type {CurriculumStudioPlan} from '../domain/curriculum-studio-plan';
type Binding={task:string;level:string;requirements:string[];draft:string};
type Frame=Window&{sleCurriculumInit?:(b:Binding,raw:string|null)=>boolean;sleCurriculumChange?:(raw:string)=>void;sleCurriculumReturn?:()=>void;sleCurriculumFlush?:()=>boolean};
export function CurriculumStudio({binding,activityId,plan,onChange,onReturn}:{binding:Binding;activityId:string;plan:CurriculumStudioPlan|undefined;onChange:(draft:string,plan:CurriculumStudioPlan)=>void;onReturn:()=>void}){
 const frame=useRef<HTMLIFrameElement>(null),[error,setError]=useState('');
 const source=useMemo(buildCurriculumStudioDocument,[]);
 const initial=useRef({binding,plan});
 const callbacks=useRef({onChange,onReturn});callbacks.current={onChange,onReturn};
 function attach(){
  const w=frame.current?.contentWindow as Frame|null;if(!w)return;
  w.sleCurriculumChange=raw=>{
   if(frame.current?.contentWindow!==w)return;
   try{
    const p=JSON.parse(raw),b=initial.current.binding;
    if(p.task!==b.task||p.template!==b.level.toLowerCase()+'-free'||p.format!=='SLE_WRITING_STUDIO_V1'||!Array.isArray(p.versions)||p.versions.length||typeof p.draft!=='string'||p.draft.length>12000)throw Error('Draft exceeds 12,000 characters or workspace identity changed.');
    const draft=p.draft;p.draft='';const project=JSON.stringify(p);
    if(project.length>160000)throw Error('Planning notes are too large. Shorten them before saving.');
    callbacks.current.onChange(draft,{activityId,project});setError('');
   }catch(e){setError(String((e as Error).message));throw e}
  };
  w.sleCurriculumReturn=()=>{if(frame.current?.contentWindow===w)callbacks.current.onReturn()};
  if(!w.sleCurriculumInit?.(initial.current.binding,initial.current.plan?.project??null))setError('Could not open the saved plan. Your lesson draft remains unchanged.');
 }
 return <section aria-label="Curriculum Writing Studio">
  <p>Plan, map, organise and write. The assigned task is fixed. Your draft and planning notes belong to this lesson attempt. Return to the lesson to submit and request feedback.</p>
  <button type="button" className="secondary-button" onClick={()=>{const w=frame.current?.contentWindow as Frame|null;if(w?.sleCurriculumFlush?.())onReturn();else if(window.confirm('Return to the lesson without the unsaved Studio changes? Previously saved work remains.'))onReturn()}}>Return to lesson draft</button>
  {error&&<p role="alert">{error}</p>}
  <iframe ref={frame} title="Curriculum Writing Studio" srcDoc={source} onLoad={attach} sandbox="allow-scripts allow-same-origin allow-modals" style={{width:'100%',height:'min(82vh,900px)',minHeight:480,border:'1px solid #c7d6e7'}}/>
 </section>
}
