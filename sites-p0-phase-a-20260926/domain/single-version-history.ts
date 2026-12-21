import {compareVersions,type AcademicAttempt} from './academic';
import type {StoredAcademicPackage} from './storage-retention';

/** Read-only proposal. Not a migration, grade, evidence record or recoverable attempt. */
export type HistoricalLessonResult={
 lessonId:string;submitted:number;pendingReview:number;objectiveAttempts:number;
 objectiveCorrect:number;objectiveTotal:number;
 lastObjective?:{at:number;correct:number;total:number};
 lastApprovedReview?:{at:number;scores:Record<string,number>};
};
type OwnerHistory={
 owner:string;retained:AcademicAttempt[];historical:HistoricalLessonResult[];
 discardedDrafts:number;discardedSubmitted:number;
};
export function planSingleVersionHistory(
 packages:readonly StoredAcademicPackage[],
 active:StoredAcademicPackage,
 owners:readonly {owner:string;attempts:readonly AcademicAttempt[]}[]
){
 const fail=(reason:string):never=>{throw Error('Single-version preview blocked: '+reason+'. No data changed.');};
 const byVersion=new Map<string,StoredAcademicPackage>();
 for(const p of packages){
  if(!/^\d+\.\d+\.\d+$/.test(p.version)||compareVersions(p.version,active.version)>0)fail('unexpected curriculum version');
  if(byVersion.has(p.version))fail('duplicate curriculum version');
  if(new Set(p.source.lessons.map(l=>l.id)).size!==p.source.lessons.length)fail('duplicate lesson ID');
  byVersion.set(p.version,p);
 }
 const current=byVersion.get(active.version);
 if(!current||current.id!==active.id||current.digest!==active.digest||current.archive||active.archive||
    JSON.stringify(current.source)!==JSON.stringify(active.source))fail('complete active package not verified');
 const activeIds=new Set(active.source.lessons.map(l=>l.id));
 const ownerIds=new Set<string>();
 const histories:OwnerHistory[]=owners.map(({owner,attempts})=>{
  if(!owner||ownerIds.has(owner))fail('duplicate or missing owner');
  ownerIds.add(owner);
  const ids=new Map<string,AcademicAttempt>();
  for(const a of attempts){
   if(!a.id||ids.has(a.id))fail('duplicate or missing attempt ID');
   const p=byVersion.get(a.version);
   if(!p||p.id!==a.packageId||!p.source.lessons.some(l=>l.id===a.lessonId))fail('attempt source missing');
   if(!['started','scored','pending_review','approved','unassessed'].includes(a.status))fail('unknown attempt status');
   ids.set(a.id,a);
  }
  const retained=attempts.filter(a=>a.version===active.version);
  const retainedIds=new Set(retained.map(a=>a.id));
  for(const a of retained){
   for(const ref of [a.rootId,a.parentId,a.linkedListeningAttemptId]){
    if(ref&&!retainedIds.has(ref))fail('current attempt depends on removed or missing attempt');
   }
  }
  const historical=new Map<string,HistoricalLessonResult>();
  let discardedDrafts=0,discardedSubmitted=0;
  const old=attempts.filter(a=>a.version!==active.version).sort((a,b)=>(a.submittedAt??a.createdAt)-(b.submittedAt??b.createdAt)||a.id.localeCompare(b.id));
  for(const a of old){
   if(!activeIds.has(a.lessonId))fail('historical lesson absent from current curriculum');
   if(a.status==='started'){discardedDrafts++;continue;}
   const at=a.submittedAt??a.createdAt;
   if(!Number.isSafeInteger(at)||at<0)fail('invalid submission time');
   discardedSubmitted++;
   const row=historical.get(a.lessonId)??{lessonId:a.lessonId,submitted:0,pendingReview:0,objectiveAttempts:0,objectiveCorrect:0,objectiveTotal:0};
   row.submitted++;
   if(a.status==='pending_review')row.pendingReview++;
   if(['scored','pending_review','approved'].includes(a.status)){
    let correct=0,total=0;
    const seen=new Set<string>();
    // Match derivePracticeProgress: exclude format-only and duplicate results.
    for(const r of a.results??[]){
     if(seen.has(r.id))continue;
     if(r.outcome==='format-only'){seen.add(r.id);continue;}
     if(typeof r.correct!=='boolean')continue;
     seen.add(r.id);total++;correct+=Number(r.correct);
    }
    if(total){
     row.objectiveAttempts++;row.objectiveCorrect+=correct;row.objectiveTotal+=total;
     row.lastObjective={at,correct,total};
    }
   }
   if(a.status==='approved'&&a.review?.source==='adult-review'&&byVersion.get(a.version)!.source.lessons.find(l=>l.id===a.lessonId)?.module==='writing'){
    const {reviewedAt,scores}=a.review;
    if(!Number.isSafeInteger(reviewedAt)||reviewedAt<0||Object.values(scores).some(n=>!Number.isFinite(n)||n<0||n>4))fail('invalid approved review');
    if(!row.lastApprovedReview||reviewedAt>=row.lastApprovedReview.at)
     row.lastApprovedReview={at:reviewedAt,scores:{...scores}};
   }
   historical.set(a.lessonId,row);
  }
  return {owner,retained,historical:[...historical.values()].sort((a,b)=>a.lessonId.localeCompare(b.lessonId)),discardedDrafts,discardedSubmitted};
 });
 return {activeVersion:active.version,retainedPackages:[active],removedVersions:packages.filter(p=>p.version!==active.version).map(p=>p.version),histories};
}

