'use client';
import {useEffect,useRef,useState} from 'react';
import clips from '../content/batch01-replay.json';
import stage3 from '../content/curriculum2-stage3-runtime.json';
import {isStage3Projection} from '../domain/curriculum1-knowledge-projection';

// Mounted only in the scored Listening view. Never share the graded audio element.
export function BatchReplay({lessonId,url,version='1.41.0'}:{lessonId:string;url:string;version?:string}){
 const clip=isStage3Projection(version)?((stage3.replay as Record<string,{url:string;dialogue:boolean;ranges:number[][]}>)[lessonId]??clips[lessonId as keyof typeof clips]):version==='1.41.0'?clips[lessonId as keyof typeof clips]:undefined;
 const player=useRef<HTMLAudioElement>(null);
 const [active,setActive]=useState(-1);
 const [failed,setFailed]=useState(false);
 const generation=useRef(0);
 const timer=useRef<number|undefined>(undefined);
 function stop(){
  generation.current++;window.clearInterval(timer.current);
  player.current?.pause();setActive(-1);
 }
 useEffect(()=>{
  const el=player.current;
  const hide=()=>{if(document.hidden)stop()};
  document.addEventListener('visibilitychange',hide);
  return ()=>{generation.current++;window.clearInterval(timer.current);el?.pause();document.removeEventListener('visibilitychange',hide)};
 },[]);
 if(!clip||clip.url!==url)return null;
 const ranges=clip.ranges;
 async function play(i:number){
  const el=player.current;if(!el)return;
  stop();if(i===active)return;
  const token=generation.current;
  const [start,end]=ranges[i-1]??[0,Infinity];
  try{
   el.currentTime=start;setActive(i);setFailed(false);
   await el.play();
   if(token!==generation.current)return;
   timer.current=window.setInterval(()=>{
    if(token!==generation.current||el.seeking)return;
    if(el.currentTime<start-.15){stop();setFailed(true)}
    else if(el.currentTime>=end)stop();
   },25);
  }catch{if(token===generation.current){stop();setFailed(true)}}
 }
 const label=clip.dialogue?'Turn':'Sentence';
 return <section aria-label="Replay for review">
  <p>Replay for review. This practice does not change your score.</p>
  <audio ref={player} preload="metadata" src={url} onEnded={stop} onError={()=>{stop();setFailed(true)}}/>
  <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
   {['Full recording',...ranges.map((_,i)=>label+' '+(i+1))].map((name,i)=>
    <button type="button" className="secondary-button" key={name} aria-pressed={active===i} onClick={()=>void play(i)}>{active===i?'Stop: ':''}{name}</button>)}
  </div>
  {failed&&<p role="status">Could not play this selection. Try the full recording.</p>}
 </section>
}
