// Prospective read-only resolver for exact C2 text source packages. No release activation.
import {c2WritingSourceContract,c2WritingContractIds} from './writing-formative-c2-sources.mjs';
import {curriculumWritingContract,curriculumWritingContractIds,resolveCurriculumWritingSource} from './writing-formative-curriculum-sources.mjs';
export const curriculumReviewSupported=id=>c2WritingContractIds().includes(id)||curriculumWritingContractIds().includes(id);
import {prepareFormativeReview,validateFormativeReview} from './writing-formative-review.mjs';
import {verifiedLinkedListening} from '../domain/linked-writing-listening.ts';
import {resolveListeningAudio} from '../domain/foundation-audio.ts';
import audioManifest from '../content/foundation-audio.json' with {type:'json'};
import linkedWritingListening from '../content/linked-writing-listening.json' with {type:'json'};
function resolveC2SavedWriting(attempts,packages,request,policy,getContract,allowLinkedRevision=false,localReadOnly=false){
 const no=reason=>({status:"unavailable",reason,score:null,retryable:true});
 const nonempty=x=>typeof x==="string"&&x.trim().length>0;
 if(!localReadOnly&&(policy?.providerEligible!==true||request?.consent!==true))return no("review-not-authorized");
 if(!nonempty(policy.packageVersion)||!nonempty(policy.packageDigest)||!nonempty(request.attemptId))return no("missing-approved-package");
 const task=getContract(request.activityId);
 if(!task)return no("unsupported-task");
 const matches=attempts.filter(a=>a.id===request.attemptId);
 if(matches.length!==1)return no("saved-attempt-not-found");
 const a=matches[0];
 if(a.lessonId!==task.lessonId||a.version!==policy.packageVersion||!["pending_review","approved"].includes(a.status)||!Number.isFinite(a.submittedAt)||!nonempty(a.answers?.[request.activityId]))return no("saved-attempt-not-eligible");
 const pkgs=packages.filter(p=>p.id===a.packageId&&p.version===a.version&&p.digest===policy.packageDigest);
 if(pkgs.length!==1)return no("package-version-mismatch");
 const p=pkgs[0],lessonMatches=p.source?.lessons?.filter(l=>l.id===a.lessonId)??[],l=lessonMatches[0],questions=l?.activities?.filter(q=>q.id===request.activityId)??[],q=questions[0];
 if(lessonMatches.length!==1||questions.length!==1||l?.module!=="writing"||l.cefr_target!==(task.level??"C2")||q?.type!=="extended_response"||q.prompt!==task.prompt)return no("task-version-mismatch");
 const c2=task.level===undefined;let linkedAudio=null;
 if(!c2){
  if(!resolveCurriculumWritingSource(p.source,request.activityId))return no("source-version-mismatch");
  // A linked Listening attempt must be explicitly bound to this saved Writing
  // version. Do not infer that association from a recent attempt or text.
  if(task.audioBinding){
   const binding=linkedWritingListening[task.lessonId];
   if(!binding||binding.lessonId!==task.audioBinding.lessonId||binding.assetId!==task.audioBinding.assetId)return no("source-version-mismatch");
   const linked=p.source.lessons.find(l=>l.id===binding.lessonId),recording=resolveListeningAudio(binding.lessonId,linked?.audio_asset?.source_text,audioManifest[binding.lessonId]);
   if(!recording||!verifiedLinkedListening(attempts,a,a.linkedListeningAttemptId,linked,binding.assetId,recording.duration,a.submittedAt))return no("linked-media-not-verified");
   linkedAudio=linked.audio_asset.source_text;
  }
 }else{
 const explanation=l.explanation?.en;
 if(typeof explanation!=="string")return no("missing-source-context");
 const start=explanation.match(/\*\*CORE-3 — Independent (?:writing )?source bundle \(fictional\)\.\*\*/);
 if(!start||start.index===undefined)return no("missing-source-context");
 const from=start.index+start[0].length,stop=explanation.indexOf("**CORE-4 —",from);
 if(stop<from)return no("missing-source-context");
 let section=explanation.slice(from,stop).trim();
 const duplicate=request.activityId+" — "+task.prompt;
 if(section.endsWith(duplicate))section=section.slice(0,-duplicate.length).trim();
 if(section!==task.sourceText)return no("source-version-mismatch");
 }
 if(task.media&&(l.audio_asset?.source_text!==task.media.source||l.audio_asset?.requires_real_playback!==true||a.playbackCompleted!==true))return no("media-not-verified");
 // Existing attempts have a single response field. Do not infer revision evidence or
 // conflate a retake with a saved V1/V2 pair. Full reassessment needs structured persistence.
 if(!allowLinkedRevision&&(request.revisionSubmitted===true||a.parentId))return no("structured-revision-context-required");
 // Only the repository-owned immutable parent chain can establish V1/V2.
 // Never accept a previous draft, a revision flag, or a task/source from editable request fields.
 let revision={revisionSubmitted:false};
 if(allowLinkedRevision){
  const valid=row=>row&&nonempty(row.id)&&nonempty(row.rootId)&&row.rootId===a.rootId&&row.lessonId===a.lessonId&&row.packageId===a.packageId&&row.version===a.version&&["pending_review","approved"].includes(row.status)&&Number.isFinite(row.createdAt)&&Number.isFinite(row.submittedAt)&&row.createdAt<=row.submittedAt&&nonempty(row.answers?.[request.activityId])&&(!task.media||row.playbackCompleted===true);
  if(!valid(a))return no("saved-revision-chain-invalid");
  const seen=new Set([a.id]);let child=a,previous=null;
  while(child.parentId!==undefined){
   if(!nonempty(child.parentId)||seen.has(child.parentId))return no("saved-revision-chain-invalid");
   const found=attempts.filter(row=>row.id===child.parentId);
   if(found.length!==1||!valid(found[0])||found[0].submittedAt>child.createdAt)return no("saved-revision-chain-invalid");
   const parent=found[0];seen.add(parent.id);
   previous??=parent;child=parent;
  }
  if(child.id!==a.rootId)return no("saved-revision-chain-invalid");
  const mode=c2?"pair":task.revisionMode;
  if(mode==="baselineOnly")revision={revisionSubmitted:true,previousText:task.baselineText,baselineIsLessonSource:true};
  else if(mode==="note")revision={revisionSubmitted:true}; // required note is part of the saved combined response; no invented note or V1
  else if(mode==="pair"){
   if(request.revisionSubmitted===true&&!previous)return no("structured-revision-context-required");
   if(previous)revision={revisionSubmitted:true,previousDraftId:previous.id,previousText:previous.answers[request.activityId]};
  }
 }
 // Local review exposes only approved task requirements, never provider input or hidden sources.
 if(localReadOnly)return {status:'local-review',requirements:[...task.requirements],target:task.level??'C2'};
 return {status:"resolved",snapshot:{activityId:request.activityId,draftId:a.id,taskVersion:a.version,sourceVersion:p.digest,rubricVersion:"SLE-WRI-R1",draft:a.answers[request.activityId],task:task.prompt,requirements:[...task.requirements],sources:c2?(task.media?[task.sourceText,task.media.source]:[task.sourceText]):[...task.sources,...(linkedAudio?[linkedAudio]:[]),...(task.wordBank?["Approved Word Bank (phrases only): "+task.wordBank.join("; ")]:[])],...(task.media||linkedAudio?{mediaVerifiedForSavedAttempt:true}:{}),...(linkedAudio?{linkedListeningAttemptId:a.linkedListeningAttemptId}:{}),ownershipVerified:true,saved:true,consent:true,providerEligible:true,responseLanguage:request.responseLanguage==="vi"?"vi":"en",...revision}};
}
export const resolveC2InitialWriting=(attempts,packages,request,policy)=>resolveC2SavedWriting(attempts,packages,request,policy,c2WritingSourceContract);

