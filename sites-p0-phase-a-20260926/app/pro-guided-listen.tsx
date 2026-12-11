'use client';
import {useState} from 'react';
import {proGuidedListen,canCheckGuidedSound,type Ending} from '../domain/pro-guided-listen';
import {useBrowserSpeech} from './browser-speech';

export function ProGuidedListen(){
 const [open,setOpen]=useState(false);
 const [index,setIndex]=useState(0),[choice,setChoice]=useState<Ending|null>(null),[checked,setChecked]=useState<Ending|null>(null);
 const {status,speak,stop}=useBrowserSpeech();
 const item=proGuidedListen.items[index];
 function move(next:number){stop();setChoice(null);setChecked(null);setIndex(next)}
 function check(){if(canCheckGuidedSound(status,choice,checked))setChecked(choice)}
 const ready=canCheckGuidedSound(status,choice,checked);
 return <section className="sle-overview-card" aria-label="Listen and choose (optional)">
  <h4>Listen and choose (optional)</h4>
  <p>Listen to each word and choose the -ed ending you hear. You can replay the word. After you check your answer, read the word and the explanation. This is extra practice using your browser's voice; it is not part of your lesson score.</p>
  {!open?<button type="button" className="secondary-button" onClick={()=>setOpen(true)}>Start listening practice</button>:item?<>
   <p className="muted">Word {index+1} of {proGuidedListen.items.length}</p>
   <button type="button" className="secondary-button" onClick={()=>speak(item.word)}>Listen to the word</button>
   {status==='playing'&&<p role="status">Playing…</p>}
   {status==='unavailable'&&<p role="status">Browser voice is unavailable or interrupted. Try again, or skip this word.</p>}
   <fieldset className="sle-oral-check"><legend>Which -ed ending do you hear?</legend>
    {proGuidedListen.options.map(ending=><label key={ending}><input type="radio" name={item.id} value={ending} checked={choice===ending} disabled={checked!==null||status!=='finished'} onChange={()=>setChoice(ending)}/>{ending}</label>)}
   </fieldset>
   {checked!==null?<><p role="status"><strong>{checked===item.key?'Correct.':'Not quite.'} {item.word}</strong> — {item.feedback}</p><button type="button" className="secondary-button" onClick={()=>move(index+1)}>Next word</button></>:<div className="learning-choices"><button type="button" className="secondary-button" disabled={!ready} onClick={check}>Check answer</button><button type="button" className="secondary-button" onClick={()=>move(index+1)}>Skip this word</button></div>}
  </>:<><p role="status">Practice complete. Try again if useful.</p><button type="button" className="secondary-button" onClick={()=>move(0)}>Practise again</button></>}
 </section>;
}
