import {mapSeed,type AcademicAttempt,type AcademicPackage,type AcademicRepository,type FormativeReviewRecord} from '../../domain/academic';
import {englishNativeBrowserStore} from '../browser/lossless-browser-storage';
import {retainReferencedLessons,stripBundle,decodePackageDocument,encodeRetainedPackages,verifyRetainedPackageDigests,type StoredAcademicPackage,type RetentionSnapshot} from '../../domain/storage-retention';
import type {LearningRepository,LearnerState,Scope,Snapshot} from '../../domain/repository';
import type {DiagnosticV2,Evidence} from '../../domain/learning-model';
import {emptySelection,WRITING_COURSE_ID,type CourseSelection} from '../../domain/course-p1';

/**
 * Minimal Web Storage contract so the adapter can be tested without a browser.
 * Production static mode should pass window.localStorage.
 */
export interface BrowserKeyValueStorage {
  getItem(key:string):string|null;
  setItem(key:string,value:string):void;
  removeItem(key:string):void;
}

const DEFAULT_PREFIX='g-learning:english:v1';

function clone<T>(value:T):T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function readJSON<T>(storage:BrowserKeyValueStorage,key:string,fallback:T):T {
  const raw=storage.getItem(key);
  if(raw===null)return clone(fallback);
  try{return JSON.parse(raw) as T}
  catch{throw new Error('Local learning data is corrupted. Preserve this browser data and contact the project owner; do not clear or overwrite it.')}
}

function writeJSON(storage:BrowserKeyValueStorage,key:string,value:unknown){
  if(key.startsWith(DEFAULT_PREFIX+':')&&storage.getItem(DEFAULT_PREFIX+':recovery-pending-v2'))
    throw Error('Interrupted local recovery detected. Do not save until the original recovery is completed.');
  try{storage.setItem(key,JSON.stringify(value))}
  catch(error){
    if(error instanceof Error&&error.name==='QuotaExceededError')throw new Error('Could not save: this browser has no storage space available. This write did not complete. Keep your current work open and copy it before leaving.');
    throw error;
  }
}

function scopeKey(prefix:string,scope:Scope,bucket:string){
  return `${prefix}:owner:${encodeURIComponent(scope.ownerId)}:learner:${encodeURIComponent(scope.learnerId)}:${bucket}`;
}

function ownerKey(prefix:string,owner:string,bucket:string){
  return `${prefix}:owner:${encodeURIComponent(owner)}:${bucket}`;
}

/**
 * Phase G1 browser persistence for the existing LearningRepository contract.
 *
 * Semantics intentionally mirror D1 where practical:
 * - evidence / assessment / snapshot IDs are first-write-wins;
 * - account + learner namespaces are isolated;
 * - learner state preserves unknown legacy fields.
 *
 * This is local-device persistence, NOT cloud sync.
 */
export class BrowserLocalLearningRepository implements LearningRepository {
  constructor(
    private readonly storage:BrowserKeyValueStorage,
    private readonly prefix=DEFAULT_PREFIX,
  ){
    // Some independent pages/tests instantiate Repository(window.localStorage)
    // directly; all real browser repositories must share the same codec.
    if(typeof window!=='undefined'&&storage===window.localStorage)
      this.storage=englishNativeBrowserStore(window.localStorage);
  }

  async readState(scope:Scope):Promise<LearnerState|null>{
    const key=scopeKey(this.prefix,scope,'state');
    const raw=this.storage.getItem(key);
    return raw===null?null:readJSON<LearnerState>(this.storage,key,{});
  }

  async writeState(scope:Scope,state:LearnerState):Promise<void>{
    writeJSON(this.storage,scopeKey(this.prefix,scope,'state'),state);
  }

  async appendEvidence(scope:Scope,events:Evidence[]):Promise<void>{
    const key=scopeKey(this.prefix,scope,'evidence');
    const rows=readJSON<Evidence[]>(this.storage,key,[]);
    const seen=new Set(rows.map(row=>row.id));
    for(const event of events){
      if(!seen.has(event.id)){rows.push(clone(event));seen.add(event.id)}
    }
    rows.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
    writeJSON(this.storage,key,rows);
  }

  async readEvidence(scope:Scope):Promise<Evidence[]>{
    return readJSON<Evidence[]>(this.storage,scopeKey(this.prefix,scope,'evidence'),[]);
  }

