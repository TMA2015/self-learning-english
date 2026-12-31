'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {buildTurnDictationSheet,checkDictationAnswers,splitSpeakerTurns,dictationDialogueExtension,
 dictationWholeTrackExtension,buildWholeTrackDictationSheet,wholeTrackSeekTarget,verifiedWholeTrackReplay,
 type TurnPracticeMode} from '../domain/listening-dictation';
import {ORIGINAL_TURN_ASSETS,prepareOriginalTurnReplay,prepareVerifiedWholeTrackReplay,type TurnRange}
 from '../domain/listening-turn-replay';
import './listening-dictation.css';

/**
 * Only mounted by Foundation when attempt.status === 'scored' AND the gated
 * transcript endpoint has returned the authorized post-submit transcript.
 * Optional, memory-only practice: never writes a scored Listening attempt.
 */
export function ListeningDictationPractice({
 attemptId,lessonId,transcript,audioUrl,durationSeconds
}:{
 attemptId:string;lessonId:string;transcript:string;audioUrl:string;
 durationSeconds?:number
}){
 const [mode,setMode]=useState<TurnPracticeMode>('light');
 const [answers,setAnswers]=useState<Record<string,string>>({});
 const [checked,setChecked]=useState(false);
 const [ranges,setRanges]=useState<TurnRange[]>([]);
 const [mediaState,setMediaState]=useState<'preparing'|'ready'|'unavailable'>('preparing');
 const [mediaMessage,setMediaMessage]=useState('');
 const [activeLine,setActiveLine]=useState<string|null>(null);
 const root=useRef<HTMLElement|null>(null);
 const audio=useRef<HTMLAudioElement|null>(null);
 const session=useRef<{range:TurnRange;line:string;repeat:boolean}|null>(null);
 const generation=useRef(0);
 const [repeatLine,setRepeatLine]=useState<string|null>(null);
 const [wholePlaying,setWholePlaying]=useState(false);
 const turns=useMemo(()=>splitSpeakerTurns(transcript),[transcript]);
 const [seekReady,setSeekReady]=useState(false);
 const wholeTrack=dictationWholeTrackExtension(lessonId);
 const verifiedReplay=wholeTrack?verifiedWholeTrackReplay(lessonId,transcript,audioUrl):undefined;
 const segmentReplay=verifiedReplay?.mode==='segment';
 const replayUnit=segmentReplay?'segment':'speaker turn';
 const [verifiedDurationReady,setVerifiedDurationReady]=useState(false);
 const expected=ORIGINAL_TURN_ASSETS[lessonId];
 const extension=dictationDialogueExtension(lessonId);
 const sourceReady=Boolean(wholeTrack?audioUrl===wholeTrack.url&&Number.isFinite(durationSeconds)&&Math.abs((durationSeconds??0)-wholeTrack.duration)<.15:extension?audioUrl===extension.url&&turns.length===extension.count:expected&&turns.length===expected.turnCount);
 const sheet=useMemo(()=>{
  if(!sourceReady)return null;
  try{return wholeTrack?buildWholeTrackDictationSheet(transcript,lessonId,mode):buildTurnDictationSheet(transcript,lessonId,mode)}
  catch{return null}
 },[sourceReady,transcript,lessonId,mode,wholeTrack]);
 const checkedResults=useMemo(()=>sheet&&checked?checkDictationAnswers(sheet,answers):[],[sheet,checked,answers]);
 const resultById=new Map(checkedResults.map(x=>[x.id,x]));
 const gapById=new Map(sheet?.gaps.map(x=>[x.id,x])??[]);
 const score=checkedResults.filter(r=>r.correct).length;
 const playbackReady=mediaState==='ready'&&ranges.length>0&&ranges.length===(sheet?.lines.length??0)&&
  (!wholeTrack||Boolean(verifiedReplay&&seekReady&&verifiedDurationReady));
 const [retrySeq,setRetrySeq]=useState(0);
 useEffect(()=>{
  setAnswers({});setChecked(false);
  stopTurn();
 },[attemptId,lessonId,mode,transcript]);
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  stopTurn();
  setRanges([]);setMediaState('preparing');setMediaMessage('');
  if(wholeTrack&&!verifiedReplay){
   setMediaState('unavailable');updateSeekReady();
   const player=audio.current;
   if(player?.error)setMediaMessage('The recording cannot be loaded; please retry.');
   return ()=>{controller.abort();player?.pause()};
  }
  if(!sourceReady||!audioUrl){
   setMediaState('unavailable');setMediaMessage('Original recording or speaker-turn transcript is unavailable.');
   return ()=>controller.abort();
  }
  void (verifiedReplay?prepareVerifiedWholeTrackReplay(audioUrl,verifiedReplay,controller.signal):
   prepareOriginalTurnReplay(lessonId,audioUrl,turns,controller.signal))
   .then(found=>{
    if(!active)return;
    setRanges(found);setMediaState('ready');
    if(verifiedReplay)updateSeekReady();
    setMediaMessage('');
   })
   .catch(()=>{
    if(!active)return;
    setRanges([]);setMediaState('unavailable');
    setMediaMessage('Turn replay unavailable. Use the full recording or try again.');
   });
  const player=audio.current;
  return ()=>{active=false;controller.abort();generation.current++;session.current=null;player?.pause()};
 },[sourceReady,lessonId,audioUrl,transcript,retrySeq,extension,wholeTrack,verifiedReplay]);
 useEffect(()=>{
  const hide=()=>{if(document.hidden)stopTurn()};
  document.addEventListener('visibilitychange',hide);
  return ()=>document.removeEventListener('visibilitychange',hide);
 },[]);
 useEffect(()=>{
  if(!verifiedReplay||!activeLine)return;
  const timer=window.setInterval(()=>checkTime(),30);
  return ()=>window.clearInterval(timer);
 },[activeLine,verifiedReplay]);
 function stopTurn(){
  generation.current++;session.current=null;setActiveLine(null);setRepeatLine(null);
  setWholePlaying(false);audio.current?.pause();
 }
 async function playWhole(){
  const player=audio.current;if(!player)return;
  if(wholePlaying){stopTurn();return}
  const token=++generation.current;session.current=null;
  setActiveLine(null);setRepeatLine(null);setWholePlaying(true);setMediaMessage('');
  try{player.currentTime=0;await player.play()}
  catch{if(token===generation.current){stopTurn();setMediaMessage('Could not play the recording. Try again.')}}
 }
 async function playTurn(index:number,repeat=false){
  const player=audio.current,range=ranges[index],line='L'+(index+1);
  if(!playbackReady||!range||!player||
   (verifiedReplay&&(!Number.isFinite(player.duration)||Math.abs(player.duration-verifiedReplay.duration)>.15)))return;
  if(session.current?.line===line&&session.current.repeat===repeat){stopTurn();return}
  const token=++generation.current;
  session.current={range,line,repeat};setActiveLine(line);
  setRepeatLine(repeat?line:null);setWholePlaying(false);setMediaMessage('');
  try{
   player.currentTime=range.startMs/1000;
   await player.play();
  }catch{
   if(token===generation.current){stopTurn();setMediaMessage('Turn audio could not start. Try the full recording.')}
  }
 }
 function checkTime(ended=false){
  const player=audio.current,current=session.current;
  if(!player)return;
  if(!current){if(ended)setWholePlaying(false);return}
  if(verifiedReplay&&player.seeking)return;
  if(verifiedReplay&&!ended&&player.currentTime*1000<current.range.startMs-150){stopTurn();return}
  if(!ended&&player.currentTime*1000<current.range.endMs-45)return;
  if(!current.repeat){stopTurn();return}
  const token=generation.current;
  try{
   player.currentTime=current.range.startMs/1000;
   if(player.paused||ended)void player.play().catch(()=>{
    if(token===generation.current){stopTurn();setMediaMessage('Repeat could not continue. Try again.')}
   });
  }catch{stopTurn();setMediaMessage('Repeat could not continue. Try again.')}
 }
 function updateSeekReady(){
  const player=audio.current;
  setSeekReady(Boolean(player&&Number.isFinite(player.duration)&&player.duration>0&&player.seekable.length));
  setVerifiedDurationReady(Boolean(player&&verifiedReplay&&Math.abs(player.duration-verifiedReplay.duration)<=.15));
 }
 function seekWhole(delta:number){
  const player=audio.current;
  if(!wholeTrack||!player||!seekReady)return;
  const target=wholeTrackSeekTarget(player.currentTime,player.duration,delta);
  if(target===null)return;
  try{if(session.current)stopTurn();player.currentTime=target;setMediaMessage('')}
  catch{setMediaMessage('Could not seek in this recording. Use the audio controls.')}
 }
 function nextInput(current:HTMLInputElement){
  const inputs=Array.from(root.current?.querySelectorAll<HTMLInputElement>('input.sle-turn-gap')??[]);
  const index=inputs.indexOf(current);
  if(index>=0)inputs[(index+1)%inputs.length]?.focus();
 }
 if(!sheet||!audioUrl)return wholeTrack?<p role="status">Fill-the-gaps practice is unavailable for this recording or transcript. Your submitted work is unchanged.</p>:null;
 const lightCount=wholeTrack?wholeTrack.gaps.filter(g=>g[2]).length:buildTurnDictationSheet(transcript,lessonId,'light').gaps.length;
 const extraCount=wholeTrack?wholeTrack.gaps.length:turns.length;
 return <section ref={root} className={"sle-turn-practice"+(wholeTrack?" sle-whole-track":"")} data-learning-interaction="ListeningDictation"
  aria-label="Post-submission listening dictation practice">
  <header className="sle-turn-header">
   <div className="sle-turn-heading">
    <strong>✎ Listening practice · Fill the gaps</strong>
    <span>{lessonId} · {wholeTrack?(verifiedReplay?sheet.lines.length+(segmentReplay?' segments':' speaker turns'):'Full recording'):turns.length+' speaker turns'}</span>
   </div>
   <div className="sle-turn-modes" role="group" aria-label="Practice difficulty">
    <button type="button" aria-pressed={mode==='light'} onClick={()=>setMode('light')}
     className={mode==='light'?'selected':''}>Light · {lightCount} words</button>
    <button type="button" aria-pressed={mode==='focus'} onClick={()=>setMode('focus')}
     className={mode==='focus'?'selected':''}>Extra practice · {extraCount} words</button>
   </div>
  </header>
  {wholeTrack?<div className="sle-turn-tools sle-whole-tools">
   <span role="status" className="sle-turn-media-status">{verifiedReplay&&playbackReady?(segmentReplay?'✓ Segments ready':'✓ Speaker turns ready'):verifiedReplay&&mediaState==='preparing'?'Checking audio…':'Full recording only'}</span>
   {verifiedReplay&&mediaState==='unavailable'&&<button type="button" className="sle-turn-retry" onClick={()=>setRetrySeq(v=>v+1)}>Try again</button>}
   <button type="button" className="sle-turn-whole" disabled={!seekReady} onClick={()=>seekWhole(-5)} aria-label="Back 5 seconds">Back 5 s</button>
   <button type="button" className="sle-turn-whole" disabled={!seekReady} onClick={()=>seekWhole(5)} aria-label="Forward 5 seconds">Forward 5 s</button>
  </div>:<div className="sle-turn-tools">
   <button type="button" className="sle-turn-whole" onClick={()=>void playWhole()}>
    {wholePlaying?'■ Stop':'▶ Full recording'}
   </button>
   <span role="status" className="sle-turn-media-status">
    {mediaState==='preparing'?'Checking audio…':
     mediaState==='ready'?'✓ '+turns.length+' turns ready':'Full recording only'}
   </span>
   {mediaState==='unavailable'&&<button type="button" className="sle-turn-retry"
    onClick={()=>setRetrySeq(v=>v+1)}>Try again</button>}
  </div>}
  {mediaMessage&&<p className="sle-turn-helper" role="status">{mediaMessage}{wholeTrack&&<button type="button" className="sle-turn-retry" onClick={()=>{setMediaMessage('');audio.current?.load()}}>Retry audio</button>}</p>}
  <p className="sle-turn-instruction">
   <strong>Type the exact word spoken in the recording.</strong> {wholeTrack&&!verifiedReplay?'Listen and use the player to revisit words.':segmentReplay?'Listen to the full recording or a segment.':'Listen to the full recording or a turn.'} <strong>Literal Word Match</strong>.
  </p>
  <audio ref={audio} preload="metadata" src={audioUrl} controls={Boolean(wholeTrack)}
   aria-label={wholeTrack?'Original full recording':undefined} className={wholeTrack?'sle-whole-audio':undefined}
   onLoadedMetadata={wholeTrack?updateSeekReady:undefined} onDurationChange={wholeTrack?updateSeekReady:undefined} onProgress={wholeTrack?updateSeekReady:undefined} onCanPlay={wholeTrack?updateSeekReady:undefined}
   onEmptied={wholeTrack?()=>{setSeekReady(false);setVerifiedDurationReady(false)}:undefined} onTimeUpdate={()=>checkTime()}
   onEnded={()=>checkTime(true)}
   onPause={()=>{const player=audio.current;if(player?.paused&&!player.ended&&(session.current||wholePlaying))stopTurn()}}
   onError={()=>{stopTurn();setSeekReady(false);setVerifiedDurationReady(false);setMediaMessage('The recording cannot be loaded; please retry.')}}/>
  <div className="sle-turn-lines" role="list" aria-label={wholeTrack?"Transcript practice":"Original speaker turns"}>
   {sheet.lines.map((line,i)=>{
    const speakerMatch=line.displayText.match(/^\s*[\p{L}][\p{L} .'-]{0,22}:\s*/u);
    const speaker=wholeTrack?'':speakerMatch?.[0]||'';
    return <div className={'sle-turn-line'+(activeLine===line.id?' playing':'')} key={line.id} role="listitem">
     <span className="sle-turn-number">{String(i+1).padStart(2,'0')}</span>
     <div className="sle-turn-text">
      <strong className="sle-turn-speaker">{speaker}</strong>
      {line.parts.map((part,j)=>{
       if(part.kind==='text'){
        const text=(j===0&&speaker)?part.text.slice(speaker.length):part.text;
        return <span key={'t-'+j}>{text}</span>;
       }
       const gap=gapById.get(part.id);
       const feedback=resultById.get(part.id);
       return <span key={part.id} className="sle-turn-input-wrap">
        <input className={'sle-turn-gap'+(feedback?(feedback.correct?' correct':' wrong'):'')}
         type="text" autoComplete="off" autoCorrect="off" spellCheck={false}
         aria-label={wholeTrack?'Missing word '+part.id:'Missing word in speaker turn '+(i+1)}
         style={{width:Math.max(60,Math.min(110,(gap?.answer.length||6)*9+12))+'px'}}
         value={answers[part.id]??''}
         onChange={event=>{setAnswers(old=>({...old,[part.id]:event.target.value}));setChecked(false)}}
         onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();nextInput(event.currentTarget)}}}
        />
        {feedback&&!feedback.correct&&<small className="sle-turn-correct-word">{feedback.expected}</small>}
       </span>;
      })}
     </div>
     {(!wholeTrack||verifiedReplay)&&<div className="sle-turn-line-controls">
      <button className="sle-turn-speaker-btn" type="button" title={'Play '+replayUnit+' '+(i+1)}
       aria-label={'Play '+replayUnit+' '+(i+1)} disabled={!playbackReady}
       onClick={()=>void playTurn(i)}>{activeLine===line.id&&repeatLine!==line.id?'■':'▶'}</button>
      <button className="sle-turn-repeat-btn" type="button" title={'Repeat '+replayUnit+' '+(i+1)}
       aria-label={'Repeat '+replayUnit+' '+(i+1)} aria-pressed={repeatLine===line.id} disabled={!playbackReady}
       onClick={()=>void playTurn(i,true)}>↻</button>
     </div>}
    </div>;
   })}
  </div>
  <footer className="sle-turn-footer">
   <div className="sle-turn-actions">
    <button type="button" className="sle-turn-check" onClick={()=>setChecked(true)}>
     ✓ Check exact words
    </button>
    <button type="button" className="sle-turn-clear" onClick={()=>{
     stopTurn();setAnswers({});setChecked(false);
    }}>↻ Try again</button>
   </div>
   <p className="sle-turn-count" role="status">
    {sheet.gaps.length} blanks · {sheet.gaps.filter(g=>(answers[g.id]??'').trim()).length} filled
    · Case-insensitive · Enter: next blank
   </p>
   {checked&&<p className="sle-turn-result" role="status">
    <strong>Literal Word Match:</strong> Practice check {score}/{sheet.gaps.length} correct words.
    This is not a Listening score or CEFR evaluation.
   </p>}
   <p className="sle-turn-disclaimer">
    Optional after-submission practice only. Answers stay in memory and never change scored work.
   </p>
  </footer>
 </section>;
}

