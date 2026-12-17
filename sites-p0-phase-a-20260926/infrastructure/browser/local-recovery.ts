import {verifyInteractiveRecord} from '../../domain/interactive-release';
import {decodePackageDocument,retainReferencedLessons,verifyRetainedPackageDigests} from '../../domain/storage-retention';
import {emptyLessonDrafts} from '../../domain/empty-lesson-drafts';
import {englishNativeBrowserStore} from './lossless-browser-storage';

const PREFIX='g-learning:english:v1';
export const RECOVERY_MARKER=PREFIX+':recovery-pending-v2';
export const RECOVERY_FILENAME='g-learning-english-recovery-v2.json';
export const RECOVERY_MAX_BYTES=25_000_000;
type Entry={key:string;value:string};
type RecoveryFile={format:'g-learning-english.recovery';schemaVersion:2;exportedAt:string;entries:Entry[];sha256:string};
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'|'key'|'length'>;
function currentStore():Store{
 if(typeof window==='undefined'||!window.localStorage)throw Error('Browser storage is unavailable.');
 return englishNativeBrowserStore(window.localStorage);
}
function acceptableKey(key:string){
 if(!key.startsWith(PREFIX+':'))return false;
 const suffix=key.slice(PREFIX.length+1);
 return suffix==='academic:packages'
  ||/^owner:[^:]+:(academic-attempts|course-selection|learner:[^:]+:(state|evidence|assessments|snapshots|legacy-imported))$/.test(suffix);
}
function assertNoUnknownEnglishKeys(storage:Store){
 const unexpected:string[]=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(key?.startsWith(PREFIX+':')&&key!==RECOVERY_MARKER&&!acceptableKey(key))
   unexpected.push(key);
 }
 if(unexpected.length)
  throw Error('Unrecognized English storage keys detected ('+unexpected.length+'). Complete recovery must not silently omit learning data. Preserve this browser profile and review the storage schema before cleanup.');
}
function entriesIn(storage:Store):Entry[]{
 const rows:Entry[]=[];
 for(let n=0;n<storage.length;n++){
  const key=storage.key(n);
  if(!key||!acceptableKey(key))continue;
  const value=storage.getItem(key);
  if(value!==null)rows.push({key,value});
 }
 return rows.sort((a,b)=>a.key.localeCompare(b.key));
}
async function sha256(input:string){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input));
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
function bytes(input:string){return new TextEncoder().encode(input).byteLength}
function assertSourceAvailable(entries:Entry[]){
 const packagesRaw=entries.find(r=>r.key===PREFIX+':academic:packages')?.value;
 if(!packagesRaw)throw Error('Recovery requires original curriculum source; learner-only reference JSON is not sufficient.');
 let packages;
 try{packages=decodePackageDocument(JSON.parse(packagesRaw)).records}
 catch{throw Error('Curriculum source is corrupted or unreadable; cannot make a recoverable backup.')}
 if(!packages.length)throw Error('Recovery is missing a curriculum package.');
 const versions=new Set<string>();
 for(const p of packages){
  if(!p||typeof p.version!=='string'||!Array.isArray(p.source?.lessons)||!p.source.course||!p.digest)
   throw Error('Invalid curriculum source in recovery.');
  if(versions.has(p.version))throw Error('Duplicate curriculum version in recovery.');
  versions.add(p.version);
 }
 let count=0;
 for(const e of entries.filter(x=>x.key.endsWith(':academic-attempts'))){
  let rows:unknown;
  try{rows=JSON.parse(e.value)}catch{throw Error('Invalid academic attempts in recovery.')}
  if(!Array.isArray(rows))throw Error('Invalid academic attempt list in recovery.');
  for(const a of rows){
   if(!a||typeof a!=='object')throw Error('Malformed learner attempt in recovery.');
   const record=a as {version?:string;lessonId?:string};
   const version=packages.find(p=>p.version===record.version);
   if(!version||!version.source.lessons.some(l=>l.id===record.lessonId))
    throw Error('Cannot restore attempt '+String(record.lessonId)+': its original versioned lesson content is missing.');
   count++;
  }
 }
 return {versions:packages.length,attempts:count,latest:packages[packages.length-1]?.version};
}
export async function exportLocalRecoveryV2():Promise<{
 filename:string;text:string;bytes:number;versions:number;attempts:number;
}>{
 const storage=currentStore();
 if(storage.getItem(RECOVERY_MARKER))throw Error('A previous restore was interrupted. Do not export incomplete data.');
 assertNoUnknownEnglishKeys(storage);
 const entries=entriesIn(storage);
 // Do not silently export a torn snapshot if a second browser tab updates
 // learner data while the recovery file is being assembled.
 const again=entriesIn(storage);
 if(JSON.stringify(entries)!==JSON.stringify(again))
  throw Error('Learning data changed during export. Close other learning tabs and export again.');
 const validation=assertSourceAvailable(entries);
 const portable=await Promise.all(entries.map(async e=>{
  if(e.key!==PREFIX+':academic:packages')return e;
  const raw=JSON.parse(e.value);
  await verifyRetainedPackageDigests(raw);
  const decoded=decodePackageDocument(raw);
  return decoded.schema===3?{...e,value:JSON.stringify({schema:2,retention:true,records:decoded.records})}:e;
 }));
 const checksum=await sha256(JSON.stringify(portable));
 assertNoUnknownEnglishKeys(storage);
 if(JSON.stringify(entriesIn(storage))!==JSON.stringify(entries))
  throw Error('Learning data changed during export. Close other learning tabs and export again.');
 const file:RecoveryFile={format:'g-learning-english.recovery',schemaVersion:2,
  exportedAt:new Date().toISOString(),entries:portable,sha256:checksum};
 const text=JSON.stringify(file,null,2)+'\n';
 if(bytes(text)>RECOVERY_MAX_BYTES)throw Error('Complete recovery file exceeds the 25 MB safety limit.');
 return {filename:RECOVERY_FILENAME,text,bytes:bytes(text),versions:validation.versions,attempts:validation.attempts};
}
async function parseRecovery(text:string){
 if(typeof text!=='string'||bytes(text)>RECOVERY_MAX_BYTES)throw Error('Invalid or oversized recovery file (25 MB maximum).');
 let file:RecoveryFile;
 try{file=JSON.parse(text) as RecoveryFile}catch{throw Error('Recovery file is not valid JSON.')}
 // The uploaded file may be an academic curriculum package, not a learner
 // recovery archive. Detect it using this *already parsed* JSON (never parse
 // the entire multi-megabyte file twice in a browser).
 const maybeCurriculum=file as unknown as {schema_version?:unknown;lessons?:unknown};
 if(typeof maybeCurriculum?.schema_version==='string'&&Array.isArray(maybeCurriculum.lessons))
   throw Error('Unsupported recovery file. This is a curriculum package, not a learner V2 Recovery backup. Published lessons update automatically when browser storage has space; do not use Restore.');
 if(file?.format!=='g-learning-english.recovery'||file.schemaVersion!==2||!Array.isArray(file.entries)
    ||typeof file.sha256!=='string'||typeof file.exportedAt!=='string')
   throw Error('Unsupported recovery file. The old learner-only JSON is for reference, not complete recovery.');
 const keys=new Set<string>();
 for(const row of file.entries){
  if(!row||typeof row.key!=='string'||typeof row.value!=='string'
    ||!acceptableKey(row.key)||keys.has(row.key))throw Error('Unsafe or duplicated storage key in recovery file.');
  keys.add(row.key);
 }
 const expected=await sha256(JSON.stringify(file.entries));
 if(file.sha256!==expected)throw Error('Recovery checksum mismatch; file was modified or damaged.');
 const scope=assertSourceAvailable(file.entries);
 const packages=file.entries.find((r:Entry)=>r.key===PREFIX+':academic:packages')!;
 const canonical=(v:any):any=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 await verifyRetainedPackageDigests(JSON.parse(packages.value));
 for(const row of decodePackageDocument(JSON.parse(packages.value)).records)
  await verifyInteractiveRecord(row,v=>sha256(JSON.stringify(canonical(v))));
 return {file,scope};
}
/**
 * Only after V2 checksum/source verification: retain exact historical lessons
 * referenced by any owner attempt, and one complete latest curriculum.
 * Transform the on-device write, NEVER the downloaded original backup.
 */
