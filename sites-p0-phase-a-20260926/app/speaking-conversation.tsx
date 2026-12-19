'use client';
import {useEffect,useState} from 'react';
import {conversationsFor} from '../domain/speaking-conversation-pilot';
import {browserSpeakingCapture,type Capture} from '../domain/speaking-recognition-pilot';
import {browserTutorConfigured,requestSpeakingConversation} from '../infrastructure/browser/firebase-ai-browser';
import {SpeakingConversationPilot} from './speaking-conversation-pilot';

export function SpeakingConversation({lessonId,version}:{lessonId:string;version:string}){
 const scenarios=conversationsFor(lessonId,version);
 const [open,setOpen]=useState(false),[available,setAvailable]=useState(false),[capture,setCapture]=useState<Capture|null>(null);
 useEffect(()=>{setAvailable(browserTutorConfigured());setCapture(()=>browserSpeakingCapture())},[]);
 if(!scenarios.length)return null;
 return <details className="sle-conversation-launch" aria-label="AI Conversation" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>AI Conversation · {scenarios.length} situations</summary>
  {open&&<SpeakingConversationPilot scenarios={scenarios} provider={requestSpeakingConversation} available={available} capture={capture}/>}
 </details>;
}
