import {
 emptyStudyNotebook,isStudyNotebook,type StudyNotebookData
} from '../../domain/study-notebook';

/** Stable legacy key, also recognized by complete Recovery V2. */
export const STUDY_NOTEBOOK_KEY='g-learning:english:study-notebook:v1';
const RECOVERY_PENDING='g-learning:english:v1:recovery-pending-v2';
export const STUDY_NOTEBOOK_MAX_BYTES=300_000;
type StoragePort=Pick<Storage,'getItem'|'setItem'>;
const length=(s:string)=>new TextEncoder().encode(s).length;

export function loadStudyNotebook(store:StoragePort):StudyNotebookData{
 if(store.getItem(RECOVERY_PENDING))
  throw Error('Recovery pending: preserve browser data and do not edit Study Notebook.');
 const raw=store.getItem(STUDY_NOTEBOOK_KEY);
 if(raw===null)return emptyStudyNotebook();
 if(length(raw)>STUDY_NOTEBOOK_MAX_BYTES)
  throw Error('Study Notebook storage exceeds the supported limit. Preserve the original data.');
 return parseStudyNotebookJSON(raw);
}

/** Read the existing export format (including pretty-printed v1 files). */
export function parseStudyNotebookJSON(text:string):StudyNotebookData{
 if(typeof text!=='string'||length(text)>1_000_000)throw Error('Study Notebook file exceeds the supported limit.');
 let data:unknown;
 try{data=JSON.parse(text)}catch{throw Error('Study Notebook data is unreadable. No data was changed.')}
 if(!isStudyNotebook(data))throw Error('Unknown or invalid Study Notebook version. Preserve browser data; no changes were made.');
 if(length(JSON.stringify(data))>STUDY_NOTEBOOK_MAX_BYTES)throw Error('Study Notebook storage exceeds the supported limit.');
 return data;
}
const canonical=(v:unknown):unknown=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,canonical(x)])):v;
const same=(a:unknown,b:unknown)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function union<T>(current:T[],incoming:T[],id:(v:T)=>string){
 const known=new Map(current.map(x=>[id(x),x]));const added:T[]=[];
 for(const item of incoming){
  const old=known.get(id(item));
  if(old!==undefined){if(!same(old,item))throw Error('Study Notebook contains conflicting saved records. No records were changed. Keep both copies.');}
  else{known.set(id(item),item);added.push(item);}
 }
 return [...current,...added];
}
/** Add compatible independent records only. Never overwrite different notes or review history. */
export function previewStudyNotebookImport(store:StoragePort,text:string){
 const incoming=parseStudyNotebookJSON(text),current=loadStudyNotebook(store);
 const cards=union(current.cards,incoming.cards,c=>c.referenceId),notes=union(current.notes,incoming.notes,n=>n.id);
 const addedCards=cards.length-current.cards.length,addedNotes=notes.length-current.notes.length;
 const next={...current,cards,notes,revision:current.revision+1};
 if((addedCards||addedNotes)&&(!isStudyNotebook(next)||length(JSON.stringify(next))>STUDY_NOTEBOOK_MAX_BYTES))
  throw Error('Combined Study Notebook exceeds the supported limits. No records were changed.');
 return {current:JSON.stringify(current),next,addedCards,addedNotes};
}
export function importStudyNotebookJSON(store:StoragePort,text:string,expectedCurrent:string,confirmed:boolean){
 if(!confirmed)throw Error('Confirm the Study Notebook import first.');
 const plan=previewStudyNotebookImport(store,text);
 if(plan.current!==expectedCurrent)throw Error('Study Notebook changed since preview. Select the file again.');
 return plan.addedCards||plan.addedNotes?persistStudyNotebook(store,plan.next):loadStudyNotebook(store);
}

/** One atomic write; never claim save after a quota failure or recovery marker. */
export function persistStudyNotebook(store:StoragePort,next:StudyNotebookData):StudyNotebookData{
 if(!isStudyNotebook(next))throw Error('Invalid Study Notebook record. No changes saved.');
 // Read old state to fail closed for an unknown schema rather than overwrite it.
 const current=loadStudyNotebook(store);
 if(next.revision!==current.revision+1)
  throw Error('Study Notebook changed since loading. Reload before saving.');
 const serialized=JSON.stringify(next);
 if(length(serialized)>STUDY_NOTEBOOK_MAX_BYTES)
  throw Error('Study Notebook is too large. Export your notes and shorten them.');
 try{store.setItem(STUDY_NOTEBOOK_KEY,serialized)}
 catch{throw Error('Device storage is full or unavailable. Your change was NOT saved. Preserve existing data.')}
 // Native storage makes a single key atomic. Reload to ensure the value is valid.
 const saved=loadStudyNotebook(store);
 if(JSON.stringify(saved)!==serialized)throw Error('Study Notebook save could not be verified. Reload before editing.');
 return saved;
}

export function exportStudyNotebookJSON(store:StoragePort):string{
 const state=loadStudyNotebook(store);
 // This export contains no graded attempts, profile/identity or curriculum.
 return JSON.stringify(state,null,2)+'\n';
}
