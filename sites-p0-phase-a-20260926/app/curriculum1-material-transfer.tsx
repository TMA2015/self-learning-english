'use client';
import {useId,useState} from 'react';
import {Curriculum1RouteTransfer} from './curriculum1-route-transfer';
import {curriculum1RouteAudio} from '../domain/curriculum1-knowledge-projection';
import {focusedGrammarTransfers} from '../domain/curriculum1-focused-transfer';
import {FocusedTransferPractice} from './curriculum1-focused-transfer';

/**
 * Prospective Curriculum 1.0 delivery slice, not bound to a package yet.
 * Source: approved SLE-CURR1-MATERIAL-DELTA-R1-20261204, Section B,
 * blob 748d8d4f1eb4af623c3d86c4b0d849aa9506d07b.
 * Mount only in the version-bound current knowledge projection after exact
 * package reconciliation. Do not mount against historical lesson snapshots.
 * Optional self-practice: no learner record, submission, AI, score or audio.
 */
type Transfer={id:string;teaching:string;prompt:string;feedback:string;allowAloud:boolean};
const TRANSFERS:Readonly<Record<string,Transfer>>={
  "SPE-A1-01": {
    "id": "SPE-A1-01-transfer-origin",
    "teaching": "",
    "prompt": "Fictional role card: You are Robin from Australia. Your partner starts: “Hi! I'm Sam. What's your name?” Reply with your name and fictional country of origin, ask where your partner is from, then respond to “Nice to meet you.” The partner replies “I'm from Spain. Nice to meet you.” You may swap roles if a partner is available; otherwise write both turns or practise aloud. Model above is separate.",
    "feedback": "check question order, matching reply, a reciprocal question and closing. Possible response (not the only answer): “I'm Robin. I'm from Australia. Where are you from?” Then, after the partner replies, “Nice to meet you, too.”",
    "allowAloud": true
  },
  "VOC-A1-02": {
    "id": "VOC-A1-02-transfer-frequency",
    "teaching": "Question–answer bridge: “How often do you read?” — “I often read after dinner.” “How often does Ben walk to school?” — “He sometimes walks to school.” After do/does, use the base verb; in the statement use walks for he.",
    "prompt": "Fresh fictional card: Mina swims on some Saturdays, not every Saturday. Ask one question about how often Mina swims and answer it.",
    "feedback": "“How often does Mina swim?” — “She sometimes swims on Saturdays.” Other natural answers with the same meaning are acceptable. Check does + swim and swims for she.",
    "allowAloud": false
  },
  "GRA-A2-01": {
    "id": "GRA-A2-01-transfer-tense",
    "teaching": "",
    "prompt": "Fresh fictional schedule/observation card: Sam — usual 4 p.m.: piano practice; today 4 p.m.: art room, drawing (music room closed); fact: knows teacher. Write three original sentences: routine, activity in progress today, and state. Explain why you chose each tense.",
    "feedback": "e.g., “Sam usually practises piano at four. Today Sam is drawing in the art room. Sam knows the teacher.” Check third-person -s, be + -ing and state verb. Accept equivalent sentences that preserve the card facts.",
    "allowAloud": false
  }
};

export const politeDesireTeaching="Polite desire: “I'd like to borrow a map.” would like + to + base verb expresses a polite wish/request. Compare “I enjoy borrowing books” (enjoy + -ing describes enjoyment). The patterns express different meanings.";

function TransferPractice({task}:{task:Transfer}){
 const inputId=useId();
 const [response,setResponse]=useState('');
 const [revealed,setRevealed]=useState(false);
 const [rehearsed,setRehearsed]=useState(false);
 const attempted=response.trim().length>0||(task.allowAloud&&rehearsed);
 function reset(){setResponse('');setRevealed(false);setRehearsed(false);}
 return <section className="sle-ms-panel sle-voc-task" aria-label="Optional independent practice" data-transfer-id={task.id}>
  <h3>Use it in a new situation</h3>
  {task.teaching&&<article className="sle-ms-model"><p>{task.teaching}</p></article>}
  <p>{task.prompt}</p>
  <label htmlFor={inputId}>Your response {task.allowAloud?'or keywords · optional':'· optional'}</label>
  <textarea id={inputId} rows={4} value={response} onChange={e=>{setResponse(e.target.value);setRevealed(false);setRehearsed(false)}}/>
  {task.allowAloud&&<label><input type="checkbox" checked={rehearsed} onChange={e=>{setRehearsed(e.target.checked);setRevealed(false)}}/> I have practised the exchange aloud.</label>}
  <div className="sle-ms-controls">
   <button type="button" className="secondary-button" disabled={!attempted||revealed} onClick={()=>{if(attempted)setRevealed(true)}}>Compare with model</button>
   <button type="button" onClick={reset}>Try again</button>
  </div>
  {revealed&&attempted&&<div role="status" className="sle-voc-feedback"><strong>Self-comparison · no automatic grading</strong><p>{task.feedback}</p></div>}
  <p className="sle-ms-hint">Optional practice only · no score, submission or saved learner record.{task.allowAloud?' No real personal information or recording required. No oral score.':''}</p>
 </section>;
}

/** Called by a future exact-version projection, not by the active renderer. */
export function Curriculum1MaterialTransfer({lessonId,version,showVi}:{lessonId:string;version:string;showVi:boolean}){
 const focused=focusedGrammarTransfers.find(t=>t.lessonId===lessonId);
 if(focused)return <section className="sle-ms-section"><h3>Use it in a new situation</h3><FocusedTransferPractice key={lessonId+'@'+version} task={focused} showVi={showVi}/></section>;
 if(lessonId==='GRA-A2-06'||lessonId==='GRA-A2-10')return <p className="sle-ms-hint">Independent transfer: continue in {lessonId==='GRA-A2-06'?'GRA-A2-12 (advice)':'GRA-A2-09 (experiences)'}.</p>;
 if(lessonId==='VOC-A1-03')return <Curriculum1RouteTransfer key={lessonId+'@'+version} audio={curriculum1RouteAudio}/>;
 const task=Object.prototype.hasOwnProperty.call(TRANSFERS,lessonId)?TRANSFERS[lessonId]:undefined;
 if(!task)return null;
 return <TransferPractice key={lessonId+'@'+version} task={task}/>;
}
