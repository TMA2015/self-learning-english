import type {SeedLesson} from './academic';
import {hasCurriculum1Projection,matchesReviewedBaseProjection,type Curriculum1ProjectionLesson} from './curriculum1-knowledge-projection';
import type {LexiVoiceSync} from './lexivoice-model-sync';
import type {FormativeChoice} from './speaking-formative-r31';
import type {ModelAudio} from './spe-pro-phase2';
import {conversationsFor,type ConversationScenario} from './speaking-conversation-pilot';
import overlay from '../content/speaking-practice-r31.json';
import priorOverlay from '../content/speaking-practice-r31-1.43.2.json';
import phase1Media from '../content/spe-pro-phase1-media.json';
import phase2Media from '../content/spe-pro-phase2-media.json';

type OverlayLesson=(typeof overlay.lessons)[keyof typeof overlay.lessons];
export type ScriptedTurn=Readonly<{partner:string|null;partner_label:string;goal:string;hints:readonly string[]}>;
type ScriptedRoles=Readonly<Record<string,readonly ScriptedTurn[]>>;
export type SpeakingPracticeR31=Readonly<{echo:OverlayLesson['echo'];guided:OverlayLesson['guided'];aid:OverlayLesson['aid'];scenarios:readonly ConversationScenario[];rolesByScenario:Readonly<Record<string,ScriptedRoles>>;activity:SeedLesson['activities'][number];audio:ModelAudio;sync?:LexiVoiceSync;formative?:true;modelContext?:string;contextAcrossSteps?:boolean;wholeTurnFallback?:boolean;echoInstructions?:string;guidedExtra?:string;guidedUpdate?:string;formativeChecks?:FormativeChoice[];scriptedSupplement?:{scenarioIds:string[];teaching:string}}>;

const media=[phase1Media,...phase2Media.assets];
/** Additive, unscored practice bound to the verified immutable lesson projection. */
export function speakingPracticeR31For(lesson:Curriculum1ProjectionLesson,version:string,audio:ModelAudio|null):SpeakingPracticeR31|null{
 const selected=(version==='1.43.3'||version==='1.43.4')?overlay:priorOverlay;
 const lessons:Readonly<Record<string,OverlayLesson>>=selected.lessons;
 if(!matchesReviewedBaseProjection(version,selected.version,'07964c8198713624375ebfa1347bfa052d78bb9997176a780da761aec646b2a8')||selected.evidence_weight!==0||selected.oral_proficiency_weight!==0||lesson.module!=='speaking'||!hasCurriculum1Projection(lesson,version)||!Object.hasOwn(lessons,lesson.id))return null;
 const entry=lessons[lesson.id],activity=lesson.activities.find(a=>a.id===entry.guided.id&&a.type==='extended_response'),asset=media.find(a=>a.lessonId===lesson.id&&a.assetId===entry.echo.id);
 if(!activity||!asset||!audio||asset.url!==entry.echo.audio||audio.url!==asset.url||asset.sha256!==entry.echo.sha||asset.duration!==audio.duration||asset.ownerAudioQA!=='PASS'||asset.ownerWebsiteUse!=='APPROVED_EXACT_SHA_ONLY'||!entry.echo.segments.every(s=>Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.start>=0&&s.end>s.start&&s.end<=asset.duration+.001))return null;
 const scenarios=conversationsFor(lesson.id,version),rolesByScenario:Readonly<Record<string,ScriptedRoles>>=entry.roleplay;
 if(scenarios.length!==Object.keys(rolesByScenario).length||!scenarios.every(s=>{const roles=rolesByScenario[s.id];return roles&&Object.keys(roles).length===s.roles.length&&s.roles.every(r=>Object.hasOwn(roles,r.id)&&roles[r.id].length>0)}))return null;
 return {echo:entry.echo,guided:entry.guided,aid:entry.aid,scenarios,rolesByScenario,activity,audio};
}