  async readAssessments(scope:Scope):Promise<DiagnosticV2[]>{
    const rows=readJSON<DiagnosticV2[]>(this.storage,scopeKey(this.prefix,scope,'assessments'),[]);
    return rows.sort((a,b)=>(b.finishedAt??b.startedAt)-(a.finishedAt??a.startedAt));
  }

  async appendAssessment(scope:Scope,session:DiagnosticV2):Promise<void>{
    const key=scopeKey(this.prefix,scope,'assessments');
    const rows=readJSON<DiagnosticV2[]>(this.storage,key,[]);
    const id=session.sessionId??String(session.startedAt);
    if(!rows.some(row=>(row.sessionId??String(row.startedAt))===id))rows.push(clone(session));
    writeJSON(this.storage,key,rows);
  }

  async legacyImported(scope:Scope):Promise<boolean>{
    return this.storage.getItem(scopeKey(this.prefix,scope,'legacy-imported'))==='1';
  }

  async markLegacyImported(scope:Scope):Promise<void>{
    if(this.storage.getItem(this.prefix+':recovery-pending-v2'))throw Error('Interrupted local recovery detected.');
    this.storage.setItem(scopeKey(this.prefix,scope,'legacy-imported'),'1');
  }

  async appendSnapshot(scope:Scope,id:string,snapshot:Snapshot):Promise<void>{
    const key=scopeKey(this.prefix,scope,'snapshots');
    const rows=readJSON<{id:string;snapshot:Snapshot}[]>(this.storage,key,[]);
    if(!rows.some(row=>row.id===id))rows.push({id,snapshot:clone(snapshot)});
    writeJSON(this.storage,key,rows);
  }

  async readSnapshots(scope:Scope):Promise<Snapshot[]>{
    const rows=readJSON<{id:string;snapshot:Snapshot}[]>(this.storage,scopeKey(this.prefix,scope,'snapshots'),[]);
    return rows
      .sort((a,b)=>b.snapshot.at-a.snapshot.at||a.id.localeCompare(b.id))
      .map(row=>row.snapshot);
  }
}

/**
 * Phase G1 browser persistence for deterministic curriculum attempts.
 *
 * Curriculum packages are shared inside the browser profile; attempts are owner-scoped.
 * Large learner recordings are deliberately rejected in this localStorage adapter.
 * Speaking/audio blobs belong in the Phase G2 IndexedDB adapter.
 */
export class BrowserLocalAcademicRepository implements AcademicRepository {
  constructor(
    private readonly storage:BrowserKeyValueStorage,
    private readonly prefix=DEFAULT_PREFIX,
  ){
    if(typeof window!=='undefined'&&storage===window.localStorage)
      this.storage=englishNativeBrowserStore(window.localStorage);
  }
  private readonly derivedBundles=new Map<string,ReturnType<typeof mapSeed>>();
  private verifiedV3Input:string|null=null;

  private packagesKey(){return `${this.prefix}:academic:packages`}
  private attemptsKey(owner:string){return ownerKey(this.prefix,owner,'academic-attempts')}

  private storedDocument(){
    const raw=readJSON<unknown>(this.storage,this.packagesKey(),[]);
    return decodePackageDocument(raw);
  }

  private allBrowserAttempts():AcademicAttempt[]{
    // Never prune content when any owner-scoped attempt key may be unseen.
    // window.localStorage supports enumeration. Minimal test mocks do not:
    // they remain on the non-compacting legacy path until explicitly upgraded.
    const storage=this.storage as BrowserKeyValueStorage & {length?:number;key?:(index:number)=>string|null};
    if(typeof storage.length!=='number'||typeof storage.key!=='function')
      throw new Error('Cannot inventory every local learner. Curriculum compaction blocked.');
    const ownerPrefix=this.prefix+':owner:',suffix=':academic-attempts';
    const attempts:AcademicAttempt[]=[];
    for(let i=0;i<storage.length;i++){
      const key=storage.key(i);
      if(!key||!key.startsWith(ownerPrefix)||!key.endsWith(suffix))continue;
      const saved=readJSON<unknown>(this.storage,key,[]);
      if(!Array.isArray(saved)||saved.some(row=>!row||typeof row.version!=='string'||typeof row.lessonId!=='string'))
        throw new Error('Invalid stored attempts; curriculum compaction blocked.');
      attempts.push(...saved as AcademicAttempt[]);
    }
    return attempts;
  }

