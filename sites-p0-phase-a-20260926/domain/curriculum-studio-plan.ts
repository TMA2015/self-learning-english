import {curriculumWritingContract} from '../ai/writing-formative-curriculum-sources.mjs';
import {c2WritingSourceContract} from '../ai/writing-formative-c2-sources.mjs';
export type CurriculumStudioPlan={activityId:string;project:string};
export function curriculumStudioTask(id:string,prompt:string,level:string){
 const task=curriculumWritingContract(id)??c2WritingSourceContract(id);
 if(!task||task.prompt!==prompt||(task.level??'C2')!==level)return null;
 return {task:prompt,level,requirements:task.requirements.flatMap((x:string)=>x.match(/.{1,480}(?:\s|$)|.{1,480}/gs)?.map(y=>y.trim()).filter(Boolean)??[]).slice(0,40)};
}
export function validateCurriculumStudioPlan(value:unknown,lesson:{module:string;cefr_target:string;activities:{id:string;type:string;prompt:string}[]}):CurriculumStudioPlan|null{
 if(!value||typeof value!=='object'||Array.isArray(value)||lesson.module!=='writing')return null;
 const v=value as CurriculumStudioPlan;
 if(typeof v.activityId!=='string'||typeof v.project!=='string'||v.project.length>160000)return null;
 const q=lesson.activities.find(x=>x.id===v.activityId&&x.type==='extended_response');
 if(!q||!curriculumStudioTask(q.id,q.prompt,lesson.cefr_target))return null;
 try{
  const p=JSON.parse(v.project);
  if(p.format!=='SLE_WRITING_STUDIO_V1'||p.task!==q.prompt||p.template!==lesson.cefr_target.toLowerCase()+'-free'||p.draft!==''||!Array.isArray(p.versions)||p.versions.length!==0||!Array.isArray(p.groups)||!p.groups.length||p.groups.length>500)return null;
  return {activityId:v.activityId,project:v.project};
 }catch{return null}
}
