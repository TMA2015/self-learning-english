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
