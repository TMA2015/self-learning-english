import {requireBinding} from './interactive-release';
import {isSpeProPhase2} from './curriculum1-knowledge-projection';
import {AcademicError,type AcademicPackage,type AcademicAttempt,type SeedActivity} from './academic';
import {resolveInteractiveGroups,decodeInteractiveResponse,encodeInteractiveResponse,projectInteractiveAnswers} from './interactive-response';
type Token={id:string;text:string};
type IndependentBase={id:string;lessonId:string;sourceIds:[string];prompt:string;evidence_weight:1};
export type IndependentInteraction=IndependentBase&(
 {kind:'gap';before:string;after:string;options:Token[]}|
 {kind:'error';words:Token[]}|
 {kind:'evidence';sentences:Token[];readingAssetId:string}
);
type GuidedBase={id:string;lessonId:string;relatedSourceIds:string[];prompt:string;evidence_weight:0;placement:'post-submit-or-separate-guided';summary?:string;transfer?:string};
export type DialogueChoice={id:string;text:string;next:string|null;feedback:string};
export type DialogueTurn={id:string;staff:string;choices:DialogueChoice[]};
export type GuidedDialogue=GuidedBase&{kind:'dialogue';situation:string;start:string;turns:DialogueTurn[];end:string};
export type GuidedInteraction=GuidedDialogue|GuidedBase&(
 {kind:'sequence';tiles:Token[];inline:{before:string;after:string};accepted:string[][];explanation:string}|
 {kind:'matching'|'sort';items:Token[];options:Token[];key:Record<string,string>;explanations:Record<string,string>}
);
export type InteractiveManifest={format:2;packageId:string;baseVersion:string;baseDigest:string;version:string;groups:IndependentInteraction[];guidedGroups:GuidedInteraction[]};
export type InteractivePilotBinding={manifest:InteractiveManifest;packageDigest:string;manifestDigest:string;lessonDigests:Record<string,string>};
export type InteractiveBindingInput=InteractivePilotBinding|readonly InteractivePilotBinding[];
type Digest=(value:unknown)=>Promise<string>;
const bad=()=>new AcademicError('Interactive practice content is unavailable for this version. Your saved work is preserved.',409);
const responseError=()=>new AcademicError('Complete each interactive response using the supplied controls. Your draft is preserved.');
const unique=(ids:string[])=>ids.length===new Set(ids).size;
const knownOverlap=new Set(['GRA-B1-12-Q4','GRA-A1-12-Q1','GRA-A1-12-Q2','GRA-A1-12-Q3']);

/** Only a trusted developer/release composition may pass this binding, never a request
 * field. Only the pinned package can use the reviewed interactions. Per-lesson digest permits
 * an immutable retained lesson to be read after approved package compaction. */
