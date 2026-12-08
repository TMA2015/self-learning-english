'use client';
import {useEffect,useRef,useState,type RefObject,type MouseEvent as ReactMouseEvent,type PointerEvent as ReactPointerEvent} from 'react';
import {validTiles,placeTile,returnTile,validPairs,connectPair,disconnectPair,validAssignments,assignCard,checkTileSequence,checkMatching} from '../domain/interactive-practice.mjs';
import './interactive-practice.css';

type Token={id:string;text:string};
type TileProps={tiles:readonly Token[];value:readonly string[];onChange:(value:string[])=>void;disabled?:boolean;showVi?:boolean;inline?:{before:string;after:string}};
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

export function DragDropBuilder({tiles,value,onChange,disabled=false,showVi=false,inline}:TileProps){
 const scope=useRef<HTMLDivElement>(null);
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
   onKeyDown={e=>{if(inWorkspace&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();drop(id,{kind:'bank',id:''})}}}
   onClick={e=>pointer.activate(e,()=>{if(inWorkspace&&active&&active!==id)drop(active,{kind:'tile',id});else if(!inWorkspace&&active&&value.includes(active))drop(active,{kind:'bank',id:''});else if(!inWorkspace)drop(id,{kind:'append',id:''});else setSelected(active===id?null:id)})}>{names.get(id)}</button>;
 }
 if(!valid)return <p role="alert">This interaction cannot load its saved response.</p>;
 return <div ref={scope} className="sle-interaction sle-compact-builder" role="group" aria-label="Arrange words">
  {inline?<div className="foundation-inline-sentence sle-inline-sentence">
   {inline.before}<span className="sle-inline-phrase" data-sle-drop="append">
    {value.map(id=>tile(id,true))}
    <button type="button" className="sle-inline-append" aria-label="Place selected word at end" disabled={disabled||!active} onClick={()=>{if(active)drop(active,{kind:'append',id:''})}}/>
   </span>{inline.after}
  </div>:<div className="sle-interaction-zone sle-interaction-workspace" data-sle-drop="append">
   <div className="sle-interaction-tiles">{value.map(id=>tile(id,true))}</div>
   <button type="button" className="sle-drop-target" aria-label="Place selected word at end" disabled={disabled||!active} onClick={()=>{if(active)drop(active,{kind:'append',id:''})}}>{value.length?'':'Drop words here'}</button>
  </div>}
  <div className="sle-interaction-zone sle-compact-bank" data-sle-drop="bank">
   <div className="sle-interaction-tiles">{ids.filter(id=>!value.includes(id)).map(id=>tile(id,false))}</div>
   <button type="button" className="sle-drop-target" aria-label="Return selected word to choices" disabled={disabled||!active||!value.includes(active)} onClick={()=>{if(active)drop(active,{kind:'bank',id:''})}}/>
  </div>
  {showVi&&<p lang="vi" className="vi-help">Kéo thả hoặc chạm để xếp từ thành câu.</p>}
  <span className="sle-interaction-status" aria-live="polite">{announcement}</span>
  {pointer.ghost&&<span aria-hidden="true" className="sle-interaction-ghost" style={{left:pointer.ghost.x,top:pointer.ghost.y}}>{names.get(pointer.ghost.id)}</span>}
 </div>;
}