/** A bounded, non-evidence ledger; no attempt IDs, versions, answer text or feedback. */
export function validateHistoricalResults(value:unknown):HistoricalLessonResult[]{
 if(!Array.isArray(value))throw Error('Invalid historical result summary.');
 const ids=new Set<string>();
 const count=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0;
 const only=(o:object,keys:string[])=>Object.keys(o).every(k=>keys.includes(k));
 for(const row of value){
  if(!row||typeof row!=='object'||!only(row,['lessonId','submitted','pendingReview','objectiveAttempts','objectiveCorrect','objectiveTotal','lastObjective','lastApprovedReview'])||
     typeof row.lessonId!=='string'||!/^[-A-Z0-9]+$/.test(row.lessonId)||ids.has(row.lessonId)||
     ![row.submitted,row.pendingReview,row.objectiveAttempts,row.objectiveCorrect,row.objectiveTotal].every(count)||
     row.submitted<1||row.pendingReview>row.submitted||row.objectiveAttempts>row.submitted||row.objectiveCorrect>row.objectiveTotal||
     row.objectiveAttempts>row.objectiveTotal||Boolean(row.lastObjective)!==Boolean(row.objectiveAttempts))
   throw Error('Invalid historical result summary.');
  ids.add(row.lessonId);
  const last=row.lastObjective;
  if(last&&(!only(last,['at','correct','total'])||![last.at,last.correct,last.total].every(count)||last.total<1||last.correct>last.total||last.total>row.objectiveTotal||last.correct>row.objectiveCorrect))
   throw Error('Invalid historical objective result.');
  const review=row.lastApprovedReview;
  if(review&&(!only(review,['at','scores'])||!count(review.at)||!review.scores||typeof review.scores!=='object'||Array.isArray(review.scores)||
   !Object.entries(review.scores).every(([k,n])=>/^[A-Za-z_]+$/.test(k)&&typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=4)))
   throw Error('Invalid historical approved review.');
 }
 return value;
}
export function mergeHistoricalResults(previous:unknown,added:HistoricalLessonResult[]):HistoricalLessonResult[]{
 const rows=new Map(validateHistoricalResults(previous).map(r=>[r.lessonId,{...r}]));
 for(const r of validateHistoricalResults(added)){
  const old=rows.get(r.lessonId);
  if(!old){rows.set(r.lessonId,{...r});continue;}
  const newest=<T extends {at:number}>(a:T|undefined,b:T|undefined)=>!a||b&&b.at>=a.at?b:a;
  rows.set(r.lessonId,{lessonId:r.lessonId,submitted:old.submitted+r.submitted,pendingReview:old.pendingReview+r.pendingReview,
   objectiveAttempts:old.objectiveAttempts+r.objectiveAttempts,objectiveCorrect:old.objectiveCorrect+r.objectiveCorrect,objectiveTotal:old.objectiveTotal+r.objectiveTotal,
   lastObjective:newest(old.lastObjective,r.lastObjective),lastApprovedReview:newest(old.lastApprovedReview,r.lastApprovedReview)});
 }
 return validateHistoricalResults([...rows.values()].sort((a,b)=>a.lessonId.localeCompare(b.lessonId)));
}
