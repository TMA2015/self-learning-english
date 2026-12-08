import type {AcademicPackage} from './academic';
import type {InteractiveManifest,IndependentInteraction} from './interactive-pilot-runtime';
function fail(message:string):never{throw new Error('Interactive pilot: '+message)}
function ensure(ok:unknown,message:string):asserts ok{if(!ok)fail(message)}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const ids=(tokens:{id:string}[])=>tokens.map(t=>t.id);
const textFor=(tokens:{id:string;text:string}[],id:string)=>tokens.find(t=>t.id===id)!.text;
const hexDigest=(v:string)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export function resolveInteractiveGroups(manifest:InteractiveManifest,approvedDigest:string,pkg:AcademicPackage,attempt:{version:string;packageId:string;lessonId:string}){
 if(attempt.version!==manifest.version)return null;
 ensure(manifest.format===2&&Array.isArray(manifest.groups)&&manifest.groups.every(g=>g.evidence_weight===1&&['gap','error','evidence'].includes(g.kind)),'invalid independent manifest');
 ensure(hexDigest(approvedDigest)&&pkg.digest===approvedDigest&&pkg.id===manifest.packageId&&pkg.version===manifest.version&&pkg.source.schema_version===pkg.version&&pkg.source.package_id===pkg.id&&attempt.packageId===pkg.id,'version/digest mismatch');
 const lesson=pkg.source.lessons.find(l=>l.id===attempt.lessonId);
 ensure(lesson,'lesson unavailable');
 const groups=manifest.groups.filter(g=>g.lessonId===lesson.id);
 ensure(groups.every(g=>g.sourceIds.every(id=>lesson.activities.some(q=>q.id===id))),'missing bound question');
 return groups;
}
const parse=(value:string):unknown=>{try{return JSON.parse(value)}catch{return null}};
/** Serialize real controlled state into existing string-valued per-question fields.
 * Unanswered values are empty; partial sequence/repair state is saved losslessly.
 * No answer is inferred from a key, and unrelated fields remain owned by the parent. */
/** @returns {Record<string,string>} */
export function encodeInteractiveResponse(g:IndependentInteraction,value:unknown):Record<string,string>{
 ensure(g.evidence_weight===1&&Array.isArray(g.sourceIds)&&['gap','error','evidence'].includes(g.kind),'guided or unsupported academic response');
 const one=g.sourceIds[0];
 if(g.kind==='gap'||g.kind==='evidence'){
  ensure(typeof value==='string'&&(!value||ids(g.kind==='gap'?g.options:g.sentences).includes(value)),'unknown selected ID');
  return {[one]:value};
 }
 if(g.kind==='error'){
  ensure(record(value)&&Object.keys(value).length===2&&typeof value.id==='string'&&typeof value.repair==='string'&&value.repair.length<=1000&&(!value.id?!value.repair:ids(g.words).includes(value.id)),'invalid repair response');
  return {[one]:value.id?JSON.stringify({id:value.id,repair:value.repair}):''};
 }
 return fail('unsupported response');
}
export function decodeInteractiveResponse(g:IndependentInteraction,answers:Record<string,string>){
 ensure(g.evidence_weight===1&&Array.isArray(g.sourceIds)&&['gap','error','evidence'].includes(g.kind),'guided or unsupported saved response');
 const raw=answers[g.sourceIds[0]]??'';
 ensure(g.sourceIds.every(id=>answers[id]===undefined||typeof answers[id]==='string'),'invalid saved response');
 let value;
 if(g.kind==='error')value=raw?parse(raw):{id:'',repair:''};
 else value=raw;
 encodeInteractiveResponse(g,value);return value;
}
/** Projection for the existing deterministic grader, never an alternative grader.
 * All interactive items must be complete. Call after loading the exact saved attempt,
 * before format checks / common submit. Do not overwrite raw draft responses.
 */
export function projectInteractiveAnswers(groups:IndependentInteraction[],answers:Record<string,string>){
 ensure(record(answers)&&Object.values(answers).every(v=>typeof v==='string'),'bad answer map');
 const projected={...answers},seen=new Set<string>();
 for(const g of groups){
  ensure(g.evidence_weight===1&&Array.isArray(g.sourceIds)&&['gap','error','evidence'].includes(g.kind),'guided response cannot enter grading');
  ensure(g.sourceIds.every(id=>!seen.has(id)),'overlapping groups');g.sourceIds.forEach(id=>seen.add(id));
  const value=decodeInteractiveResponse(g,answers),one=g.sourceIds[0];
  if(g.kind==='error'){ensure(record(value)&&typeof value.id==='string'&&typeof value.repair==='string'&&value.id&&value.repair.trim(),'incomplete repair');projected[one]=textFor(g.words,value.id)+' -> '+value.repair.trim()}
  else if(g.kind==='evidence'){ensure(typeof value==='string'&&value,'incomplete evidence');projected[one]=textFor(g.sentences,value)}
  else if(g.kind==='gap'){ensure(typeof value==='string'&&value,'incomplete gap');projected[one]=value}
  else fail('unsupported response');
 }
 return projected;
}