export function ConnectMatching({left,right,value,onChange,disabled=false,showVi=false}:MatchProps){
 const scope=useRef<HTMLDivElement>(null),canvas=useRef<HTMLDivElement>(null);
 const nodes=useRef(new Map<string,HTMLButtonElement>());
 const [selected,setSelected]=useState<string|null>(null),[announcement,setAnnouncement]=useState('');
 const [paths,setPaths]=useState<{id:string;d:string}[]>([]);
 const lIds=left.map(t=>t.id),rIds=right.map(t=>t.id),lNames=new Map(left.map(t=>[t.id,t.text])),rNames=new Map(right.map(t=>[t.id,t.text]));
 const valid=validPairs(lIds,rIds,value);
 function connect(l:string,r:string){
  if(disabled||!valid)return;const next=value[l]===r?disconnectPair(lIds,rIds,value,l):connectPair(lIds,rIds,value,l,r);
  if(next){onChange(next);setSelected(null);setAnnouncement(Object.hasOwn(next,l)?lNames.get(l)+' connected to '+rNames.get(r)+'.':'Connection removed.')}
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
 return <div ref={scope} className="sle-interaction" role="group" aria-label="Match the pairs">
  {showVi&&<p lang="vi" className="vi-help">Nối hai mục tương ứng. Chọn lại cặp đang nối để bỏ kết nối.</p>}
  <div className="sle-interaction-match" ref={canvas}>
   <svg aria-hidden="true" className="sle-interaction-lines">{paths.map(p=><path key={p.id} d={p.d}/>)}</svg>
   <div className="sle-interaction-column">{left.map(t=><button type="button" key={t.id} ref={node=>{if(node)nodes.current.set('L:'+t.id,node);else nodes.current.delete('L:'+t.id)}} className="sle-interaction-tile" data-sle-left={t.id} disabled={disabled} aria-pressed={active===t.id} aria-label={t.text+(Object.hasOwn(value,t.id)?', connected to '+rNames.get(value[t.id]):', not connected')} onKeyDown={e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();const next=disconnectPair(lIds,rIds,value,t.id);if(!disabled&&next){onChange(next);setSelected(null);setAnnouncement('Connection removed.')}}}} onPointerDown={e=>pointer.start(e,t.id)} onClick={e=>pointer.activate(e,()=>setSelected(active===t.id?null:t.id))}>{t.text}</button>)}</div>
   <div className="sle-interaction-column">{right.map(t=><button type="button" key={t.id} ref={node=>{if(node)nodes.current.set('R:'+t.id,node);else nodes.current.delete('R:'+t.id)}} className="sle-interaction-tile" data-sle-right={t.id} data-sle-drop="right" data-drop-id={t.id} disabled={disabled} aria-label={t.text+(Object.values(value).includes(t.id)?', connected':', not connected')} onClick={e=>pointer.activate(e,()=>{if(active)connect(active,t.id)})}>{t.text}</button>)}</div>
  </div>
  <span className="sle-interaction-status" aria-live="polite">{announcement}</span>
  {pointer.ghost&&<span className="sle-interaction-ghost" aria-hidden="true" style={{left:pointer.ghost.x,top:pointer.ghost.y}}>{lNames.get(pointer.ghost.id)}</span>}
 </div>;
}

type PlacementProps={cards:readonly Token[];zones:readonly Token[];value:Record<string,string>;onChange:(value:Record<string,string>)=>void;disabled?:boolean;showVi?:boolean;label?:string;hideCardIds?:boolean};
/** Controlled native sorter. Keep blank and duplicate assignments just as in the original
 * picker; do not rewrite historical responses. The parent owns keys and feedback. */
export function CategorySorting({cards,zones,value,onChange,disabled=false,showVi=false,label='Place the cards',hideCardIds=false}:PlacementProps){
 const scope=useRef<HTMLDivElement>(null);
 const [selected,setSelected]=useState<string|null>(null),[announcement,setAnnouncement]=useState('');
 const ids=cards.map(c=>c.id),zoneIds=zones.map(z=>z.id),names=new Map(cards.map(c=>[c.id,c.text]));
 const valid=validAssignments(ids,zoneIds,value);
 const active=selected!==null&&ids.includes(selected)?selected:null;
 function place(id:string,zone:string){
  if(disabled||!valid)return;
  const next=assignCard(ids,zoneIds,value,id,zone);if(!next)return;
  onChange(next);setSelected(null);setAnnouncement((hideCardIds?names.get(id):id)+(zone?' placed in '+(zones.find(z=>z.id===zone)?.text??zone):' returned to card bank')+'.');
 }
 const pointer=usePointerDrop(scope,disabled||!valid,(id,target)=>{if(target.kind==='zone')place(id,target.id);else if(target.kind==='bank')place(id,'')});
 if(!valid)return <p role="alert">This interaction cannot load its saved response.</p>;
 function tile(id:string){return <button type="button" key={id} className="sle-interaction-tile" data-sle-card={id} disabled={disabled} aria-pressed={active===id}
  onKeyDown={e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();place(id,'')}}} onPointerDown={e=>pointer.start(e,id)} onClick={e=>pointer.activate(e,()=>setSelected(active===id?null:id))}>{!hideCardIds&&<strong>{id}. </strong>}{names.get(id)}</button>}
 return <div ref={scope} className="sle-interaction sle-placement" role="group" aria-label={label}>
  {showVi&&<p lang="vi" className="vi-help">Kéo thả hoặc chọn thẻ rồi chọn vị trí.</p>}
  <div className="sle-placement-zones">{zones.map(zone=><div className="sle-interaction-zone sle-placement-zone" key={zone.id} data-sle-drop="zone" data-drop-id={zone.id}>
   <button type="button" className="sle-zone-label" disabled={disabled||!active} aria-label={'Place selected card in '+zone.text} onClick={()=>{if(active)place(active,zone.id)}}>{zone.text}</button>
   <div className="sle-interaction-tiles">{ids.filter(id=>value[id]===zone.id).map(tile)}</div>
  </div>)}</div>
  <div className="sle-interaction-zone sle-compact-bank" data-sle-drop="bank">
   <button type="button" className="sle-zone-label" disabled={disabled||!active||!value[active]} aria-label="Return selected card to choices" onClick={()=>{if(active)place(active,'')}}>Cards</button>
   <div className="sle-interaction-tiles">{ids.filter(id=>!value[id]).map(tile)}</div>
  </div>
  <span className="sle-interaction-status" aria-live="polite">{announcement}</span>
  {pointer.ghost&&<span aria-hidden="true" className="sle-interaction-ghost" style={{left:pointer.ghost.x,top:pointer.ghost.y}}>{names.get(pointer.ghost.id)}</span>}
 </div>;
}