function sourceRetainedRestoreEntries(original:Entry[]){
 const sourceKey=PREFIX+':academic:packages';
 const row=original.find(e=>e.key===sourceKey);
 if(!row)throw Error('Complete Recovery is missing original curriculum source.');
 const packages=decodePackageDocument(JSON.parse(row.value)).records;
 const attempts:{version:string;lessonId:string}[]=[];
 for(const e of original.filter(e=>e.key.endsWith(':academic-attempts'))){
  const list=JSON.parse(e.value) as {version:string;lessonId:string}[];
  for(const attempt of list)attempts.push({version:attempt.version,lessonId:attempt.lessonId});
 }
 const snapshot=retainReferencedLessons(packages,attempts);
 const next=original.map(e=>e.key===sourceKey?{...e,value:JSON.stringify({
  schema:2,retention:true,records:snapshot.records,
 })}:e);
 const checked=assertSourceAvailable(next);
 if(checked.attempts!==attempts.length||checked.versions!==snapshot.records.length)
  throw Error('Historical source retention verification failed; Restore stopped.');
 return {entries:next,versions:snapshot.records.length};
}
function occupied(store:Store):string[]{
 return entriesIn(store).filter(e=>{
  if(e.key===PREFIX+':academic:packages')return false;
  if(e.key.endsWith(':legacy-imported'))return false;
  return e.value!=='[]'&&e.value!=='{}'&&e.value!==''&&e.value!=='null';
 }).map(e=>e.key);
}
export async function verifyLocalRecoveryV2(text:string):Promise<{
 sha256:string;attempts:number;versions:number;exportedAt:string
}>{
 const {file,scope}=await parseRecovery(text);
 return {sha256:file.sha256,attempts:scope.attempts,versions:scope.versions,exportedAt:file.exportedAt};
}
export async function previewLocalRecoveryV2(text:string):Promise<{
 valid:boolean;errors:string[];token:string;attempts:number;versions:number;exportedAt:string;
}>{
 const store=currentStore();
 const {file,scope}=await parseRecovery(text);
 const errors:string[]=[];
 assertNoUnknownEnglishKeys(store);
 const interrupted=store.getItem(RECOVERY_MARKER);
 if(interrupted&&interrupted!==file.sha256)
  errors.push('An interrupted recovery requires its original V2 file. Do not clear this browser.');
 if(!interrupted&&occupied(store).length)
  errors.push('This browser already contains learner data. Recovery is allowed only into an empty learner profile, to prevent overwriting real progress.');
 const token=errors.length?'':await sha256(JSON.stringify({checksum:file.sha256,current:entriesIn(store),interrupted}));
 return {valid:errors.length===0,errors,token,
  attempts:scope.attempts,versions:scope.versions,exportedAt:file.exportedAt};
}
export async function restoreLocalRecoveryV2(text:string,token:string,confirmed:boolean):Promise<{
 restoredKeys:number;attempts:number;versions:number
}>{
 if(!confirmed||!token)throw Error('Recovery requires an explicit confirmation and validated preview.');
 const preview=await previewLocalRecoveryV2(text);
 if(!preview.valid||token!==preview.token)throw Error('Recovery source or target changed. Preview again before restoring.');
 const {file,scope}=await parseRecovery(text);
 // Recovery still verifies its ORIGINAL SHA-256 and source before compacting.
 const prepared=sourceRetainedRestoreEntries(file.entries);
 const store=currentStore();
 const initialMarker=store.getItem(RECOVERY_MARKER);
 const previous=new Map<string,string|null>();
 for(const e of prepared.entries)previous.set(e.key,store.getItem(e.key));
 let markerWritten=false;
 const changed:Entry[]=[];
 try{
  store.setItem(RECOVERY_MARKER,file.sha256);markerWritten=true;
  for(const e of prepared.entries){
   if(store.getItem(e.key)===e.value)continue;
   store.setItem(e.key,e.value);
   changed.push(e);
  }
  for(const e of prepared.entries)if(store.getItem(e.key)!==e.value)
   throw Error('Recovery verification mismatch.');
  store.removeItem(RECOVERY_MARKER);markerWritten=false;
  return {restoredKeys:prepared.entries.length,attempts:scope.attempts,
   versions:prepared.versions};
 }catch(error){
  // Roll back changed keys in reverse order. If recovery itself cannot roll
  // back (e.g. browser fault/quota), leave the marker to block false success.
  let rollbackOkay=true;
  for(const e of [...changed].reverse()){
   try{const prior=previous.get(e.key);if(prior===null)store.removeItem(e.key);
    else if(prior!==undefined)store.setItem(e.key,prior)}
   catch{rollbackOkay=false}
  }
  if(markerWritten&&rollbackOkay&&!initialMarker){
   try{store.removeItem(RECOVERY_MARKER);markerWritten=false}catch{rollbackOkay=false}
  }
  const storageQuota=(error instanceof Error&&(error.name==='QuotaExceededError'
   ||error.name==='NS_ERROR_DOM_QUOTA_REACHED'))
   ||(!!error&&typeof error==='object'&&'code' in error&&
      ((error as {code?:unknown}).code===22||(error as {code?:unknown}).code===1014));
  throw Error(rollbackOkay&&!initialMarker
   ?storageQuota
     ?'Recovery could not fit in this browser storage (quota exceeded). Earlier browser content was restored. Keep the verified V2 backup. Do not clear or overwrite learner data; use a smaller verified source archive or contact the project owner.'
     :'Recovery failed; earlier browser content was restored. The original browser error was not confirmed as storage quota. Keep the verified V2 backup and contact the project owner.'
   :'Recovery remains interrupted. Retry using the same verified V2 file; do not clear this browser profile.');
 }
}

