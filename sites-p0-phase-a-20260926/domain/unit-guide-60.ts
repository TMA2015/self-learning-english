import {formativePracticeCatalog,formativePracticeUnit} from './formative-practice-catalog';
import grammarStage01 from '../content/grammar-knowledge-v23-stage01.json';
import grammarFinal from '../content/grammar-knowledge-v23-final.json';
import stage3 from '../content/curriculum2-stage3-runtime.json';
import authoredUnits from '../content/sle-unit-catalog-v1.json';
import primaryAssignments from '../content/sle-unit-navigation-map-v1.json';
import {curriculum1BindingFor,matchesCurriculum1Package,matchesStage3Package,type Curriculum1Binding} from './curriculum1-knowledge-projection';

/**
 * Unit navigation is a read-only index over the CURRENT course catalog.
 * It never clones lessons, writes a learner record or invents assessments.
 * Titles and IDs come from the approved SLE CEFR framework.
 */
export type UnitLevel='A1'|'A2'|'B1'|'B2'|'C1'|'C2';
export type UnitCatalogLesson={id:string;title:string;module:string;cefr:string;minutes:number};
export type UnitGuideItem={
 id:string;title:string;level:UnitLevel;lessons:UnitCatalogLesson[];
 lessonCount:number;available:boolean;isCheckpoint:boolean;
};
export type UnitGuide={
 units:UnitGuideItem[];
 mappedLessonCount:number;
 unmappedLessons:UnitCatalogLesson[];
 levels:UnitLevel[];
};
const assignments:Record<string,string>={
 ...primaryAssignments.baseline,
 ...primaryAssignments.conditional_v119,
 ...primaryAssignments.confirmed_v121,
 ...primaryAssignments.confirmed_v122,
 ...primaryAssignments.confirmed_v123,
 ...primaryAssignments.confirmed_v124,
 ...primaryAssignments.confirmed_v125,
 ...primaryAssignments.confirmed_v126,
 ...primaryAssignments.confirmed_v127,
 ...primaryAssignments.confirmed_v128,
};
export const UNIT_LEVELS:UnitLevel[]=['A1','A2','B1','B2','C1','C2'];
export const UNIT_DEFINITIONS=authoredUnits.units;
// The catalog service grants the marker only after checking the exact package
// digest. Keep the two previously unmapped historical pilot IDs unmapped for
// older packages, and never display lessons absent from the available catalog.
function assignmentsForProjection(projectionVersion?:string,binding:Curriculum1Binding|null=curriculum1BindingFor(projectionVersion)):Record<string,string>{
 if(projectionVersion&&binding&&projectionVersion===binding.version&&matchesStage3Package(projectionVersion,binding.digest))return (projectionVersion===grammarFinal.sourceVersion||projectionVersion==='1.43.2'||projectionVersion==='1.43.3'||projectionVersion==='1.43.4')?{...stage3.navigation,...grammarFinal.navigation}:projectionVersion===grammarStage01.sourceVersion?{...stage3.navigation,...grammarStage01.navigation}:stage3.navigation;
 return binding&&projectionVersion===binding.version&&matchesCurriculum1Package(projectionVersion,binding.digest,binding)
  ?{...assignments,...primaryAssignments.confirmed_curriculum1,...(projectionVersion==='1.41.0'?primaryAssignments.confirmed_curriculum2_batch01:{})}:assignments;
}
export function primaryUnitForLessonId(lessonId:string,projectionVersion?:string,binding:Curriculum1Binding|null=curriculum1BindingFor(projectionVersion)):string|undefined{
 return assignmentsForProjection(projectionVersion,binding)[lessonId]??(binding&&matchesCurriculum1Package(projectionVersion??'',binding.digest,binding)?formativePracticeUnit(lessonId,projectionVersion):undefined);
}
export function unitGuideForCatalog(
 lessons:readonly UnitCatalogLesson[],
 courseOrder:readonly string[]=[],
 projectionVersion?:string,
 binding:Curriculum1Binding|null=curriculum1BindingFor(projectionVersion)
):UnitGuide{
 const currentAssignments={...assignmentsForProjection(projectionVersion,binding),...Object.fromEntries((binding&&matchesCurriculum1Package(projectionVersion??'',binding.digest,binding)?formativePracticeCatalog(projectionVersion):[]).map(l=>[l.id,formativePracticeUnit(l.id,projectionVersion)!]))};
 const unique=new Map<string,UnitCatalogLesson>();
 for(const lesson of lessons){
  if(!lesson?.id||!lesson.title||unique.has(lesson.id))
   throw Error('Available course has an invalid or duplicate Lesson ID.');
  unique.set(lesson.id,lesson);
 }
 const orderIndex=new Map(courseOrder.map((id,index)=>[id,index]));
 const byOrder=(a:UnitCatalogLesson,b:UnitCatalogLesson)=>
  (orderIndex.get(a.id)??Number.MAX_SAFE_INTEGER)-
  (orderIndex.get(b.id)??Number.MAX_SAFE_INTEGER)||
  a.id.localeCompare(b.id);
 const units:UnitGuideItem[]=UNIT_DEFINITIONS.map(def=>{
  const items=lessons.filter(l=>currentAssignments[l.id]===def.id).sort(byOrder);
  return {
   id:def.id,title:def.title,level:def.id.slice(0,2) as UnitLevel,
   lessons:items,lessonCount:items.length,available:items.length>0,
   isCheckpoint:def.id.endsWith('-U10')
  };
 });
 const known=new Set(units.map(u=>u.id));
 const unmappedLessons=lessons.filter(l=>!known.has(currentAssignments[l.id])).sort(byOrder);
 const mappedLessonCount=units.reduce((n,u)=>n+u.lessonCount,0);
 if(mappedLessonCount+unmappedLessons.length!==unique.size)
  throw Error('Unit mapping must preserve every available Lesson ID exactly once.');
 return {units,mappedLessonCount,unmappedLessons,levels:UNIT_LEVELS};
}
