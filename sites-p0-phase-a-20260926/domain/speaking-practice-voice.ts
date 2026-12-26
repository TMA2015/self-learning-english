export type VoicePreference={mode:'browser-default'|'natural'|'manual';lang:'en-GB'|'en-US'|'auto';voiceURI:string;voiceName:string};
export const defaultVoicePreference:VoicePreference={mode:'browser-default',lang:'en-GB',voiceURI:'',voiceName:''};
const key='sle.tts.pref.v1';
export function loadVoicePreference():VoicePreference{
 try{const r=JSON.parse(localStorage.getItem(key)??'null');if(r&&['browser-default','natural','manual'].includes(r.mode)&&['en-GB','en-US','auto'].includes(r.lang))return {...defaultVoicePreference,mode:r.mode,lang:r.lang,voiceURI:typeof r.voiceURI==='string'?r.voiceURI:'',voiceName:typeof r.voiceName==='string'?r.voiceName:''}}catch{}return {...defaultVoicePreference};
}
export function saveVoicePreference(p:VoicePreference){try{localStorage.setItem(key,JSON.stringify(p))}catch{}}
export const englishVoices=(voices:SpeechSynthesisVoice[])=>voices.filter(v=>/^en(?:-|_|$)/i.test(v.lang));
export const isAppleMobile=(ua:string,platform:string,touches:number)=>/iPhone|iPad|iPod/i.test(ua)||(platform==='MacIntel'&&touches>1);
export function selectVoice(voices:SpeechSynthesisVoice[],pref:VoicePreference,ios:boolean){
 const pool=englishVoices(voices),lang=pref.lang==='auto'?'en-GB':pref.lang;
 const exact=(v:SpeechSynthesisVoice)=>v.lang.toLowerCase()===lang.toLowerCase();
 const match=(re:RegExp,v:SpeechSynthesisVoice)=>re.test(v.name+' '+v.voiceURI);
 const best=(re:RegExp)=>pool.find(v=>match(re,v)&&exact(v))??pool.find(v=>match(re,v));
 let voice:SpeechSynthesisVoice|undefined;
 if(pref.mode==='manual')voice=pool.find(v=>v.voiceURI===pref.voiceURI)??pool.find(v=>v.name===pref.voiceName);
 if(pref.mode==='natural'||(pref.mode==='browser-default'&&ios))voice=pool.find(v=>exact(v)&&match(/premium/i,v))??pool.find(v=>exact(v)&&match(/enhanced/i,v))??best(/premium/i)??best(/enhanced/i)??(pref.mode==='natural'?best(/natural|neural|google/i):undefined);
 return {voice,lang:voice?.lang??lang};
}
type Result={isFinal:boolean;0:{transcript:string}};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;maxAlternatives:number;onresult:((e:{results:ArrayLike<Result>})=>void)|null;onerror:((e:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void};
export function recognitionConstructor(){if(typeof window==='undefined')return;const w=window as Window&{SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};return w.SpeechRecognition??w.webkitSpeechRecognition}
/** Continuous explicitly initiated dictation. Keep final words across browser sessions;
 * stop waits for the last final event. Abort invalidates late callbacks. */
export function createContinuousCapture(Ctor:new()=>Recognition,emit:(text:string)=>void,report:(active:boolean,message:string)=>void){
 let rec:Recognition|null=null,timer:ReturnType<typeof setTimeout>|null=null,watch:ReturnType<typeof setTimeout>|null=null;
 let committed='',final='',interim='',wanted=false,silent=0,lang='en-US';
 const combine=(...p:string[])=>p.map(x=>x.trim()).filter(Boolean).join(' ');
 const publish=()=>emit(combine(committed,final,interim).slice(0,300));
 const clear=()=>{if(timer)clearTimeout(timer);timer=null;if(watch)clearTimeout(watch);watch=null};
 const dispose=()=>{clear();wanted=false;const r=rec;rec=null;if(r){r.onresult=r.onerror=r.onend=null;try{r.abort()}catch{}}};
 function end(message:string){dispose();report(false,message)}
 function spawn(){
  if(!wanted)return;let r:Recognition;
  try{r=new Ctor();rec=r;r.lang=lang;r.continuous=true;r.interimResults=true;r.maxAlternatives=1;
   r.onresult=e=>{if(rec!==r)return;const f:string[]=[],i:string[]=[];for(let j=0;j<e.results.length;j++){const x=e.results[j];(x.isFinal?f:i).push(x[0]?.transcript??'')}final=combine(...f);interim=combine(...i);publish()};
   r.onerror=e=>{if(rec!==r)return;if(['no-speech','aborted'].includes(e.error))return;committed=combine(committed,final,interim);final=interim='';publish();end(e.error==='not-allowed'?'Microphone permission denied. You can type instead.':'Speech recognition unavailable. You can type instead.')};
   r.onend=()=>{if(rec!==r)return;rec=null;const spoken=!!(final||interim);committed=combine(committed,final,interim);final=interim='';publish();if(!wanted){clear();report(false,'Review or edit your text, then Send.');return}silent=spoken?0:silent+1;if(silent>=5){end('Stopped after extended silence. Review text or tap Mic to continue.');return}timer=setTimeout(spawn,250)};
   r.start();
  }catch{end('Could not start speech recognition. You can type instead.')}
 }
 return {start(text:string,locale:string){dispose();committed=text.trim();final=interim='';lang=locale;silent=0;wanted=true;report(true,'Listening continuously… tap Stop when finished, then Send.');spawn()},stop(){wanted=false;if(timer){clearTimeout(timer);timer=null}if(rec){try{watch=setTimeout(()=>{committed=combine(committed,final,interim);final=interim='';publish();end('Review or edit your text, then Send.')},1100);rec.stop()}catch{end('Review or edit your text, then Send.')}}else end('Review or edit your text, then Send.')},dispose};
}