type SequencePracticeProps=TileProps&{accepted:readonly (readonly string[])[];explanation:string;revealed?:boolean};
type MatchingPracticeProps=MatchProps&{answer:Record<string,string>;explanations:Record<string,string>;revealed?:boolean};

/** The parent owns common submission and evidence. Renderers never submit or store. */
export function SentenceBuilderPractice({tiles,value,onChange,accepted,explanation,disabled=false,showVi=false,revealed=false,inline}:SequencePracticeProps){
 const names=new Map(tiles.map(t=>[t.id,t.text]));
 const result=checkTileSequence(tiles.map(t=>t.id),value,accepted);
 if(result==='invalid'||typeof explanation!=='string'||!explanation.trim())return <p role="alert">This question is unavailable.</p>;
 return <div className="sle-interaction" aria-label="Sentence builder practice">
  <DragDropBuilder tiles={tiles} value={value} onChange={onChange} disabled={disabled||revealed} showVi={showVi} inline={inline}/>
  {revealed&&result!=='incomplete'&&<div className="sle-interaction-feedback" aria-live="polite">
   <p><strong>{result==='correct'?'Correct.':'Review the word order.'}</strong></p><p>{explanation}</p>
   {result==='review'&&<p>One accepted order: {accepted[0].map(id=>names.get(id)).join(' ')}</p>}
  </div>}
 </div>;
}
export function ConnectMatchingPractice({left,right,value,onChange,answer,explanations,disabled=false,showVi=false,revealed=false}:MatchingPracticeProps){
 const lIds=left.map(t=>t.id),rIds=right.map(t=>t.id),lNames=new Map(left.map(t=>[t.id,t.text])),rNames=new Map(right.map(t=>[t.id,t.text]));
 const result=checkMatching(lIds,rIds,value,answer);
 if(!result||!lIds.every(id=>Object.hasOwn(explanations,id)&&typeof explanations[id]==='string'&&!!explanations[id].trim()))return <p role="alert">This question is unavailable.</p>;
 return <div className="sle-interaction" aria-label="Matching practice">
  <ConnectMatching left={left} right={right} value={value} onChange={onChange} disabled={disabled||revealed} showVi={showVi}/>
  {revealed&&result.complete&&<div className="sle-interaction-feedback" aria-live="polite">
   <p><strong>{result.correct} of {left.length} pairs correct.</strong></p>
   <ul>{result.entries.map(e=><li key={e.id}><strong>{lNames.get(e.id)}: {e.state==='correct'?'Correct.':'Review this pair.'}</strong>{' '}{explanations[e.id]}{e.state!=='correct'&&<> Correct match: {rNames.get(answer[e.id])}.</>}</li>)}</ul>
  </div>}
 </div>;
}


/** Single inline blank, with explicitly supplied choices. No inferred answer key.
 * All responses are owned by the existing parent; no submit, grading or storage here. */
