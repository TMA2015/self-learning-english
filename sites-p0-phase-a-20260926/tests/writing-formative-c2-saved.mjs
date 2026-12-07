import assert from 'node:assert/strict';
import {c2WritingSourceContract as get,c2WritingContractIds as allIds} from '../ai/writing-formative-c2-sources.mjs';
import {resolveC2InitialWriting,resolveC2LinkedWriting as resolveLinked,reviewC2LinkedWriting as reviewLinked,requestC2ReviewForStorage,prepareC2ReviewAppend,readC2ReviewHistory,createC2ReviewSession,createC2FoundationReviewSession} from '../ai/writing-formative-c2-saved.mjs';
const ids=()=>allIds().filter(id=>!get(id).media);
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

// Linked V1/V2 uses existing attempt ancestry; never infer a pair from retakes.
for(const id of ids()){
 const t=get(id),policy={providerEligible:true,packageVersion:"fixture",packageDigest:"synthetic-package"};
 const a={id:"synthetic-v1",rootId:"synthetic-v1",lessonId:t.lessonId,packageId:"foundation",version:policy.packageVersion,status:"pending_review",createdAt:1,submittedAt:2,answers:{[id]:"Earlier wording."}};
 const b={...a,id:"synthetic-v2",parentId:a.id,createdAt:3,submittedAt:4,answers:{[id]:"Revised wording. I explain the change."}};
 const p={id:a.packageId,version:a.version,digest:policy.packageDigest,source:{lessons:[{id:a.lessonId,module:"writing",cefr_target:"C2",activities:[{id,type:"extended_response",prompt:t.prompt}],explanation:{en:"**CORE-3 — Independent source bundle (fictional).**\n"+t.sourceText+"\n**CORE-4 — Repair.**"}}]}};
 const req={activityId:id,attemptId:b.id,consent:true,previousText:"Injected previous text",revisionNote:"Injected note"};
 const run=(rows=[a,b],request=req,pol=policy)=>resolveLinked(rows,[p],request,pol);
 const resolved=run();assert.equal(resolved.status,"resolved");assert.equal(resolved.snapshot.previousDraftId,a.id);assert.equal(resolved.snapshot.previousText,a.answers[id]);assert.equal(resolved.snapshot.draft,b.answers[id]);assert.equal(resolved.snapshot.revisionSubmitted,true);assert.equal(resolved.snapshot.revisionNote,undefined);
 assert.equal(run([a,b],{...req,attemptId:a.id}).snapshot.revisionSubmitted,false);
 assert.equal(run([a,b],{...req,attemptId:a.id,revisionSubmitted:true}).status,"unavailable");
 const independent={...b,rootId:b.id};delete independent.parentId;
 assert.equal(run([a,independent]).snapshot.revisionSubmitted,false);
 for(const rows of [[b],[a,a,b],[{...a,rootId:"other"},b],[{...a,status:"started"},b],[{...a,version:"older"},b],[{...a,packageId:"different"},b],[{...a,submittedAt:5},b],[{...a,parentId:b.id},b],[a,{...b,parentId:b.id}],[a,{...b,rootId:"other"}],[{...a,answers:{}},b]])assert.equal(run(rows).status,"unavailable");
 let calls=0,rows=[a,b],currentPolicy=policy,mutate=()=>{};
 const provider={available:true,async generate(request){calls++;const i=request.input;
  const result={provider:"firebase-ai-logic",model:"synthetic-only",result:{provenance:i.provenance,criteria:i.active.map(k=>({id:k,band:4,kind:"strength",evidence:k==="V"?{before:{field:"previousText",quote:"Earlier wording."},after:{field:"draft",quote:"Revised wording."}}:{field:"draft",quote:"Revised wording."},reason:"Synthetic fixture",repair:"Check your change."}))}};
  mutate();return result;}};
 const execute=()=>reviewLinked(async()=>({attempts:rows,packages:[p]}),async()=>currentPolicy,req,provider);
 const result=await execute();assert.equal(result.status,"validated");assert.equal(result.score.textScore,80);assert.equal(result.score.finalScore,80);assert.equal(result.proficiencyWeight,0);
 mutate=()=>{rows=[a,{...b,answers:{[id]:"Changed while waiting."}}]};assert.equal((await execute()).reason,"saved-context-changed");
 rows=[a,b];mutate=()=>{currentPolicy={...policy,providerEligible:false}};assert.equal((await execute()).reason,"saved-context-changed");
 const before=calls;assert.equal((await execute()).status,"unavailable");assert.equal(calls,before);
 currentPolicy=policy;mutate=()=>{};
 const pending=await requestC2ReviewForStorage(async()=>({attempts:rows,packages:[p]}),async()=>policy,req,provider,"review-test-0001",()=>100);
 assert.equal(pending.status,"ready-to-save");
 const record=prepareC2ReviewAppend(rows,[p],policy,pending.pending);
 assert.equal(record.id,"review-test-0001");assert.equal(record.result.score.finalScore,80);
 const wrong=JSON.parse(JSON.stringify(pending.pending));wrong.record.result.score.finalScore=99;
 assert.equal(prepareC2ReviewAppend(rows,[p],policy,wrong),null);
 assert.equal(prepareC2ReviewAppend(rows,[p],{...policy,providerEligible:false},pending.pending),null);
 assert.equal(prepareC2ReviewAppend([a,{...b,answers:{[id]:"Different."}}],[p],policy,pending.pending),null);
 const saved=[a,{...b,formativeReviews:[record]}];
 assert.equal(readC2ReviewHistory(saved,[p],policy,b.id,id).records.length,1);
 assert.equal(readC2ReviewHistory(saved,[p],{...policy,providerEligible:false},b.id,id).records.length,1);
 assert.equal(readC2ReviewHistory(saved,[p],{...policy,packageDigest:"wrong"},b.id,id).invalid,1);
 assert.equal(readC2ReviewHistory([a,{...b,formativeReviews:[wrong.record]}],[p],policy,b.id,id).invalid,1);
 assert.equal(readC2ReviewHistory(saved,[p],policy,a.id,id).records.length,0);
 assert.equal(readC2ReviewHistory([a,{...b,formativeReviews:[record,record]}],[p],policy,b.id,id).invalid,1);
 const noCall=calls;prepareC2ReviewAppend(rows,[p],policy,pending.pending);assert.equal(calls,noCall);
}
console.log("C2 linked saved review contract PASS (synthetic provider only)");

