import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SentenceBuilderPractice,ConnectMatchingPractice,CategorySorting,GapFilling,ErrorDetective,EvidenceSelection,type ErrorRepairResponse} from '../app/interactive-practice';
import {checkTileSequence,checkMatching} from '../domain/interactive-practice.mjs';
import {AdaptivePracticeGrid} from '../app/adaptive-practice';
import '../app/globals.css';
import '../app/foundation-practice-compact.css';
import './interactive-practice-demo.css';
import {ParagraphOrdering} from '../app/paragraph-ordering';
import u05 from '../content/foundation-writing-u05.json';
import pilot from './fixtures/interactive-practice-pilot.json';

// Isolated original synthetic interaction examples, not curriculum or assessed content.
const tiles=[{id:'t3',text:'at'},{id:'t1',text:'We'},{id:'t4',text:'noon.'},{id:'t2',text:'meet'}];
const left=[{id:'l1',text:'borrow'},{id:'l2',text:'return'},{id:'l3',text:'choose'}];
const right=[{id:'r2',text:'give something back'},{id:'r3',text:'select one option'},{id:'r1',text:'take something for a short time'}];
type Tile={id:string;text:string};
type Ordinary={id:string;prompt:string;options:Tile[];key:string;explanation:string};
type Common={evidence_weight?:number;lessonId:string;title:string;cefr:string;prompt:string;ordinary:Ordinary[]};
type Conversion=(Common&{kind:'sequence';tiles:Tile[];accepted:string[][];explanation:string;inline?:{before:string;after:string}})|(Common&{kind:'matching';left:Tile[];right:Tile[];answer:Record<string,string>;explanations:Record<string,string>});
type ExtraConversion=(Common&{kind:'gap';before:string;after:string;options:Tile[];key:string;explanation:string})|(Common&{kind:'error';words:Tile[];key:string;accepted:string[];explanation:string;correct:string})|(Common&{kind:'evidence';sentences:Tile[];key:string;explanation:string})|(Common&{kind:'sort';cards:Tile[];zones:Tile[];key:Record<string,string>;explanation:string});
type DemoItem=Conversion|ExtraConversion;
const extra=pilot.additionalConversions.items as unknown as ExtraConversion[];
const mixed=pilot.mixedPractice.items as unknown as Conversion[];
const lessons=[...mixed.map(item=>({id:item.lessonId,title:item.cefr+' · '+item.title,items:[item] as DemoItem[]})),...Array.from(new Set(extra.map(x=>x.lessonId))).map(id=>{const items=extra.filter(x=>x.lessonId===id);return {id,title:items[0].cefr+' · '+items[0].title,items:items as DemoItem[]}})];
const qaItem:Conversion={kind:'sequence',lessonId:'QA',title:'Mixed practice QA',cefr:'',prompt:'Arrange every word.',tiles,accepted:[['t1','t2','t3','t4']],explanation:'Place the subject before the verb, then use at noon.',ordinary:[{id:'qa-mcq',prompt:'Which word asks about time?',options:[{id:'A',text:'Where'},{id:'B',text:'When'}],key:'B',explanation:'When asks about time.'}]};
const qaMatch:Conversion={kind:'matching',lessonId:'QA',title:'Match the pairs',cefr:'',prompt:'Match the words and meanings.',left,right,answer:{l1:'r1',l2:'r2',l3:'r3'},explanations:{l1:'Borrow means take temporarily.',l2:'Return means give back.',l3:'Choose means select.'},ordinary:[]};
function MixedPractice({items,showVi,qa=false}:{items:DemoItem[];showVi:boolean;qa?:boolean}){
 const [sequences,setSequences]=useState<Record<number,string[]>>({});
 const [pairs,setPairs]=useState<Record<number,Record<string,string>>>({});
 const [choices,setChoices]=useState<Record<string,string>>({});
 const [singles,setSingles]=useState<Record<number,string>>({});
 const [repairs,setRepairs]=useState<Record<number,ErrorRepairResponse>>({});
 const [placements,setPlacements]=useState<Record<number,Record<string,string>>>({});
 const [submitted,setSubmitted]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const results=items.map((item,i)=>{
  if(item.kind==='sequence'){const r=checkTileSequence(item.tiles.map(t=>t.id),sequences[i]??[],item.accepted);return {complete:r==='correct'||r==='review',correct:r==='correct'?1:0,total:1}}
  if(item.kind==='matching'){const r=checkMatching(item.left.map(t=>t.id),item.right.map(t=>t.id),pairs[i]??{},item.answer);return {complete:!!r?.complete,correct:r?.correct??0,total:item.left.length}}
  if(item.kind==='sort'){const v=placements[i]??{};return {complete:item.cards.every(c=>item.zones.some(z=>z.id===v[c.id])),correct:item.cards.filter(c=>v[c.id]===item.key[c.id]).length,total:item.cards.length}}
  if(item.kind==='error'){const v=repairs[i]??{id:'',repair:''};return {complete:item.words.some(w=>w.id===v.id)&&!!v.repair.trim(),correct:v.id===item.key&&item.accepted.includes(v.repair.trim().toLowerCase())?1:0,total:1}}
  const v=singles[i]??'',known=(item.kind==='gap'?item.options:item.sentences).some(o=>o.id===v);
  return {complete:known,correct:known&&v===item.key?1:0,total:1}
 });
 const ordinary=items.flatMap(item=>item.ordinary);
 const complete=results.every(r=>r.complete)&&ordinary.every(q=>q.options.some(o=>o.id===choices[q.id]));
 const correct=results.reduce((n,r)=>n+r.correct,0)+ordinary.filter(q=>choices[q.id]===q.key).length;
 const total=results.reduce((n,r)=>n+r.total,0)+ordinary.length;
 function reset(){setSequences({});setPairs({});setChoices({});setSingles({});setRepairs({});setPlacements({});setSubmitted(false);setAttempt(n=>n+1)}
 function choice(q:Ordinary,n:number){return <fieldset className="sle-mixed-question" key={q.id}><legend>{n}. {q.prompt}</legend>
  <AdaptivePracticeGrid className="foundation-option-grid">{q.options.map(o=><label key={o.id} className="foundation-option"><input type="radio" name={q.id} value={o.id} checked={choices[q.id]===o.id} disabled={submitted} onChange={()=>setChoices(old=>({...old,[q.id]:o.id}))}/><span className="foundation-option-text">{o.text}</span></label>)}</AdaptivePracticeGrid>
  {submitted&&<div className="sle-interaction-feedback"><strong>{choices[q.id]===q.key?'Correct.':'Review this answer.'}</strong><p>{q.explanation}</p></div>}
 </fieldset>}
 return <section className="panel sle-mixed foundation-focus" aria-label="Mixed practice">
 {items.map((item,i)=><React.Fragment key={i}>
  {item.ordinary[0]&&choice(item.ordinary[0],1+items.slice(0,i).reduce((n,x)=>n+1+x.ordinary.length,0))}
  <section className="sle-mixed-question" aria-label={'Interactive question '+i}>
   <p className="sle-mixed-prompt"><strong>{1+Number(!!item.ordinary[0])+items.slice(0,i).reduce((n,x)=>n+1+x.ordinary.length,0)}. {item.prompt}</strong>{item.evidence_weight===0&&<span className="muted"> · Guided practice</span>}</p>
   {item.kind==='sequence'?<SentenceBuilderPractice key={attempt} tiles={item.tiles} value={sequences[i]??[]} onChange={v=>setSequences(old=>({...old,[i]:v}))} accepted={item.accepted} explanation={item.explanation} inline={item.inline} showVi={showVi} revealed={submitted}/>:
    item.kind==='matching'?<ConnectMatchingPractice key={attempt} left={item.left} right={item.right} value={pairs[i]??{}} onChange={v=>setPairs(old=>({...old,[i]:v}))} answer={item.answer} explanations={item.explanations} showVi={showVi} revealed={submitted}/>:
    item.kind==='gap'?<GapFilling key={attempt} before={item.before} after={item.after} options={item.options} value={singles[i]??''} onChange={v=>setSingles(old=>({...old,[i]:v}))} disabled={submitted} showVi={showVi}/>:
    item.kind==='error'?<ErrorDetective words={item.words} value={repairs[i]??{id:'',repair:''}} onChange={v=>setRepairs(old=>({...old,[i]:v}))} disabled={submitted} showVi={showVi}/>:
    item.kind==='evidence'?<EvidenceSelection sentences={item.sentences} value={singles[i]??''} onChange={v=>setSingles(old=>({...old,[i]:v}))} disabled={submitted} showVi={showVi}/>:
    <CategorySorting key={attempt} cards={item.cards} zones={item.zones} value={placements[i]??{}} onChange={v=>setPlacements(old=>({...old,[i]:v}))} disabled={submitted} showVi={showVi} hideCardIds/>}
   {submitted&&item.kind!=='sequence'&&item.kind!=='matching'&&<div className="sle-interaction-feedback"><strong>{results[i].correct===results[i].total?'Correct.':'Review this answer.'}</strong><p>{item.explanation}</p>{results[i].correct!==results[i].total&&<p>{item.kind==='error'?item.correct:item.kind==='gap'?item.options.find(o=>o.id===item.key)?.text:item.kind==='evidence'?item.sentences.find(s=>s.id===item.key)?.text:item.cards.map(c=>c.text+' — '+item.key[c.id]).join('; ')}</p>}</div>}

   {qa&&<output data-testid={item.kind==='sequence'?'sentence-value':'pair-value'}>{JSON.stringify(item.kind==='sequence'?sequences[i]??[]:pairs[i]??{})}</output>}
  </section>
  {item.ordinary[1]&&choice(item.ordinary[1],3+items.slice(0,i).reduce((n,x)=>n+1+x.ordinary.length,0))}
 </React.Fragment>)}
 <div className="sle-mixed-actions">{submitted?<><strong role="status">Practice result: {correct}/{total}</strong><button type="button" className="secondary-button" onClick={reset}>Try again</button></>:<button type="button" className="primary-button" disabled={!complete} onClick={()=>{if(complete)setSubmitted(true)}}>Submit answers</button>}</div>
 </section>;
}
function Root(){const [showVi,setShowVi]=useState(false);return <main className="sle-pilot"><label><input type="checkbox" checked={showVi} onChange={e=>setShowVi(e.target.checked)}/> Vietnamese Support</label><MixedPractice items={[qaItem,qaMatch]} showVi={showVi} qa/></main>}
function ArgumentRolesDemo({showVi}:{showVi:boolean}){
 const x=pilot.argumentRoles;
 const [positions,setPositions]=useState<Record<string,string>>({});
 const [revealed,setRevealed]=useState(false);
 const complete=x.cards.every(c=>x.zones.some(z=>z.id===positions[c.id]));
 return <section className="panel sle-mixed">
  <p className="muted">Guided practice · Not a proficiency score</p><p>{x.task}</p><p><strong>{x.prompt}</strong></p>
  <CategorySorting cards={x.cards} zones={x.zones} value={positions} onChange={next=>{setPositions(next);setRevealed(false)}} disabled={revealed} showVi={showVi} hideCardIds/>
  {revealed&&<div className="sle-interaction-feedback">{x.cards.map(c=><p key={c.id}><strong>{positions[c.id]===x.key[c.id as keyof typeof x.key]?'Correct.':'Review this answer.'}</strong> {c.text} — {x.rationales[c.id as keyof typeof x.rationales]}</p>)}<p>{x.boundary}</p></div>}
  {revealed?<button type="button" className="secondary-button" onClick={()=>{setPositions({});setRevealed(false)}}>Try again</button>:<button type="button" className="secondary-button" disabled={!complete} onClick={()=>{if(complete)setRevealed(true)}}>Check roles</button>}
  {revealed&&<p>{x.transfer}</p>}
 </section>;
}
function PilotDemo(){
 const [showVi,setShowVi]=useState(false),[selected,setSelected]=useState(0);
 const [order,setOrder]=useState({positions:{} as Record<string,string>,revealed:false});
 // Retain in-session answers when comparing demos; no learner storage.
 return <main className="sle-pilot">
 <header><h1>Practice</h1><label><input type="checkbox" checked={showVi} onChange={e=>setShowVi(e.target.checked)}/> Vietnamese Support</label>
 <label className="field">Demo lesson<select value={selected} onChange={e=>setSelected(Number(e.target.value))}>{lessons.map((x,i)=><option key={x.id} value={i}>{x.title}</option>)}<option value={lessons.length}>Foundation Writing · U05</option><option value={lessons.length+1}>Foundation Writing · Argument roles (PEEL draft)</option></select></label></header>
 {lessons.map((lesson,i)=><div key={lesson.id} hidden={selected!==i}><h2>{lesson.title}</h2><MixedPractice items={lesson.items} showVi={showVi}/></div>)}
 {selected===lessons.length&&<section className="panel"><h2>Foundation Writing · U05</h2><p>{u05.cycleA.prompt}</p><ParagraphOrdering {...order} onChange={(positions,revealed)=>setOrder({positions,revealed})} showVi={showVi}/></section>}
 <div hidden={selected!==lessons.length+1}><ArgumentRolesDemo showVi={showVi}/></div>
 <p className="muted">Design preview · Draft conversions. Practice result is illustrative only. Guided tasks are not independent evidence; no saved learner record or AI.</p>
 </main>
}
const isQa=new URL(location.href).searchParams.get('qa')==='1';
createRoot(document.getElementById('app')!).render(isQa?<Root/>:<PilotDemo/>);

