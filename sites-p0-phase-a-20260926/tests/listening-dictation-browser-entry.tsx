import React from 'react';
import {createRoot} from 'react-dom/client';
import {ListeningDictationPractice} from '../app/listening-dictation';
import {buildTurnDictationSheet} from '../domain/listening-dictation';
import manifest from '../content/foundation-audio.json';
import replay from '../content/listening-dictation-verified-replay.json';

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
 // Real, exact approved MP3 served only by the isolated local fixture. No learner data.
 const readyRecord=manifest['LIS-A2-02'],readyMeta=replay['LIS-A2-02'];
 reactRoot.render(<ListeningDictationPractice key="verified-replay" attemptId="synthetic-scored-verified"
  lessonId="LIS-A2-02" transcript={readyRecord.source} audioUrl={readyRecord.url} durationSeconds={readyRecord.duration}/>);
 await wait(()=>!!root.textContent?.includes('Speaker turns ready'),'Exact MP3 and native duration enable replay');
 const readyWidget=root.querySelector('[data-learning-interaction="ListeningDictation"]') as HTMLElement;
 const player=readyWidget.querySelector('audio')!;
 const play=[...readyWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-speaker-btn')];
 const repeats=[...readyWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-repeat-btn')];
 check(player.controls,'Full recording remains accessible');
 check(play.length===readyMeta.rangesMs.length&&play.every(b=>!b.disabled),'One enabled button per verified turn');
 const [startMs,endMs]=readyMeta.rangesMs[1];
 const start=startMs/1000,end=endMs/1000;
 play[1].click();
 await wait(()=>!player.paused&&!player.seeking&&player.currentTime>start+.05&&player.currentTime<end,'Native playback advances within selected turn');
 check(player.currentTime<start+2,'Selected turn starts at its own range, not the whole recording');
 player.currentTime=end-.18;
 await wait(()=>player.paused&&!readyWidget.querySelector('.sle-turn-line.playing'),'Turn stops at its verified end');
 check(player.currentTime<=end+.15,'Turn must not continue into next speaker');
 repeats[1].click();
 await wait(()=>!player.paused&&!player.seeking&&player.currentTime>start+.05&&player.currentTime<end,'Native repeat begins at selected turn');
 player.currentTime=end-.18;
 await wait(()=>!player.paused&&!player.seeking&&player.currentTime>=start&&player.currentTime<start+1.5,'Repeat loops back to same turn');
 check(repeats[1].getAttribute('aria-pressed')==='true','Repeat status visible');
 repeats[1].click();
 await wait(()=>player.paused&&repeats[1].getAttribute('aria-pressed')==='false','Repeat stops on second press');
 const readyModes=[...readyWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-modes button')];
 play[1].click();
 await wait(()=>!player.paused,'Replay starts again');
 readyModes[1].click();
 await wait(()=>player.paused&&readyModes[1].getAttribute('aria-pressed')==='true','Mode change cancels current playback');

 // Different bytes at an otherwise valid recording URL must never enable turn replay.
 const bad=manifest['LIS-B1-03'];
 reactRoot.render(<ListeningDictationPractice key="bad-sha" attemptId="synthetic-scored-wrong-sha"
  lessonId="LIS-B1-03" transcript={bad.source} audioUrl={bad.url} durationSeconds={bad.duration}/>);
 await wait(()=>!!root.textContent?.includes('Turn replay unavailable'),'Altered MP3 rejected by SHA');
 const badWidget=root.querySelector('[data-learning-interaction="ListeningDictation"]') as HTMLElement;
 const badButtons=[...badWidget.querySelectorAll<HTMLButtonElement>('.sle-turn-line-controls button')];
 check(badButtons.length===2*replay['LIS-B1-03'].rangesMs.length&&badButtons.every(b=>b.disabled),'Wrong SHA disables all segment controls');
 check(badWidget.querySelector('audio')?.controls,'Native full-track fallback retained');

 // A monologue with no exact segment metadata still offers the original full-track practice.
 const mono=manifest['LIS-A1-01'];
 reactRoot.render(<ListeningDictationPractice key="mono" attemptId="synthetic-scored-mono"
  lessonId="LIS-A1-01" transcript={mono.source} audioUrl={mono.url} durationSeconds={mono.duration}/>);
 await wait(()=>!!root.textContent?.includes('LIS-A1-01')&&!!root.querySelector('audio')?.seekable.length,'Unaligned monologue native full-track ready');
 const monoWidget=root.querySelector('[data-learning-interaction="ListeningDictation"]') as HTMLElement;
 check(monoWidget.querySelectorAll('.sle-turn-line-controls button').length===0,'No fabricated sentence controls');
 check(monoWidget.querySelector('audio')?.controls&&monoWidget.textContent?.includes('Full recording only'),'Whole-track fallback remains usable');
 reactRoot.unmount();
 status.textContent='PASS_DICTATION_BROWSER';
})().catch(e=>status.textContent='FAIL_DICTATION_BROWSER '+String(e)+' '+(e as Error).stack?.slice(0,700));
