import delivery from '../content/curriculum2-stage3-delivery.json';
import stage from '../content/curriculum2-stage3-runtime.json';
import {isStage3Projection} from './curriculum1-knowledge-projection';
export type GuidedSection=Readonly<{prompt:string;feedback:string;savedWriting?:boolean;extra?:GuidedSection}>;
export type Stage3Support=Readonly<{sourceBlob:string;unit:string;recall:readonly GuidedSection[];post:GuidedSection;evidenceWeight:0;oralProficiencyWeight:0}>;
export type TransferStep=Readonly<{prompt:string;fields:readonly string[];allowAloud?:boolean}>;
export type Stage3Transfer=Readonly<{id:string;unit:string;title:string;sourceBlob:string;teaching:string;context:string;steps:readonly TransferStep[];feedback:string;audio?:{url:string;duration:number;sha256:string};orientation?:string;revisionFields?:readonly string[];extra?:GuidedSection;evidenceWeight:0;oralProficiencyWeight:0}>;
const eligible=(projectionVersion?:string)=>isStage3Projection(projectionVersion)&&delivery.version===stage.version&&delivery.packageDigest===stage.packageDigest;
// The service grants projectionVersion only for the exact verified package; an unbound/historical version must not be shown these supplements.
export function stage3SupportFor(id:string,projectionVersion?:string):Stage3Support|undefined{
 if(!eligible(projectionVersion)||!Object.hasOwn(delivery.supports,id))return;return (delivery.supports as unknown as Readonly<Record<string,Stage3Support>>)[id];
}
export function stage3TransferForUnit(id:string,projectionVersion?:string):Stage3Transfer|undefined{
 if(!eligible(projectionVersion))return;return (Object.values(delivery.transfers) as unknown as Stage3Transfer[]).find(t=>t.unit===id);
}
export function stage3PostAllowed(lessonId:string,projectionVersion:string|undefined,attempt:{lessonId:string;version:string;status:string;playbackCompleted?:boolean}|null|undefined){
 if(!attempt||!eligible(projectionVersion)||attempt.version!==projectionVersion||attempt.lessonId!==lessonId)return false;
 if(lessonId==='LIS-B2-05')return attempt.status==='scored'&&attempt.playbackCompleted===true;
 return lessonId.startsWith('WRI-')?['pending_review','approved'].includes(attempt.status):attempt.status==='scored';
}
