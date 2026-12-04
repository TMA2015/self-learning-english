import type {ReactNode} from 'react';

export type LearningVisualKind='knowledge'|'map'|'illustration'|'data';
export type LearningVisualSize='small'|'medium'|'wide';

export function LearningVisual({kind,size='medium',caption,children}:{kind:LearningVisualKind;size?:LearningVisualSize;caption?:ReactNode;children:ReactNode}){
 return <figure className="sle-visual" data-kind={kind} data-size={size}>
  <div className="sle-v-surface">{children}</div>
  {caption&&<figcaption>{caption}</figcaption>}
 </figure>;
}

/** Two related concepts in reading order, without scaling instructional text as SVG. */
export function LearningFlow({from,to,note}:{from:string;to:string;note:string}){
 return <LearningVisual kind="knowledge"><div className="sle-v-flow-frame">
  <div className="sle-v-flow"><div className="sle-v-node sle-v-label">{from}</div><span className="sle-v-flow-arrow" aria-hidden="true">→</span><div className="sle-v-node sle-v-label">{to}</div></div>
  <p className="sle-v-label sle-v-flow-note">{note}</p>
 </div></LearningVisual>;
}

export type LearningTimelineKind='interrupt'|'overlap'|'past'|'perfect';
/** A schematic time relationship: keep the reviewed vector geometry, render
 * its labels in normal HTML flow so they resize without shrinking the drawing. */
export function LearningTimeline({variant,description,past,now,events,axis,marks}:{variant:LearningTimelineKind;description:string;past:string;now:string;events:readonly string[];axis:ReactNode;marks:readonly ReactNode[]}){
 const label=(value:string,align?:'past'|'interrupt')=><span className="sle-v-label sle-v-time-label" data-align={align}>{value}</span>;
 const graphic=(viewBox:string,children:ReactNode)=><svg className="sle-v-time-graphic" viewBox={viewBox} aria-hidden="true">{children}</svg>;
 const baseline=<g className="sle-v-time-axis-shapes">{axis}</g>;
 const event=(children:ReactNode)=><g className="sle-v-time-marks">{children}</g>;
 return <LearningVisual kind="knowledge"><div className="sle-v-timeline" data-variant={variant} role="group" aria-label={description}>
  {variant==='interrupt'&&<>{label(events[0])}{graphic('0 34 360 74',<>{baseline}{event(marks)}</>)}{label(events[1],'interrupt')}</>}
  {variant==='overlap'&&<>{label(events[0])}{graphic('0 20 360 23',event(marks[0]))}{label(events[1])}{graphic('0 51 360 23',event(marks[1]))}{graphic('0 72 360 35',baseline)}</>}
  {variant==='past'&&<>{label(events[0],'past')}{label(events[1],'past')}{graphic('0 72 360 35',<>{baseline}{event(marks)}</>)}</>}
  {variant==='perfect'&&<>{label(events[0])}{graphic('0 39 360 68',<>{baseline}{event(marks)}</>)}</>}
  <div className="sle-v-time-axis-labels"><span className="sle-v-label">{past}</span><span className="sle-v-label">{now}</span></div>
 </div></LearningVisual>;
}

export type LearningDiagramKind='spatial-depth'|'memory-tiers'|'routine'|'demonstrative'|'habit-progress'|'comparison'|'progress'|'event-reference'|'condition'|'referent'|'modal-time'|'conditional-comparison';
/** Compact responsive teaching diagrams. Label text is not part of a scaled
 * SVG. Vector strips preserve the reviewed shape/count/relative size;
 * semantic sequences reflow without implying a numerical time scale. */
