// Prospective read-only resolver for exact C2 text source packages. No release activation.
import {c2WritingSourceContract} from './writing-formative-c2-sources.mjs';
function resolveC2SavedWriting(attempts,packages,request,policy,getContract){
 const no=reason=>({status:"unavailable",reason,score:null,retryable:true});
 const nonempty=x=>typeof x==="string"&&x.trim().length>0;
 if(policy?.providerEligible!==true||request?.consent!==true)return no("review-not-authorized");
 if(!nonempty(policy.packageVersion)||!nonempty(policy.packageDigest)||!nonempty(request.attemptId))return no("missing-approved-package");
 const task=getContract(request.activityId);
 if(!task)return no("unsupported-task");
 const matches=attempts.filter(a=>a.id===request.attemptId);
 if(matches.length!==1)return no("saved-attempt-not-found");
 const a=matches[0];
 if(a.lessonId!==task.lessonId||a.version!==policy.packageVersion||!["pending_review","approved"].includes(a.status)||!Number.isFinite(a.submittedAt)||!nonempty(a.answers?.[request.activityId]))return no("saved-attempt-not-eligible");
 const pkgs=packages.filter(p=>p.id===a.packageId&&p.version===a.version&&p.digest===policy.packageDigest);
 if(pkgs.length!==1)return no("package-version-mismatch");
 const p=pkgs[0],l=p.source?.lessons?.find(l=>l.id===a.lessonId),q=l?.activities?.find(q=>q.id===request.activityId);
 if(l?.module!=="writing"||l.cefr_target!=="C2"||q?.type!=="extended_response"||q.prompt!==task.prompt)return no("task-version-mismatch");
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
 // Existing attempts have a single response field. Do not infer revision evidence or
 // conflate a retake with a saved V1/V2 pair. Full reassessment needs structured persistence.
 if(request.revisionSubmitted===true||a.parentId)return no("structured-revision-context-required");
 return {status:"resolved",snapshot:{activityId:request.activityId,draftId:a.id,taskVersion:a.version,sourceVersion:p.digest,rubricVersion:"SLE-WRI-R1",draft:a.answers[request.activityId],task:task.prompt,requirements:[...task.requirements],sources:[task.sourceText],ownershipVerified:true,saved:true,consent:true,providerEligible:true,responseLanguage:request.responseLanguage==="vi"?"vi":"en",revisionSubmitted:false}};
}
export const resolveC2InitialWriting=(attempts,packages,request,policy)=>resolveC2SavedWriting(attempts,packages,request,policy,c2WritingSourceContract);
