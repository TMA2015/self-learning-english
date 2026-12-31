/**
 * Read-only guidance from the *actually imported* catalog and existing attempts.
 * This is NOT evidence of CEFR achievement, a Unit unlock, or an assessment engine.
 */
import {primaryUnitForLessonId,unitGuideForCatalog} from './unit-guide-60';
import {isFormativePractice} from './formative-practice-catalog';

export type TodayLesson = {id:string;title:string;module:string;cefr:string;minutes:number};
export type TodayAttempt = {
 id:string;lessonId:string;createdAt:number;version:string;
 status:'started'|'scored'|'pending_review'|'approved'|'unassessed';
 results?:{id:string;correct:boolean|null;outcome?:'format-only'}[];
};
export type TodayCatalog<T extends TodayAttempt=TodayAttempt> = {
 lessons:TodayLesson[];attempts:T[];curriculum1Projection?:string;
 course?:{sequence:string[]};
 journey?:{steps:string[]};
};
export type TodayAction<T extends TodayAttempt=TodayAttempt> = {lesson:TodayLesson;attempt?:T;unit?:string;reason:string};
export type TodayPlan<T extends TodayAttempt=TodayAttempt> = {
 focusUnit:string|undefined;availableUnits:string[];
 resume:TodayAction<T>|undefined;review:TodayAction<T>|undefined;learn:TodayAction<T>|undefined;
 emptyReason:string|undefined;
};
// One navigation mapping for Unit browser, daily plan and result navigation.
// With no verified projection marker, keep the legacy mapping only.
export function primaryUnitForLesson(id:string):string|undefined{return primaryUnitForLessonId(id)}
function pathScope<T extends TodayAttempt>(catalog:TodayCatalog<T>,skill?:string){
 // Practice-only entries have no persisted attempts and cannot be marked done.
 const visible=catalog.lessons.filter(l=>(!skill||l.module===skill)&&!isFormativePractice(l.id,catalog.curriculum1Projection));
 const byId=new Map(visible.map(l=>[l.id,l]));
 const order=catalog.course?.sequence??catalog.journey?.steps??visible.map(l=>l.id);
 const guide=unitGuideForCatalog(visible,order,catalog.curriculum1Projection);
 const unitByLesson=new Map(guide.units.flatMap(u=>u.lessons.map(l=>[l.id,u.id] as const)));
 const unitFor=(id:string)=>unitByLesson.get(id);
 const orderIndex=new Map(order.map((id,i)=>[id,i]));
 const bySequence=[...visible].sort((a,b)=>(orderIndex.get(a.id)??Infinity)-(orderIndex.get(b.id)??Infinity)||a.id.localeCompare(b.id));
 const availableUnits=guide.units.filter(u=>u.available).map(u=>u.id);
 const activeAttempts=catalog.attempts.filter(a=>byId.has(a.lessonId)).sort((a,b)=>b.createdAt-a.createdAt||b.id.localeCompare(a.id));
 const newest=new Map<string,T>();
 for(const a of activeAttempts)if(!newest.has(a.lessonId))newest.set(a.lessonId,a);
 return {unitFor,byId,bySequence,availableUnits,activeAttempts,newest};
}
function orderedUnits(units:string[],focus:string|undefined){
 const index=focus?units.indexOf(focus):-1;
 return index>=0?[...units.slice(index),...units.slice(0,index)]:units;
}
// Never treat an unchanged lesson as new merely because the package version
// increased. A version-pinned historical attempt remains meaningful progress.
function nextUnattempted<T extends TodayAttempt>(scope:ReturnType<typeof pathScope<T>>,focus:string|undefined,onlyFocus=false,exclude?:string){
 const units=onlyFocus?(focus?[focus]:[]):orderedUnits(scope.availableUnits,focus);
 for(const unit of units){
  const lesson=scope.bySequence.find(l=>scope.unitFor(l.id)===unit&&l.id!==exclude&&!scope.newest.has(l.id));
  if(lesson)return {lesson,unit,reason:unit===focus?'Next unattempted lesson in this Unit.':'Continue with an unattempted lesson in '+unit+'.'};
 }
}
export function nextLessonAfterResult<T extends TodayAttempt>(catalog:TodayCatalog<T>,lessonId:string,skill?:string):TodayAction<T>|undefined{
 const scope=pathScope(catalog,skill);
 if(!scope.byId.has(lessonId))return undefined;
 return nextUnattempted(scope,scope.unitFor(lessonId),false,lessonId);
}
/**
 * Focus is an explicit preference or the Unit of recently practised work.
 * Unknown/unreleased IDs are never suggested, even if they occur in a draft map.
 * Historical in-progress attempts are preferred to new actions.
 */
