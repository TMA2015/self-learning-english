'use client';
import {useEffect,useId,useRef,useState,type RefObject,type MouseEvent as ReactMouseEvent,type PointerEvent as ReactPointerEvent} from 'react';
import {validTiles,placeTile,returnTile,validPairs,connectPair,disconnectPair,validAssignments,assignCard,checkTileSequence,checkMatching} from '../domain/interactive-practice.mjs';
import './interactive-practice.css';

type Token={id:string;text:string};
type TileProps={tiles:readonly Token[];value:readonly string[];onChange:(value:string[])=>void;disabled?:boolean;showVi?:boolean};
type MatchProps={left:readonly Token[];right:readonly Token[];value:Record<string,string>;onChange:(value:Record<string,string>)=>void;disabled?:boolean;showVi?:boolean};
type Drag={id:string;pointer:number;x:number;y:number;moved:boolean};
type Drop={kind:string;id:string};

/** Pointer drag and ordinary button activation coexist. Scope hit-testing to this instance. */
function usePointerDrop(scope:RefObject<HTMLDivElement|null>,disabled:boolean,onDrop:(id:string,target:Drop)=>void){
 const drag=useRef<Drag|null>(null),suppressClick=useRef(false),latest=useRef(onDrop);
 const [ghost,setGhost]=useState<{id:string;x:number;y:number}|null>(null);
 useEffect(()=>{latest.current=onDrop},[onDrop]);
 useEffect(()=>{
  if(disabled){drag.current=null;setGhost(null);return}
  const move=(e:PointerEvent)=>{const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
   if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7)d.moved=true;
   if(d.moved){if(e.cancelable)e.preventDefault();setGhost({id:d.id,x:e.clientX,y:e.clientY})}
  };
  const end=(e:PointerEvent)=>{const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
   drag.current=null;setGhost(null);if(!d.moved)return;
   suppressClick.current=true;
   if(e.type==='pointercancel')return;
   const target=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-sle-drop]');
   if(target&&scope.current?.contains(target))latest.current(d.id,{kind:target.dataset.sleDrop??'',id:target.dataset.dropId??''});
  };
  const resetClick=()=>{suppressClick.current=false};
  window.addEventListener('pointerdown',resetClick,true);
  window.addEventListener('pointermove',move,{passive:false});
  window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  return()=>{window.removeEventListener('pointerdown',resetClick,true);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);drag.current=null};
 },[scope,disabled]);
 return {ghost,start:(e:ReactPointerEvent<HTMLButtonElement>,id:string)=>{
   if(disabled||!e.isPrimary||e.button!==0)return;
   suppressClick.current=false;drag.current={id,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  },activate:(event:ReactMouseEvent<HTMLButtonElement>,action:()=>void)=>{if(disabled)return;if(suppressClick.current&&event.detail>0){suppressClick.current=false;return}suppressClick.current=false;action()}};
}

