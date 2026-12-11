'use client';
import {useEffect,useRef,useState} from 'react';
// Supplementary, user-initiated browser voice. Never call with private learner text.
// speechSynthesis is global: only the owner of the current utterance cancels it on unmount.
let activeOwner:symbol|null=null;
export function useBrowserSpeech(){
 const [message,setMessage]=useState('');const generation=useRef(0),owner=useRef(Symbol('browser-voice'));
 useEffect(()=>()=>{generation.current++;if(activeOwner===owner.current&&typeof window!=='undefined'&&'speechSynthesis' in window){activeOwner=null;window.speechSynthesis.cancel()}},[]);
 function speak(text:string){
  if(typeof window==='undefined'||!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){setMessage('Speech playback is unavailable in this browser. You can still read the example.');return}
  const g=++generation.current;
  try{window.speechSynthesis.cancel();activeOwner=owner.current;const utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-GB';utterance.rate=0.92;const clear=()=>{if(g===generation.current&&activeOwner===owner.current)activeOwner=null};utterance.onend=clear;utterance.onerror=()=>{clear();if(g===generation.current)setMessage('Speech playback is unavailable or interrupted.')};window.speechSynthesis.speak(utterance);setMessage('')}catch{if(activeOwner===owner.current)activeOwner=null;setMessage('Speech playback is unavailable.')}
 }
 return {message,speak};
}
export function BrowserSpeechButton({label,onSpeak}:{label:string;onSpeak:()=>void}){
 return <button type="button" className="sle-voc-speaker" aria-label={label} onClick={onSpeak}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9H3Z"/><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg></button>
}
