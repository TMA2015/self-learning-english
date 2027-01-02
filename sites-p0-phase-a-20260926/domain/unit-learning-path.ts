import plan from '../content/unit-learning-path-r1.json';
import type {UnitCatalogLesson,UnitGuideItem} from './unit-guide-60';
import {writingSourceContractFor} from './writing-source-contracts';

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

// Optional cross-Unit reuse from Integrated Learning Audit R1. These are
// navigation links, never part of primary lesson counts or recommended order.
const relatedDefinitions:Record<string,{id:string;homeUnit:string;reason:string;reasonVi:string}[]>={
 'A2-U05':[{id:'WRI-A2-04',homeUnit:'A2-U09',reason:'Write a reply when plans change.',reasonVi:'Viết lời đáp khi kế hoạch thay đổi.'}],
 'B1-U08':[{id:'WRI-B1-03',homeUnit:'B1-U09',reason:'Turn a comparison into a written recommendation.',reasonVi:'Từ việc so sánh, viết một đề xuất có lý do.'}]
};
export type RelatedUnitPractice={lesson:UnitCatalogLesson;homeUnit:string;reason:string;reasonVi:string};
export function relatedUnitPractice(unit:UnitGuideItem,units:readonly UnitGuideItem[]):RelatedUnitPractice[]{
 if(!unit.available)return [];
 return (relatedDefinitions[unit.id]??[]).flatMap(link=>{
  const home=units.find(u=>u.id===link.homeUnit&&u.level===unit.level);
  const lesson=home?.lessons.find(l=>l.id===link.id&&l.module==='writing'&&l.cefr===unit.level);
  return lesson&&!unit.lessons.some(l=>l.id===lesson.id)?[{...link,lesson}]:[];
 });
}

// Keep transfer types distinct. Display guidance only when the relevant
// lessons and existing transfer are actually available in this catalog.
export function unitCheckpointGuidance(unit:UnitGuideItem,independentTransferAvailable:boolean){
 const ids=new Set(unit.lessons.map(l=>l.id));
 const writingId=checkpointWriting[unit.id];
 if(!writingId||!ids.has(writingId))return null;
 const contract=writingSourceContractFor(writingId);
 if(contract?.unit===unit.id&&contract.listeningLessonId&&ids.has(contract.readingLessonId)&&ids.has(contract.listeningLessonId)){
  return {en:'The Writing task uses both linked Reading and Listening sources. You can open Writing directly; each lesson keeps its own result.',vi:'Bài Viết sử dụng cả hai nguồn Đọc và Nghe được liên kết. Có thể mở bài Viết trực tiếp; mỗi bài giữ kết quả riêng.'};
 }
 if((unit.id==='B2-U10'||unit.id==='C1-U10')&&independentTransferAvailable){
  return {en:'Writing uses its own written sources. The separate transfer practice below combines written sources and audio for unscored self-practice.',vi:'Bài Viết có nguồn văn bản riêng. Phần vận dụng bên dưới là một nhiệm vụ khác, kết hợp văn bản và âm thanh để tự luyện không chấm điểm.'};
 }
 return null;
}
const checkpointWriting:Record<string,string>={
 'A1-U10':'WRI-A1-05','A2-U10':'WRI-A2-07','B1-U10':'WRI-B1-08',
 'B2-U10':'WRI-B2-12','C1-U10':'WRI-C1-07'
};
