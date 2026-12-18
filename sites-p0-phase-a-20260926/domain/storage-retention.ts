import {compareVersions,type AcademicAttempt,type AcademicPackage,type SeedLesson} from './academic';

/**
 * Content retention V2 is a local browser optimization, not a CEFR assessment.
 * Only the latest complete package is kept. Earlier versions preserve each
 * lesson referenced by a real attempt, including its question keys, rubric,
 * audio source and authored explanation. Attempt objects are NEVER rewritten.
 */
export type StoredAcademicPackage=Omit<AcademicPackage,'bundle'>&{archive?:'referenced-lessons'};
export type AcademicPackageDocumentV2={
 schema:2;retention:true;records:StoredAcademicPackage[];
};
// The storage document is versioned independently of curriculum versions.
type DigestRecord=Omit<StoredAcademicPackage,'source'>&{
 source:Omit<StoredAcademicPackage['source'],'lessons'>&{lessons:string[]};
};
export type AcademicPackageDocumentV3={
 schema:3;retention:true;records:DigestRecord[];lessonsByDigest:Record<string,SeedLesson>;
};
const digestPattern=/^[0-9a-f]{64}$/;
const canonical=(v:unknown):unknown=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'
 ?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,x])=>[k,canonical(x)])):v;
async function lessonDigest(lesson:SeedLesson):Promise<string>{
 const bytes=new TextEncoder().encode(JSON.stringify(canonical(lesson)));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
/** Preserve version metadata, source order, keys and rubric dependencies; only
 * byte-equivalent canonical lesson payloads share a content address. */
export async function encodeRetainedPackages(records:readonly StoredAcademicPackage[]):Promise<AcademicPackageDocumentV3>{
 const pool:Record<string,SeedLesson>={};
 const canonicalByDigest=new Map<string,string>();
 const encoded:DigestRecord[]=[];
 for(const row of records){
  const links:string[]=[];
  for(const lesson of row.source.lessons){
   const content=JSON.stringify(canonical(lesson));
   const digest=await lessonDigest(lesson);
   const previous=canonicalByDigest.get(digest);
   if(previous!==undefined&&previous!==content)throw Error('Curriculum lesson digest collision; storage unchanged.');
   if(previous===undefined){canonicalByDigest.set(digest,content);pool[digest]=JSON.parse(JSON.stringify(lesson));}
   links.push(digest);
  }
  encoded.push({...stripBundle(row),source:{...row.source,lessons:links}});
 }
 const doc:AcademicPackageDocumentV3={schema:3,retention:true,records:encoded,lessonsByDigest:pool};
 const decoded=decodePackageDocument(doc).records;
 if(JSON.stringify(canonical(decoded))!==JSON.stringify(canonical(records.map(stripBundle))))
  throw Error('Curriculum retention round-trip failed; storage unchanged.');
 return doc;
}
/** Independent hash verification for backup/restore and explicit migration.
 * Normal local reads also retain the lossless storage envelope checksum. */
export async function verifyRetainedPackageDigests(raw:unknown):Promise<void>{
 if(!raw||typeof raw!=='object'||(raw as AcademicPackageDocumentV3).schema!==3)return;
 decodePackageDocument(raw);
 const doc=raw as AcademicPackageDocumentV3;
 for(const [digest,lesson] of Object.entries(doc.lessonsByDigest))
  if(await lessonDigest(lesson)!==digest)throw Error('Stored curriculum lesson digest mismatch. Preserve browser data.');
}
export type RetentionSnapshot={
 activeVersion:string;beforeVersions:string[];retainedVersions:string[];
 protectedLessonCount:number;discardedUnreferencedVersions:number;
 estimatedBeforeBytes:number;estimatedAfterBytes:number;
 records:StoredAcademicPackage[];
};
export function stripBundle(packageValue:AcademicPackage|StoredAcademicPackage):StoredAcademicPackage{
 const {bundle:_derived,...row}=packageValue as AcademicPackage;
 return JSON.parse(JSON.stringify(row)) as StoredAcademicPackage;
}
export function decodePackageDocument(raw:unknown):{retention:boolean;schema:1|2|3;records:StoredAcademicPackage[]}{
 if(Array.isArray(raw))return {retention:false,schema:1,records:raw as StoredAcademicPackage[]};
 if(raw&&typeof raw==='object'&&(raw as AcademicPackageDocumentV2).schema===2
    &&(raw as AcademicPackageDocumentV2).retention===true
    &&Array.isArray((raw as AcademicPackageDocumentV2).records))
   return {retention:true,schema:2,records:(raw as AcademicPackageDocumentV2).records};
 if(raw&&typeof raw==='object'&&(raw as AcademicPackageDocumentV3).schema===3){
  const doc=raw as AcademicPackageDocumentV3;
  const fail=()=>{throw Error('Invalid retained curriculum lesson references. Preserve browser data.');};
  if(doc.retention!==true||!Array.isArray(doc.records)||!doc.lessonsByDigest||typeof doc.lessonsByDigest!=='object'||Array.isArray(doc.lessonsByDigest))return fail();
  const used=new Set<string>();
  const versions=new Set<string>();
  const records=doc.records.map(row=>{
   if(!row||typeof row.version!=='string'||versions.has(row.version)||!Array.isArray(row.source?.lessons))return fail();
   versions.add(row.version);
   const ids=new Set<string>();
   const lessons=row.source.lessons.map(digest=>{
    if(typeof digest!=='string'||!digestPattern.test(digest)||!Object.hasOwn(doc.lessonsByDigest,digest))return fail();
    const lesson=doc.lessonsByDigest[digest];
    if(!lesson||typeof lesson.id!=='string'||!Array.isArray(lesson.activities)||ids.has(lesson.id))return fail();
    ids.add(lesson.id);used.add(digest);
    return JSON.parse(JSON.stringify(lesson)) as SeedLesson;
   });
   return {...row,source:{...row.source,lessons}};
  });
  if(used.size!==Object.keys(doc.lessonsByDigest).length)return fail();
  return {retention:true,schema:3,records};
 }
 throw new Error('Unknown local curriculum storage format. Do not clear browser data.');
}
export function retainReferencedLessons(
 packages:readonly StoredAcademicPackage[],
 attempts:readonly Pick<AcademicAttempt,'version'|'lessonId'>[]
):RetentionSnapshot{
 if(!packages.length)throw new Error('Cannot compact missing curriculum content.');
 const latest=[...packages].sort((a,b)=>compareVersions(b.version,a.version))[0];
 const byVersion=new Map<string,StoredAcademicPackage>();
 for(const row of packages){
  if(!row||typeof row.version!=='string'||!Array.isArray(row.source?.lessons)
    ||typeof row.digest!=='string')throw new Error('Invalid stored curriculum; compaction blocked.');
  if(byVersion.has(row.version))throw new Error('Duplicate stored curriculum version; compaction blocked.');
  byVersion.set(row.version,row);
 }
 const protectedLessons=new Map<string,Set<string>>();
 for(const a of attempts){
  const source=byVersion.get(a.version);
  if(!source||!source.source.lessons.some(l=>l.id===a.lessonId))
   throw new Error('A saved attempt has missing original lesson content. Compaction blocked; do not reset learner data.');
  let ids=protectedLessons.get(a.version);
  if(!ids){ids=new Set();protectedLessons.set(a.version,ids)}
  ids.add(a.lessonId);
 }
 const selected:StoredAcademicPackage[]=[];
 for(const row of [...packages].sort((a,b)=>compareVersions(a.version,b.version))){
  if(row.version===latest.version){
   if(row.archive)throw new Error('Latest curriculum was archived; cannot compact an incomplete active package.');
   selected.push(stripBundle(row));continue;
  }
  const ids=protectedLessons.get(row.version);
  if(!ids?.size)continue;
  const archivedLessons=row.source.lessons.filter(l=>ids.has(l.id));
  if(archivedLessons.length!==ids.size)throw new Error('Missing protected lesson while compacting.');
  selected.push({...stripBundle(row),
   source:{...row.source,lessons:JSON.parse(JSON.stringify(archivedLessons))},
   archive:'referenced-lessons'});
 }
 const beforeVersions=packages.map(p=>p.version);
 return {
  activeVersion:latest.version,beforeVersions,retainedVersions:selected.map(p=>p.version),
  protectedLessonCount:[...protectedLessons.values()].reduce((n,ids)=>n+ids.size,0),
  discardedUnreferencedVersions:beforeVersions.length-selected.length,
  estimatedBeforeBytes:JSON.stringify(packages).length*2,
  estimatedAfterBytes:JSON.stringify({schema:2,retention:true,records:selected}).length*2,
  records:selected
 };
}