// Prospective integration only. readOwned must use the existing owner-scoped
// AcademicRepository, and readPolicy must be trusted release/provider policy.
// No storage writes here: a later UI/repository consumer owns persistence.
export const resolveC2LinkedWriting=(attempts,packages,request,policy)=>resolveC2SavedWriting(attempts,packages,request,policy,id=>c2WritingSourceContract(id)??curriculumWritingContract(id),true);
async function runLinkedReview(readOwned,readPolicy,request,provider,reviewId,clock){
 const no=reason=>({status:"unavailable",reason,score:null,retryable:true});
 try{
  const selected={activityId:request?.activityId,attemptId:request?.attemptId,consent:request?.consent,responseLanguage:request?.responseLanguage,revisionSubmitted:request?.revisionSubmitted};
  const read=async()=>{const {attempts,packages}=await readOwned();return resolveC2LinkedWriting(attempts,packages,selected,await readPolicy())};
  const first=await read();
  if(first.status!=="resolved")return first;
  if(!provider?.available)return no("provider-unavailable");
  const prepared=prepareFormativeReview(first.snapshot);
  if(prepared.status!=="prepared")return prepared;
  const result=await provider.generate(prepared.request);
  const latest=await read();
  if(latest.status!=="resolved"||JSON.stringify(latest.snapshot)!==JSON.stringify(first.snapshot))return no("saved-context-changed");
  const validated=validateFormativeReview(prepared,result);
  if(validated.status!=="validated"||reviewId===undefined)return validated;
  const reviewedAt=clock();
  if(!validRecordId(reviewId)||!Number.isSafeInteger(reviewedAt)||reviewedAt<0)return no("invalid-review-identity");
  const record={id:reviewId,reviewedAt,responseLanguage:first.snapshot.responseLanguage,result:validated};
  if(JSON.stringify(record).length>64000)return no("review-too-large");
  return {status:"ready-to-save",pending:{snapshot:first.snapshot,record}};
 }catch{return no("review-unavailable")}
}

