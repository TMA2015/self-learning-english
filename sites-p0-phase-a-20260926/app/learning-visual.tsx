import type {ReactNode} from 'react';

export type LearningVisualKind='knowledge'|'map'|'illustration'|'data';
export type LearningVisualSize='small'|'medium'|'wide';

export function LearningVisual({kind,size='medium',caption,children}:{kind:LearningVisualKind;size?:LearningVisualSize;caption?:ReactNode;children:ReactNode}){
 return <figure className="sle-visual" data-kind={kind} data-size={size}>
  <div className="sle-v-surface">{children}</div>
  {caption&&<figcaption>{caption}</figcaption>}
 </figure>;
}
