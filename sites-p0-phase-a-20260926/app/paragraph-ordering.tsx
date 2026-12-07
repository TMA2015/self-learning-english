'use client';
import {CategorySorting} from './interactive-practice';
import x from '../content/foundation-writing-u05.json';

export function ParagraphOrdering({positions,revealed,onChange,showVi=false}:{
 positions:Record<string,string>;revealed:boolean;showVi?:boolean;
 onChange:(positions:Record<string,string>,revealed:boolean)=>void;
}){
 const complete=x.cycleA.cards.every(card=>x.cycleA.positions.includes(positions[card.id]));
 return <>
  <p>{x.cycleA.instruction}</p>
  <CategorySorting cards={x.cycleA.cards} zones={x.cycleA.positions.map(p=>({id:p,text:p==='REMOVE'?'Remove as off-task':'Position '+p}))}
   value={positions} onChange={next=>onChange(next,false)}
   showVi={showVi} label="Build the paragraph" fallbackPrefix="u05-card-"/>
  {revealed&&complete&&<div className="sle-interaction-feedback" aria-live="polite">
   {x.cycleA.cards.map(card=><p key={card.id} className="muted"><strong>{card.id}.</strong> {card.text}<br/>
    {positions[card.id]===card.key?'Correct for this instructed order. ':'Review the specified order. '}
    {card.role}: {card.rationale} (Key: {card.key})</p>)}
  </div>}
  <button type="button" className="secondary-button"
   disabled={!complete} onClick={()=>onChange(positions,true)}>Check the specified model order</button>
  {!complete&&<p className="muted">Place every card before checking.</p>}
  <button type="button" className="secondary-button" disabled={!Object.values(positions).some(Boolean)} onClick={()=>onChange({},false)}>Reset placements</button>
 </>;
}
