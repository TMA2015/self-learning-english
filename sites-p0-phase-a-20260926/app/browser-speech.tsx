'use client';
import {useEffect,useState} from 'react';
import {createBrowserVoiceSession,type BrowserVoiceState} from '../domain/browser-voice-session';
// Supplementary, user-initiated browser voice. Never call with private learner text.
export function useBrowserSpeech(localOnly=false){
 const [state,setState]=useState<BrowserVoiceState>({status:'idle',message:''});
 const [session]=useState(()=>createBrowserVoiceSession(setState,localOnly));
 useEffect(()=>()=>session.dispose(),[session]);
 return {...state,speak:session.speak,stop:session.stop};
}
export function BrowserSpeechButton({label,onSpeak}:{label:string;onSpeak:()=>void}){
 return <button type="button" className="sle-voc-speaker" aria-label={label} onClick={onSpeak}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9H3Z"/><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg></button>
}