export function LearningDiagram({variant,description,labels,vectors,viewBox}:{variant:LearningDiagramKind;description:string;labels:readonly string[];vectors:readonly ReactNode[];viewBox:string}){
 const label=(i:number,extra='')=><span className={'sle-v-label '+extra}>{labels[i]}</span>;
 const strip=(box:string,indices:number[],extra='')=><svg className={'sle-v-diagram-strip '+extra} viewBox={box} aria-hidden="true">{indices.map(i=>vectors[i])}</svg>;
 const sequence=(items:number[][])=><div className="sle-v-sequence" data-count={items.length}>{items.map((item,i)=><div className="sle-v-sequence-cell" key={i}>{item.map((n,j)=><span key={n} className={'sle-v-label'+(j===0?' sle-v-diagram-heading':'')}>{labels[n]}</span>)}{i<items.length-1&&<span className="sle-v-sequence-arrow" aria-hidden="true">→</span>}</div>)}</div>;
 const panel=(children:ReactNode,extra='')=><div className={'sle-v-diagram-panel '+extra}>{children}</div>;
 let body:ReactNode;
 switch(variant){
  case 'spatial-depth':{
   const h=viewBox.endsWith('113')?113:90;
   body=<div className="sle-v-spatial-depth">{panel(<>{strip('78 4 82 '+h,[0,2],'sle-v-spatial-box')}{label(1)}</>)}{panel(<>{label(0)}{strip('164 10 20 54',[1],'sle-v-spatial-arrow')}</>)}</div>;break;
  }
  case 'memory-tiers':body=<div className="sle-v-memory-tiers">{[0,2,4].map(i=><div className="sle-v-memory-tier" key={i}>{label(i,'sle-v-diagram-heading')}{label(i+1)}</div>)}</div>;break;
  case 'routine':body=<><div className="sle-v-routine">{[0,1,2,3].map(i=><div className="sle-v-routine-day" key={i}>{label(i)}<span aria-hidden="true" className="sle-v-routine-dot"/></div>)}</div>{label(4,'sle-v-diagram-note')}</>;break;
  case 'demonstrative':body=<div className="sle-v-demonstrative"><div className="sle-v-demonstrative-you">{strip('16 57 32 32',[1],'sle-v-you-strip')}{label(0)}</div>
   {panel(<>{label(1,'sle-v-diagram-heading')}{strip('96 35 64 24',[4],'sle-v-count-strip')}{label(3)}{strip('96 82 64 24',[6,7,8],'sle-v-count-strip')}{label(5)}</>,'sle-v-near-panel')}
   {panel(<>{label(2,'sle-v-diagram-heading')}{strip('243 35 64 24',[5],'sle-v-count-strip')}{label(4)}{strip('243 82 64 24',[9,10,11],'sle-v-count-strip')}{label(6)}</>,'sle-v-far-panel')}</div>;break;
  case 'habit-progress':body=<>{label(0,'sle-v-diagram-heading')}{strip('0 24 360 18',[0,1,2,3,4])}{label(1)}{strip('0 70 360 42',[0,5,6])}{label(2)}</>;break;
  case 'comparison':body=<div className="sle-v-diagram-pair">{panel(<>{label(0,'sle-v-diagram-heading')}{strip('0 12 180 88',[0,1])}</>)}{panel(<>{label(1,'sle-v-diagram-heading')}{strip('180 12 180 88',[2,3,4])}</>)}</div>;break;
  case 'progress':body=<>{label(0,'sle-v-diagram-heading')}{strip('0 28 360 54',[0,1,2])}{label(1)}</>;break;
  case 'event-reference':body=sequence([[0,2],[1,3],[4]]);break;
  case 'condition':body=sequence([[0,1],[2,3]]);break;
  case 'referent':body=<div className="sle-v-diagram-pair">{panel(<>{label(0,'sle-v-diagram-heading')}{strip('0 32 180 40',[0,1,2])}{label(3)}</>)}{panel(<>{label(1,'sle-v-diagram-heading')}{strip('180 32 180 48',[3,4])}{label(2,'sle-v-extra-detail')}</>)}</div>;break;
  case 'modal-time':body=sequence([[0,2],[1,3]]);break;
  case 'conditional-comparison':body=<>{label(0,'sle-v-diagram-heading')}{sequence([[1],[2]])}{label(3,'sle-v-diagram-heading')}{sequence([[4],[5]])}</>;break;
 }
 return <LearningVisual kind={variant==='spatial-depth'||variant==='demonstrative'?'map':'knowledge'}><div className="sle-v-adaptive-frame"><div className="sle-v-adaptive" data-variant={variant} role="group" aria-label={description}>{body}</div></div></LearningVisual>;
}
