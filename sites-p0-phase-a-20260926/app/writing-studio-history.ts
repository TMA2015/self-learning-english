import {CEFR_WRITING_CRITERIA,WRITING_STUDIO_CEFR_RUBRIC_VERSION} from '../domain/writing-studio-reference';
import {WRITING_STUDIO_MAX_SCORE} from '../domain/writing-studio-scoring';
import type {OnDemandWritingFeedback} from '../infrastructure/browser/client-services';
import {readSubmittedStudioVersion,sameStudioReview,type StudioReviewSelection} from './writing-studio-document';

export type StudioReviewRecord={schema:'SLE_STUDIO_REVIEW_1';selection:StudioReviewSelection;responseLanguage:'en'|'vi';feedback:OnDemandWritingFeedback};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max:number,empty=false):v is string=>typeof v==='string'&&v.length<=max&&(empty||!!v.trim());
const strings=(v:unknown,max:number):v is string[]=>Array.isArray(v)&&v.length<=max&&v.every(s=>text(s,700,true));

/** Validate both freshly received and imported local feedback. A local JSON
 * record is not a signed provider receipt or proof of learner proficiency. */
export function validStudioFeedback(value:unknown,selection:StudioReviewSelection):value is OnDemandWritingFeedback{
 if(!obj(value)||value.provider!=='firebase-ai-logic'||value.kind!=='draft'||value.framework!=='cefr'||
 value.targetCEFR!==selection.level||value.rubricVersion!==WRITING_STUDIO_CEFR_RUBRIC_VERSION||
 value.level!==null||value.maxScore!==WRITING_STUDIO_MAX_SCORE||
 !text(value.model,120)||typeof value.reviewedAt!=='number'||!Number.isSafeInteger(value.reviewedAt)||value.reviewedAt<1||
 !text(value.summary,2200)||!text(value.exercise,1400)||!strings(value.strengths,3)||!strings(value.improvements,3)||
 !Array.isArray(value.criteria)||value.criteria.length!==CEFR_WRITING_CRITERIA.length||!obj(value.scores)||
 !Array.isArray(value.corrections)||value.corrections.length>3)return false;
 let total=0;
 for(const [i,r] of value.criteria.entries()){
  if(!obj(r)||r.criterion!==CEFR_WRITING_CRITERIA[i].id||typeof r.score!=='number'||!Number.isInteger(r.score)||r.score<0||r.score>5||
  value.scores[CEFR_WRITING_CRITERIA[i].id]!==r.score||!text(r.observation,1400)||!text(r.nextStep,700)||
  !text(r.evidence,800,true)||(r.evidence&&!selection.text.includes(r.evidence)))return false;
  total+=r.score;
 }
 return Object.keys(value.scores).length===CEFR_WRITING_CRITERIA.length&&value.totalScore===total&&
 value.corrections.every(c=>obj(c)&&text(c.original,7000)&&selection.text.includes(c.original)&&text(c.why,700)&&text(c.hint,700));
}

export function makeStudioReviewRecord(selection:StudioReviewSelection,feedback:unknown,responseLanguage:'en'|'vi'):StudioReviewRecord|null{
 if(!validStudioFeedback(feedback,selection)||!['en','vi'].includes(responseLanguage))return null;
 return {schema:'SLE_STUDIO_REVIEW_1',selection:{...selection},responseLanguage,feedback};
}

export function readStudioReviewHistory(raw:string|null,n:number):StudioReviewRecord[]{
 const selection=readSubmittedStudioVersion(raw,n);
 if(!selection||!raw)return [];
 try{
  const p=JSON.parse(raw);
  const records=p.versions[n-1].nativeReviews;
  if(!Array.isArray(records)||records.length>100)return [];
  return records.filter((r:unknown):r is StudioReviewRecord=>obj(r)&&r.schema==='SLE_STUDIO_REVIEW_1'&&
   obj(r.selection)&&sameStudioReview(r.selection as StudioReviewSelection,selection)&&
   (r.responseLanguage==='en'||r.responseLanguage==='vi')&&validStudioFeedback(r.feedback,selection));
 }catch{return []}
}

/** Compare scores from the same task and rubric, not proficiency gains.
 * Model or response language differences are explicitly disclosed. */
export function compareStudioReviews(a:StudioReviewRecord|undefined,b:StudioReviewRecord|undefined){
 if(!a||!b||a.selection.n>=b.selection.n||a.selection.task!==b.selection.task||a.selection.level!==b.selection.level||
 a.feedback.rubricVersion!==b.feedback.rubricVersion||a.feedback.maxScore!==b.feedback.maxScore||
 !validStudioFeedback(a.feedback,a.selection)||!validStudioFeedback(b.feedback,b.selection))return null;
 const before=a.feedback.totalScore!,after=b.feedback.totalScore!;
 return {before,after,delta:after-before,max:WRITING_STUDIO_MAX_SCORE,
  differentModel:a.feedback.model!==b.feedback.model,differentLanguage:a.responseLanguage!==b.responseLanguage,
  rows:CEFR_WRITING_CRITERIA.map((r,i)=>({name:r.name,before:a.feedback.criteria![i].score,after:b.feedback.criteria![i].score}))};
}