// Exercise the bound consumer with a simulated repository. Browser storage is
// checked separately by the existing real Chromium and repository harnesses.
for(const id of ids()){
 const t=get(id),policy={providerEligible:true,packageVersion:"fixture",packageDigest:"synthetic-package"};
 const a={id:"synthetic-v1",rootId:"synthetic-v1",lessonId:t.lessonId,packageId:"foundation",version:policy.packageVersion,status:"pending_review",createdAt:1,submittedAt:2,answers:{[id]:"Earlier wording."}};
 const b={...a,id:"synthetic-v2",parentId:a.id,createdAt:3,submittedAt:4,answers:{[id]:"Revised wording."}};
 const p={id:a.packageId,version:a.version,digest:policy.packageDigest,source:{lessons:[{id:a.lessonId,module:"writing",cefr_target:"C2",activities:[{id,type:"extended_response",prompt:t.prompt}],explanation:{en:"**CORE-3 — Independent source bundle (fictional).**\n"+t.sourceText+"\n**CORE-4 — Repair.**"}}]}};
 let rows=[a,b],calls=0,serial=0,fail=false,eligible=true;
 const repo={async attempts(owner){assert.equal(owner,"fixture-owner");return rows},async packages(){return [p]},appendFormativeReview(owner,attemptId,prepare){assert.equal(owner,"fixture-owner");if(fail)throw Error("quota");const rec=prepare(rows,[p]);if(!rec)return "unavailable";assert.equal(rec.result.provenance.draftId,attemptId);rows=rows.map(a=>a.id===attemptId?{...a,formativeReviews:[...(a.formativeReviews??[]),rec]}:a);return "saved"}};
 const provider={available:true,async generate(request){calls++;const i=request.input,band=i.revisionSubmitted?4:3;return {provider:"firebase-ai-logic",model:"synthetic-only",result:{provenance:i.provenance,criteria:i.active.map(k=>({id:k,band,kind:"strength",evidence:k==="V"?{before:{field:"previousText",quote:"Earlier wording."},after:{field:"draft",quote:"Revised wording."}}:{field:"draft",quote:i.draft},reason:"Synthetic fixture",repair:"Check your change."}))}}}};
 const session=attemptId=>createC2ReviewSession(repo,"fixture-owner",{attemptId,activityId:id},()=>({...policy,providerEligible:eligible}),provider,()=>"review-fixture-"+String(++serial),()=>100);
 const first=session(a.id),second=session(b.id);
 assert.equal((await first.load()).records.length,0);
 assert.equal((await first.request("en",false)).status,"unavailable");assert.equal(calls,0);
 assert.equal((await first.request("en",true)).status,"saved");assert.equal(calls,1);
 fail=true;assert.equal((await second.request("en",true)).status,"save-pending");assert.equal(calls,2);
 assert.equal((await second.load()).records.length,0);
 assert.equal((await second.request("en",true)).status,"unavailable");assert.equal(calls,2);
 fail=false;assert.equal((await second.retrySave()).status,"saved");assert.equal(calls,2);
 const reopened=session(b.id);const history=await reopened.load();
 assert.equal(history.records.length,1);assert.deepEqual({...history.comparison,criteria:undefined},{before:60,after:80,caution:false,criteria:undefined});assert.deepEqual(history.comparison.criteria.map(c=>[c.id,c.before,c.after]),history.records[0].result.score.criteria.filter(c=>c.id!=="V").map(c=>[c.id,3,4]));assert.ok(history.comparison.criteria.every(c=>c.previousAction==="Check your change."));
 // Invalidate while provider response is in flight; neither save nor display stale data.
 let release;
 const slow={available:true,async generate(request){const i=request.input;await new Promise(resolve=>{release=resolve});return provider.generate(request)}};
 const interrupted=createC2ReviewSession(repo,"fixture-owner",{attemptId:b.id,activityId:id},()=>({...policy,providerEligible:eligible}),slow,()=>"review-cancel-"+String(++serial),()=>101);
 const work=interrupted.request("en",true);
 for(let i=0;i<50&&!release;i++)await Promise.resolve();
 assert.ok(release,"provider started");interrupted.invalidate();release();
 assert.equal((await work).status,"unavailable");assert.equal((await reopened.load()).records.length,1);
 // Exercise the same release-aware session factory as the actual Foundation route.
 let activeDecl={version:p.version,canonicalSha256:p.digest};
 const native=createC2FoundationReviewSession(repo,'fixture-owner',{attemptId:b.id,activityId:id},()=>activeDecl,provider,()=>"review-native-"+String(++serial),()=>102);
 assert.equal((await native.load()).eligible,true);
 assert.equal((await native.load()).records.length,1);
 activeDecl={...activeDecl,canonicalSha256:'wrong'};const heldCalls=calls;
 assert.equal((await native.load()).eligible,false);
 assert.equal((await native.load()).records.length,1);
 assert.equal((await native.request('en',true)).status,'unavailable');assert.equal(calls,heldCalls);
 activeDecl={version:p.version,canonicalSha256:p.digest};
 assert.equal((await native.request('en',true)).status,'saved');assert.equal(calls,heldCalls+1);
 const callCount=calls;
 eligible=false;assert.equal((await reopened.load()).eligible,false);assert.equal((await reopened.load()).records.length,2);
 assert.equal((await reopened.request("en",true)).status,"unavailable");assert.equal(calls,callCount);
}
console.log("C2 bound review session PASS (simulated repository/provider)");

