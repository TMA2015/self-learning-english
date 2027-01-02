'use client';
import {createElement,type ReactNode} from 'react';
import {LearningFlow,LearningTimeline,LearningDiagram,type LearningTimelineKind,type LearningDiagramKind} from './learning-visual';
import type {SeedLesson} from '../domain/academic';
import {CompactGrammarSelfCheck,type GrammarQuickCheck} from './grammar-a1-02-notes';
import stage01 from '../content/grammar-knowledge-v23-stage01.json';
import finalGrammar from '../content/grammar-knowledge-v23-final.json';
import priorFinalGrammar from '../content/grammar-knowledge-v23-final-1.43.2.json';
import authored from '../content/grammar-knowledge-v23-wave1.json';
import wave2 from '../content/grammar-knowledge-v23-wave2-a1.json';
import wave3b from '../content/grammar-knowledge-v23-wave3b-a2.json';
import wave3a from '../content/grammar-knowledge-v23-wave3a-a2.json';
import wave4a from '../content/grammar-knowledge-v23-wave4a-b1.json';
import wave4b from '../content/grammar-knowledge-v23-wave4b-b1-b2.json';

type Block=string|{tag:string;attrs?:Record<string,string>;children?:Block[]};
type Section={title:string;viTitle:string;step:string|null;blocks?:Block[];quiz?:GrammarQuickCheck[]};
type Entry={title:string;baselineExplanation:string;sections:Section[]};
const LESSONS={...authored.lessons,...wave2.lessons,...wave3b.lessons,...wave3a.lessons,...wave4a.lessons,...wave4b.lessons} as unknown as Record<string,Entry>;
const VERSION=authored.source_curriculum_version;
const STAGE_LESSONS=stage01.lessons as unknown as Record<string,Entry>;
const STAGE_EXTENSIONS=stage01.extensions as unknown as Record<string,Section>;
export const grammarStage01Version=stage01.sourceVersion;
export const grammarFinalVersion=finalGrammar.sourceVersion;
export const isGrammarFinalProjection=(version?:string)=>version===grammarFinalVersion||version==='1.43.2'||version==='1.43.3'||version==='1.43.4';
const finalLessons=finalGrammar.lessons as unknown as Record<string,Entry>;
const finalExtensions=finalGrammar.extensions as unknown as Record<string,Section>;
const priorFinalLessons=priorFinalGrammar.lessons as unknown as Record<string,Entry>;
const stageEntries=(version:string)=>isGrammarFinalProjection(version)?((version==='1.43.3'||version==='1.43.4')?finalLessons:priorFinalLessons):version===grammarStage01Version?STAGE_LESSONS:undefined;
const extensionFor=(id:string,version?:string)=>isGrammarFinalProjection(version)?finalExtensions[id]:version===grammarStage01Version?STAGE_EXTENSIONS[id]:undefined;
export const hasGrammarExtension=(id:string,version:string)=>!!extensionFor(id,version);

