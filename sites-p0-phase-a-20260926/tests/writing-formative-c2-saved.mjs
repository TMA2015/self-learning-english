import assert from 'node:assert/strict';
import {c2WritingSourceContract as get,c2WritingContractIds as ids} from '../ai/writing-formative-c2-sources.mjs';
import {resolveC2InitialWriting} from '../ai/writing-formative-c2-saved.mjs';
function check(assert,get,resolve,ids){
 const clone=x=>JSON.parse(JSON.stringify(x));
 for(const id of ids){
  const t=get(id),request={activityId:id,attemptId:"synthetic-c2-v1",consent:true};
  const policy={providerEligible:true,packageVersion:"fixture",packageDigest:"synthetic-package"};
  const a={id:request.attemptId,lessonId:t.lessonId,packageId:"foundation",version:policy.packageVersion,status:"pending_review",submittedAt:1,answers:{[id]:"Synthetic learner response, not an actual assessment."}};
  const marker="**CORE-3 — Independent source bundle (fictional).**";
  const p={id:a.packageId,version:a.version,digest:policy.packageDigest,source:{lessons:[{id:a.lessonId,module:"writing",cefr_target:"C2",activities:[{id,type:"extended_response",prompt:t.prompt}],explanation:{en:"**CORE-2 — Teach/model.** Do not send this model.\n\n"+marker+"\n"+t.sourceText+"\n\n**CORE-4 — Feedback/repair.**"}}]}};
  const run=(aa=[a],pp=[p],rr=request,pol=policy)=>resolve(aa,pp,rr,pol);
  const v=run();
  assert(v.status==="resolved","resolve "+id);
  assert(v.snapshot.sources[0]===t.sourceText,"exact source");
  assert(v.snapshot.task===t.prompt,"exact task");
  assert(v.snapshot.revisionSubmitted===false,"revision pending");
  assert(!JSON.stringify(v.snapshot).includes("Do not send this model"),"no model");
  const dup=clone(p);dup.source.lessons[0].explanation.en=dup.source.lessons[0].explanation.en.replace("\n\n**CORE-4",`\n\n${id} — ${t.prompt}\n\n**CORE-4`);
  assert(run([a],[dup]).status==="resolved","duplicate prompt layout");
  const bad=clone(p);bad.source.lessons[0].explanation.en=bad.source.lessons[0].explanation.en.replace(t.sourceText,t.sourceText+" Extra claim.");
  assert(run([a],[bad]).reason==="source-version-mismatch","source mismatch");
  const wrong=clone(p);wrong.source.lessons[0].activities[0].prompt+=" Changed.";
  assert(run([a],[wrong]).reason==="task-version-mismatch","task mismatch");
  assert(run([a],[p],{...request,consent:false}).status==="unavailable","consent");
  assert(run([a],[p],request,{...policy,packageDigest:"wrong"}).status==="unavailable","digest");
  assert(run([a],[p],{...request,activityId:"WRI-C2-05"}).status==="unavailable","audio excluded");
  assert(run([{...a,parentId:"prior"}]).reason==="structured-revision-context-required","no inferred V1");
  assert(run([a],[p],{...request,revisionSubmitted:true}).reason==="structured-revision-context-required","no fake V score");
 }
}
check((ok,msg)=>assert.ok(ok,msg),get,resolveC2InitialWriting,ids());
console.log('C2 initial saved-source resolution PASS (synthetic package only)');