// Integrated report: actual candidate projection; no review before both saved attempts have verified audio.
import fs from 'node:fs';
{
const integrated=JSON.parse(fs.readFileSync(new URL('../content/curriculum-1.34.0-candidate.json',import.meta.url),'utf8'));
const activityId='WRI-C2-05-Q1',task=get(activityId),p={id:integrated.package_id,version:integrated.schema_version,digest:'isolated-candidate',source:integrated};
const policy={providerEligible:true,packageVersion:p.version,packageDigest:p.digest};
const a={id:'media-fixture-v1',rootId:'media-fixture-v1',lessonId:task.lessonId,packageId:p.id,version:p.version,status:'pending_review',createdAt:1,submittedAt:2,answers:{[activityId]:'Independent response one.'},playbackCompleted:true};
const b={...a,id:'media-fixture-v2',parentId:a.id,createdAt:3,submittedAt:4,answers:{[activityId]:'Independent revised response.'}};
const req={activityId,attemptId:b.id,consent:true};
const run=(rows=[a,b],pkg=p,request=req,pol=policy)=>resolveLinked(rows,[pkg],request,pol);
assert.equal(run().status,'resolved');assert.equal(run().snapshot.mediaVerifiedForSavedAttempt,true);assert.equal(run().snapshot.sources[1],task.media.source);
assert.equal(run([{...a,playbackCompleted:false},b]).status,'unavailable');assert.equal(run([a,{...b,playbackCompleted:false}]).reason,'media-not-verified');
const altered=JSON.parse(JSON.stringify(p));altered.source.lessons.find(l=>l.id===task.lessonId).audio_asset.source_text+=' changed';assert.equal(run([a,b],altered).reason,'media-not-verified');
assert.equal(run([a,b],p,{...req,consent:false}).status,'unavailable');assert.equal(run([a,b],p,req,{...policy,providerEligible:false}).status,'unavailable');
console.log('C2 integrated report source and V1/V2 playback boundary PASS (synthetic saved attempts only)');
}