  private async retentionCandidate(format:2|3){
    const input=this.storage.getItem(this.packagesKey());
    const raw=input===null?[]:JSON.parse(input);
    const attempts=this.allBrowserAttempts();
    const decoded=decodePackageDocument(raw);
    const snapshot=retainReferencedLessons(decoded.records,attempts);
    await verifyRetainedPackageDigests(raw);
    const document=format===3||decoded.schema===3?await encodeRetainedPackages(snapshot.records):{schema:2,retention:true,records:snapshot.records};
    snapshot.estimatedBeforeBytes=(input??'').length*2;
    snapshot.estimatedAfterBytes=JSON.stringify(document).length*2;
    const tokenData=JSON.stringify({input,attempts,format});
    const bytes=new TextEncoder().encode(tokenData);
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const token=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    if(input!==this.storage.getItem(this.packagesKey())||JSON.stringify(attempts)!==JSON.stringify(this.allBrowserAttempts()))
      throw Error('Local attempts or curriculum changed. Preview again before compacting.');
    return {snapshot,token,document,input,attempts};
  }

  async previewRetention(format:2|3=2):Promise<Omit<RetentionSnapshot,'records'>&{token:string}>{
    const {snapshot,token}=await this.retentionCandidate(format);
    const {records:_records,...summary}=snapshot;
    return {...summary,token};
  }

  async compactRetention(token:string,confirmed:boolean,format:2|3=2):Promise<void>{
    if(!confirmed||!token)throw new Error('Explicit confirmation and current storage preview are required.');
    const current=await this.retentionCandidate(format);
    if(current.token!==token)throw new Error('Local attempts or curriculum changed. Preview again before compacting.');
    // One atomic replacement of only the curriculum key. No attempt data, owner
    // state or browser key is deleted; QuotaExceededError keeps the old value.
    if(current.input!==this.storage.getItem(this.packagesKey())||JSON.stringify(current.attempts)!==JSON.stringify(this.allBrowserAttempts()))
      throw Error('Local attempts or curriculum changed. Preview again before compacting.');
    writeJSON(this.storage,this.packagesKey(),current.document);
    this.derivedBundles.clear();
  }

  async packages():Promise<AcademicPackage[]>{
    const input=this.storage.getItem(this.packagesKey());
    let raw:unknown;
    try{raw=input===null?[]:JSON.parse(input)}
    catch{throw Error('Local curriculum data is corrupted. Preserve browser data; do not clear it.')}
    const doc=decodePackageDocument(raw);
    if(doc.schema===3&&input!==this.verifiedV3Input){
      await verifyRetainedPackageDigests(raw);
      if(input!==this.storage.getItem(this.packagesKey()))throw Error('Local curriculum changed; retry reading saved work.');
      this.verifiedV3Input=input;
    }
    const rows=doc.records as (StoredAcademicPackage & {bundle?:AcademicPackage['bundle']})[];
    // Older profiles may still contain full packages. Compact records retain the
    // immutable source/digest/version and reconstruct only the derived bundle.
    return rows.map((row):AcademicPackage=>{
      if(row.bundle!==undefined)return row as AcademicPackage;
      if(!Array.isArray(row.source?.lessons)||!row.source?.course?.id)
        throw new Error('Local curriculum package is incomplete. Preserve this browser data; do not clear it.');
      const key=row.version+'|'+row.digest;
      let bundle=this.derivedBundles.get(key);
      if(!bundle){bundle=mapSeed(row.source);this.derivedBundles.set(key,bundle);}
      // Fresh copies protect value semantics: downstream UI may transform data.
      return {...row,bundle:clone(bundle)};
    });
  }