/**
 * Reset ONLY recognized English localStorage keys in this browser origin.
 * Required: an exported V2 backup read back from disk and SHA-verified by the
 * UI, a fresh match against the current live data, and a typed confirmation.
 * Never call Storage.clear(), touch Math/other origins or delete unknown keys.
 */
export async function clearLocalEnglishProgress(verifiedBackupSha256:string,confirmation:string):Promise<{
 deletedKeys:number;attempts:number;versions:number
}>{
 if(confirmation!=='XOA SLE'||!/^[0-9a-f]{64}$/.test(verifiedBackupSha256))
  throw Error('To clear English progress, verify a downloaded Recovery V2 and type XOA SLE.');
 const store=currentStore();
 if(store.getItem(RECOVERY_MARKER))
  throw Error('Interrupted Recovery V2 detected. Do not clear the browser; complete the original recovery first.');
 assertNoUnknownEnglishKeys(store);
 const original=entriesIn(store);
 if(!original.length)throw Error('There is no stored English progress to clear.');
 const scope=assertSourceAvailable(original);
 if(await sha256(JSON.stringify(original))!==verifiedBackupSha256)
  throw Error('English data changed since the verified backup. Download and verify a new Recovery V2 before clearing.');
 // No async gap between this last snapshot check and the actual removals.
 assertNoUnknownEnglishKeys(store);
 if(store.getItem(RECOVERY_MARKER)||JSON.stringify(entriesIn(store))!==JSON.stringify(original))
  throw Error('English data changed or recovery started. No progress was cleared.');
 const removed:Entry[]=[];
 try{
  for(const row of original){
   store.removeItem(row.key);
   removed.push(row);
   if(store.getItem(row.key)!==null)throw Error('English key was not removed.');
  }
  if(entriesIn(store).length)throw Error('English storage still contains recognized progress keys.');
 }catch{
  let rolledBack=true;
  for(const row of [...removed].reverse()){
   try{store.setItem(row.key,row.value)}catch{rolledBack=false}
  }
  throw Error(rolledBack
   ?'English reset stopped; original progress was restored. Keep the verified Recovery V2 file.'
   :'English reset was interrupted and rollback could not finish. Keep your verified Recovery V2 file and do not save new work until recovered.');
 }
 return {deletedKeys:removed.length,attempts:scope.attempts,versions:scope.versions};
}