const wait=async (check:()=>boolean,label:string)=>{
 for(let i=0;i<160;i++){if(check())return;await new Promise(resolve=>setTimeout(resolve,20))}
 throw Error('Interactive browser: '+label);
};
function ensure(ok:unknown,label:string){if(!ok)throw Error('Interactive browser: '+label)}
const by=(s:string)=>document.querySelector<HTMLElement>(s);
const btn=(region:string,label:string)=>Array.from(document.querySelectorAll<HTMLButtonElement>(region+' button')).find(b=>b.textContent?.trim()===label);
const click=async (find:()=>HTMLElement|undefined|null)=>{await wait(()=>!!find(),'target exists');const el=find()!;ensure(!(el as HTMLButtonElement).disabled,'enabled button');el.click();await new Promise(resolve=>setTimeout(resolve,30))};
const value=(key:string)=>by('[data-testid="'+key+'"]')?.textContent;
async function run(){
 const sentence='[aria-label="Sentence builder practice"]',match='[aria-label="Matching practice"]',scope='[aria-label="Mixed practice"]';
 await wait(()=>!!by(sentence)&&!!by(match),'native practice mounted');
 ensure(!by('iframe'),'no embedded document');
 ensure(btn(scope,'Submit answers')?.disabled,'incomplete common submit blocked');
 ensure(!by('.sle-interaction-feedback'),'no pre-submit answers');
 ensure(!btn(sentence,'Check sentence')&&!btn(match,'Check connections'),'no item submit');
 ensure(!btn(sentence,'Return selected word')&&!btn(sentence,'Place selected at end'),'no old control bars');
 await click(()=>by('input[type=checkbox]'));ensure(document.querySelectorAll('.sle-interaction [lang=vi]').length===2,'global VI');
 await click(()=>by('input[type=checkbox]'));ensure(!by('.sle-interaction [lang=vi]'),'VI hidden');
 const source=by('[data-sle-token="t2"]')!,dest=by(sentence+' [data-sle-drop="append"]')!;
 dest.scrollIntoView({block:'center'});await new Promise(resolve=>setTimeout(resolve,50));
 const a=source.getBoundingClientRect(),b=dest.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2,tx=b.x+5,ty=b.y+5;
 ensure(b.top<a.top,'workspace above bank');
 ensure(document.elementFromPoint(tx,ty)?.closest('[data-sle-drop="append"]'),'workspace hit target');
 source.dispatchEvent(new PointerEvent('pointerdown',{pointerId:11,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:x,clientY:y,bubbles:true,cancelable:true}));
 window.dispatchEvent(new PointerEvent('pointermove',{pointerId:11,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:tx,clientY:ty,bubbles:true,cancelable:true}));
 window.dispatchEvent(new PointerEvent('pointerup',{pointerId:11,pointerType:'mouse',isPrimary:true,button:0,clientX:tx,clientY:ty,bubbles:true,cancelable:true}));
 await wait(()=>value('sentence-value')==='["t2"]','pointer placement');
 for(const id of ['t1','t3','t4'])await click(()=>by('[data-sle-token="'+id+'"]'));
 await click(()=>by('[data-sle-token="t1"]'));await click(()=>by('[data-sle-token="t2"]'));
 await wait(()=>value('sentence-value')==='["t1","t2","t3","t4"]','reorder');
 await click(()=>by('[data-sle-token="t4"]'));await click(()=>by(sentence+' [aria-label="Return selected word to choices"]'));
 ensure(value('sentence-value')==='["t1","t2","t3"]','direct return');
 await click(()=>by('[data-sle-token="t4"]'));
 async function pair(l:string,r:string){await click(()=>by('[data-sle-left="'+l+'"]'));await click(()=>by('[data-sle-right="'+r+'"]'))}
 await pair('l1','r2');await pair('l2','r1');await pair('l3','r3');
 await wait(()=>document.querySelectorAll(match+' svg path').length===3,'three lines');
 await pair('l1','r1');ensure(btn(scope,'Submit answers')?.disabled,'reassign frees endpoint');
 await pair('l2','r2');await pair('l3','r3');await wait(()=>document.querySelectorAll(match+' svg path').length===2,'same pair removes');
 await pair('l3','r2');await pair('l2','r3');
 ensure(!by('.sle-interaction-feedback'),'still no feedback before submit');
 ensure(btn(scope,'Submit answers')?.disabled,'ordinary question also required');
 await click(()=>by('input[name="qa-mcq"][value="B"]'));
 await click(()=>btn(scope,'Submit answers'));
 ensure(by(sentence+' .sle-interaction-feedback')?.textContent?.includes('Correct.'),'sentence result');
 ensure(by(match+' .sle-interaction-feedback')?.textContent?.includes('1 of 3 pairs correct.'),'match result');
 ensure(by(scope)?.textContent?.includes('Practice result: 3/5'),'common result');
 await click(()=>btn(scope,'Try again'));ensure(value('sentence-value')==='[]'&&value('pair-value')==='{}','whole practice reset');
 ensure(!by('.sle-interaction-feedback')&&btn(scope,'Submit answers')?.disabled&&!(by('input[name="qa-mcq"][value="B"]') as HTMLInputElement).checked,'retry cleared');
 ensure(document.documentElement.scrollWidth<=window.innerWidth+1,'no horizontal overflow');
}
if(new URL(location.href).searchParams.get('qa')==='1'){
 run().then(()=>{document.getElementById('sle-test-result')!.textContent='PASS_INTERACTIVE_BROWSER'}).catch(e=>{document.getElementById('sle-test-result')!.textContent='FAIL_INTERACTIVE_BROWSER '+String(e)});
}