export function todayLearningPath<T extends TodayAttempt>(
 catalog:TodayCatalog<T>,skill?:string,requestedUnit='auto',startingLevel?:string
):TodayPlan<T>{
 const scope=pathScope(catalog,skill);
 const {unitFor,byId,bySequence,availableUnits,activeAttempts,newest}=scope;
 const draft=activeAttempts.find(a=>a.status==='started');
 const unitOfLast=activeAttempts.map(a=>unitFor(a.lessonId)).find(u=>!!u);
 const explicit=requestedUnit!=='auto'&&availableUnits.includes(requestedUnit);
 // Diagnostic is a starting suggestion, never a prerequisite or a proficiency claim.
 const level=startingLevel==='Pre-A1'?'A1':startingLevel;
 const knownLevel=level&&/^(A1|A2|B1|B2|C1|C2)$/.test(level);
 const suggested=knownLevel?availableUnits.find(u=>u.startsWith(level+'-')):undefined;
 const noStartingUnit=!explicit&&!unitOfLast&&!!knownLevel&&!suggested;
 const focusUnit=explicit?requestedUnit:unitOfLast&&availableUnits.includes(unitOfLast)?unitOfLast:noStartingUnit?undefined:suggested??availableUnits[0];
 const inFocus=bySequence.filter(l=>unitFor(l.id)&&(!focusUnit||unitFor(l.id)===focusUnit));
 const reviewable=(explicit?inFocus:bySequence.filter(l=>unitFor(l.id)))
  .map(l=>({lesson:l,attempt:newest.get(l.id)}))
  .filter((x):x is {lesson:TodayLesson;attempt:T}=>
   !!x.attempt&&x.attempt.status==='scored'&&
   !!x.attempt.results?.some(q=>q.correct===false&&q.outcome!=='format-only'))
  .sort((a,b)=>Number(unitFor(b.lesson.id)===focusUnit)-Number(unitFor(a.lesson.id)===focusUnit)||b.attempt.createdAt-a.attempt.createdAt||a.lesson.id.localeCompare(b.lesson.id));
 const next=noStartingUnit?undefined:nextUnattempted(scope,focusUnit,explicit);
 return {
  focusUnit,availableUnits,
  resume:draft?{lesson:byId.get(draft.lessonId)!,attempt:draft,unit:unitFor(draft.lessonId),
   reason:'Resume your saved draft. Its original content version is preserved.'}:undefined,
  review:reviewable[0]?{lesson:reviewable[0].lesson,attempt:reviewable[0].attempt,
   unit:unitFor(reviewable[0].lesson.id),
   reason:'Your latest submitted objective practice includes an incorrect answer. Review the explanation before trying again.'}:undefined,
  learn:next,
  emptyReason:noStartingUnit?'No tracked lesson at the suggested starting level. Browse available lessons by level, including practice-only lessons.':inFocus.length===0
   ?'No currently imported lesson is mapped to this Unit and skill.'
   :!next?(explicit?'All currently available lessons in this Unit have an attempt. Browse other Units or revisit feedback.':'All mapped lessons in this view have an attempt. Resume drafts, review feedback or browse Units.'):undefined
 };
}
