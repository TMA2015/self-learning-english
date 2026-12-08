import fs from 'node:fs';
import assert from 'node:assert/strict';
import {resolveC2LinkedWriting} from '../ai/writing-formative-c2-saved.mjs';
import {c2WritingSourceContract} from '../ai/writing-formative-c2-sources.mjs';
import {curriculumWritingContract} from '../ai/writing-formative-curriculum-sources.mjs';
import {prepareFormativeReview,validateFormativeReview} from '../ai/writing-formative-review.mjs';
// Offline-only calibration preparation and response evaluation. No provider invocation or learner writes.
export function prepareCalibrationCases(fixture,source){
 const expectedCount=fixture.schema==='SLE-WRI-R1-CALIBRATION-DRAFT-1'?10:fixture.schema==='SLE-WRI-R1-HOLDOUT-20261208'?3:0;
 if(!expectedCount||fixture.status!=='ACADEMIC_PASS'||fixture.cases.length!==expectedCount||source.schema_version!==fixture.curriculumVersion)throw Error('Invalid calibration reference');
 const pkg={id:source.package_id,version:source.schema_version,digest:fixture.canonicalSha256,source};
 const policy={providerEligible:true,packageVersion:pkg.version,packageDigest:pkg.digest}; // isolated fixture resolver, not actual provider permission
 const seen=new Map();
 for(const c of fixture.cases){
  if(seen.has(c.id)||c.words!==c.draft.trim().split(/\s+/).length)throw Error('Invalid case '+c.id);
  const task=c2WritingSourceContract(c.activityId)??curriculumWritingContract(c.activityId);
  if(!task||task.media||task.audioBinding)throw Error('Unexpected task '+c.id);
  const prior=c.previousCase?seen.get(c.previousCase):null;
  if(c.previousCase&&(!prior||prior.case.activityId!==c.activityId))throw Error('Invalid parent '+c.id);
  const id='calibration-'+c.id,attempt={id,rootId:prior?prior.attempt.rootId:id,...(prior?{parentId:prior.attempt.id}:{}),lessonId:task.lessonId,packageId:pkg.id,version:pkg.version,status:'pending_review',createdAt:prior?3:1,submittedAt:prior?4:2,answers:{[c.activityId]:c.draft}};
  const resolved=resolveC2LinkedWriting(prior?[prior.attempt,attempt]:[attempt],[pkg],{activityId:c.activityId,attemptId:id,consent:true,responseLanguage:'en'},policy);
  if(resolved.status!=='resolved')throw Error(c.id+': '+resolved.reason);
  const prepared=prepareFormativeReview(resolved.snapshot);
  if(prepared.status!=='prepared')throw Error(c.id+': '+prepared.reason);
  const input=prepared.request.input;
  if(input.draft!==c.draft||prepared.context.rubric.level!==c.target||JSON.stringify([...input.active].sort())!==JSON.stringify(Object.keys(c.expected).sort()))throw Error('Criterion mismatch '+c.id);
  for(const [lo,hi] of Object.values(c.expected))if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<0||hi>5||lo>hi)throw Error('Invalid approved range');
  if(Boolean(c.revisionSubmitted)!==input.revisionSubmitted||(prior&&input.previousText!==prior.case.draft)||(!prior&&Object.hasOwn(input,'previousText')))throw Error('Revision evidence mismatch '+c.id);
  if(Object.hasOwn(input,'expected')||Object.hasOwn(input,'annotation')||JSON.stringify(prepared.request).includes(c.annotation))throw Error('Reference leakage '+c.id);
  seen.set(c.id,{case:c,attempt,prepared});
 }
 return seen;
}
export function evaluateCalibrationResponse(entry,observed){
 const valid=validateFormativeReview(entry.prepared,observed);
 if(valid.status!=='validated')return {status:'REJECTED',reason:valid.reason};
 const ranges=entry.case.expected;
 const bands=valid.feedback.map(x=>({id:x.id,observed:x.band,range:ranges[x.id],withinRange:x.band>=ranges[x.id][0]&&x.band<=ranges[x.id][1]}));
 const pending=entry.prepared.context.rubric.mask.includes('V')&&!entry.prepared.request.input.revisionSubmitted;
 if((valid.score.finalScore===null)!==pending)throw Error('Revision score contract violated');
 return {status:bands.every(x=>x.withinRange)?'BANDS_WITHIN_REFERENCE':'BANDS_OUTSIDE_REFERENCE',bands,textScore:valid.score.textScore,finalScore:valid.score.finalScore,semanticFeedbackReview:'REQUIRED',feedback:valid.feedback};
}

const holdout=process.argv.includes('--holdout');
const fixture=JSON.parse(fs.readFileSync(new URL(holdout?'./fixtures/writing-formative-holdout.json':'./fixtures/writing-formative-calibration.json',import.meta.url),'utf8'));
const source=JSON.parse(fs.readFileSync(new URL('../content/curriculum-1.34.0-candidate.json',import.meta.url),'utf8'));
const entries=prepareCalibrationCases(fixture,source);
for(const e of entries.values())assert.equal(evaluateCalibrationResponse(e,null).status,'REJECTED');
const e=entries.get(holdout?'H01':'a1-complete'),i=e.prepared.request.input,mock={provider:'firebase-ai-logic',model:'synthetic-calibration-unit-test',result:{provenance:i.provenance,criteria:i.active.map(id=>({id,band:4,kind:'strength',evidence:{field:'draft',quote:holdout?'Hi Sam!':'Hi Jo!'},reason:'Synthetic contract check only',repair:'Synthetic next action'}))}};
assert.equal(evaluateCalibrationResponse(e,mock).status,'BANDS_WITHIN_REFERENCE');
mock.result.criteria[0].band=0;assert.equal(evaluateCalibrationResponse(e,mock).status,'BANDS_OUTSIDE_REFERENCE');
mock.result.criteria[0].evidence.quote='invented';assert.equal(evaluateCalibrationResponse(e,mock).status,'REJECTED');
console.log(JSON.stringify({result:'PASS',scope:'Offline approved calibration preparation and evaluator contracts',cases:entries.size,reference:fixture.schema,liveProviderCalls:0,actualProviderQuality:'NOT_TESTED'}));