// Actual candidate, all non-C2 tasks, same owner-bound session and append path.
import {curriculumWritingContractIds,curriculumWritingContract} from '../ai/writing-formative-curriculum-sources.mjs';
import {curriculumReviewSupported} from '../ai/writing-formative-c2-saved.mjs';
import {prepareFormativeReview} from '../ai/writing-formative-review.mjs';
{
const source=JSON.parse(fs.readFileSync(new URL('../content/curriculum-1.34.0-candidate.json',import.meta.url),'utf8'));
const p={id:source.package_id,version:source.schema_version,digest:'isolated-candidate',source};
const policy={providerEligible:true,packageVersion:p.version,packageDigest:p.digest};
let passed=0,mediaPassed=0;
for(const id of curriculumWritingContractIds()){
 const task=curriculumWritingContract(id),a={id:'nonc2-saved-first',rootId:'nonc2-saved-first',lessonId:task.lessonId,packageId:p.id,version:p.version,status:'pending_review',createdAt:1,submittedAt:2,answers:{[id]:'Synthetic response. Revision note: I checked the claim.'}},b={...a,id:'nonc2-saved-second',parentId:a.id,createdAt:3,submittedAt:4,answers:{[id]:'Synthetic revised response. Revision note: I clarified the claim.'}};
 let rows=[a,b],calls=0,fail=false;
 const req={activityId:id,attemptId:b.id,consent:true,previousText:'injected',revisionNote:'injected'};
 assert.equal(curriculumReviewSupported(id),true);
 let resolved=resolveLinked(rows,[p],req,policy);
 const repo={async attempts(owner){assert.equal(owner,'synthetic-owner');return rows},async packages(){return [p]},appendFormativeReview(owner,attemptId,prepare){assert.equal(owner,'synthetic-owner');if(fail)throw Error('quota');const rec=prepare(rows,[p]);if(!rec)return 'unavailable';assert.equal(rec.result.provenance.draftId,attemptId);rows=rows.map(x=>x.id===attemptId?{...x,formativeReviews:[...(x.formativeReviews??[]),rec]}:x);return 'saved'}};
 const provider={available:true,async generate(request){calls++;const i=request.input;return {provider:'firebase-ai-logic',model:'synthetic-only',result:{provenance:i.provenance,criteria:i.active.map(k=>({id:k,band:3,kind:'strength',evidence:k==='V'&&['pair','baseline'].includes(i.revisionMode)?{before:{field:'previousText',quote:i.previousText},after:{field:'draft',quote:i.draft}}:{field:'draft',quote:i.draft},reason:'Synthetic fixture',repair:'Check the evidence.'}))}}}};
 const session=createC2FoundationReviewSession(repo,'synthetic-owner',{attemptId:b.id,activityId:id},()=>({version:p.version,canonicalSha256:p.digest}),provider,()=> 'review-nonc2-0001',()=>100);
 if(task.audioBinding){
  assert.equal(resolved.reason,'linked-media-not-verified');assert.equal((await session.load()).eligible,false);assert.equal((await session.request('en',true)).status,'unavailable');assert.equal(calls,0);
  const linked=source.lessons.find(x=>x.id===task.audioBinding.lessonId),lid='linked-listening-0001';
  const listening={id:lid,lessonId:linked.id,packageId:p.id,version:p.version,status:'scored',createdAt:-100000,playStartedAt:-90000,playToken:'synthetic-play',playbackCompleted:true,submittedAt:0,answers:Object.fromEntries(linked.activities.map(q=>[q.id,q.answer.correct_option_id])),results:linked.activities.map(q=>({id:q.id,correct:true})),evidence:linked.activities.map(q=>({questionId:q.id,source:'exercise',activityId:'foundation:'+linked.id,skill:'Listening',at:0,raw:{contentId:q.id,contentVersion:p.version,packageId:p.id,answer:q.answer.correct_option_id,correct:true,playbackCompleted:true}}))};
  const selected={...b,linkedListeningAttemptId:lid};
  for(const bad of [{...listening,status:'unassessed'},{...listening,playbackCompleted:false},{...listening,version:'older'},{...listening,lessonId:'LIS-wrong'},{...listening,submittedAt:5},{...listening,playStartedAt:-1},{...listening,evidence:[]},{...listening,results:[]}])assert.equal(resolveLinked([a,selected,bad],[p],req,policy).reason,'linked-media-not-verified');
  assert.equal(resolveLinked([a,selected,listening,listening],[p],req,policy).reason,'linked-media-not-verified');
  rows=[a,b,listening];assert.equal(resolveLinked(rows,[p],{...req,linkedListeningAttemptId:lid},policy).reason,'linked-media-not-verified');
  rows=[a,selected,listening];resolved=resolveLinked(rows,[p],req,policy);assert.equal(resolved.status,'resolved');assert.equal(resolved.snapshot.mediaVerifiedForSavedAttempt,true);assert.equal(resolved.snapshot.sources[1],linked.audio_asset.source_text);mediaPassed++;
 }
 assert.equal(resolved.status,'resolved',id);assert.equal(resolved.snapshot.draft,b.answers[id]);assert.equal(resolved.snapshot.revisionNote,undefined);
 if(task.revisionMode==='baselineOnly'){assert.equal(resolved.snapshot.previousText,task.baselineText);assert.equal(resolved.snapshot.baselineIsLessonSource,true);assert.equal(resolved.snapshot.previousDraftId,undefined);}
 else if(task.revisionMode==='pair'){assert.equal(resolved.snapshot.previousDraftId,a.id);assert.equal(resolved.snapshot.previousText,a.answers[id]);}
 else {assert.equal(resolved.snapshot.previousText,undefined);assert.equal(resolved.snapshot.revisionSubmitted,task.revisionMode==='note');}
 const prepared=prepareFormativeReview(resolved.snapshot);assert.equal(prepared.status,'prepared',id);
 if(task.wordBank){assert.ok(prepared.request.input.sources[0].includes(task.wordBank[0]));assert.ok(!prepared.request.input.active.includes('F'));}
 const local=await session.load();assert.equal(local.eligible,true);assert.deepEqual(local.selfReview,{requirements:task.requirements,target:task.level});assert.equal((await session.request('en',false)).status,'unavailable');assert.equal(calls,0);
 fail=true;assert.equal((await session.request('en',true)).status,'save-pending',id);assert.equal(calls,1);fail=false;
 assert.equal((await session.retrySave()).status,'saved',id);assert.equal(calls,1);const history=await session.load();assert.equal(history.records.length,1);assert.equal(history.records[0].result.score.textScore,60);assert.equal(history.records[0].result.proficiencyWeight,0);
 if(['WRI-A1-02-Q5','WRI-C1-02-Q1','WRI-B2-09-Q1'].includes(id)){
  const prior=createC2FoundationReviewSession(repo,'synthetic-owner',{attemptId:a.id,activityId:id},()=>({version:p.version,canonicalSha256:p.digest}),provider,()=> 'review-nonc2-v1-0001',()=>99);
  assert.equal((await prior.request('vi',true)).status,'saved');
  const comparison=(await session.load()).comparison;assert.ok(comparison,id+' valid parent with no provider-supplied pair');
  assert.equal(comparison.before,60);assert.equal(comparison.after,60);assert.equal(comparison.caution,true);assert.ok(comparison.criteria.every(c=>c.id!=='V'&&c.before===3&&c.after===3&&c.previousAction==='Check the evidence.'));
  const original=rows;rows=rows.map(row=>row.id===b.id?{...row,parentId:undefined,rootId:row.id}:row);assert.equal((await session.load()).comparison,null,'independent retake cannot compare');rows=original;
  for(const c of comparison.criteria){assert.equal(c.previousFeedback.evidence.quote,a.answers[id]);assert.equal(c.currentFeedback.evidence.quote,b.answers[id]);assert.equal(c.currentFeedback.repair,'Check the evidence.');}
  provider.available=false;const offline=await session.load();assert.ok(offline.comparison,'saved comparison remains available offline');assert.deepEqual(offline.selfReview,{requirements:task.requirements,target:task.level});assert.equal(offline.eligible,false);const beforeCalls=calls;assert.equal((await session.request('en',true)).status,'unavailable');assert.equal(calls,beforeCalls);provider.available=true;
 }passed++;
}
assert.equal(passed,52);assert.equal(mediaPassed,3);console.log('Curriculum non-C2 shared saved review PASS: 52 tasks; 3 exact linked Listening proofs; synthetic provider and repository only');
}