export function DragDropBuilder({tiles,value,onChange,disabled=false,showVi=false}:TileProps){
 const scope=useRef<HTMLDivElement>(null),heading=useId();
 const [selected,setSelected]=useState<string|null>(null),[announcement,setAnnouncement]=useState('');
 const ids=tiles.map(t=>t.id),names=new Map(tiles.map(t=>[t.id,t.text]));
 const valid=validTiles(ids,value);
 function drop(id:string,target:Drop){
  if(disabled||!valid)return;
  const next=target.kind==='bank'?returnTile(ids,value,id):target.kind==='tile'?placeTile(ids,value,id,target.id):target.kind==='append'?placeTile(ids,value,id,null):null;
  if(next){onChange(next);setSelected(null);setAnnouncement(target.kind==='bank'?names.get(id)+' returned to word bank.':names.get(id)+' placed.')}
 }
 const pointer=usePointerDrop(scope,disabled||!valid,drop);
 const active=selected!==null&&ids.includes(selected)?selected:null;
 function tile(id:string,inWorkspace:boolean){
  return <button key={id} type="button" className="sle-interaction-tile" disabled={disabled} aria-pressed={active===id}
   aria-label={names.get(id)+(inWorkspace?', in sentence':', in word bank')}
   data-sle-token={id} data-sle-drop={inWorkspace?'tile':undefined} data-drop-id={inWorkspace?id:undefined}
   onPointerDown={e=>pointer.start(e,id)}
   onClick={e=>pointer.activate(e,()=>{if(inWorkspace&&active&&active!==id)drop(active,{kind:'tile',id});else if(!inWorkspace&&active===id)drop(id,{kind:'append',id:''});else setSelected(active===id?null:id)})}>{names.get(id)}</button>;
 }
 if(!valid)return <p role="alert">This interaction cannot load its saved response.</p>;
 return <div ref={scope} className="sle-interaction" role="group" aria-labelledby={heading}>
  <h3 id={heading}>Build the sentence</h3>
  <p className="muted">Drag words into the sentence. Reorder or return them to the bank. You can also select a word and choose a position.</p>
  {showVi&&<p lang="vi" className="vi-help">Kéo thả từ vào câu, đổi vị trí hoặc trả về kho từ. Em cũng có thể chọn từ rồi chọn vị trí.</p>}
  <div className="sle-interaction-zone" data-sle-drop="bank"><strong>Word bank</strong><div className="sle-interaction-tiles">{ids.filter(id=>!value.includes(id)).map(id=>tile(id,false))}</div>
   <button type="button" className="secondary-button" disabled={disabled||!active||!value.includes(active)} onClick={()=>{if(active)drop(active,{kind:'bank',id:''})}}>Return selected word</button>
  </div>
  <div className="sle-interaction-zone sle-interaction-workspace" data-sle-drop="append"><strong>Your sentence</strong><div className="sle-interaction-tiles">{value.map(id=>tile(id,true))}</div>
   <button type="button" className="secondary-button" disabled={disabled||!active} onClick={()=>{if(active)drop(active,{kind:'append',id:''})}}>Place selected at end</button>
  </div>
  <button type="button" className="secondary-button" disabled={disabled||!value.length} onClick={()=>{onChange([]);setSelected(null);setAnnouncement('Sentence cleared.')}}>Reset</button>
  <p className="sle-interaction-status" aria-live="polite">{announcement}</p>
  {pointer.ghost&&<span aria-hidden="true" className="sle-interaction-ghost" style={{left:pointer.ghost.x,top:pointer.ghost.y}}>{names.get(pointer.ghost.id)}</span>}
 </div>;
}

