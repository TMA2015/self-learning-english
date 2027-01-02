import plan from '../content/unit-learning-path-r1.json';
import type {UnitCatalogLesson,UnitGuideItem} from './unit-guide-60';

type PathDefinition={goal:string;goalVi:string;groups:{title:string;titleVi:string;lessonIds:string[]}[]};
const definitions:Record<string,PathDefinition>=plan.units;
export type UnitPathGroup={key:string;title:string;titleVi:string;minutes:number;lessons:UnitCatalogLesson[]};
export function unitLearningPathForUnit(unit:UnitGuideItem){
 const definition=definitions[unit.id];
 const available=new Map(unit.lessons.map(lesson=>[lesson.id,lesson]));
 const groups:UnitPathGroup[]=[];
 const append=(key:string,title:string,titleVi:string,ids:readonly string[])=>{
  const lessons:UnitCatalogLesson[]=[];
  for(const id of ids){const item=available.get(id);if(item){lessons.push(item);available.delete(id)}}
  if(lessons.length)groups.push({key,title,titleVi,minutes:lessons.reduce((n,l)=>n+l.minutes,0),lessons});
 };
 // Intersect with the version-pinned Unit guide. Never inject missing lessons.
 // Unknown future/historical IDs retain their existing order in a visible fallback.
 definition?.groups.forEach((g,index)=>append(String(index),g.title,g.titleVi,g.lessonIds));
 append('available',groups.length?'Other available lessons':'Available lessons',groups.length?'Các bài học khác hiện có':'Các bài học hiện có',[...available.keys()]);
 return {goal:definition?.goal,goalVi:definition?.goalVi,groups,minutes:unit.lessons.reduce((n,l)=>n+l.minutes,0)};
}