export const reviewC2LinkedWriting=(readOwned,readPolicy,request,provider)=>runLinkedReview(readOwned,readPolicy,request,provider);
const validRecordId=id=>typeof id==="string"&&/^[A-Za-z0-9_-]{10,100}$/.test(id);
// Pending is transient. Save retry does not accept a provider and never sends again.
export function requestC2ReviewForStorage(readOwned,readPolicy,request,provider,reviewId,clock=Date.now){
 if(!validRecordId(reviewId))return Promise.resolve({status:"unavailable",reason:"invalid-review-identity",score:null,retryable:true});
 return runLinkedReview(readOwned,readPolicy,request,provider,reviewId,clock);
}
function validateSavedRecord(snapshot,record){
 try{
  if(!record||Object.keys(record).length!==4||!validRecordId(record.id)||!Number.isSafeInteger(record.reviewedAt)||record.reviewedAt<0||record.responseLanguage!==snapshot.responseLanguage||JSON.stringify(record).length>64000)return false;
  const result=record.result;
  const prepared=prepareFormativeReview(snapshot);
  const valid=validateFormativeReview(prepared,{provider:result?.provider,model:result?.model,result:{provenance:result?.provenance,criteria:result?.feedback}});
  return valid.status==="validated"&&JSON.stringify(valid)===JSON.stringify(result);
 }catch{return false}
}
export function prepareC2ReviewAppend(attempts,packages,policy,pending){
 try{
  const expected=pending?.snapshot,record=pending?.record;
  if(!expected||!record)return null;
  const current=resolveC2LinkedWriting(attempts,packages,{activityId:expected.activityId,attemptId:expected.draftId,consent:expected.consent,responseLanguage:expected.responseLanguage},policy);
  if(current.status!=="resolved"||JSON.stringify(current.snapshot)!==JSON.stringify(expected)||!validateSavedRecord(current.snapshot,record))return null;
  return record;
 }catch{return null}
}
// Historical readback is not permission to send data. The approved package
// identity is still required; no provider is involved.
export function readC2ReviewHistory(attempts,packages,approvedPackage,attemptId,activityId){
 try{
  const matches=attempts.filter(row=>row.id===attemptId);
  if(matches.length!==1)return {records:[],invalid:0};
  const stored=matches[0].formativeReviews;
  if(stored===undefined)return {records:[],invalid:0};
  if(!Array.isArray(stored))return {records:[],invalid:1};
  const records=[];let invalid=0;const seen=new Set();
  // An attempt may contain two independently reviewed Writing activities.
  // Validate sibling reviews against their own saved response; do not label a
  // valid review of another question as corrupt or show it in this history.
  const resolve=(id,recordLanguage)=>resolveC2LinkedWriting(attempts,packages,{attemptId,activityId:id,consent:true,responseLanguage:recordLanguage},{packageVersion:approvedPackage?.packageVersion,packageDigest:approvedPackage?.packageDigest,providerEligible:true});
  for(const record of stored){
   if(seen.has(record?.id)){invalid++;continue;}
   const current=resolve(activityId,record?.responseLanguage);
   if(current.status==="resolved"&&validateSavedRecord(current.snapshot,record)){
    seen.add(record.id);records.push(JSON.parse(JSON.stringify(record)));continue;
   }
   const sibling=record?.result?.provenance?.activityId;
   if(sibling!==activityId&&curriculumReviewSupported(sibling)&&Object.hasOwn(matches[0].answers??{},sibling)){
    const other=resolve(sibling,record?.responseLanguage);
    if(other.status==="resolved"&&validateSavedRecord(other.snapshot,record)){seen.add(record.id);continue;}
   }
   invalid++;
  }
  return {records,invalid};
 }catch{return {records:[],invalid:1}}
}