// Only two reviewed source blocks with the same two-node SVG structure.
// Keep the JSON and historical content untouched; derive all words from it.
const reviewedFlowBlocks=new Map<Block,[string,string,string]>();
for(const id of ['GRA-A2-14','GRA-A2-16']){
 for(const section of LESSONS[id]?.sections??[])for(const block of section.blocks??[]){
  if(typeof block==='string'||block.tag!=='div'||block.attrs?.class!=='diagram'||block.children?.length!==1)continue;
  const svg=block.children[0];
  if(typeof svg==='string'||svg.tag!=='svg'||(svg.attrs?.viewBox??svg.attrs?.viewbox)!=='0 0 520 94')continue;
  const nodes=svg.children??[];
  if(nodes.length!==6||nodes.map(n=>typeof n==='string'?'text-node':n.tag).join(',')!=='rect,rect,path,text,text,text')continue;
  const labels=nodes.slice(3).map(n=>typeof n!=='string'&&n.children?.length===1&&typeof n.children[0]==='string'?n.children[0]:undefined);
  if(typeof labels[0]==='string'&&typeof labels[1]==='string'&&typeof labels[2]==='string'&&labels[2]===svg.attrs?.['aria-label'])reviewedFlowBlocks.set(block,[labels[0],labels[1],labels[2]]);
 }
}
// Bounded projection of four reviewed time diagrams. Read text and vectors
// from source, do not copy or re-author event times/geometry in the component.
type TimelineProjection={variant:LearningTimelineKind;description:string;events:string[];past:string;now:string;axis:Block[];marks:Block[]};
const reviewedTimelineBlocks=new Map<Block,TimelineProjection>();
const timelineContracts:Record<string,{lesson:string;variant:LearningTimelineKind;labels:string[];marks:string}>={
 'interrupt timeline':{lesson:'GRA-A2-08',variant:'interrupt',labels:['NOW','PAST','was watering','rang'],marks:'rect,path,circle'},
 'overlap timeline':{lesson:'GRA-A2-08',variant:'overlap',labels:['NOW','PAST','was knitting','was humming'],marks:'rect,rect'},
 'past timeline':{lesson:'GRA-B1-01',variant:'past',labels:['NOW','PAST','bought','last autumn'],marks:'circle'},
 'perfect timeline':{lesson:'GRA-B1-01',variant:'perfect',labels:['NOW','PAST','Result matters now'],marks:'circle,path,path'}
};
function registerTimeline(block:Block,lesson:string){
 if(typeof block==='string')return;
 if(block.tag==='svg'){
  const description=block.attrs?.['aria-label']??'';
  if(!Object.prototype.hasOwnProperty.call(timelineContracts,description))return;
  const contract=timelineContracts[description];
  if(contract.lesson!==lesson||(block.attrs?.viewBox??block.attrs?.viewbox)!=='0 0 360 132')return;
  const nodes=block.children??[];
  const vectors=nodes.filter(n=>typeof n!=='string'&&n.tag!=='text');
  const labels=nodes.filter(n=>typeof n!=='string'&&n.tag==='text').map(n=>typeof n!=='string'&&n.children?.length===1&&typeof n.children[0]==='string'?n.children[0]:null);
  const signature=vectors.map(n=>typeof n==='string'?'text-node':n.tag).join(',');
  if(signature!=='path,path,path,'+contract.marks||JSON.stringify(labels)!==JSON.stringify(contract.labels)||nodes.length!==vectors.length+labels.length)return;
  reviewedTimelineBlocks.set(block,{variant:contract.variant,description,now:contract.labels[0],past:contract.labels[1],events:contract.labels.slice(2),axis:vectors.slice(0,3),marks:vectors.slice(3)});
  return;
 }
 for(const child of block.children??[])registerTimeline(child,lesson);
}
for(const id of ['GRA-A2-08','GRA-B1-01'])for(const section of LESSONS[id]?.sections??[])for(const block of section.blocks??[])registerTimeline(block,id);
// Reviewed label-heavy diagrams; keep each source immutable and fail back
// to the original renderer if the approved label/shape contract differs.
type AdaptiveContract={lesson:string;variant:LearningDiagramKind;description:string;viewBox:string;labels:string[];shapes:string;geometry:string};
const adaptiveContracts:AdaptiveContract[]=[
 {lesson:"GRA-A1-06",variant:"spatial-depth",description:"Yellow target in front of blue reference object",viewBox:"78 4 140 90",labels:["front","box"],shapes:"rect,path,circle",geometry:"rect:x=89;y=36;width=62;height=48;rx=5|path:d=M174 60V16m-6 8 6-8 6 8|circle:cx=120;cy=21;r=12"},
 {lesson:"GRA-A1-06",variant:"spatial-depth",description:"Yellow target behind blue reference object",viewBox:"78 4 140 113",labels:["front","box"],shapes:"rect,path,circle",geometry:"rect:x=89;y=36;width=62;height=48;rx=5|path:d=M174 60V16m-6 8 6-8 6 8|circle:cx=120;cy=99;r=12"},
 {lesson:"GRA-A1-12",variant:"memory-tiers",description:"Memory pyramid: AT clock times; ON days and dates; IN months and years, with conventional expressions",viewBox:"0 0 300 230",labels:["AT","clock times","ON","days & dates","IN","months, years, parts of day"],shapes:"polygon,polygon,polygon",geometry:"polygon:points=150,10 90,76 210,76|polygon:points=90,76 43,145 257,145 210,76|polygon:points=43,145 7,216 293,216 257,145"},
 {lesson:"GRA-A1-03",variant:"routine",description:"Repeated routine shown as events across Monday, Tuesday, Wednesday and Thursday, not a single event now",viewBox:"0 0 360 100",labels:["Mon","Tue","Wed","Thu","A repeated habit"],shapes:"path,circle,circle,circle,circle",geometry:"path:d=M20 50H340|circle:cx=48;cy=50;r=7|circle:cx=136;cy=50;r=7|circle:cx=224;cy=50;r=7|circle:cx=312;cy=50;r=7"},
 {lesson:"GRA-A1-09",variant:"demonstrative",description:"Near: one shell this, three shells these. Farther: one shell that, three shells those.",viewBox:"0 0 360 148",labels:["You","Near · here","Farther · there","this","that","these","those"],shapes:"rect,circle,rect,rect,circle,circle,circle,circle,circle,circle,circle,circle",geometry:"rect:x=3;y=3;width=354;height=142;rx=10|circle:cx=32;cy=73;r=12|rect:x=65;y=12;width=127;height=124;rx=7|rect:x=205;y=12;width=140;height=124;rx=7|circle:cx=128;cy=47;r=8|circle:cx=275;cy=47;r=8|circle:cx=108;cy=94;r=7|circle:cx=128;cy=94;r=7|circle:cx=148;cy=94;r=7|circle:cx=255;cy=94;r=7|circle:cx=275;cy=94;r=7|circle:cx=295;cy=94;r=7"},
 {lesson:"GRA-A2-01",variant:"habit-progress",description:"Repeated events on different days contrasted with an action around now",viewBox:"0 0 360 125",labels:["Repeated habit","Now","Activity in progress"],shapes:"path,circle,circle,circle,circle,rect,path",geometry:"path:d=M25 33H335M25 94H335|circle:cx=60;cy=33;r=6|circle:cx=145;cy=33;r=6|circle:cx=230;cy=33;r=6|circle:cx=315;cy=33;r=6|rect:x=145;y=85;width=70;height=18;rx=6|path:d=M180 73V109"},
 {lesson:"GRA-A2-04",variant:"comparison",description:"Two columns compared and one tallest column in a group of three",viewBox:"0 0 360 126",labels:["Taller of two","Tallest in the group"],shapes:"rect,rect,rect,rect,rect",geometry:"rect:x=32;y=65;width=34;height=30;rx=3|rect:x=86;y=42;width=34;height=53;rx=3|rect:x=205;y=65;width=30;height=30;rx=3|rect:x=250;y=42;width=30;height=53;rx=3|rect:x=295;y=18;width=30;height=77;rx=3"},
 {lesson:"GRA-A2-07",variant:"progress",description:"An ongoing activity around the present, with now inside the activity",viewBox:"0 0 360 100",labels:["Activity around now","NOW"],shapes:"path,rect,path",geometry:"path:d=M25 55H335|rect:x=95;y=44;width=170;height=22;rx=7|path:d=M180 32V79"},
 {lesson:"GRA-B1-03",variant:"event-reference",description:"Earlier and later past events",viewBox:"0 0 360 100",labels:["Earlier event","Past reference","had + participle","past simple","Now"],shapes:"path,circle,circle,path",geometry:"path:d=M22 54H338|circle:cx=80;cy=54;r=6|circle:cx=230;cy=54;r=6|path:d=M80 43V30M230 43V30M325 46V62"},
 {lesson:"GRA-B1-06",variant:"condition",description:"Imagined condition and result",viewBox:"0 0 360 100",labels:["Imagined condition","if + past simple","Imagined result","would + base verb"],shapes:"rect,rect,path",geometry:"rect:x=9;y=22;width=151;height=62;rx=8|rect:x=200;y=22;width=151;height=62;rx=8|path:d=M164 53H195M188 47L195 53L188 59"},
 {lesson:"GRA-B1-10",variant:"referent",description:"Defining selects one referent; non-defining adds information to a known referent",viewBox:"0 0 360 112",labels:["Identify which one","Add information","extra detail","defining"],shapes:"circle,circle,circle,circle,path,rect",geometry:"circle:cx=49;cy=52;r=13|circle:cx=90;cy=52;r=15|circle:cx=131;cy=52;r=13|circle:cx=270;cy=52;r=15|path:d=M270 68V79|rect:x=221;y=80;width=98;height=24;rx=6"},
 {lesson:"GRA-B2-01",variant:"modal-time",description:"Earlier event and present state on a timeline",viewBox:"0 0 360 100",labels:["Earlier event","Now","modal + have + V3","modal + base verb"],shapes:"path,circle,circle",geometry:"path:d=M24 49H336|circle:cx=90;cy=49;r=6|circle:cx=270;cy=49;r=6"},
 {lesson:"GRA-B2-02",variant:"conditional-comparison",description:"Third conditional past to past and mixed conditional past to present",viewBox:"0 0 360 124",labels:["Third","unreal past","past result","Mixed","unreal past","present result"],shapes:"rect,rect,path,rect,rect,path",geometry:"rect:x=12;y=23;width=127;height=28;rx=5|rect:x=207;y=23;width=140;height=28;rx=5|path:d=M143 37H201L193 31M201 37L193 43|rect:x=12;y=81;width=127;height=28;rx=5|rect:x=207;y=81;width=140;height=28;rx=5|path:d=M143 95H201L193 89M201 95L193 101"}
];
const adaptiveByDescription=new Map(adaptiveContracts.map(c=>[c.description,c]));
const reviewedAdaptiveBlocks=new Map<Block,{contract:AdaptiveContract;labels:string[];vectors:Block[]}>();
function flattenDiagramNode(block:Block):Block[]{
 return typeof block!=='string'&&block.tag==='g'?(block.children??[]).flatMap(flattenDiagramNode):[block];
}
const geometryKeys=['x','y','width','height','cx','cy','r','rx','d','points'];
function diagramGeometry(nodes:Block[]):string{
 return nodes.map(n=>typeof n==='string'?'text-node':n.tag+':'+geometryKeys.filter(k=>n.attrs?.[k]!==undefined).map(k=>k+'='+n.attrs![k]).join(';')).join('|');
}
function registerAdaptive(block:Block,lesson:string){
 if(typeof block==='string')return;
 if(block.tag==='svg'){
  const contract=adaptiveByDescription.get(block.attrs?.['aria-label']??'');
  if(!contract||contract.lesson!==lesson||(block.attrs?.viewBox??block.attrs?.viewbox)!==contract.viewBox)return;
  const nodes=(block.children??[]).flatMap(flattenDiagramNode);
  if(nodes.some(n=>typeof n==='string'))return;
  const vectors=nodes.filter(n=>typeof n!=='string'&&n.tag!=='text');
  const labels=nodes.filter(n=>typeof n!=='string'&&n.tag==='text').map(n=>typeof n!=='string'&&n.children?.length===1&&typeof n.children[0]==='string'?n.children[0]:null);
  if(JSON.stringify(labels)!==JSON.stringify(contract.labels)||vectors.map(n=>typeof n==='string'?'text-node':n.tag).join(',')!==contract.shapes||diagramGeometry(vectors)!==contract.geometry)return;
  reviewedAdaptiveBlocks.set(block,{contract,labels:labels.filter((l):l is string=>typeof l==='string'),vectors});
  return;
 }
 for(const child of block.children??[])registerAdaptive(child,lesson);
}
for(const id of new Set(adaptiveContracts.map(c=>c.lesson)))for(const section of LESSONS[id]?.sections??[])for(const block of section.blocks??[])registerAdaptive(block,id);
/** Exact reviewed baseline; a future projection may append separately reviewed teaching. */
export function grammarKnowledgeV23Baseline(lesson:SeedLesson):string|undefined{
 const entry=Object.prototype.hasOwnProperty.call(LESSONS,lesson.id)?LESSONS[lesson.id]:undefined;
 return lesson.module==='grammar'&&entry&&lesson.title===entry.title?entry.baselineExplanation:undefined;
}
/** Only the explicitly reviewed version and unchanged source lesson. Historical
 * notes and unknown future versions fall back to their original renderer. */
