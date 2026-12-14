import React from 'react';
import {createRoot} from 'react-dom/client';
import {ListeningDictationPractice} from '../app/listening-dictation';
import {buildTurnDictationSheet,buildWholeTrackDictationSheet} from '../domain/listening-dictation';
import manifest from '../content/foundation-audio.json';

// SYNTHETIC already-scored transcript, never the actual answer-bearing lesson.
const source=[
 'A: Morning neighbours. Welcome to the community garden today.',
 'B: The volunteers can organize a friendly morning workshop.',
 'A: We should prepare materials for the children and families.',
 'B: A small team will arrange a comfortable meeting space.',
 'A: Please remember the schedule and bring suitable equipment.',
 'B: Our helpers will explain the activities before lunch.',
 'A: Everyone can contribute different ideas to the discussion.',
 'B: Many participants enjoy learning through simple practical examples.',
 'A: Thanks for supporting this successful community project.'
].join('\n');
const status=document.getElementById('sle-test-result')!;
const root=document.getElementById('app')!;
const wait=async(test:()=>boolean,meaning:string)=>{
 for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,40))}
 throw Error('Timeout: '+meaning);
};
const check=(x:unknown,meaning:string)=>{if(!x)throw Error('DICTATION_BROWSER: '+meaning)};
(async()=>{
 const reactRoot=createRoot(root);
 reactRoot.render(<ListeningDictationPractice attemptId="synthetic-scored-01"
  lessonId="LIS-A1-03" transcript={source}
  audioUrl="/foundation-audio/fixture-does-not-exist.mp3" durationSeconds={40}/>);
 await wait(()=>!!document.querySelector('[data-learning-interaction="ListeningDictation"]'),'component mount');
 const widget=document.querySelector('[data-learning-interaction="ListeningDictation"]') as HTMLElement;
 check(widget.textContent?.includes('after-submission practice'),'Must label scored-only practice');
 check(widget.textContent?.includes('Type the exact word spoken in the recording'),
  'Reviewer-required literal word instruction visible');
 check(widget.textContent?.includes('Literal Word Match'),'Honest feedback framing visible');
 const modes=[...widget.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button[aria-pressed]')];
 check(modes.length===2,'Easy and extra modes must both be visible');
 check(modes[0].getAttribute('aria-pressed')==='true','Light mode is default');
 const speakerButtons=[...widget.querySelectorAll<HTMLButtonElement>('button.sle-turn-speaker-btn')];
 check(speakerButtons.length===9,'Exactly 9 A/B playback buttons, not 18 micro-sentences');
 check(speakerButtons.every(x=>x.disabled),
  'Must not play independent turns with unverified/wrong fixture MP3');
 check(widget.querySelector('audio')?.getAttribute('src')==='/foundation-audio/fixture-does-not-exist.mp3',
  'Source remains supplied audio, not a new TTS or alternate media');
 const easy=buildTurnDictationSheet(source,'LIS-A1-03','light');
 let blanks=widget.querySelectorAll<HTMLInputElement>('input.sle-turn-gap');
 check(blanks.length===5&&easy.gaps.length===5,'Five default desktop/iPad blanks');
 check(!widget.textContent?.includes('Practice check'),'No answer/grade before check');
 const first=blanks[0];
 const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!;
 setter.call(first,easy.gaps[0].answer);
 first.dispatchEvent(new Event('input',{bubbles:true}));
 await wait(()=>first.value===easy.gaps[0].answer,'React input accepted');
 first.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
 await wait(()=>document.activeElement===blanks[1],'Enter moves focus to next small input');
 const checkButton=[...widget.querySelectorAll<HTMLButtonElement>('button')].find(x=>x.textContent?.includes('Check exact words'));
 check(checkButton,'Exact-word check button visible');
 checkButton!.click();
 await wait(()=>!!widget.textContent?.includes('Practice check'),'Local word feedback shown');
 check(widget.textContent?.includes('/5 correct words'),'Never a Listening or CEFR grade');
 modes[1].click();
 const focused=buildTurnDictationSheet(source,'LIS-A1-03','focus');
 await wait(()=>widget.querySelectorAll<HTMLInputElement>('input.sle-turn-gap').length===focused.gaps.length,
  'Extra mode has 9 (not 20 or 30 percent) blanks');
 check(!widget.textContent?.includes('Practice check'),'Mode switch clears old check');
 check(widget.textContent?.includes('Answers stay in memory'),'No auto-persisted learner answers');
 // Exact reviewed source as a test-only post-submit fixture; the application bundle
 // does not import it through this component. MP3 server deliberately returns 404.
 const extensionSource=manifest['LIS-A1-05'].source;
 reactRoot.render(<ListeningDictationPractice key="r1" attemptId="synthetic-scored-r1"
  lessonId="LIS-A1-05" transcript={extensionSource}
  audioUrl="/foundation-audio/LIS-A1-05-v1.mp3" durationSeconds={35.275}/>);
 await wait(()=>!!root.textContent?.includes('LIS-A1-05'),'R1 mount');
 const extended=root.querySelector('[data-learning-interaction="ListeningDictation"]') as HTMLElement;
 await wait(()=>!!extended.textContent?.includes('Full recording only'),'Missing audio fallback');
 check(extended.querySelectorAll('button.sle-turn-speaker-btn').length===9&&[...extended.querySelectorAll<HTMLButtonElement>('.sle-turn-line-controls button')].every(b=>b.disabled),'All turn controls disabled if recording unavailable');
 check(extended.querySelectorAll('input.sle-turn-gap').length===5,'R1 Light reviewed gaps');
 check(extended.querySelector('audio')?.getAttribute('src')==='/foundation-audio/LIS-A1-05-v1.mp3','Exact original recording');
 const extendedModes=[...extended.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button[aria-pressed]')];
 extendedModes[1].click();
 await wait(()=>extended.querySelectorAll('input.sle-turn-gap').length===9,'R1 Extra reviewed gaps');
 const extendedCheck=[...extended.querySelectorAll<HTMLButtonElement>('button')].find(x=>x.textContent?.includes('Check exact words'));
 extendedCheck!.click();
 await wait(()=>!!extended.textContent?.includes('/9 correct words'),'Full-track fallback does not block practice check');
 // R2: one short monologue, inline dialogue and one long multi-speaker recording.
 for(const id of ['LIS-A1-01','LIS-B1-02','LIS-C2-03'] as const){
  const m=manifest[id],source=m.source;
  reactRoot.render(<ListeningDictationPractice key={id} attemptId={'synthetic-'+id} lessonId={id}
   transcript={source} audioUrl={m.url} durationSeconds={m.duration}/>);
  await wait(()=>!!root.textContent?.includes(id),'R2 mount '+id);
  const w=root.querySelector('[data-learning-interaction="ListeningDictation"]') as HTMLElement;
  const expectedLight=buildWholeTrackDictationSheet(source,id,'light');
  check(w.querySelectorAll('input.sle-turn-gap').length===expectedLight.gaps.length,'R2 Light count '+id);
  check(w.querySelectorAll('.sle-turn-line-controls').length===0,'No unverified clip controls');
  check(w.querySelector('audio')?.controls&&w.querySelector('audio')?.getAttribute('src')===m.url,'Native whole-track controls');
  await wait(()=>!!w.textContent?.includes('cannot be loaded'),'404 media feedback');
  check([...w.querySelectorAll<HTMLButtonElement>('.sle-whole-tools button')].every(b=>b.disabled),'Seek disabled without media');
  const modes=w.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button');
  modes[1].click();
  const expectedExtra=buildWholeTrackDictationSheet(source,id,'focus');
  await wait(()=>w.querySelectorAll('input.sle-turn-gap').length===expectedExtra.gaps.length,'R2 Extra count');
  const checkButton=[...w.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.includes('Check exact words'));
  checkButton!.click();
  await wait(()=>!!w.textContent?.includes('/'+expectedExtra.gaps.length+' correct words'),'R2 literal feedback');
  check(w.textContent?.includes('This is not a Listening score or CEFR evaluation.'),'Evidence boundary');
 }
 const wrong=manifest['LIS-A1-01'];
 reactRoot.render(<ListeningDictationPractice key="drift" attemptId="synthetic-drift" lessonId="LIS-A1-01"
  transcript={wrong.source+' changed'} audioUrl={wrong.url} durationSeconds={wrong.duration}/>);
 await wait(()=>!!root.textContent?.includes('practice is unavailable'),'R2 drift fails closed');
 check(!root.querySelector('input.sle-turn-gap')&&!root.querySelector('audio'),'No stale R2 data');
 status.textContent='PASS_DICTATION_BROWSER';
})().catch(e=>status.textContent='FAIL_DICTATION_BROWSER '+String(e)+' '+(e as Error).stack?.slice(0,700));
