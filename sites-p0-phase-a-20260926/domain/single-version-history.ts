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
   if(!Number.isFinite(at)||at<0)fail('invalid submission time');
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
   if(a.status==='approved'&&a.review?.source==='adult-review'){
    const {reviewedAt,scores}=a.review;
    if(!Number.isFinite(reviewedAt)||reviewedAt<0||Object.values(scores).some(n=>!Number.isFinite(n)))fail('invalid approved review');
    if(!row.lastApprovedReview||reviewedAt>=row.lastApprovedReview.at)
     row.lastApprovedReview={at:reviewedAt,scores:{...scores}};
   }
   historical.set(a.lessonId,row);
  }
  return {owner,retained,historical:[...historical.values()].sort((a,b)=>a.lessonId.localeCompare(b.lessonId)),discardedDrafts,discardedSubmitted};
 });
 return {activeVersion:active.version,retainedPackages:[active],removedVersions:packages.filter(p=>p.version!==active.version).map(p=>p.version),histories};
}