export function ConnectMatching({left,right,value,onChange,disabled=false,showVi=false}:MatchProps){
 const scope=useRef<HTMLDivElement>(null),canvas=useRef<HTMLDivElement>(null),heading=useId();
 const nodes=useRef(new Map<string,HTMLButtonElement>());
 const [selected,setSelected]=useState<string|null>(null),[announcement,setAnnouncement]=useState('');
 const [paths,setPaths]=useState<{id:string;d:string}[]>([]);
 const lIds=left.map(t=>t.id),rIds=right.map(t=>t.id),lNames=new Map(left.map(t=>[t.id,t.text])),rNames=new Map(right.map(t=>[t.id,t.text]));
 const valid=validPairs(lIds,rIds,value);
 function connect(l:string,r:string){
  if(disabled||!valid)return;const next=connectPair(lIds,rIds,value,l,r);
  if(next){onChange(next);setSelected(null);setAnnouncement(lNames.get(l)+' connected to '+rNames.get(r)+'.')}
 }
 const pointer=usePointerDrop(scope,disabled||!valid,(id,target)=>{if(target.kind==='right')connect(id,target.id)});
 useEffect(()=>{
  const host=canvas.current;if(!host||!valid)return;
  const draw=()=>{const box=host.getBoundingClientRect();
   setPaths(Object.entries(value).flatMap(([l,r])=>{
    const a=nodes.current.get('L:'+l)?.getBoundingClientRect(),b=nodes.current.get('R:'+r)?.getBoundingClientRect();
    if(!a||!b)return [];
    const x1=a.right-box.left,y1=(a.top+a.bottom)/2-box.top,x2=b.left-box.left,y2=(b.top+b.bottom)/2-box.top,mid=(x1+x2)/2;
    return [{id:l,d:'M '+x1+' '+y1+' C '+mid+' '+y1+' '+mid+' '+y2+' '+x2+' '+y2}];
   }));
  };
  draw();const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(draw);observer?.observe(host);nodes.current.forEach(node=>observer?.observe(node));
  window.addEventListener('resize',draw);window.addEventListener('scroll',draw,true);
  return()=>{observer?.disconnect();window.removeEventListener('resize',draw);window.removeEventListener('scroll',draw,true)};
 },[left,right,value,valid]);
 const active=selected!==null&&lIds.includes(selected)?selected:null;
 if(!valid)return <p role="alert">This interaction cannot load its saved response.</p>;
 return <div ref={scope} className="sle-interaction" role="group" aria-labelledby={heading}>
  <h3 id={heading}>Connect the pairs</h3>
  <p className="muted">Drag from the left to the right, or select a left item and then its match. Select another match to change a connection.</p>
  {showVi&&<p lang="vi" className="vi-help">Kéo từ bên trái sang bên phải hoặc chọn lần lượt hai mục. Chọn lại để đổi cặp.</p>}
  <div className="sle-interaction-match" ref={canvas}>
   <svg aria-hidden="true" className="sle-interaction-lines">{paths.map(p=><path key={p.id} d={p.d}/>)}</svg>
   <div className="sle-interaction-column">{left.map(t=><button type="button" key={t.id} ref={node=>{if(node)nodes.current.set('L:'+t.id,node);else nodes.current.delete('L:'+t.id)}} className="sle-interaction-tile" data-sle-left={t.id} disabled={disabled} aria-pressed={active===t.id} aria-label={t.text+(Object.hasOwn(value,t.id)?', connected to '+rNames.get(value[t.id]):', not connected')} onPointerDown={e=>pointer.start(e,t.id)} onClick={e=>pointer.activate(e,()=>setSelected(active===t.id?null:t.id))}>{t.text}</button>)}</div>
   <div className="sle-interaction-column">{right.map(t=><button type="button" key={t.id} ref={node=>{if(node)nodes.current.set('R:'+t.id,node);else nodes.current.delete('R:'+t.id)}} className="sle-interaction-tile" data-sle-right={t.id} data-sle-drop="right" data-drop-id={t.id} disabled={disabled} aria-label={t.text+(Object.values(value).includes(t.id)?', connected':', not connected')} onClick={e=>pointer.activate(e,()=>{if(active)connect(active,t.id)})}>{t.text}</button>)}</div>
  </div>
  <div className="sle-interaction-actions"><button type="button" className="secondary-button" disabled={disabled||!active||!Object.hasOwn(value,active)} onClick={()=>{if(!active)return;const next=disconnectPair(lIds,rIds,value,active);if(next){onChange(next);setSelected(null);setAnnouncement('Connection removed.')}}}>Remove selected connection</button><button type="button" className="secondary-button" disabled={disabled||!Object.keys(value).length} onClick={()=>{onChange({});setSelected(null);setAnnouncement('Connections cleared.')}}>Reset</button></div>
  <p className="sle-interaction-status" aria-live="polite">{announcement}</p>
  {pointer.ghost&&<span className="sle-interaction-ghost" aria-hidden="true" style={{left:pointer.ghost.x,top:pointer.ghost.y}}>{lNames.get(pointer.ghost.id)}</span>}
 </div>;
}

