'use client';
import {useEffect,useState} from 'react';
import {conversationScenarios} from '../domain/speaking-conversation-pilot';
import {browserContinuousSpeakingCapture,type Capture} from '../domain/speaking-recognition-pilot';
import {browserTutorConfigured,requestSpeakingConversation} from '../infrastructure/browser/firebase-ai-browser';
import {SpeakingConversationPilot} from './speaking-conversation-pilot';
import './speaking-practice-r31.css';

export function ConversationStudio({onBack}:{onBack:()=>void}){
 const [available,setAvailable]=useState(false),[capture,setCapture]=useState<Capture|null>(null);
 useEffect(()=>{setAvailable(browserTutorConfigured());setCapture(()=>browserContinuousSpeakingCapture())},[]);
 return <section className="sle-r31" aria-label="Conversation Studio"><div className="studio-shell"><div className="breadcrumb"><button type="button" onClick={onBack}>Speaking</button><span>/</span><span>Conversation Studio</span></div><h1 className="page-title">Conversation Studio</h1><p className="page-lead">Practise fictional conversations. Optional AI feedback on your confirmed text, not a speaking score.</p><SpeakingConversationPilot scenarios={conversationScenarios} provider={requestSpeakingConversation} available={available} capture={capture}/></div></section>
}
