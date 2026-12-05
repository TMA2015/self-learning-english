import {curriculumWritingContract} from '../ai/writing-formative-curriculum-sources.mjs';
import {c2WritingSourceContract} from '../ai/writing-formative-c2-sources.mjs';
export function curriculumStudioTask(id:string,prompt:string,level:string){
 const task=curriculumWritingContract(id)??c2WritingSourceContract(id);
 if(!task||task.prompt!==prompt||(task.level??'C2')!==level)return null;
 return {task:prompt,level,requirements:task.requirements.flatMap((x:string)=>x.match(/[\s\S]{1,480}(?:\s|$)|[\s\S]{1,480}/g)?.map(y=>y.trim()).filter(Boolean)??[]).slice(0,40)};
}