  async addPackage(value:AcademicPackage):Promise<void>{
    const input=this.storage.getItem(this.packagesKey());
    const stored=this.storedDocument();
    const rows=await this.packages();
    const same=rows.find(row=>row.version===value.version);
    if(same){
      if(same.digest!==value.digest)throw new Error('Immutable curriculum version conflict in local storage.');
      return;
    }
    rows.push(clone(value));
    const serializable=rows.map(row=>{
      // Some early test fixtures have an intentionally empty content source.
      // Preserve those for the old test-only adapter path.
      if(!Array.isArray(row.source?.lessons)||!row.source?.course?.id)return row as StoredAcademicPackage;
      return stripBundle(row);
    });
    if(stored.retention){
      // After a learner has explicitly enabled retention, all future imports
      // preserve the same rule. Every attempt owner is inventoried first.
      const attempts=this.allBrowserAttempts();
      const compact=retainReferencedLessons(serializable,attempts);
      const document=stored.schema===3?await encodeRetainedPackages(compact.records):{schema:2,retention:true,records:compact.records};
      if(input!==this.storage.getItem(this.packagesKey())||JSON.stringify(attempts)!==JSON.stringify(this.allBrowserAttempts()))
        throw Error('Local attempts or curriculum changed. Preview again before importing.');
      writeJSON(this.storage,this.packagesKey(),document);
      this.derivedBundles.clear();
    }else{
      // Legacy profiles remain untouched until the user explicitly confirms
      // compaction. The derived bundle is not persisted twice.
      if(input!==this.storage.getItem(this.packagesKey()))
        throw Error('Local curriculum changed. Preview again before importing.');
      writeJSON(this.storage,this.packagesKey(),serializable);
    }
  }

  async attempts(owner:string):Promise<AcademicAttempt[]>{
    return readJSON<AcademicAttempt[]>(this.storage,this.attemptsKey(owner),[]);
  }

  async start(owner:string,value:AcademicAttempt):Promise<void>{
    this.assertNoRecording(value);
    const doc=this.storedDocument();
    if(doc.retention&&!doc.records.some(p=>p.id===value.packageId&&p.version===value.version&&p.source.lessons.some(l=>l.id===value.lessonId)))
      throw Error('Original curriculum is no longer present. Reload and start current practice.');
    const rows=readJSON<AcademicAttempt[]>(this.storage,this.attemptsKey(owner),[]);
    const same=rows.find(row=>row.id===value.id);
    if(same){
      if(same.lessonId!==value.lessonId||same.version!==value.version||same.parentId!==value.parentId)
        throw new Error('Attempt ID conflict in local storage.');
      return;
    }
    rows.push(clone(value));
    writeJSON(this.storage,this.attemptsKey(owner),rows);
  }

  async saveDraft(owner:string,id:string,patch:Partial<AcademicAttempt>):Promise<void>{
    this.assertNoRecording(patch);
    const rows=readJSON<AcademicAttempt[]>(this.storage,this.attemptsKey(owner),[]);
    const index=rows.findIndex(row=>row.id===id);
    if(index<0)throw new Error('Attempt not found in local storage.');
    const safe=clone(patch);
    delete safe.formativeReviews;
    rows[index]={...rows[index],...safe};
    writeJSON(this.storage,this.attemptsKey(owner),rows);
  }

  /** Trusted adapter validates the current saved pair and package synchronously.
   * Only the existing owner attempt key is written. */
  appendFormativeReview(owner:string,id:string,prepare:(attempts:AcademicAttempt[],packages:StoredAcademicPackage[])=>FormativeReviewRecord|null):'saved'|'unavailable'{
    if(this.storage.getItem(this.prefix+':recovery-pending-v2'))return 'unavailable';
    const key=this.attemptsKey(owner);
    const before=this.storage.getItem(key);
    const rows=readJSON<AcademicAttempt[]>(this.storage,key,[]);
    const matches=rows.filter(row=>row.id===id);
    if(matches.length!==1||!['pending_review','approved'].includes(matches[0].status))return 'unavailable';
    const packageRaw=this.storage.getItem(this.packagesKey());
    const record=prepare(clone(rows),clone(this.storedDocument().records));
    if(!record||!/^[-_A-Za-z0-9]{10,100}$/.test(record.id)||!Number.isSafeInteger(record.reviewedAt)||record.reviewedAt<0||!['en','vi'].includes(record.responseLanguage)||JSON.stringify(record).length>64000)return 'unavailable';
    const existing=matches[0].formativeReviews??[];
    if(!Array.isArray(existing))return 'unavailable';
    if(before!==this.storage.getItem(key)||packageRaw!==this.storage.getItem(this.packagesKey())||this.storage.getItem(this.prefix+':recovery-pending-v2'))return 'unavailable';
    const same=existing.filter(row=>row?.id===record.id);
    if(same.length)return same.length===1&&JSON.stringify(same[0])===JSON.stringify(record)?'saved':'unavailable';
    if(existing.length>=100)return 'unavailable';
    matches[0].formativeReviews=[...existing,clone(record)];
    writeJSON(this.storage,key,rows);
    return 'saved';
  }

