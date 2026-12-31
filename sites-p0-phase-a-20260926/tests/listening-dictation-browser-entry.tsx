import React from 'react';
import {createRoot} from 'react-dom/client';
import {ListeningDictationPractice} from '../app/listening-dictation';
import {buildTurnDictationSheet} from '../domain/listening-dictation';
import manifest from '../content/foundation-audio.json';
import r3Media from '../content/foundation-audio-1.41.0.json';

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
 // R3/R4 post-submit fixture, exact reviewed source; intentionally no playable audio.
 const r3=r3Media['LIS-A1-08'];
 for(const [label,transcript,url,duration] of [
  ['source mismatch','x'+r3.source.slice(1),r3.url,r3.duration],
  ['wrong asset',r3.source,'/foundation-audio/wrong.mp3',r3.duration],
  ['wrong duration',r3.source,r3.url,r3.duration+2]
 ] as const){
  reactRoot.render(<ListeningDictationPractice key={label} attemptId={'synthetic-'+label} lessonId="LIS-A1-08" transcript={transcript} audioUrl={url} durationSeconds={duration}/>);
  await wait(()=>!!root.textContent?.includes('practice is unavailable'),'R3 fail closed '+label);
  check(!root.querySelector('audio,input.sle-turn-gap'),'No player/answer inputs for '+label);
 }
 reactRoot.render(<ListeningDictationPractice key="r3" attemptId="synthetic-scored-r3" lessonId="LIS-A1-08" transcript={r3.source} audioUrl={r3.url} durationSeconds={r3.duration}/>);
 await wait(()=>!!root.querySelector('.sle-whole-track'),'R3 full-track mount');
 const r3Widget=root.querySelector('.sle-whole-track') as HTMLElement;
 check(r3Widget.querySelector('audio')?.getAttribute('src')===r3.url,'R3 exact source audio');
 check(r3Widget.querySelectorAll('input.sle-turn-gap').length===4,'R3 4 Light gaps');
 const r4Controls=[...r3Widget.querySelectorAll<HTMLButtonElement>('.sle-turn-line-controls button')];
 check(r4Controls.length===16&&r4Controls.every(b=>b.disabled),'R4 eight exact turns; missing asset prevents all playback');
 check(r3Widget.querySelector<HTMLAudioElement>('audio')?.controls,'Whole-track fallback retained');
 const r3Modes=[...r3Widget.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button')];
 r3Modes[1].click();await wait(()=>r3Widget.querySelectorAll('input.sle-turn-gap').length===7,'R3 7 Extra gaps');
 const sat=r3Widget.querySelector<HTMLInputElement>('input[aria-label="Missing word G02"]')!;
 setter.call(sat,'saturday');sat.dispatchEvent(new Event('input',{bubbles:true}));
 const wrong=r3Widget.querySelector<HTMLInputElement>('input[aria-label="Missing word G01"]')!;
 setter.call(wrong,'incorrect');wrong.dispatchEvent(new Event('input',{bubbles:true}));
 [...r3Widget.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.includes('Check exact words'))!.click();
 await wait(()=>sat.classList.contains('correct')&&wrong.classList.contains('wrong'),'R3 literal feedback case normalization');
 check(wrong.parentElement?.querySelector('.sle-turn-correct-word')?.textContent==='afternoon','Exact reviewed feedback');
 r3Widget.querySelector<HTMLButtonElement>('.sle-turn-clear')!.click();
 await wait(()=>!r3Widget.querySelector('.sle-turn-result')&&[...r3Widget.querySelectorAll<HTMLInputElement>('input.sle-turn-gap')].every(i=>!i.value),'R3 reset');
 status.textContent='PASS_DICTATION_BROWSER';
})().catch(e=>status.textContent='FAIL_DICTATION_BROWSER '+String(e)+' '+(e as Error).stack?.slice(0,700));
