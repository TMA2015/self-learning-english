import media from '../content/spe-pro-phase2-media.json';
import a1 from '../media-staging/phase2/spe-a1-01-model-01.sync.json';
import a2 from '../media-staging/phase2/spe-a2-01-model-01.sync.json';
import b1 from '../media-staging/phase2/spe-b1-01-model-01.sync.json';
import b2 from '../media-staging/phase2/spe-b1-02-model-01.sync.json';
import b3 from '../media-staging/phase2/spe-b1-03-model-01.sync.json';
import type {ModelAudio} from './spe-pro-phase2';

export type TimedWord={text:string;startSec:number;endSec:number};
export type TimedSentence={index:number;speaker:string;text:string;speechStartSec:number;speechEndSec:number;pauseEndSec:number;words:TimedWord[]};
export type LexiVoiceSync={schema:string;title:string;accent:string;mode:string;audio_filename:string;duration_sec:number;settings:{speed:number;period_pause_sec:number};speakers:{slot:string;id:string;name:string}[];timing_source:{sentence_method:string;word_method:string;rms_segment_count:number;parsed_sentence_count:number};sentences:TimedSentence[];created_at:string};
const records=[
 {sync:a1,sha:'d987752362cba415a000711b2afb17dd836f2f174494a4b79a8fe9e9d90e56df',speed:.9},
 {sync:a2,sha:'6350e8b5a23d810cdad95ee2f7180c6b785065bc87f2d3076de7ae050fc2bc37',speed:.9},
 {sync:b1,sha:'8cce97c87f54a97fb78c5b4cd6a3238fad3de4d1de9955d61a0def3d77e735cf',speed:.95},
 {sync:b2,sha:'d2273005544c5fc4beaf9e306b285e27107af86883b92c31236d01c01f435cb5',speed:.95},
 {sync:b3,sha:'626a43aeff6f3e29e7129a918b33b838f93c93bed6b262b55392eff8add9ff21',speed:.95}
] as const;
const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<.001;
export function syncDurationMatches(duration:number,sync:LexiVoiceSync){return Number.isFinite(duration)&&Math.abs(duration-sync.duration_sec)<=.1}
/** Exact approved model assets only; RMS boundaries are candidate sentence ranges; word times are an estimated display guide. */
export function validateModelSync(sync:LexiVoiceSync,source:string,speed:number,duration:number){
 if(sync.schema!=='lexivoice-sync-v1'||sync.mode!=='dialogue'||sync.timing_source.sentence_method!=='rms_segment_detection'||sync.timing_source.word_method!=='estimated'||sync.settings.speed!==speed||sync.settings.period_pause_sec!==.4||!syncDurationMatches(duration,sync)||!sync.sentences.length||sync.sentences.length!==sync.timing_source.rms_segment_count||sync.sentences.length!==sync.timing_source.parsed_sentence_count)return false;
 let end=0;const turns:{speaker:string;text:string}[]=[];
 for(const [i,s] of sync.sentences.entries()){
  if(s.index!==i||!sync.speakers.some(p=>p.slot===s.speaker)||!near(end,s.speechStartSec)||!Number.isFinite(s.speechEndSec)||!Number.isFinite(s.pauseEndSec)||s.speechEndSec<=s.speechStartSec||s.pauseEndSec<s.speechEndSec||!s.words.length||s.words.map(w=>w.text).join(' ')!==s.text)return false;
  let wordEnd=s.speechStartSec;
  for(const w of s.words){if(!near(wordEnd,w.startSec)||!Number.isFinite(w.endSec)||w.endSec<=w.startSec||w.endSec>s.speechEndSec+.001)return false;wordEnd=w.endSec}
  if(!near(wordEnd,s.speechEndSec))return false;
  if(i<sync.sentences.length-1&&!near(s.pauseEndSec-s.speechEndSec,.4))return false;
  if(i===sync.sentences.length-1&&!near(s.pauseEndSec,s.speechEndSec))return false;
  const previous=turns.at(-1);if(previous?.speaker===s.speaker)previous.text+=' '+s.text;else turns.push({speaker:s.speaker,text:s.text});
  end=s.pauseEndSec;
 }
 return near(end,sync.duration_sec)&&turns.map(t=>t.speaker+': '+t.text).join('\n')===source;
}
export function modelSync(audio:ModelAudio|null):LexiVoiceSync|undefined{
 if(!audio)return;
 const asset=media.assets.find(a=>a.url===audio.url&&a.duration===audio.duration&&a.ownerAudioQA==='PASS'&&a.ownerWebsiteUse==='APPROVED_EXACT_SHA_ONLY'&&a.stagingStatus==='VERIFIED_BINARY_AND_PACKAGE_BINDING');
 const record=records.find(r=>r.sync.title===asset?.assetId&&r.sha===asset?.sha256);
 if(!asset||!record||record.sync.audio_filename!==asset.assetId.toLowerCase()+'.mp3'||!validateModelSync(record.sync,asset.source,record.speed,asset.duration))return;
 return record.sync;
}
export function activeModelSentence(sync:LexiVoiceSync,time:number){return sync.sentences.findIndex(s=>time>=s.speechStartSec&&time<s.pauseEndSec)}
export function activeModelWord(sentence:TimedSentence,time:number){return sentence.words.findIndex(w=>time>=w.startSec&&time<w.endSec)}
/** Preserve the end of speech; never enter the next sentence. MP3 encoder delay is small but not a word alignment. */
export function sentenceStop(s:TimedSentence,duration:number){return Math.min(duration,s.speechEndSec+Math.min(.075,s.pauseEndSec>s.speechEndSec?(s.pauseEndSec-s.speechEndSec)/2:.075))}
