import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DragDropBuilder,ConnectMatching} from '../app/interactive-practice';
import '../app/globals.css';

// Isolated original synthetic interaction examples, not curriculum or assessed content.
const tiles=[{id:'t3',text:'at'},{id:'t1',text:'We'},{id:'t4',text:'noon.'},{id:'t2',text:'meet'}];
const left=[{id:'l1',text:'borrow'},{id:'l2',text:'return'},{id:'l3',text:'choose'}];
const right=[{id:'r2',text:'give something back'},{id:'r3',text:'select one option'},{id:'r1',text:'take something for a short time'}];
function Root(){
 const [sentence,setSentence]=useState<string[]>([]);
 const [pairs,setPairs]=useState<Record<string,string>>({});
 return <main style={{maxWidth:900,margin:'auto',padding:12}}>
  <h1>Interactive practice prototype</h1><p className="muted">Synthetic practice only. No score or stored learner record.</p>
  <section className="panel"><DragDropBuilder tiles={tiles} value={sentence} onChange={setSentence}/><output data-testid="sentence-value">{JSON.stringify(sentence)}</output></section>
  <section className="panel"><ConnectMatching left={left} right={right} value={pairs} onChange={setPairs}/><output data-testid="pair-value">{JSON.stringify(pairs)}</output></section>
 </main>;
}
createRoot(document.getElementById('app')!).render(<Root/>);