/** Remove only confirmed empty Foundation drafts on this device. The complete
 * Recovery V2 snapshot must be downloaded and independently read back first. */
const EMPTY_DRAFT_KEY=PREFIX+':owner:local-family:academic-attempts';
function emptyDraftInventory(store:Store){
 if(store.getItem(RECOVERY_MARKER))throw Error('Interrupted Recovery V2 detected. Empty draft cleanup blocked.');
 assertNoUnknownEnglishKeys(store);
 const entries=entriesIn(store);
 assertSourceAvailable(entries);
 const raw=entries.find(e=>e.key===EMPTY_DRAFT_KEY)?.value??null;
 const rows:unknown=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(rows))throw Error('Invalid academic attempts; empty draft cleanup blocked.');
 const eligible=emptyLessonDrafts(rows,entries.filter(e=>e.key!==EMPTY_DRAFT_KEY).map(e=>e.value));
 return {entries,raw,rows,eligible};
}
function assertSameEmptyDraftSnapshot(store:Store,entries:Entry[]){
 assertNoUnknownEnglishKeys(store);
 if(store.getItem(RECOVERY_MARKER)||JSON.stringify(entriesIn(store))!==JSON.stringify(entries))
  throw Error('Learning data changed. Preview and verify a new backup; no drafts were removed.');
}
export async function previewEmptyFoundationDrafts(){
 const store=currentStore(),inventory=emptyDraftInventory(store);
 const token=await sha256(JSON.stringify(inventory.entries));
 assertSameEmptyDraftSnapshot(store,inventory.entries);
 return {token,count:inventory.eligible.length,rows:inventory.eligible};
}
export async function removeEmptyFoundationDrafts(token:string,verifiedBackupSha256:string,confirmed:boolean):Promise<{removed:number}>{
 if(!confirmed||!token||!verifiedBackupSha256)throw Error('Preview, verified Recovery V2 backup and explicit confirmation are required.');
 const store=currentStore(),inventory=emptyDraftInventory(store);
 const actual=await sha256(JSON.stringify(inventory.entries));
 if(token!==actual||verifiedBackupSha256!==actual)throw Error('Learning data changed since preview or backup. Preview and verify a new backup; no drafts were removed.');
 assertSameEmptyDraftSnapshot(store,inventory.entries);
 if(!inventory.eligible.length)return {removed:0};
 const ids=new Set(inventory.eligible.map(row=>row.id));
 const next=JSON.stringify(inventory.rows.filter(row=>!ids.has((row as {id:string}).id)));
 if(inventory.raw===null)throw Error('Missing attempt inventory. No drafts removed.');
 // One owner-scoped atomic value replacement. No curriculum, scores or other
 // storage keys are touched, and no cleanup runs during package import.
 try{
  store.setItem(EMPTY_DRAFT_KEY,next);
  if(store.getItem(EMPTY_DRAFT_KEY)!==next)throw Error('Empty draft cleanup could not be verified.');
 }catch{
  try{if(store.getItem(EMPTY_DRAFT_KEY)!==inventory.raw)store.setItem(EMPTY_DRAFT_KEY,inventory.raw);
      if(store.getItem(EMPTY_DRAFT_KEY)!==inventory.raw)throw Error('Original value not restored');}
  catch{throw Error('Empty draft cleanup interrupted. Keep the verified Recovery V2 backup and stop saving until recovered.');}
  throw Error('Empty draft cleanup stopped; original attempts were preserved.');
 }
 return {removed:inventory.eligible.length};
}