// Multi-response lesson: reviews belong to an activity, not just an attempt.
{
 const source=JSON.parse(fs.readFileSync(new URL('../content/curriculum-1.34.0-candidate.json',import.meta.url),'utf8'));
 const p={id:source.package_id,version:source.schema_version,digest:'isolated-candidate',source};
 const ids=['WRI-A2-01-Q3','WRI-A2-01-Q7'];
 const a={id:'multi-writing-0001',rootId:'multi-writing-0001',lessonId:'WRI-A2-01',packageId:p.id,version:p.version,status:'pending_review',createdAt:1,submittedAt:2,answers:{[ids[0]]:'Visit the garden on Saturday.',[ids[1]]:'Bring a notebook on Tuesday.'}};
 const policy={providerEligible:true,packageVersion:p.version,packageDigest:p.digest};
 let rows=[a];
 const provider={available:true,async generate(request){const i=request.input;return {provider:'firebase-ai-logic',model:'synthetic-only',result:{provenance:i.provenance,criteria:i.active.map(id=>({id,band:3,kind:'strength',evidence:{field:'draft',quote:i.draft},reason:'Synthetic observation.',repair:'Review the requirement.'}))}}}};
 const records=[];
 for(const [n,activityId] of ids.entries()){
  const result=await requestC2ReviewForStorage(async()=>({attempts:rows,packages:[p]}),async()=>policy,{attemptId:a.id,activityId,consent:true},provider,'multi-review-000'+n,()=>100+n);
  assert.equal(result.status,'ready-to-save');const record=prepareC2ReviewAppend(rows,[p],policy,result.pending);assert.ok(record);records.push(record);
 }
 rows=[{...a,formativeReviews:records}];
 for(const [n,activityId] of ids.entries()){
  const history=readC2ReviewHistory(rows,[p],policy,a.id,activityId);assert.equal(history.invalid,0);assert.deepEqual(history.records,[records[n]]);
  const altered=structuredClone(records);altered[1-n].result.feedback[0].evidence.quote='Invented sentence.';
  const damaged=readC2ReviewHistory([{...a,formativeReviews:altered}],[p],policy,a.id,activityId);assert.equal(damaged.invalid,1);assert.deepEqual(damaged.records,[records[n]]);
 }
 console.log('Multi-response Writing history isolates valid sibling reviews and flags damaged records');
}
