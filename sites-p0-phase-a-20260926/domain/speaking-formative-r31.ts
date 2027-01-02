import type {SeedLesson,SeedActivity} from './academic';
import type {SpeakingPracticeR31,ScriptedTurn} from './speaking-practice-r31';
import type {ConversationScenario} from './speaking-conversation-pilot';
import type {LexiVoiceSync,TimedSentence} from './lexivoice-model-sync';
import packet from '../content/speaking-r31-formative-20261227.json';
import priorPacket from '../content/speaking-r31-formative-20261227-1.43.2.json';
import r2Packet from '../content/speaking-r31-formative-20261227-1.43.3.json';
import {matchesReviewedBaseProjection} from './curriculum1-knowledge-projection';

export type FormativeChoice={id:string;workId:string;prompt:string;options:{key:string;text:string}[];key:string;feedback:string};
type RecordEntry={workKey:string;phase:string;lessonId:string;unit:string;title:string;level:string;disposition:string;sourceSha256:string;evidenceWeight:number;oralProficiencyWeight:number;checks:FormativeChoice[];scenarios:ConversationScenario[];rolesByScenario:Record<string,Record<string,ScriptedTurn[]>>;supplementTeaching?:string;minutes?:number;goal?:string;objectives?:string[];modelContext?:string;contextAcrossSteps?:boolean;wholeTurnFallback?:boolean;knowledge?:string;noticeCues?:{en:string;vi:string}[];echoInstructions?:string;echoChecks?:string[];echoVi?:string;guidedPrompt?:string;guidedFrames?:string[];guidedKeywords?:string[];guidedChecks?:string[];guidedVi?:string;guidedExtra?:string;guidedUpdate?:string;paceMin?:number;paceMax?:number;audio?:{id:string;url:string;duration:number;sha256:string;ownerAudioQA:string;ownerWebsiteUse:string;segments:TimedSentence[];sourceDuration:number}};
const records=packet.anchors as unknown as readonly RecordEntry[];
const priorRecords=priorPacket.anchors as unknown as readonly RecordEntry[];
const r2Records=r2Packet.anchors as unknown as readonly RecordEntry[];
// Separate reviewed practice projection; no activity/attempt is registered with scoring or import.
export const formativeProjectionVersion=packet.version;
export function formativeAvailable(version?:string){return matchesReviewedBaseProjection(version,packet.baseVersion,packet.baseDigest)}
export function formativeEntries(version?:string){return formativeAvailable(version)?(version==='1.43.4'?records:version==='1.43.3'?r2Records:priorRecords):[]}
export function formativeLesson(id:string,version?:string){return formativeEntries(version).find(x=>x.disposition==='new-lesson'&&x.lessonId===id)}
export function formativeCatalog(version?:string){return formativeEntries(version).filter(x=>x.disposition==='new-lesson').map(x=>({id:x.lessonId,title:x.title,module:'speaking',cefr:x.level,minutes:x.minutes!,formative:true as const}))}
export function formativeUnit(id:string,version?:string){return formativeLesson(id,version)?.unit}
export function formativeSupplement(unit:string,version?:string){return formativeEntries(version).find(x=>x.disposition==='optional-supplement'&&x.unit===unit)}
function mediaValid(x:RecordEntry){const a=x.audio;if(!a||a.ownerAudioQA!=='PASS'||a.ownerWebsiteUse!=='APPROVED_EXACT_SHA_ONLY'||!/^[a-f0-9]{64}$/.test(a.sha256)||!Number.isFinite(a.duration)||a.duration<=0||a.url!=='/foundation-audio/'+a.id+'-v1.mp3'||Math.abs(a.duration-a.sourceDuration)>.1||!a.segments.length)return false;
return a.segments.every((s,i)=>s.index===i&&!!s.text&&!!s.speaker&&Number.isFinite(s.speechStartSec)&&Number.isFinite(s.speechEndSec)&&Number.isFinite(s.pauseEndSec)&&s.speechStartSec>=0&&s.speechEndSec>s.speechStartSec&&s.pauseEndSec>=s.speechEndSec&&s.pauseEndSec<=a.duration+.001&&(i===0||s.speechStartSec>=a.segments[i-1].speechEndSec-.001)&&s.words.every(w=>!!w.text&&w.startSec>=s.speechStartSec&&w.endSec>w.startSec&&w.endSec<=s.speechEndSec+.001))}
function bindingValid(x:RecordEntry){return x.evidenceWeight===0&&x.oralProficiencyWeight===0&&/^[a-f0-9]{64}$/.test(x.sourceSha256)&&x.checks.every(q=>q.options.length===4&&q.options.some(o=>o.key===q.key))&&x.scenarios.length===Object.keys(x.rolesByScenario).length&&x.scenarios.every(s=>s.roles.length===2&&Object.keys(x.rolesByScenario[s.id]??{}).length===2&&s.roles.every(r=>!!x.rolesByScenario[s.id]?.[r.id]?.length))}
export function formativeBinding(x:RecordEntry):{lesson:SeedLesson;data:SpeakingPracticeR31}|null{
 if((!records.includes(x)&&!r2Records.includes(x)&&!priorRecords.includes(x))||!bindingValid(x)||!mediaValid(x)||!x.audio||!x.guidedPrompt)return null;
 const a=x.audio,activity:SeedActivity={id:x.lessonId+'-R31-GUIDED',type:'extended_response',prompt:x.guidedPrompt,answer:null,feedback:{},skill_tags:[],evidence_weight:0};
 const lesson={id:x.lessonId,module:'speaking',cefr_target:x.level,title:x.title,estimated_minutes:x.minutes??9,objectives:x.objectives??[],explanation:{en:x.knowledge??'',vi:''},examples:[],activities:[],recording:{optional:true,requires_permission:true,no_auto_pronunciation_score:true,fallback:'Practise aloud.'}} as SeedLesson;
 const sync:LexiVoiceSync={schema:'lexivoice-sync-v2-normalized',title:a.id,accent:'',mode:'dialogue',audio_filename:a.url.split('/').at(-1)!,duration_sec:a.sourceDuration,settings:{speed:1,period_pause_sec:0},speakers:[],timing_source:{sentence_method:'verified-source',word_method:'source-only',rms_segment_count:a.segments.length,parsed_sentence_count:a.segments.length},sentences:a.segments,created_at:''};
 const data:SpeakingPracticeR31={audio:{url:a.url,duration:a.duration},sync,activity,echo:{id:a.id,audio:a.url,sha:a.sha256,segments:a.segments.map(s=>({text:s.text,start:s.speechStartSec,end:s.speechEndSec})),segmentKind:'Sentence',checks:x.echoChecks??[],vi:x.echoVi??''},guided:{id:activity.id,frames:x.guidedFrames??[],keywords:x.guidedKeywords??[],checks:x.guidedChecks??[],vi:x.guidedVi??'',timings:[]},aid:{unit_label:x.unit,real_life_goal:x.goal??x.title,pace_hint:x.paceMax?x.paceMin+'–'+x.paceMax+' s':'At your pace',pace_min_s:x.paceMin??0,pace_max_s:x.paceMax??0,notice_cues:x.noticeCues??[],support_levels:{frames:'Full frames',keywords:'Keywords only',independent:'Prompt only'},self_check_new:[]},scenarios:x.scenarios,rolesByScenario:x.rolesByScenario,formative:true,modelContext:x.modelContext,contextAcrossSteps:x.contextAcrossSteps,wholeTurnFallback:x.wholeTurnFallback,echoInstructions:x.echoInstructions,guidedExtra:x.guidedExtra,guidedUpdate:x.guidedUpdate,formativeChecks:x.checks};
 return {lesson,data};
}
export function withScriptedSupplement(data:SpeakingPracticeR31,lessonId:string,version:string):SpeakingPracticeR31{
 const extra=formativeSupplement('A2-U05',version);
 if(!extra||lessonId!==extra.lessonId||!bindingValid(extra)||data.scenarios.some(s=>extra.scenarios.some(t=>t.id===s.id)))return data;
 return {...data,scenarios:[...data.scenarios,...extra.scenarios],rolesByScenario:{...data.rolesByScenario,...extra.rolesByScenario},scriptedSupplement:{scenarioIds:extra.scenarios.map(s=>s.id),teaching:extra.supplementTeaching??''}};
}

// Text-only warm-ups bind solely to the existing transfer, never to a score or activity.
export function formativeTextSupplement(unit:string,taskId:string,version?:string){
 const x=formativeSupplement(unit,version);
 if(!x||x.lessonId!==taskId||!bindingValid(x)||x.audio||x.checks.length||x.scenarios.length||!x.supplementTeaching||!['C1-U09-TRANSFER-01','C2-U09-TRANSFER-01'].includes(taskId))return null;
 return x.supplementTeaching;
}