type PlacementProps={cards:readonly Token[];zones:readonly Token[];value:Record<string,string>;onChange:(value:Record<string,string>)=>void;disabled?:boolean;showVi?:boolean;label?:string;fallbackPrefix?:string};
/** Controlled native sorter. Keep blank and duplicate assignments just as in the original
 * picker; do not rewrite historical responses. The parent owns keys and feedback. */
export function CategorySorting({cards,zones,value,onChange,disabled=false,showVi=false,label='Place the cards',fallbackPrefix}:PlacementProps){
 const scope=useRef<HTMLDivElement>(null),heading=useId();
 const [selected,setSelected]=useState<string|null>(null),[announcement,setAnnouncement]=useState('');
 const ids=cards.map(c=>c.id),zoneIds=zones.map(z=>z.id),names=new Map(cards.map(c=>[c.id,c.text]));
 const valid=validAssignments(ids,zoneIds,value);
 const active=selected!==null&&ids.includes(selected)?selected:null;
 function place(id:string,zone:string){
  if(disabled||!valid)return;
  const next=assignCard(ids,zoneIds,value,id,zone);if(!next)return;
  onChange(next);setSelected(null);setAnnouncement(id+(zone?' placed in '+(zones.find(z=>z.id===zone)?.text??zone):' returned to card bank')+'.');
 }
 const pointer=usePointerDrop(scope,disabled||!valid,(id,target)=>{if(target.kind==='zone')place(id,target.id);else if(target.kind==='bank')place(id,'')});
 if(!valid)return <p role="alert">This interaction cannot load its saved response.</p>;
 function tile(id:string){return <button type="button" key={id} className="sle-interaction-tile" data-sle-card={id} disabled={disabled} aria-pressed={active===id}
  onPointerDown={e=>pointer.start(e,id)} onClick={e=>pointer.activate(e,()=>setSelected(active===id?null:id))}><strong>{id}.</strong> {names.get(id)}</button>}
 return <div ref={scope} className="sle-interaction sle-placement" role="group" aria-labelledby={heading}>
  <h3 id={heading}>{label}</h3>
  <p className="muted">Drag a card to its position, or select a card and then a destination. Move it again to change your answer.</p>
  {showVi&&<p lang="vi" className="vi-help">Kéo thả thẻ vào vị trí hoặc nhóm thích hợp. Em cũng có thể chọn thẻ, rồi chọn nơi đặt thẻ.</p>}
  <div className="sle-interaction-zone" data-sle-drop="bank"><strong>Card bank</strong><div className="sle-interaction-tiles">{ids.filter(id=>!value[id]).map(tile)}</div>
   <button type="button" className="secondary-button" disabled={disabled||!active||!value[active]} onClick={()=>{if(active)place(active,'')}}>Return selected card</button>
  </div>
  <div className="sle-placement-zones">{zones.map(zone=><div className="sle-interaction-zone sle-placement-zone" key={zone.id} data-sle-drop="zone" data-drop-id={zone.id}>
   <strong>{zone.text}</strong><div className="sle-interaction-tiles">{ids.filter(id=>value[id]===zone.id).map(tile)}</div>
   <button type="button" className="secondary-button" aria-label={'Place selected card in '+zone.text} disabled={disabled||!active} onClick={()=>{if(active)place(active,zone.id)}}>Place selected here</button>
  </div>)}</div>
  <details><summary>Choose using a list</summary>{cards.map(card=><label key={card.id} className="field"><strong>{card.id} · {card.text}</strong>
   <select id={fallbackPrefix?fallbackPrefix+card.id:undefined} disabled={disabled} value={value[card.id]??''} onChange={e=>place(card.id,e.target.value)}>
    <option value="">Not placed</option>{zones.map(z=><option key={z.id} value={z.id}>{z.text}</option>)}
   </select></label>)}</details>
  <p className="sle-interaction-status" aria-live="polite">{announcement}</p>
  {pointer.ghost&&<span aria-hidden="true" className="sle-interaction-ghost" style={{left:pointer.ghost.x,top:pointer.ghost.y}}>{names.get(pointer.ghost.id)}</span>}
 </div>;
}

