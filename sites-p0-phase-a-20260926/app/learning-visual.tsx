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
