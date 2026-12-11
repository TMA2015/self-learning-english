import type {AcademicAttempt,AcademicPackage,AcademicRepository} from '../../domain/academic';

// Session state is not learning history. Only a real edit or explicit submission
// may create a stored attempt. Playback verification remains attempt-bound.
const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value)) as T;
const entries=(value:Record<string,string>|undefined)=>Object.entries(value??{}).sort(([a],[b])=>a.localeCompare(b));
export function hasAttemptContent(value:Pick<AcademicAttempt,'answers'|'audio'|'studioPlans'>):boolean{
 return entries(value.answers).some(([,v])=>v.trim().length>0)||!!value.audio?.data||entries(value.studioPlans).some(([,v])=>v.trim().length>0);
}
function contentSignature(a:AcademicAttempt){return JSON.stringify([entries(a.answers),a.audio??null,entries(a.studioPlans)])}
type Playback=Pick<AcademicAttempt,'playStartedAt'|'playToken'|'playbackCompleted'>;
const playbackFields=new Set(['playStartedAt','playToken','playbackCompleted']);
export function deferredAcademicRepository(repo:AcademicRepository){
 const staged=new Map<string,AcademicAttempt>(),playback=new Map<string,Playback>();
 const queues=new Map<string,Promise<unknown>>();
 const prefix=(owner:string)=>owner+'\u0000';
 const key=(owner:string,id:string)=>prefix(owner)+id;
 const stored=async(owner:string,id:string)=>(await repo.attempts(owner)).find(a=>a.id===id);
 function serial<T>(owner:string,work:()=>Promise<T>):Promise<T>{
  const next=(queues.get(owner)??Promise.resolve()).catch(()=>{}).then(work);
  queues.set(owner,next);return next;
 }
 async function findAttempt(owner:string,id:string){
  const k=key(owner,id),a=await stored(owner,id)??staged.get(k);
  return a?clone(a.status==='started'?{...a,...playback.get(k)}:a):undefined;
 }
 async function start(owner:string,value:AcademicAttempt){
  return serial(owner,async()=>{
   const k=key(owner,value.id),existing=await findAttempt(owner,value.id);
   if(existing){if(existing.lessonId!==value.lessonId||existing.version!==value.version||existing.parentId!==value.parentId)throw Error('Attempt ID conflict.');return;}
   if(value.status!=='started'||hasAttemptContent(value))await repo.start(owner,value);
   else staged.set(k,clone(value));
  });
 }
 async function saveDraft(owner:string,id:string,patch:Partial<AcademicAttempt>){
  return serial(owner,async()=>{
   const k=key(owner,id),persisted=await stored(owner,id),base=persisted??staged.get(k);
   if(!base||base.status!=='started')throw Error('Editable attempt not found.');
   const clean=clone(patch);
   if(Object.keys(clean).every(name=>playbackFields.has(name))){
    playback.set(k,{...playback.get(k),...clean});return;
   }
   const next={...base,...playback.get(k),...clean};
   if(!persisted){
    if(!hasAttemptContent(next)){staged.set(k,{...base,...clean});return;}
    await repo.start(owner,next);
    const saved=await stored(owner,id);
    if(!saved||saved.status!=='started'||saved.version!==next.version||contentSignature(saved)!==contentSignature(next))throw Error('First draft save could not be confirmed.');
    staged.delete(k);
   }else{
    if(contentSignature(base)===contentSignature(next))return;
    await repo.saveDraft(owner,id,{...playback.get(k),...clean});
   }
   playback.delete(k);
  });
 }
 async function finish(owner:string,value:AcademicAttempt){
  return serial(owner,async()=>{
   const k=key(owner,value.id),existing=await stored(owner,value.id);
   if(existing){const result=await repo.finish(owner,value);playback.delete(k);return result;}
   if(!staged.has(k))throw Error('Attempt not found.');
   // An explicit unavailable-audio skip without learner work is not a draft.
   if(value.status==='unassessed'&&!hasAttemptContent(value)){staged.set(k,clone(value));playback.delete(k);return clone(value);}
   await repo.start(owner,value);
   const saved=await stored(owner,value.id);
   if(!saved||JSON.stringify(saved)!==JSON.stringify(value))throw Error('Submission save could not be confirmed.');
   staged.delete(k);playback.delete(k);return saved;
  });
 }
 async function discard(owner:string,id?:string){
  return serial(owner,async()=>{
   if(id!==undefined){const k=key(owner,id);staged.delete(k);playback.delete(k);return;}
   for(const k of staged.keys())if(k.startsWith(prefix(owner)))staged.delete(k);
   for(const k of playback.keys())if(k.startsWith(prefix(owner)))playback.delete(k);
  });
 }
 return {packages:()=>repo.packages(),addPackage:(value:AcademicPackage)=>repo.addPackage(value),
  attempts:(owner:string)=>repo.attempts(owner),findAttempt,start,saveDraft,finish,
  approve:(owner:string,value:AcademicAttempt)=>repo.approve(owner,value),
  isTemporary:(owner:string,id:string)=>staged.has(key(owner,id)),discard};
}
