import type {GuidedDialogue,GuidedInteraction} from './interactive-pilot-runtime';
import {isSpeProPhase2} from './curriculum1-knowledge-projection';
import media from '../content/spe-pro-phase2-media.json';
import guides from '../content/spe-pro-phase2-guided-listen.json';
export type ModelAudio={url:string;duration:number};
export type Phase2Speaking={modelAudio:ModelAudio|null;dialogue:GuidedDialogue};
export type Phase2LessonFields={phase2Speaking?:Phase2Speaking;phase2Pronunciation?:true};
export type Phase2Listening={id:string;lessonId:string;mode:string;evidence_weight:number;items:{id:string;spoken:string;key:string;reveal:string}[];transfer:string};
export function phase2Guide(lessonId:string):Phase2Listening|undefined{return guides.find(g=>g.lessonId===lessonId)}
/** Caller must resolve the exact per-lesson digest via the trusted interactive binding. */
export function phase2Speaking(version:string,verifiedPackage:boolean,lesson:{id:string;explanation:{en:string}},guided:readonly GuidedInteraction[]):Phase2Speaking|undefined{
 if(!verifiedPackage||!isSpeProPhase2(version,lesson.id)||(version!==media.targetVersion&&version!=='1.40.1'&&version!=='1.41.0'&&version!=='1.42.0'&&version!=='1.42.1'&&version!=='1.43.0'&&version!=='1.43.1'&&version!=='1.43.2'&&version!=='1.43.3'&&version!=='1.43.4')||!lesson.id.startsWith('SPE-'))return;
 const dialogue=guided.find((g):g is GuidedDialogue=>g.kind==='dialogue'&&g.lessonId===lesson.id&&g.id===lesson.id+'-GUIDED-DIALOGUE-01'&&g.evidence_weight===0&&g.placement==='post-submit-or-separate-guided'&&g.relatedSourceIds.length===0);
 if(!dialogue)return;
 const asset=media.assets.find(a=>a.lessonId===lesson.id&&a.assetId===lesson.id+'-MODEL-01');
 const script=lesson.explanation.en.split('\n').filter(line=>/^[AB]: /.test(line)).join('\n');
 const ready=asset&&asset.targetVersion===media.targetVersion&&asset.source===script&&asset.ownerAudioQA==='PASS'&&asset.ownerWebsiteUse==='APPROVED_EXACT_SHA_ONLY'&&asset.stagingStatus==='VERIFIED_BINARY_AND_PACKAGE_BINDING'&&/^[a-f0-9]{64}$/.test(asset.sha256)&&Number.isFinite(asset.duration)&&asset.duration>0&&asset.url==='/foundation-audio/'+asset.assetId+'-v1.mp3';
 return {dialogue,modelAudio:ready?{url:asset.url,duration:asset.duration}:null};
}
export function phase2Pronunciation(version:string,verifiedPackage:boolean,lessonId:string):true|undefined{
 return verifiedPackage&&isSpeProPhase2(version,lessonId)&&!!phase2Guide(lessonId)?true:undefined;
}
