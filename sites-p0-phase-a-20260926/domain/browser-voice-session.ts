export type BrowserVoiceState={status:'idle'|'playing'|'finished'|'unavailable';message:string};
const idle:BrowserVoiceState={status:'idle',message:''};
const interrupted='Speech playback is unavailable or interrupted.';
type Run={synth:SpeechSynthesis;interrupt:()=>void};
let active:Run|null=null;

/** User-initiated synthesis of fixed lesson text only. A finished event supports
 * formative UI flow; it is not verification of acoustic output or learning evidence. */
export function createBrowserVoiceSession(report:(state:BrowserVoiceState)=>void,localOnly=false,choose?: (voices:SpeechSynthesisVoice[])=>{voice?:SpeechSynthesisVoice;lang:string}){
 let own:Run|null=null;
 function cancelOwn(){
  const run=own;own=null;
  if(run&&active===run){active=null;try{run.synth.cancel()}catch{/* no active run remains */}}
 }
 function stop(){cancelOwn();report(idle)}
 function speak(text:string,requireExplicitLocal=false){
  cancelOwn();
  if(typeof window==='undefined'||!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){
   report({status:'unavailable',message:'Speech playback is unavailable in this browser. You can still read the example.'});return;
  }
  const synth=window.speechSynthesis;
  try{
   const voices=synth.getVoices();const selection=choose?.(localOnly?voices.filter(v=>v.localService):voices);const localVoice=choose?selection?.voice:voices.find(v=>v.localService&&v.lang.toLowerCase()==='en-gb')??(localOnly?voices.find(v=>v.localService&&/^en(?:-|$)/i.test(v.lang)):undefined);
   // A dynamic reply must not fall through to an unknown/online browser
   // default without the learner's separate speech-service consent.
   if(requireExplicitLocal&&!localVoice?.localService){report({status:'unavailable',message:'The selected voice may use a browser speech service. Enable browser voice for AI replies in Voice, or choose an Enhanced local voice.'});return;}
   if(localOnly&&!localVoice){report({status:'unavailable',message:'No local English voice is available. Read the reply instead.'});return;}
   if(active){const previous=active;active=null;previous.interrupt()}
   synth.cancel();
   const utterance=new SpeechSynthesisUtterance(text);utterance.lang=selection?.lang??'en-GB';utterance.rate=0.92;
   if(localVoice)utterance.voice=localVoice;
   const run:Run={synth,interrupt:()=>{if(own===run){own=null;report({status:'unavailable',message:interrupted})}}};
   own=run;active=run;
   const finish=(state:BrowserVoiceState)=>{if(own!==run||active!==run)return;own=null;active=null;report(state)};
   utterance.onend=()=>finish({status:'finished',message:''});
   utterance.onerror=()=>finish({status:'unavailable',message:interrupted});
   report({status:'playing',message:''});synth.speak(utterance);
  }catch{cancelOwn();report({status:'unavailable',message:'Speech playback is unavailable.'})}
 }
 return {speak,stop,dispose:cancelOwn};
}