  async finish(owner:string,value:AcademicAttempt):Promise<AcademicAttempt>{
    return this.replace(owner,value);
  }

  async approve(owner:string,value:AcademicAttempt):Promise<AcademicAttempt>{
    return this.replace(owner,value);
  }

  private async replace(owner:string,value:AcademicAttempt):Promise<AcademicAttempt>{
    this.assertNoRecording(value);
    const rows=readJSON<AcademicAttempt[]>(this.storage,this.attemptsKey(owner),[]);
    const index=rows.findIndex(row=>row.id===value.id);
    if(index<0)throw new Error('Attempt not found in local storage.');
    const next=clone(value);
    if(rows[index].formativeReviews!==undefined)next.formativeReviews=clone(rows[index].formativeReviews);
    else delete next.formativeReviews;
    rows[index]=next;
    writeJSON(this.storage,this.attemptsKey(owner),rows);
    return clone(next);
  }

  private assertNoRecording(value:Partial<AcademicAttempt>){
    if(value.audio?.data)throw new Error('Phase G1 localStorage does not store learner recordings. Use IndexedDB in static mode for audio.');
  }
}

export class BrowserCourseSelectionConflict extends Error{
  constructor(public current:CourseSelection){super('Course selection changed. Reload and try again.')}
}

export class BrowserLocalCourseSelectionRepository{
  constructor(
    private readonly storage:BrowserKeyValueStorage,
    private readonly prefix=DEFAULT_PREFIX,
  ){
    if(typeof window!=='undefined'&&storage===window.localStorage)
      this.storage=englishNativeBrowserStore(window.localStorage);
  }

  private key(ownerId:string){return ownerKey(this.prefix,ownerId,'course-selection')}

  private decode(raw:string|null):CourseSelection{
    if(raw===null)return emptySelection();
    let value:CourseSelection;
    try{value=JSON.parse(raw) as CourseSelection}
    catch{throw new Error('Local course selection is corrupted. Preserve this browser data and contact the project owner; do not clear or overwrite it.')}
    if(
      value.courseV1!==1||
      !Number.isSafeInteger(value.revision)||value.revision<1||
      ![null,WRITING_COURSE_ID].includes(value.activeCourseId)||
      typeof value.lastRequestId!=='string'
    )throw new Error('Invalid local course selection.');
    return value;
  }

  async read(ownerId:string):Promise<CourseSelection>{
    return this.decode(this.storage.getItem(this.key(ownerId)));
  }

  async select(ownerId:string,activeCourseId:string|null,expectedRevision:number,requestId:string):Promise<CourseSelection>{
    if(activeCourseId!==null&&activeCourseId!==WRITING_COURSE_ID)throw new Error('Course is unavailable');
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!/^[A-Za-z0-9_-]{8,120}$/.test(requestId))
      throw new Error('Invalid selection request');

    // All operations before this method returns are synchronous localStorage operations.
    // expectedRevision still protects stale UI writes; the dedicated key prevents broad
    // learner-state autosave from overwriting course selection.
    const previous=this.decode(this.storage.getItem(this.key(ownerId)));
    if(previous.lastRequestId===requestId){
      if(previous.activeCourseId===activeCourseId)return clone(previous);
      throw new BrowserCourseSelectionConflict(previous);
    }
    if(previous.revision!==expectedRevision)throw new BrowserCourseSelectionConflict(previous);

    const next:CourseSelection={
      courseV1:1,
      activeCourseId,
      revision:previous.revision+1,
      lastRequestId:requestId,
    };
    writeJSON(this.storage,this.key(ownerId),next);
    return clone(next);
  }
}

export function browserLocalRepositories(ownerId='local-family',learnerId='primary',storage?:BrowserKeyValueStorage){
  const selected=storage??(typeof window!=='undefined'?englishNativeBrowserStore(window.localStorage):undefined);
  if(!selected)throw new Error('Browser local storage is unavailable.');
  return {
    scope:{ownerId,learnerId} as Scope,
    learning:new BrowserLocalLearningRepository(selected),
    academic:new BrowserLocalAcademicRepository(selected),
    courses:new BrowserLocalCourseSelectionRepository(selected),
  };
}
