export type RecognitionResult={isFinal:boolean;0:{transcript:string}};
type RecognitionEvent={resultIndex:number;results:ArrayLike<RecognitionResult>};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((e:RecognitionEvent)=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void};
type SpeechWindow=Window&{SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
export type Capture=(onFinal:(text:string)=>void,onFailure:()=>void,onEnd:()=>void)=>{stop:()=>void;abort:()=>void};
/** Optional user-initiated recognition. Browser recognition may send audio to its service.
 * Never instantiate this adapter for learner traffic until the route's privacy/device gate is satisfied. */
export function browserSpeakingCapture():Capture|null{
 if(typeof window==='undefined')return null;
 const w=window as SpeechWindow,Constructor=w.SpeechRecognition??w.webkitSpeechRecognition;
 if(!Constructor)return null;
 return (onFinal,onFailure,onEnd)=>{
  const rec=new Constructor();let active=true,finalized=false;
  rec.lang='en-GB';rec.continuous=false;rec.interimResults=false;
  rec.onresult=e=>{if(!active||finalized)return;const parts:string[]=[];for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)parts.push(r[0].transcript)}const text=parts.join(' ').trim();if(text){finalized=true;onFinal(text)}};
  rec.onerror=()=>{if(active){active=false;onFailure();onEnd()}};
  rec.onend=()=>{if(active){active=false;if(!finalized)onFailure();onEnd()}};
  try{rec.start()}catch{active=false;onFailure();onEnd()}
  return {stop:()=>{if(active)try{rec.stop()}catch{active=false;onFailure();onEnd()}},abort:()=>{active=false;rec.onresult=null;rec.onerror=null;rec.onend=null;try{rec.abort()}catch{/* disposed */}}};
 };
}
