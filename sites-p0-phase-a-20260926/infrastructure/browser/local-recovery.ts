import {requireBinding,interactiveReleases,verifyInteractiveRecord} from '../../domain/interactive-release';
import {decodePackageDocument,retainReferencedLessons,verifyRetainedPackageDigests,encodeRetainedPackages} from '../../domain/storage-retention';
import {planSingleVersionHistory,validateHistoricalResults,mergeHistoricalResults} from '../../domain/single-version-history';
import type {AcademicAttempt,Seed} from '../../domain/academic';
import {compareVersions,validateSeed} from '../../domain/academic';
import activeCurriculum from '../../content/active-curriculum.json';
import activeRelease from '../../content/active-release.json';
import {sourceDigest} from '../../application/academic-service';
import {emptyLessonDrafts} from '../../domain/empty-lesson-drafts';
import {englishNativeBrowserStore,estimateEnglishStorageReplacement} from './lossless-browser-storage';
import {STUDY_NOTEBOOK_KEY,STUDY_NOTEBOOK_MAX_BYTES,parseStudyNotebookJSON} from './study-notebook-storage';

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
 if(key===STUDY_NOTEBOOK_KEY)return true;
 if(!key.startsWith(PREFIX+':'))return false;
 const suffix=key.slice(PREFIX.length+1);
 return suffix==='academic:packages'
  ||/^owner:[^:]+:(academic-attempts|historical-results|course-selection|learner:[^:]+:(state|evidence|assessments|snapshots|legacy-imported))$/.test(suffix);
}
function assertNoUnknownEnglishKeys(storage:Store){
 const unexpected:string[]=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(key&&(key.startsWith(PREFIX+':')||key.startsWith('g-learning:english:study-notebook:'))&&key!==RECOVERY_MARKER&&!acceptableKey(key))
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
 const notebook=entries.find(e=>e.key===STUDY_NOTEBOOK_KEY);
 let notebookCounts:{cards:number;notes:number}|null=null;
 if(notebook){
  if(bytes(notebook.value)>STUDY_NOTEBOOK_MAX_BYTES)throw Error('Study Notebook storage exceeds the supported limit. Preserve the original data.');
  const data=parseStudyNotebookJSON(notebook.value);
  notebookCounts={cards:data.cards.length,notes:data.notes.length};
 }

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
 for(const e of entries.filter(x=>x.key.endsWith(':historical-results')))validateHistoricalResults(JSON.parse(e.value));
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
 return {versions:packages.length,attempts:count,latest:packages[packages.length-1]?.version,notebook: notebookCounts};
}
async function portableEntries(entries:Entry[]):Promise<Entry[]>{
 const portable=await Promise.all(entries.map(async e=>{
  if(e.key!==PREFIX+':academic:packages')return e;
  const raw=JSON.parse(e.value);
  await verifyRetainedPackageDigests(raw);
  const decoded=decodePackageDocument(raw);
  return decoded.schema===3?{...e,value:JSON.stringify({schema:2,retention:true,records:decoded.records})}:e;
 }));
 return portable;
}
async function verifiedSnapshotHash(entries:Entry[]){return sha256(JSON.stringify(await portableEntries(entries)))}
export async function exportLocalRecoveryV2():Promise<{
 filename:string;text:string;bytes:number;versions:number;attempts:number;notebook:{cards:number;notes:number}|null;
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
 const portable=await portableEntries(entries);
 const checksum=await sha256(JSON.stringify(portable));
 assertNoUnknownEnglishKeys(storage);
 if(JSON.stringify(entriesIn(storage))!==JSON.stringify(entries))
  throw Error('Learning data changed during export. Close other learning tabs and export again.');
 const file:RecoveryFile={format:'g-learning-english.recovery',schemaVersion:2,
  exportedAt:new Date().toISOString(),entries:portable,sha256:checksum};
 const text=JSON.stringify(file,null,2)+'\n';
 if(bytes(text)>RECOVERY_MAX_BYTES)throw Error('Complete recovery file exceeds the 25 MB safety limit.');
 return {filename:RECOVERY_FILENAME,text,bytes:bytes(text),versions:validation.versions,attempts:validation.attempts,notebook:validation.notebook};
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
  if(e.key===STUDY_NOTEBOOK_KEY){const n=parseStudyNotebookJSON(e.value);return n.cards.length>0||n.notes.length>0;}
  if(e.key.endsWith(':legacy-imported'))return false;
  return e.value!=='[]'&&e.value!=='{}'&&e.value!==''&&e.value!=='null';
 }).map(e=>e.key);
}
export async function verifyLocalRecoveryV2(text:string):Promise<{
 sha256:string;attempts:number;versions:number;exportedAt:string;notebook:{cards:number;notes:number}|null
}>{
 const {file,scope}=await parseRecovery(text);
 return {sha256:file.sha256,attempts:scope.attempts,versions:scope.versions,exportedAt:file.exportedAt,notebook:scope.notebook};
}
export async function previewLocalRecoveryV2(text:string):Promise<{
 valid:boolean;errors:string[];token:string;attempts:number;versions:number;exportedAt:string;notebook:{cards:number;notes:number}|null;
}>{
 const store=currentStore();
 const {file,scope}=await parseRecovery(text);
 const errors:string[]=[];
 assertNoUnknownEnglishKeys(store);
 const interrupted=store.getItem(RECOVERY_MARKER);
 if(interrupted&&interrupted!==file.sha256)
  errors.push('An interrupted recovery requires its original V2 file. Do not clear this browser.');
 if(!interrupted&&occupied(store).length)
  errors.push('This browser already contains learner data (including Study Notebook). Recovery is allowed only into an empty learner profile, to prevent overwriting real progress.');
 const token=errors.length?'':await sha256(JSON.stringify({checksum:file.sha256,current:entriesIn(store),interrupted}));
 return {valid:errors.length===0,errors,token,
  attempts:scope.attempts,versions:scope.versions,exportedAt:file.exportedAt,notebook:scope.notebook};
}
export async function restoreLocalRecoveryV2(text:string,token:string,confirmed:boolean):Promise<{
 restoredKeys:number;attempts:number;versions:number;notebook:{cards:number;notes:number}|null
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
 // A legacy V2 produced before Notebook was included cannot authorize removal of that key.
 const extra=initialMarker?entriesIn(store).filter(e=>!previous.has(e.key)&&e.key!==STUDY_NOTEBOOK_KEY):[];
 for(const e of extra)previous.set(e.key,e.value);
 let markerWritten=false;
 const changed:Entry[]=[];
 try{
  store.setItem(RECOVERY_MARKER,file.sha256);markerWritten=true;
  // For interrupted conversion, any summary newly created after this backup
  // is not part of its original profile; do not leave it to double-count.
  for(const e of extra){changed.push(e);store.removeItem(e.key);}
  for(const e of prepared.entries){
   if(store.getItem(e.key)===e.value)continue;
   changed.push(e);
   store.setItem(e.key,e.value);
  }
  for(const e of prepared.entries)if(store.getItem(e.key)!==e.value)
   throw Error('Recovery verification mismatch.');
  if(extra.some(e=>store.getItem(e.key)!==null))throw Error('Recovery extra-key verification mismatch.');
  store.removeItem(RECOVERY_MARKER);markerWritten=false;
  return {restoredKeys:prepared.entries.length,attempts:scope.attempts,
   versions:prepared.versions,notebook:scope.notebook};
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
 * Explicit, backup-bound V3 plan for both storage compaction and a bundled
 * curriculum update that could not fit as a second full package. No temporary
 * full write, no cleanup of attempts or other learner keys, no downgrade.
 * All previews use the real decoded source and existing retention encoder.
 */
const RETENTION_PACKAGE_KEY=PREFIX+':academic:packages';
function assertRetentionSnapshot(store:Store,entries:Entry[]){
 assertNoUnknownEnglishKeys(store);
 if(store.getItem(RECOVERY_MARKER)||JSON.stringify(entriesIn(store))!==JSON.stringify(entries))
  throw Error('Learning data changed since preview or backup. Close other SLE tabs, preview and verify a fresh Recovery V2. No data was changed.');
}
async function retentionV3Candidate(store:Store){
 if(store.getItem(RECOVERY_MARKER))throw Error('Interrupted Recovery V2 detected. Complete the original recovery first.');
 assertNoUnknownEnglishKeys(store);
 const entries=entriesIn(store),scope=assertSourceAvailable(entries);
 const original=entries.find(e=>e.key===RETENTION_PACKAGE_KEY)!.value;
 const raw=JSON.parse(original);
 await verifyRetainedPackageDigests(raw);
 const decoded=decodePackageDocument(raw),existing=decoded.records;
 for(const row of existing)await verifyInteractiveRecord(row,sourceDigest);
 const current=[...existing].sort((a,b)=>compareVersions(b.version,a.version))[0];
 if(current.archive)throw Error('The current curriculum is incomplete. Preserve the original data.');
 const source=activeCurriculum as unknown as Seed,digest=await sourceDigest(source);
 if(validateSeed(source).length||source.schema_version!==activeRelease.version||digest!==activeRelease.canonicalSha256)
  throw Error('Bundled curriculum could not be verified. No data was changed.');
 await requireBinding(source.schema_version,digest,interactiveReleases,sourceDigest);
 const local=existing.find(row=>row.version===source.schema_version);
 if(local&&(!local.archive||compareVersions(current.version,source.schema_version)<=0)&&(local.archive||local.digest!==digest||await sourceDigest(local.source)!==digest))
  throw Error('Local curriculum conflicts with bundled curriculum. Preserve the original data.');
 const upgradeNeeded=compareVersions(current.version,source.schema_version)<0;
 const packages=upgradeNeeded?[...existing,{id:source.package_id,version:source.schema_version,digest,source,at:Date.parse(activeRelease.bundledAt)}]:existing;
 const attempts=entries.filter(e=>e.key.endsWith(':academic-attempts')).flatMap(e=>JSON.parse(e.value) as AcademicAttempt[]);
 const retained=retainReferencedLessons(packages,attempts);
 const document=await encodeRetainedPackages(retained.records);
 await verifyRetainedPackageDigests(document);
 const value=JSON.stringify(document);
 // Independent validation of the complete projected Recovery source closure.
 const projected=entries.map(e=>e.key===RETENTION_PACKAGE_KEY?{...e,value}:e);
 const checked=assertSourceAvailable(projected);
 if(checked.attempts!==scope.attempts)throw Error('Historical attempt closure changed. No data was changed.');
 for(const row of decodePackageDocument(document).records)await verifyInteractiveRecord(row,sourceDigest);
 const footprint=estimateEnglishStorageReplacement(window.localStorage,RETENTION_PACKAGE_KEY,value);
 const omittedHistoricalLessons=existing.reduce((n,row)=>n+row.source.lessons.length-(retained.records.find(r=>r.version===row.version)?.source.lessons.length??0),0);
 const canApply=upgradeNeeded||footprint.beforeBytes-footprint.afterBytes>=1024;
 const token=await sha256(JSON.stringify({entries,value,target:retained.activeVersion}));
 assertRetentionSnapshot(store,entries);
 return {entries,value,token,summary:{token,currentVersion:current.version,targetVersion:retained.activeVersion,upgradeNeeded,canApply,
  beforeVersions:existing.map(row=>row.version),retainedVersions:retained.retainedVersions,protectedLessonCount:retained.protectedLessonCount,
  omittedHistoricalLessons,attempts:scope.attempts,notebook:scope.notebook,...footprint}};
}
export async function previewLocalRetentionV3(){
 return (await retentionV3Candidate(currentStore())).summary;
}
export async function applyLocalRetentionV3(token:string,backupText:string,confirmed:boolean){
 if(!confirmed||!token||!backupText)throw Error('Preview, verified Recovery V2 file, and explicit confirmation are required.');
 const store=currentStore();
 const candidate=await retentionV3Candidate(store);
 if(!candidate.summary.canApply||token!==candidate.token)throw Error('Preview is stale or there is no applicable storage update. No data was changed.');
 const {file}=await parseRecovery(backupText);
 if(file.sha256!==await verifiedSnapshotHash(candidate.entries))throw Error('Learning data changed or the backup does not match. Download and verify a fresh Recovery V2 before upgrading.');
 // No asynchronous gap between final snapshot check and atomic curriculum write.
 assertRetentionSnapshot(store,candidate.entries);
 try{store.setItem(RETENTION_PACKAGE_KEY,candidate.value)}
 catch(error){
  const quota=(error instanceof Error&&['QuotaExceededError','NS_ERROR_DOM_QUOTA_REACHED'].includes(error.name))
   ||(!!error&&typeof error==='object'&&'code' in error&&[22,1014].includes(Number(error.code)));
  throw Error(quota?'Storage is still too full to install the curriculum with Retention V3. Earlier content and learner data are unchanged. Keep the verified Recovery V2 file. Do not clear data.':'Retention V3 write failed. Keep the verified Recovery V2 file; the current browser data must be preserved.');
 }
 if(store.getItem(RETENTION_PACKAGE_KEY)!==candidate.value)throw Error('Curriculum write could not be verified. Keep the Recovery V2 file and stop saving until checked.');
 return {version:candidate.summary.targetVersion,protectedLessonCount:candidate.summary.protectedLessonCount,
  attempts:candidate.summary.attempts,notebook:candidate.summary.notebook,upgraded:candidate.summary.upgradeNeeded};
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
 if(await verifiedSnapshotHash(original)!==verifiedBackupSha256)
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
 const token=await verifiedSnapshotHash(inventory.entries);
 assertSameEmptyDraftSnapshot(store,inventory.entries);
 return {token,count:inventory.eligible.length,rows:inventory.eligible};
}
export async function removeEmptyFoundationDrafts(token:string,verifiedBackupSha256:string,confirmed:boolean):Promise<{removed:number}>{
 if(!confirmed||!token||!verifiedBackupSha256)throw Error('Preview, verified Recovery V2 backup and explicit confirmation are required.');
 const store=currentStore(),inventory=emptyDraftInventory(store);
 const actual=await verifiedSnapshotHash(inventory.entries);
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

/** Explicit single-version conversion, separate from lossless compaction.
 * A complete externally verified V2 remains the rollback/recovery source.
 * No network, automatic deletion or alteration of the current lesson attempts.
 */
const PACKAGE_KEY=PREFIX+':academic:packages';
const ownerSuffix=(owner:string,suffix:string)=>PREFIX+':owner:'+owner+':'+suffix;
async function singleVersionCandidate(store:Store){
 if(store.getItem(RECOVERY_MARKER))throw Error('Interrupted Recovery V2 detected. Complete recovery first.');
 assertNoUnknownEnglishKeys(store);
 const entries=entriesIn(store);
 assertSourceAvailable(entries);
 const raw=JSON.parse(entries.find(e=>e.key===PACKAGE_KEY)!.value);
 await verifyRetainedPackageDigests(raw);
 const packages=decodePackageDocument(raw).records;
 const source=activeCurriculum as unknown as Seed;
 const digest=await sourceDigest(source);
 if(validateSeed(source).length||source.schema_version!==activeRelease.version||digest!==activeRelease.canonicalSha256)
  throw Error('Published active curriculum could not be verified.');
 const existing=packages.find(p=>p.version===source.schema_version);
 if(existing&&(existing.archive||existing.digest!==digest||await sourceDigest(existing.source)!==digest))
  throw Error('Active local source conflicts with the published curriculum.');
 // Also support the device that could not import the current curriculum due
 // to quota: plan the replacement directly, without a temporary large write.
 const active=existing??{id:source.package_id,version:source.schema_version,digest,source,at:Date.parse(activeRelease.bundledAt)};
 if(!existing)packages.push(active);
 await verifyInteractiveRecord(active,sourceDigest);
 const owners=entries.filter(e=>e.key.endsWith(':academic-attempts')).map(e=>({
  owner:e.key.slice((PREFIX+':owner:').length,-':academic-attempts'.length),
  attempts:JSON.parse(e.value) as AcademicAttempt[],
 }));
 const plan=planSingleVersionHistory(packages,active,owners);
 const next=new Map(entries.map(e=>[e.key,e.value]));
 const summaries=plan.histories;
 for(const h of summaries){
  const removed=owners.find(o=>o.owner===h.owner)!.attempts.filter(a=>a.version!==active.version);
  if(!removed.length)continue;
  const removedIds=new Set(removed.map(a=>a.id));
  const evidenceIds=new Set(removed.flatMap(a=>a.evidence.filter(e=>e.source==='exercise').map(e=>e.id)));
  const oldEvidence=(e:unknown)=>{
   if(!e||typeof e!=='object')return false;
   const id=(e as {id?:string}).id;
   if(typeof id!=='string')return false;
   // Explicit owner-scoped canonical IDs, never match unrelated diagnostic rows.
   return (evidenceIds.has(id)&&(e as {source?:string}).source==='exercise')||[...removedIds].some(a=>id.startsWith('foundation:'+a+':')||id.startsWith('foundation-review:'+a+':'));
  };
  let removedEvidence=false;
  const scopePrefix=ownerSuffix(h.owner,'learner:');
  for(const e of entries.filter(e=>e.key.startsWith(scopePrefix)&&e.key.endsWith(':evidence'))){
   const list=JSON.parse(e.value);
   if(!Array.isArray(list))throw Error('Invalid learner evidence. Conversion blocked.');
   const kept=list.filter(r=>!oldEvidence(r));
   if(kept.length!==list.length){next.set(e.key,JSON.stringify(kept));removedEvidence=true;}
  }
  for(const e of entries.filter(e=>e.key.startsWith(scopePrefix)&&e.key.endsWith(':state'))){
   const state=JSON.parse(e.value);
   if(!state||typeof state!=='object'||Array.isArray(state))throw Error('Invalid learner state. Conversion blocked.');
   let changed=false;
   if(state.evidence!==undefined){
    if(!Array.isArray(state.evidence))throw Error('Invalid state evidence. Conversion blocked.');
    const kept=state.evidence.filter((r:unknown)=>!oldEvidence(r));
    if(kept.length!==state.evidence.length){state.evidence=kept;changed=true;}
   }
   // Derived caches only; diagnostic source, Writing Studio and all other
   // state stay untouched. loadLearnerState rebuilds from remaining evidence.
   if(changed||removedEvidence){delete state.learnerModel;delete state.learningPlan;next.set(e.key,JSON.stringify(state));}
  }
  // Unknown references must not be silently orphaned. This includes retained
  // attempts and independent learner/diagnostic/coach records.
  const attemptKey=ownerSuffix(h.owner,'academic-attempts');
  next.set(attemptKey,JSON.stringify(h.retained));
  for(const [key,value] of next){
   if(key===PACKAGE_KEY||!key.startsWith(ownerSuffix(h.owner,'')))continue;
   if([...removedIds].some(id=>value.includes(JSON.stringify(id))||value.includes('foundation:'+id+':')||value.includes('foundation-review:'+id+':')))
    throw Error('An independent record still references a historical attempt. No data changed.');
  }
  const historyKey=ownerSuffix(h.owner,'historical-results');
  const previous=next.has(historyKey)?JSON.parse(next.get(historyKey)!):[];
  const merged=mergeHistoricalResults(previous,h.historical);
  if(merged.length)next.set(historyKey,JSON.stringify(merged));
 }
 // One current package; encode using existing verified content codec.
 const hasChanges=plan.removedVersions.length>0||!existing;
 if(hasChanges)next.set(PACKAGE_KEY,JSON.stringify(await encodeRetainedPackages(plan.retainedPackages)));
 const proposed=[...next.entries()].map(([key,value])=>({key,value})).sort((a,b)=>a.key.localeCompare(b.key));
 const check=assertSourceAvailable(proposed);
 if(check.versions!==1||check.attempts!==summaries.reduce((n,h)=>n+h.retained.length,0))
  throw Error('Single-version source verification failed.');
 const token=await verifiedSnapshotHash(entries);
 assertSameEmptyDraftSnapshot(store,entries);
 const size=(rows:Entry[])=>rows.reduce((n,e)=>n+2*(e.key.length+e.value.length),0);
 return {entries,proposed,token,hasChanges,activeVersion:active.version,oldVersions:plan.removedVersions,
  drafts:summaries.reduce((n,h)=>n+h.discardedDrafts,0),submissions:summaries.reduce((n,h)=>n+h.discardedSubmitted,0),
  retainedAttempts:check.attempts,estimatedBeforeBytes:size(entries),estimatedAfterBytes:size(proposed)};
}
export async function previewSingleVersion(){
 const {entries:_entries,proposed:_proposed,...view}=await singleVersionCandidate(currentStore());
 return view;
}
export async function applySingleVersion(token:string,backupSha256:string,confirmed:boolean){
 if(!confirmed||!token||!/^[0-9a-f]{64}$/.test(backupSha256))throw Error('Preview, verified Recovery V2 and explicit confirmation are required.');
 const store=currentStore(),candidate=await singleVersionCandidate(store);
 if(candidate.token!==token||candidate.token!==backupSha256)throw Error('Data changed since preview or backup. Download and verify a new Recovery V2.');
 if(!candidate.hasChanges)return {removedVersions:0,drafts:0,submissions:0};
 assertSameEmptyDraftSnapshot(store,candidate.entries);
 const before=new Map(candidate.entries.map(e=>[e.key,e.value]));
 // Shrinking values first reduces quota risk before adding the summary.
 const changes=candidate.proposed.filter(e=>before.get(e.key)!==e.value)
  .sort((a,b)=>(a.value.length-(before.get(a.key)?.length??0))-(b.value.length-(before.get(b.key)?.length??0)));
 const touched:Entry[]=[];
 let marked=false;
 try{
  store.setItem(RECOVERY_MARKER,backupSha256);marked=true;
  for(const e of changes){touched.push(e);store.setItem(e.key,e.value);}
  if(JSON.stringify(entriesIn(store))!==JSON.stringify(candidate.proposed))throw Error('Conversion read-back mismatch.');
  store.removeItem(RECOVERY_MARKER);
  if(store.getItem(RECOVERY_MARKER)!==null)throw Error('Conversion marker could not be cleared.');
 }catch{
  let restored=true;
  for(const e of touched.reverse()){
   try{const v=before.get(e.key);if(v===undefined)store.removeItem(e.key);else store.setItem(e.key,v);}
   catch{restored=false;}
  }
  try{if(JSON.stringify(entriesIn(store))!==JSON.stringify(candidate.entries))restored=false;}catch{restored=false;}
  if(marked&&restored){try{store.removeItem(RECOVERY_MARKER);}catch{restored=false;}}
  throw Error(restored?'Conversion stopped; original data has been restored. Keep the verified Recovery V2.':'Conversion interrupted. Keep the verified Recovery V2 and restore using that exact file before saving.');
 }
 return {removedVersions:candidate.oldVersions.length,drafts:candidate.drafts,submissions:candidate.submissions};
}
export function readHistoricalResults(owner:string){
 const store=currentStore();
 if(store.getItem(RECOVERY_MARKER))throw Error('Interrupted Recovery V2 detected.');
 return validateHistoricalResults(JSON.parse(store.getItem(ownerSuffix(owner,'historical-results'))??'[]'));
}
