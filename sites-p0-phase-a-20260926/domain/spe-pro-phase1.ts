import type {GuidedDialogue,GuidedInteraction} from './interactive-pilot-runtime';
import media from '../content/spe-pro-phase1-media.json';
export type Phase1Speaking={modelAudio:{url:string;duration:number}|null;dialogue:GuidedDialogue};
export type Phase1LessonFields={phase1Speaking?:Phase1Speaking;phase1Pronunciation?:true};
export function phase1Pronunciation(version:string,verifiedPackage:boolean,lessonId:string):true|undefined{
 return verifiedPackage&&(version===media.targetVersion||version==='1.40.0'||version==='1.40.1'||version==='1.41.0'||(version==='1.42.0'||version==='1.42.1'||version==='1.43.0'||version==='1.43.1'||version==='1.43.2'||version==='1.43.3'||version==='1.43.4'))&&lessonId==='PRO-A2-03'?true:undefined;
}
/** Only a verified package/lesson binding may expose the standalone rehearsal.
 * The audio remains disabled until exact bytes and release gates are reconciled. */
export function phase1Speaking(version:string,verifiedPackage:boolean,lesson:{id:string;explanation:{en:string}},guided:readonly GuidedInteraction[]):Phase1Speaking|undefined{
 if(!verifiedPackage||(version!==media.targetVersion&&version!=='1.40.0'&&version!=='1.40.1'&&version!=='1.41.0'&&version!=='1.42.0'&&version!=='1.42.1'&&version!=='1.43.0'&&version!=='1.43.1'&&version!=='1.43.2'&&version!=='1.43.3'&&version!=='1.43.4')||lesson.id!==media.lessonId)return;
 const dialogue=guided.find((g):g is GuidedDialogue=>g.kind==='dialogue'&&g.id==='SPE-A2-02-GUIDED-DIALOGUE-02'&&g.lessonId===lesson.id&&g.evidence_weight===0&&g.placement==='post-submit-or-separate-guided'&&g.relatedSourceIds.length===0);
 if(!dialogue)return;
 const script=lesson.explanation.en.split('\n').filter(line=>/^\| (Visitor|Staff member) \|/.test(line)).map(line=>{const [,role,words]=line.split('|').map(x=>x.trim());return (role==='Visitor'?'A':'B')+': '+words}).join('\n');
 const ready=media.stagingStatus==='VERIFIED_BINARY_AND_PACKAGE_BINDING'&&media.ownerAudioQA==='PASS'&&media.ownerWebsiteUse==='APPROVED_EXACT_SHA_ONLY'&&script===media.source&&/^[a-f0-9]{64}$/.test(media.sha256)&&media.duration>0;
 return {modelAudio:ready?{url:media.url,duration:media.duration}:null,dialogue};
}
