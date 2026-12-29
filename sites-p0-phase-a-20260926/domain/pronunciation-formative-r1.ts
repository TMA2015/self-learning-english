import rights from '../content/audio-rights-register.json';
import legacyAudio from '../content/pronunciation-audio.json';
import {pronunciationModelReplay} from './pronunciation-model-replay';
import packet from '../content/pronunciation-formative-r1.json';
import {curriculum1BindingFor} from './curriculum1-knowledge-projection';
import type {SeedLesson} from './academic';
export type PilotTrack={url:string;duration:number;sha256:string;sourceJson:string;sourceJsonSha256:string;syncJson?:string;syncJsonSha256?:string;rangesMs:readonly (readonly number[])[]};
export type PronunciationFormativeLesson={workKey:string;id:string;title:string;unit:string;level:string;minutes:number;sourceSha256:string;evidenceWeight:number;oralProficiencyWeight:number;objectives:string;learn:string;vi:string;modelDirection:string;hearDirection:string;sayBefore:string;selfCheck:string[];sayAfter:string;model:PilotTrack&{examples:readonly string[];focus?:readonly string[]};blind:PilotTrack;items:readonly {id:string;workId:string;options:readonly string[];key:string;feedback:string}[]};
const records=packet.lessons as readonly PronunciationFormativeLesson[];
function validTrack(t:PilotTrack,n:number,id:string,kind:'model'|'blind'){
 return t.url==='/pronunciation-audio/'+id+'-'+kind+'-v1.mp3'&&/^[a-f0-9]{64}$/.test(t.sha256)&&Number.isFinite(t.duration)&&t.duration>0&&t.rangesMs.length===n&&t.rangesMs.every((r,i)=>r.length===2&&r.every(Number.isSafeInteger)&&r[0]===(i?t.rangesMs[i-1][1]:0)&&r[1]-r[0]>=300)&&Math.abs(t.rangesMs[n-1][1]-t.duration*1000)<=150;
}
function valid(x:PronunciationFormativeLesson){
 return x.evidenceWeight===0&&x.oralProficiencyWeight===0&&[packet.sourceSha256,packet.b02.sourceSha256].includes(x.sourceSha256)&&x.model.examples.length>0&&x.items.length>0&&validTrack(x.model,x.model.examples.length,x.id,'model')&&validTrack(x.blind,x.items.length,x.id,'blind')&&x.items.every((q,i)=>q.id==='H'+String(i+1).padStart(2,'0')&&q.options.length===2&&['A','B'].includes(q.key)&&!!q.feedback);
}
// Local development projection. Release approval is independently enforced by the existing audio rights gate.
export function pronunciationFormativeEntries(version?:string){
 return version===packet.baseVersion&&curriculum1BindingFor(version)?.digest===packet.baseDigest?records.filter(valid):[];
}
export function pronunciationFormativeLesson(id:string,version?:string){return pronunciationFormativeEntries(version).find(x=>x.id===id)}
export function pronunciationFormativeCatalog(version?:string){return pronunciationFormativeEntries(version).map(x=>({id:x.id,title:x.title,module:'pronunciation',cefr:x.level,minutes:x.minutes,formative:true as const}))}
export function pronunciationFormativeView(x:PronunciationFormativeLesson):SeedLesson{
 // Only a transient presentation record, never passed to the package importer or scored activity runtime.
 return {id:x.id,module:'pronunciation',cefr_target:x.level,title:x.title,estimated_minutes:x.minutes,objectives:[x.objectives],explanation:{en:x.learn,vi:x.vi},examples:[],activities:[],recording:{optional:false,requires_permission:false,no_auto_pronunciation_score:true,fallback:'Practise aloud.'}} as SeedLesson;
}

export const soundReference=packet.soundReference;
export function advancedPronunciationBridge(lessonId:string){return packet.advancedBridges.find(b=>b.lessonId===lessonId)}

export function referenceModelCue(word:string,version?:string){
 const normalize=(x:string)=>x.trim().replace(/[.!?]$/,'').toLowerCase();
 const candidates=[...pronunciationFormativeEntries(version).map(x=>x.model),...Object.values(legacyAudio).map(a=>pronunciationModelReplay(a)).filter((a):a is NonNullable<typeof a>=>!!a)];
 for(const track of candidates){
  if(!rights.entries.some(r=>r.asset_path==='public'+track.url&&r.sha256===track.sha256&&r.release_clearance==='APPROVED'))continue;
  const index=track.examples.findIndex(x=>normalize(x)===normalize(word));
  if(index>=0)return {track,index};
 }
}
