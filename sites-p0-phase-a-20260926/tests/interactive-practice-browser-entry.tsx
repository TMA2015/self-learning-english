import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SentenceBuilderPractice,ConnectMatchingPractice} from '../app/interactive-practice';
import '../app/globals.css';
import './interactive-practice-demo.css';
import {ParagraphOrdering} from '../app/paragraph-ordering';
import u05 from '../content/foundation-writing-u05.json';
import pilot from './fixtures/interactive-practice-pilot.json';

// Isolated original synthetic interaction examples, not curriculum or assessed content.
const tiles=[{id:'t3',text:'at'},{id:'t1',text:'We'},{id:'t4',text:'noon.'},{id:'t2',text:'meet'}];
const left=[{id:'l1',text:'borrow'},{id:'l2',text:'return'},{id:'l3',text:'choose'}];
const right=[{id:'r2',text:'give something back'},{id:'r3',text:'select one option'},{id:'r1',text:'take something for a short time'}];
function Root(){
 const [sentence,setSentence]=useState<string[]>([]);
 const [pairs,setPairs]=useState<Record<string,string>>({});
 const [showVi,setShowVi]=useState(false);
 return <main style={{maxWidth:900,margin:'auto',padding:12}}>
  <h1>Interactive practice prototype</h1><p className="muted">Synthetic practice only. No score or stored learner record.</p>
  <label><input type="checkbox" checked={showVi} onChange={e=>setShowVi(e.target.checked)}/> Vietnamese Support</label>
  <section className="panel"><SentenceBuilderPractice tiles={tiles} value={sentence} onChange={setSentence}
   accepted={[['t1','t2','t3','t4']]} explanation="Place the subject before the verb, then use at noon to say when the meeting takes place." showVi={showVi}/>
   <output data-testid="sentence-value">{JSON.stringify(sentence)}</output></section>
  <section className="panel"><ConnectMatchingPractice left={left} right={right} value={pairs} onChange={setPairs}
   answer={{l1:'r1',l2:'r2',l3:'r3'}} explanations={{l1:'Borrow means take something temporarily and expect to give it back.',l2:'Return means give something back.',l3:'Choose means select from available options.'}} showVi={showVi}/>
   <output data-testid="pair-value">{JSON.stringify(pairs)}</output></section>
 </main>;
}
// Non-assessed product demonstration only. Keep the deterministic QA fixture above unchanged.
function PilotItem({item,showVi}:{item:typeof pilot.items[number];showVi:boolean}){
 const [sequence,setSequence]=useState<string[]>([]);
 const [pairs,setPairs]=useState<Record<string,string>>({});
 const [transfer,setTransfer]=useState('');
 return <section className="panel">
  <p className="muted">{item.cefr} · {item.lessonId} · Guided practice</p>
  <h2>{item.title}</h2><p>{item.instruction}</p>
  <details><summary>Worked example</summary><p>{item.example}</p></details>
  {item.kind==='sequence'&&item.tiles&&item.accepted&&item.explanation?
   <SentenceBuilderPractice tiles={item.tiles} value={sequence} onChange={setSequence} accepted={item.accepted} explanation={item.explanation} showVi={showVi}/>:
   item.kind==='matching'&&item.left&&item.right&&item.answer&&item.explanations?
   <ConnectMatchingPractice left={item.left} right={item.right} value={pairs} onChange={setPairs} answer={Object.fromEntries(Object.entries(item.answer).filter((entry):entry is [string,string]=>typeof entry[1]==='string'))} explanations={Object.fromEntries(Object.entries(item.explanations).filter((entry):entry is [string,string]=>typeof entry[1]==='string'))} showVi={showVi}/>:
   <p role="alert">Unsupported pilot item.</p>}
  <details><summary>Try it in a new situation</summary><p>{item.transfer}</p>
   <label className="field">Your own response (self-practice; not automatically assessed)<textarea rows={3} value={transfer} onChange={e=>setTransfer(e.target.value)}/></label>
  </details>
 </section>;
}
function PilotDemo(){
 const [showVi,setShowVi]=useState(false);
 const [selected,setSelected]=useState(0);
 const [order,setOrder]=useState({positions:{} as Record<string,string>,revealed:false});
 return <main className="sle-pilot">
  <header><p className="muted">SELF-LEARNING ENGLISH · PRACTICE LAB</p>
   <h1>Interactive practice</h1>
   <label><input type="checkbox" checked={showVi} onChange={e=>setShowVi(e.target.checked)}/> Vietnamese Support</label>
   <label className="field">Choose practice<select value={selected} onChange={e=>setSelected(Number(e.target.value))}>
    {pilot.items.map((x,i)=><option key={x.id} value={i}>{x.cefr} · {x.title}</option>)}
    <option value={pilot.items.length}>U05 · Build the paragraph</option>
   </select></label>
  </header>
  {pilot.items.map((item,i)=><div key={item.id} hidden={selected!==i}><PilotItem item={item} showVi={showVi}/></div>)}
  {selected===pilot.items.length&&<section className="panel">
   <h2>Foundation Writing · U05</h2><p>{u05.cycleA.prompt}</p>
   <ParagraphOrdering {...order} onChange={(positions,revealed)=>setOrder({positions,revealed})} showVi={showVi}/>
  </section>}
  <p className="muted">Design preview · Four draft examples and U05 practice. No scores, saved learner records or AI.</p>
 </main>;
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
 const sentence='[aria-label="Sentence builder practice"]',match='[aria-label="Matching practice"]';
 await wait(()=>!!by(sentence)&&!!by(match),'native practice mounted');
 ensure(!document.querySelector('iframe'),'no embedded document');
 ensure(btn(sentence,'Check sentence')?.disabled&&btn(match,'Check connections')?.disabled,'incomplete check blocked');
 ensure(!by('.sle-interaction-feedback'),'no pre-check answers');
 await click(()=>by('input[type=checkbox]'));
 ensure(document.querySelectorAll('.sle-interaction [lang=vi]').length===2,'global VI toggle reaches both');
 await click(()=>by('input[type=checkbox]'));
 ensure(!by('.sle-interaction [lang=vi]'),'VI hidden again');
 // Browser pointer-event simulation at measured real DOM coordinates, not a physical device test.
 const source=by('[data-sle-token="t2"]')!,dest=by(sentence+' [data-sle-drop="append"]')!;
 dest.scrollIntoView({block:'center'});await new Promise(resolve=>setTimeout(resolve,50));
 const a=source.getBoundingClientRect(),b=dest.getBoundingClientRect();
 const x=a.x+a.width/2,y=a.y+a.height/2,tx=b.x+5,ty=b.y+5;
 ensure(document.elementFromPoint(tx,ty)?.closest('[data-sle-drop="append"]'),'workspace hit target');
 source.dispatchEvent(new PointerEvent('pointerdown',{pointerId:11,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:x,clientY:y,bubbles:true,cancelable:true}));
 window.dispatchEvent(new PointerEvent('pointermove',{pointerId:11,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:tx,clientY:ty,bubbles:true,cancelable:true}));
 window.dispatchEvent(new PointerEvent('pointerup',{pointerId:11,pointerType:'mouse',isPrimary:true,button:0,clientX:tx,clientY:ty,bubbles:true,cancelable:true}));
 await wait(()=>value('sentence-value')==='["t2"]','pointer placement');
 async function append(id:string){await click(()=>by('[data-sle-token="'+id+'"]'));await click(()=>btn(sentence,'Place selected at end'))}
 for(const id of ['t1','t3','t4'])await append(id);
 await click(()=>btn(sentence,'Check sentence'));
 ensure(by(sentence+' .sle-interaction-feedback')?.textContent?.includes('Review the word order.'),'wrong order feedback');
 await click(()=>by('[data-sle-token="t1"]'));await click(()=>by('[data-sle-token="t2"]'));
 await wait(()=>value('sentence-value')==='["t1","t2","t3","t4"]','reorder');
 ensure(!by(sentence+' .sle-interaction-feedback'),'stale feedback cleared');
 await click(()=>btn(sentence,'Check sentence'));
 ensure(by(sentence+' .sle-interaction-feedback')?.textContent?.includes('Correct for this task.'),'correct order feedback');
 await click(()=>by('[data-sle-token="t4"]'));await click(()=>btn(sentence,'Return selected word'));
 ensure(btn(sentence,'Check sentence')?.disabled,'return blocks incomplete check');
 await click(()=>btn(sentence,'Reset'));ensure(value('sentence-value')==='[]','sentence reset');
 async function pair(l:string,r:string){await click(()=>by('[data-sle-left="'+l+'"]'));await click(()=>by('[data-sle-right="'+r+'"]'))}
 await pair('l1','r2');await pair('l2','r1');await pair('l3','r3');
 await wait(()=>document.querySelectorAll(match+' svg path').length===3,'three connections drawn');
 await click(()=>btn(match,'Check connections'));
 ensure(by(match+' .sle-interaction-feedback')?.textContent?.includes('1 of 3 pairs correct.'),'wrong pair feedback');
 await pair('l1','r1');ensure(!by(match+' .sle-interaction-feedback'),'old pair feedback cleared');
 ensure(btn(match,'Check connections')?.disabled,'reassignment frees prior endpoint');
 await pair('l2','r2');await click(()=>btn(match,'Check connections'));
 ensure(by(match+' .sle-interaction-feedback')?.textContent?.includes('3 of 3 pairs correct.'),'correct pair feedback');
 await click(()=>by('[data-sle-left="l3"]'));await click(()=>btn(match,'Remove selected connection'));
 await wait(()=>document.querySelectorAll(match+' svg path').length===2,'connection removal');
 await click(()=>btn(match,'Reset'));await wait(()=>document.querySelectorAll(match+' svg path').length===0,'matching reset');
 ensure(document.documentElement.scrollWidth<=window.innerWidth+1,'no horizontal overflow');
}
if(new URL(location.href).searchParams.get('qa')==='1'){
 run().then(()=>{document.getElementById('sle-test-result')!.textContent='PASS_INTERACTIVE_BROWSER'}).catch(e=>{document.getElementById('sle-test-result')!.textContent='FAIL_INTERACTIVE_BROWSER '+String(e)});
}
