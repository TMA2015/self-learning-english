'use client';
import {createElement,type ReactNode} from 'react';
import {LearningFlow,LearningTimeline,type LearningTimelineKind} from './learning-visual';
import type {SeedLesson} from '../domain/academic';
import {CompactGrammarSelfCheck,type GrammarQuickCheck} from './grammar-a1-02-notes';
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
/** Exact reviewed baseline; a future projection may append separately reviewed teaching. */
export function grammarKnowledgeV23Baseline(lesson:SeedLesson):string|undefined{
 const entry=Object.prototype.hasOwnProperty.call(LESSONS,lesson.id)?LESSONS[lesson.id]:undefined;
 return lesson.module==='grammar'&&entry&&lesson.title===entry.title?entry.baselineExplanation:undefined;
}
/** Only the explicitly reviewed version and unchanged source lesson. Historical
 * notes and unknown future versions fall back to their original renderer. */
export function grammarKnowledgeV23Available(lesson:SeedLesson,version:string){
 const entry=LESSONS[lesson.id];
 return lesson.module==='grammar'&&(version===VERSION||(VERSION==='1.28.0'&&version==='1.28.1'))&&!!entry&&lesson.title===entry.title&&lesson.explanation.en===entry.baselineExplanation;
}
const tags=new Set('div p b span strong td h3 article text li tr h4 path th svg rect circle br ul table thead tbody small polygon em g'.split(' '));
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
 const props:Record<string,string|number>={};
 for(const [k,v] of Object.entries(block.attrs??{})){
  if(!attrs.has(k)||/url\s*\(/i.test(v))continue;
  props[aliases[k]??k]=k==='tabindex'?Number(v):v;
 }
 if(block.tag==='br')return createElement('br',props);
 return createElement(block.tag,props,...(block.children??[]).map((child,i)=><BlockView key={i} block={child} showVi={showVi}/>));
}
export function GrammarKnowledgeV23({lesson,version,showVi,afterContext}:{lesson:SeedLesson;version:string;showVi:boolean;afterContext?:ReactNode}){
 if(!grammarKnowledgeV23Available(lesson,version))return null;
 const entry=LESSONS[lesson.id];
 return <section className="sle-gra02 sle-grammar-v23" aria-label="Grammar lesson notes" data-grammar-knowledge="v2.3" data-lesson-id={lesson.id}>
  {entry.sections.map((s,i)=><section className={'sle-gra02-section'+(s.step===null?' sle-gra02-remember':'')} key={i}>
   {s.step===null?<h3>{s.title}</h3>:<div className="sle-gra02-heading"><span className="sle-gra02-step" aria-hidden="true">{s.step}</span><div><h3>{s.title}</h3>{showVi&&s.viTitle&&<p lang="vi" className="sle-gra02-translation">{s.viTitle}</p>}</div></div>}
   {s.quiz?<CompactGrammarSelfCheck key={lesson.id+'@'+version} items={s.quiz} showVi={showVi}/>:s.blocks?.map((block,k)=><BlockView key={k} block={block} showVi={showVi}/>)}
   {s.title==='How to Use in Context'&&afterContext}
  </section>)}
 </section>;
}