export function GapFilling({before,after,options,value,onChange,disabled=false,showVi=false}:{
 before:string;after:string;options:readonly Token[];value:string;onChange:(value:string)=>void;disabled?:boolean;showVi?:boolean
}){
 const scope=useRef<HTMLDivElement>(null);
 const ids=options.map(o=>o.id),chosen=options.find(o=>o.id===value);
 const valid=validTiles(ids,value?[value]:[]);
 const pointer=usePointerDrop(scope,disabled||!valid,(id,target)=>{
  if(target.kind==='gap'&&ids.includes(id))onChange(id);
  else if(target.kind==='choices'&&id===value)onChange('');
 });
 if(!valid)return <p role="alert">This question is unavailable.</p>;
 return <div ref={scope} className="sle-interaction" role="group" aria-label="Fill in the blank">
  <div className="foundation-inline-sentence sle-inline-sentence">{before}<button type="button" className="sle-gap-slot"
   disabled={disabled} data-sle-drop="gap" aria-label={chosen?'Remove '+chosen.text:'Answer blank'}
   onPointerDown={e=>{if(chosen)pointer.start(e,chosen.id)}} onClick={e=>pointer.activate(e,()=>{if(chosen)onChange('')})}>{chosen?.text??''}</button>{after}</div>
  <div className="sle-interaction-tiles sle-gap-choices" data-sle-drop="choices">{options.filter(o=>o.id!==value).map(o=><button key={o.id} type="button" className="sle-interaction-tile" disabled={disabled} onPointerDown={e=>pointer.start(e,o.id)} onClick={e=>pointer.activate(e,()=>onChange(o.id))}>{o.text}</button>)}</div>
  {showVi&&<p lang="vi" className="vi-help">Kéo hoặc chạm vào thẻ để điền chỗ trống.</p>}
  {pointer.ghost&&<span className="sle-interaction-ghost" aria-hidden="true" style={{left:pointer.ghost.x,top:pointer.ghost.y}}>{options.find(o=>o.id===pointer.ghost?.id)?.text}</span>}
 </div>;
}

export type ErrorRepairResponse={id:string;repair:string};
/** Select one token then type a repair. No fuzzy comparison or automatic grading of open writing. */
export function ErrorDetective({words,value,onChange,disabled=false,showVi=false}:{
 words:readonly Token[];value:ErrorRepairResponse;onChange:(value:ErrorRepairResponse)=>void;disabled?:boolean;showVi?:boolean
}){
 const valid=validTiles(words.map(w=>w.id),value.id?[value.id]:[]);
 if(!valid||typeof value.repair!=='string')return <p role="alert">This question is unavailable.</p>;
 return <div className="sle-interaction">
  <div className="sle-word-line" role="group" aria-label="Select the word to correct">{words.map(w=><button key={w.id} type="button" className="sle-text-token" disabled={disabled} aria-pressed={value.id===w.id}
   onClick={()=>onChange(value.id===w.id?{id:'',repair:''}:{id:w.id,repair:''})}>{w.text}</button>)}</div>
  {value.id&&<label className="sle-repair-label">Correction: <input type="text" value={value.repair} disabled={disabled} onChange={e=>onChange({...value,repair:e.target.value})} autoComplete="off" spellCheck={false}/></label>}
  {showVi&&<p lang="vi" className="vi-help">Chọn từ sai và gõ từ đúng.</p>}
 </div>;
}

/** Ordered verbatim sentence spans from the existing reading asset; never reorder,
 * edit or fabricate the passage. Parent binds the selection to the source version. */
export function EvidenceSelection({sentences,value,onChange,disabled=false,showVi=false}:{
 sentences:readonly Token[];value:string;onChange:(value:string)=>void;disabled?:boolean;showVi?:boolean
}){
 if(!validTiles(sentences.map(s=>s.id),value?[value]:[]))return <p role="alert">This question is unavailable.</p>;
 return <div className="sle-interaction">
  <div className="sle-reading-choice" role="group" aria-label="Select a sentence from the passage">{sentences.map(s=><button key={s.id} type="button" className="sle-evidence-sentence" disabled={disabled} aria-pressed={value===s.id} onClick={()=>onChange(value===s.id?'':s.id)}>{s.text}</button>)}</div>
  {showVi&&<p lang="vi" className="vi-help">Chọn câu trong đoạn văn làm bằng chứng.</p>}
 </div>;
}