export async function resolvePilotLesson(input:InteractiveBindingInput|undefined,pkg:AcademicPackage,lessonId:string,digest:Digest){
 const binding=await requireBinding(pkg.version,pkg.digest,input,digest);
 if(!binding||pkg.version!==binding.manifest.version)return null;
 const m=binding.manifest;
 try{
  if(m.format!==2||pkg.digest!==binding.packageDigest||pkg.id!==m.packageId||
   pkg.source.schema_version!==pkg.version||pkg.source.package_id!==pkg.id||
   await digest(m)!==binding.manifestDigest)throw bad();
  const lesson=pkg.source.lessons.find(l=>l.id===lessonId);
  if(!lesson)throw bad();
  const independent=resolveInteractiveGroups(m,binding.packageDigest,pkg,{version:pkg.version,packageId:pkg.id,lessonId}) as unknown as IndependentInteraction[];
  const guided=m.guidedGroups.filter(g=>g.lessonId===lessonId);
  if(!independent.length&&!guided.length&&!isSpeProPhase2(pkg.version,lessonId))return null;
  if(!binding.lessonDigests[lessonId]||await digest(lesson)!==binding.lessonDigests[lessonId])throw bad();
  const all=[...independent.flatMap(g=>g.sourceIds),...guided.flatMap(g=>g.relatedSourceIds)];
  if(!unique(all)||all.some(id=>!lesson.activities.some(q=>q.id===id&&q.evidence_weight===1))||
    independent.some(g=>g.sourceIds.length!==1||g.evidence_weight!==1)||
    guided.some(g=>g.evidence_weight!==0||g.placement!=='post-submit-or-separate-guided'))throw bad();
  return {independent,guided,baseVersion:m.baseVersion,priorVersions:m.version==='1.43.4'?[m.baseVersion,'1.43.2','1.43.1','1.43.0','1.42.1','1.42.0','1.41.0','1.40.1','1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.43.3'?[m.baseVersion,'1.43.1','1.43.0','1.42.1','1.42.0','1.41.0','1.40.1','1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.43.2'?[m.baseVersion,'1.43.0','1.42.1','1.42.0','1.41.0','1.40.1','1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.43.1'?[m.baseVersion,'1.42.1','1.42.0','1.41.0','1.40.1','1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.43.0'?[m.baseVersion,'1.42.0','1.41.0','1.40.1','1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.42.1'?[m.baseVersion,'1.41.0','1.40.1','1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.42.0'?[m.baseVersion,'1.40.1','1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.41.0'?[m.baseVersion,'1.40.0','1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.40.1'?[m.baseVersion,'1.39.0','1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.40.0'?[m.baseVersion,'1.38.0','1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.39.0'?[m.baseVersion,'1.37.0','1.36.0','1.35.0','1.34.0']:m.version==='1.38.0'?[m.baseVersion,'1.36.0','1.35.0','1.34.0']:m.version==='1.37.0'?[m.baseVersion,'1.35.0','1.34.0']:m.version==='1.36.0'?[m.baseVersion,'1.34.0']:[m.baseVersion]};
 }catch{throw bad()}
}
export function publicInteractions(groups:IndependentInteraction[]):IndependentInteraction[]{
 // Construct an explicit allowlist. No keys, explanation, or guided item payload.
 return groups.map(g=>{
  const base={id:g.id,lessonId:g.lessonId,sourceIds:[g.sourceIds[0]] as [string],prompt:g.prompt,evidence_weight:1 as const};
  if(g.kind==='gap')return {...base,kind:g.kind,before:g.before,after:g.after,options:g.options.map(({id,text})=>({id,text}))};
  if(g.kind==='error')return {...base,kind:g.kind,words:g.words.map(({id,text})=>({id,text}))};
  return {...base,kind:g.kind,sentences:g.sentences.map(({id,text})=>({id,text})),readingAssetId:g.readingAssetId};
 });
}
export function validatePilotDraft(groups:IndependentInteraction[],answers:Record<string,string>){
 try{for(const g of groups)decodeInteractiveResponse(g,answers)}catch{throw responseError()}
}
export function projectedPilotAnswers(groups:IndependentInteraction[],answers:Record<string,string>):Record<string,string>{
 try{return projectInteractiveAnswers(groups,answers)}catch{throw responseError()}
}
export function encodePilotValue(g:IndependentInteraction,value:string|{id:string;repair:string}):string{
 return encodeInteractiveResponse(g,value)[g.sourceIds[0]];
}
export function decodePilotRepair(g:IndependentInteraction,raw:string):{id:string;repair:string}{
 if(g.kind!=='error')throw responseError();
 return decodeInteractiveResponse(g,{[g.sourceIds[0]]:raw}) as {id:string;repair:string};
}
/** Previously exposed/repeated pilot items and known taught-example overlaps still
 * receive ordinary marks and repair feedback, but no new proficiency evidence.
 * Other questions and legacy packages retain their current contract. */
export function pilotEvidenceDisposition(pilot:NonNullable<Awaited<ReturnType<typeof resolvePilotLesson>>>,attempt:AcademicAttempt,q:SeedActivity,history:AcademicAttempt[]){
 if(knownOverlap.has(q.id))return 'model-overlap' as const;
 const related=pilot.independent.some(g=>g.sourceIds.includes(q.id))||pilot.guided.some(g=>g.relatedSourceIds.includes(q.id));
 if(!related)return undefined;
 return history.some(a=>a.id!==attempt.id&&a.lessonId===attempt.lessonId&&a.packageId===attempt.packageId&&
  (a.version===attempt.version||pilot.priorVersions.includes(a.version))&&a.status!=='started'&&a.results?.some(row=>row.id===q.id))?'repeat-practice' as const:undefined;
}