export function grammarKnowledgeV23Available(lesson:SeedLesson,version:string){
 const entry=stageEntries(version)?.[lesson.id]??(stageEntries(version)?undefined:LESSONS[lesson.id]);
 return lesson.module==='grammar'&&(isGrammarFinalProjection(version)||version===grammarStage01Version||version===VERSION||(VERSION==='1.28.0'&&version==='1.28.1'))&&!!entry&&lesson.title===entry.title&&lesson.explanation.en===entry.baselineExplanation;
}
const tags=new Set('div p b span strong td h3 article text li tr h4 path th svg rect circle br ul table thead tbody small polygon em g s code details summary'.split(' '));
const aliases:Record<string,string>={class:'className',viewbox:'viewBox',tabindex:'tabIndex','stroke-width':'strokeWidth','font-size':'fontSize','text-anchor':'textAnchor','font-weight':'fontWeight','stroke-dasharray':'strokeDasharray','font-family':'fontFamily'};
const attrs=new Set('class lang fill role x y stroke aria-label stroke-width font-size d text-anchor scope viewbox viewBox height rx width cx cy r font-weight tabindex points stroke-dasharray font-family'.split(' '));
/** Closed semantic HTML/SVG vocabulary; no executable markup or URLs. All
 * instructional text is rendered as React text, never injected HTML. */