type SequencePracticeProps=TileProps&{accepted:readonly (readonly string[])[];explanation:string};
type MatchingPracticeProps=MatchProps&{answer:Record<string,string>;explanations:Record<string,string>};

/** Feedback for guided, closed practice only. The caller supplies reviewed keys and
 * reasons. The presentational builders remain independent of scoring/persistence. */
export function SentenceBuilderPractice({tiles,value,onChange,accepted,explanation,disabled=false,showVi=false}:SequencePracticeProps){
 const [checked,setChecked]=useState<string|null>(null);
 const ids=tiles.map(t=>t.id),names=new Map(tiles.map(t=>[t.id,t.text]));
 const signature=JSON.stringify([tiles,value,accepted,explanation]);
 const result=checkTileSequence(ids,value,accepted);
 useEffect(()=>setChecked(null),[signature]);
 const valid=result!=='invalid'&&typeof explanation==='string'&&!!explanation.trim();
 if(!valid)return <p role="alert">This practice is not available because its answer information is incomplete.</p>;
 const reveal=checked===signature&&result!=='incomplete';
 return <section className="sle-interaction" aria-label="Sentence builder practice">
  <DragDropBuilder tiles={tiles} value={value} onChange={next=>{setChecked(null);onChange(next)}} disabled={disabled} showVi={showVi}/>
  <button type="button" className="secondary-button" disabled={disabled||result==='incomplete'} onClick={()=>setChecked(signature)}>Check sentence</button>
  {result==='incomplete'&&<p className="muted">Use every supplied tile before checking.</p>}
  {reveal&&<div className="sle-interaction-feedback" aria-live="polite">
   <p><strong>{result==='correct'?'Correct for this task.':'Review the word order.'}</strong></p>
   <p>{explanation}</p>
   {result==='review'&&<><p>One accepted order: {accepted[0].map(id=>names.get(id)).join(' ')}</p><p>Try rearranging the tiles, then check again.</p></>}
  </div>}
 </section>;
}

export function ConnectMatchingPractice({left,right,value,onChange,answer,explanations,disabled=false,showVi=false}:MatchingPracticeProps){
 const [checked,setChecked]=useState<string|null>(null);
 const lIds=left.map(t=>t.id),rIds=right.map(t=>t.id),lNames=new Map(left.map(t=>[t.id,t.text])),rNames=new Map(right.map(t=>[t.id,t.text]));
 const signature=JSON.stringify([left,right,lIds.map(id=>value[id]??null),answer,explanations]);
 const result=checkMatching(lIds,rIds,value,answer);
 useEffect(()=>setChecked(null),[signature]);
 const valid=result!==null&&lIds.every(id=>Object.hasOwn(explanations,id)&&typeof explanations[id]==='string'&&!!explanations[id].trim());
 if(!valid||!result)return <p role="alert">This practice is not available because its answer information is incomplete.</p>;
 return <section className="sle-interaction" aria-label="Matching practice">
  <ConnectMatching left={left} right={right} value={value} onChange={next=>{setChecked(null);onChange(next)}} disabled={disabled} showVi={showVi}/>
  <button type="button" className="secondary-button" disabled={disabled||!result.complete} onClick={()=>setChecked(signature)}>Check connections</button>
  {!result.complete&&<p className="muted">Connect every item on the left before checking.</p>}
  {checked===signature&&result.complete&&<div className="sle-interaction-feedback" aria-live="polite">
   <p><strong>{result.correct} of {left.length} pairs correct.</strong></p>
   <ul>{result.entries.map(e=><li key={e.id}><strong>{lNames.get(e.id)}: {e.state==='correct'?'Correct.':'Review this pair.'}</strong>{' '}{explanations[e.id]}{e.state!=='correct'&&<> Correct match: {rNames.get(answer[e.id])}.</>}</li>)}</ul>
   {result.correct<left.length&&<p>Change the connections and check again.</p>}
  </div>}
 </section>;
}