// Construct in the trusted runtime, never from editable lesson/answer fields.
// The isolated test package is not authorization to enable a live provider.
export function createC2ReviewSession(repository,owner,selection,readPolicy,provider,makeId,clock=Date.now){
 const {attemptId,activityId}=selection;
 const readOwned=async()=>({attempts:await repository.attempts(owner),packages:await repository.packages()});
 let busy=false,pending=null,epoch=0;
 const currentPolicy=async token=>{const value=await readPolicy();return token===epoch?value:{...value,providerEligible:false}};
 const unavailable=reason=>({status:"unavailable",reason});
 async function load(){
  const {attempts,packages}=await readOwned(),policy=await readPolicy();
  const current=readC2ReviewHistory(attempts,packages,policy,attemptId,activityId);
  const matches=attempts.filter(a=>a.id===attemptId),parentId=matches.length===1?matches[0].parentId:undefined;
  const previous=parentId?readC2ReviewHistory(attempts,packages,policy,parentId,activityId):{records:[],invalid:0};
  const a=previous.records.at(-1),b=current.records.at(-1);
  const x=a?.result,y=b?.result;
  // Both histories have already revalidated their original owned saved
  // attempts, entire ancestry, task/source, evidence and numeric scores.
  // Non-pair rubrics intentionally do not send a previous draft to the AI.
  // Compare their text criteria using the persisted parent link, not a V
  // criterion or provider-supplied ancestry. Retakes have no parent link.
  const textCriteria=result=>result.score.criteria.filter(c=>c.id!=="V");
  const comparable=x&&y&&parentId===x.provenance.draftId&&attemptId===y.provenance.draftId&&
   (y.provenance.revisionMode!=="pair"||y.provenance.previousDraftId===parentId)&&
   x.provenance.activityId===y.provenance.activityId&&x.provenance.taskVersion===y.provenance.taskVersion&&x.provenance.sourceVersion===y.provenance.sourceVersion&&x.provenance.rubricVersion===y.provenance.rubricVersion&&x.score.level===y.score.level&&x.score.textWeight===y.score.textWeight&&
   JSON.stringify(textCriteria(x).map(c=>[c.id,c.weight]))===JSON.stringify(textCriteria(y).map(c=>[c.id,c.weight]));
  const readiness=resolveC2LinkedWriting(attempts,packages,{attemptId,activityId,consent:true},policy);
  const eligible=!!provider?.available&&readiness.status==="resolved";
  const local=resolveC2SavedWriting(attempts,packages,{attemptId,activityId},policy,id=>c2WritingSourceContract(id)??curriculumWritingContract(id),true,true);
  const selfReview=local.status==='local-review'?{requirements:local.requirements,target:local.target}:null;
  const comparison=comparable?{before:x.score.textScore,after:y.score.textScore,caution:x.model!==y.model||a.responseLanguage!==b.responseLanguage,
   criteria:textCriteria(x).map((c,i)=>{const previous=x.feedback.find(f=>f.id===c.id),current=y.feedback.find(f=>f.id===c.id);return {id:c.id,before:c.band,after:textCriteria(y)[i].band,previousAction:previous.repair,previousFeedback:{kind:previous.kind,reason:previous.reason,evidence:previous.evidence},currentFeedback:{kind:current.kind,reason:current.reason,evidence:current.evidence,repair:current.repair}}})}:null;
  return {...current,eligible,unavailableReason:readiness.status==="resolved"?null:readiness.reason,comparison,selfReview};
 }
 async function save(token){
  if(token!==epoch||!pending)return unavailable("no-pending-review");
  // Bind the append target to the exact prepared submission, independently
  // of the selection and repository callback. Do not use a client-provided ID.
  if(pending.snapshot.draftId!==attemptId||pending.snapshot.activityId!==activityId)return unavailable("selection-changed");
  try{
   const policy=await currentPolicy(token);
   if(token!==epoch)return unavailable("selection-changed");
   const result=repository.appendFormativeReview(owner,attemptId,(attempts,packages)=>prepareC2ReviewAppend(attempts,packages,policy,pending));
   if(result!=="saved")return {status:"save-pending",reason:"saved-context-changed"};
   pending=null;return {status:"saved"};
  }catch{return {status:"save-pending",reason:"storage-unavailable"}}
 }
 async function request(responseLanguage,consent){
  if(busy||pending)return unavailable("review-already-pending");
  busy=true;const token=epoch;
  try{
   const reply=await requestC2ReviewForStorage(readOwned,()=>currentPolicy(token),{attemptId,activityId,consent,responseLanguage},provider,makeId(),clock);
   if(token!==epoch)return unavailable("selection-changed");
   if(reply.status!=="ready-to-save")return reply;
   pending=reply.pending;return await save(token);
  }catch{return unavailable("review-unavailable")}
  finally{busy=false}
 }
 async function retrySave(){
  if(busy)return unavailable("review-already-pending");
  busy=true;try{return await save(epoch)}finally{busy=false}
 }
 return {load,request,retrySave,discard(){if(!busy)pending=null;},invalidate(){epoch++;pending=null;}};
}

// Bind the Foundation route to the selected saved package, not UI prompt or text.
// A historical or locally imported package can be read but cannot authorize a
// new external request. Only the existing reviewed active-release identity can.
export function createC2FoundationReviewSession(repository,owner,selection,readRelease,provider,makeId,clock=Date.now){
 const readPolicy=async()=>{
  const matches=(await repository.attempts(owner)).filter(a=>a.id===selection.attemptId);
  if(matches.length!==1)return {providerEligible:false,packageVersion:'',packageDigest:''};
  const a=matches[0];
  const packages=(await repository.packages()).filter(p=>p.id===a.packageId&&p.version===a.version);
  if(packages.length!==1)return {providerEligible:false,packageVersion:'',packageDigest:''};
  const p=packages[0],release=await readRelease();
  return {packageVersion:p.version,packageDigest:p.digest,providerEligible:provider?.available===true&&release?.version===p.version&&release?.canonicalSha256===p.digest};
 };
 return createC2ReviewSession(repository,owner,selection,readPolicy,provider,makeId,clock);
}