function BlockView({block,showVi}:{block:Block;showVi:boolean}):ReactNode{
 if(typeof block==='string')return block;
 if(!tags.has(block.tag))return null;
 if(!showVi&&block.attrs?.lang==='vi')return null;
 const flow=reviewedFlowBlocks.get(block);
 if(flow)return <LearningFlow from={flow[0]} to={flow[1]} note={flow[2]}/>;
 const timeline=reviewedTimelineBlocks.get(block);
 if(timeline)return <LearningTimeline variant={timeline.variant} description={timeline.description} past={timeline.past} now={timeline.now} events={timeline.events} axis={timeline.axis.map((n,i)=><BlockView key={i} block={n} showVi={showVi}/>)} marks={timeline.marks.map((n,i)=><BlockView key={i} block={n} showVi={showVi}/>)}/>;
 const adaptive=reviewedAdaptiveBlocks.get(block);
 if(adaptive)return <LearningDiagram variant={adaptive.contract.variant} description={adaptive.contract.description} viewBox={adaptive.contract.viewBox} labels={adaptive.labels} vectors={adaptive.vectors.map((n,i)=><BlockView key={i} block={n} showVi={showVi}/>)} />;
 const props:Record<string,string|number>={};
 for(const [k,v] of Object.entries(block.attrs??{})){
  if(!attrs.has(k)||/url\s*\(/i.test(v))continue;
  props[aliases[k]??k]=k==='tabindex'?Number(v):v;
 }
 if(block.tag==='br')return createElement('br',props);
 return createElement(block.tag,props,...(block.children??[]).map((child,i)=><BlockView key={i} block={child} showVi={showVi}/>));
}
export function GrammarKnowledgeV23({lesson,version,showVi,afterContext,extensionVersion}:{lesson:SeedLesson;version:string;showVi:boolean;afterContext?:ReactNode;extensionVersion?:string}){
 if(!grammarKnowledgeV23Available(lesson,version))return null;
 const entry=stageEntries(version)?.[lesson.id]??(stageEntries(version)?undefined:LESSONS[lesson.id]);
 const extension=extensionFor(lesson.id,extensionVersion??version);
 if(!entry)return null;
 const sections=extension?[...entry.sections,extension]:entry.sections;
 return <section className="sle-gra02 sle-grammar-v23" aria-label="Grammar lesson notes" data-grammar-knowledge="v2.3" data-lesson-id={lesson.id}>
  {sections.map((s,i)=><section className={'sle-gra02-section'+(s.step===null?' sle-gra02-remember':'')} key={i} data-grammar-extension={s===extension?lesson.id:undefined} tabIndex={s===extension?-1:undefined}>
   {s.step===null?<h3>{s.title}</h3>:<div className="sle-gra02-heading"><span className="sle-gra02-step" aria-hidden="true">{s.step}</span><div><h3>{s.title}</h3>{showVi&&s.viTitle&&<p lang="vi" className="sle-gra02-translation">{s.viTitle}</p>}</div></div>}
   {s.quiz?<CompactGrammarSelfCheck key={lesson.id+'@'+version} items={s.quiz} showVi={showVi}/>:s.blocks?.map((block,k)=><BlockView key={k} block={block} showVi={showVi}/>)}
   {s.title==='How to Use in Context'&&afterContext}
  </section>)}
 </section>;
}

export function GrammarOptionalExtension({lessonId,version,showVi}:{lessonId:string;version:string;showVi:boolean}){
 const ext=extensionFor(lessonId,version);
 if(!ext)return null;
 return <section className="sle-gra02 sle-grammar-v23"><section className="sle-gra02-section sle-gra02-remember" data-grammar-extension={lessonId} tabIndex={-1}><h3>{ext.title}</h3>{ext.blocks?.map((block,i)=><BlockView key={i} block={block} showVi={showVi}/>)}</section></section>;
}
export function GrammarUnitRehearsal({unitId,version,showVi}:{unitId:string;version?:string;showVi:boolean}){
 const note=isGrammarFinalProjection(version)?(finalGrammar.unitRehearsals as unknown as Record<string,Section>)[unitId]:undefined;
 if(!note)return null;
 return <section className="panel sle-gra02" aria-label="Optional Grammar rehearsal"><h3>{note.title}</h3>{note.blocks?.map((block,i)=><BlockView key={i} block={block} showVi={showVi}/>)}</section>;
}
export const grammarUnitLinks=(unitId:string,version?:string)=>isGrammarFinalProjection(version)?finalGrammar.unitLinks.filter(x=>x.unit===unitId):[];
