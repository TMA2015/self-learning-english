import type {SeedLesson} from './academic';

/** Exact package identity, not a general future-version allowlist. Set only
 * after a unique immutable Curriculum 1.0 package is assembled and verified.
 * The working source's 1.32.0 version is not a release identity. */
export type Curriculum1Binding=Readonly<{version:string;digest:string}>;
export const curriculum1Binding:Curriculum1Binding|null={version:"1.34.0",digest:"090cde9147b61d477ec47ee0a702cbd5745ea78197784180da3af09e6c5162da"};

// Compatibility only: allow the exact compiled pilot, never select or install it.
const pilotBinding:Curriculum1Binding={version:'1.35.0',digest:'67dc9b63743df71b8929e32f3a1ba30ec1274210734273522f692a64fb4d91d9'};
export function curriculum1BindingFor(version?:string):Curriculum1Binding|null{
 return version==='1.43.4'?{version:'1.43.4',digest:'e587cb44834af724acaf15f951d280aedce167963662f24472e0458bfb2105ab'}:version==='1.43.3'?{version:'1.43.3',digest:'673f09f507634d563c85be8f1f9c167622cb246a88f844afb0b1ace8b972b40f'}:version==='1.43.2'?{version:'1.43.2',digest:'089f46cd76772fdae9699ff6175f297a4c7c625e4204f8b4bb5f65d985613f57'}:version==='1.43.1'?{version:'1.43.1',digest:'0117e01ce7bdbe6aabc61fdef2b9fa3b2fe0bdbdad4759d96ce4cf47ad16788c'}:version==='1.43.0'?{version:'1.43.0',digest:'273a0ae27ca9fd803349689082cb5cc9bdf37ff3c7ef373ddae8d45bc41d86b8'}:version==='1.42.1'?{version:'1.42.1',digest:'07964c8198713624375ebfa1347bfa052d78bb9997176a780da761aec646b2a8'}:version==='1.42.0'?{version:'1.42.0',digest:'65a8b220d73366bb325ad6389c5558e9f7bcab7d2ad47705308e60f6b1bca541'}:version==='1.41.0'?{version:'1.41.0',digest:'98604e785fab60d72f8293ec0d4b1c13e3437efe0b3247f3330c2ac74617401c'}:version==='1.40.1'?{version:'1.40.1',digest:'7322657e67bf55d19e0f8fa16c1bf33f54c499f0ccf4daa003d584f30a5b7013'}:version==='1.40.0'?{version:'1.40.0',digest:'817cdfa0915c2fe609d20ec603ad4f7de38fef737f1ceed2a007b36abf4cd600'}:version==='1.39.0'?{version:'1.39.0',digest:'39af4512b3e8892cf5392c108828a4cd456b8561a7147d0641593a31f72a8057'}:version==='1.38.0'?{version:'1.38.0',digest:'a1b291ae3552bef3ac64857b8ca9d16e16401abfc5ab36140d7823f1fabbae93'}:version==='1.37.0'?{version:'1.37.0',digest:'4d15c65a5cce1f11f9aafe810f9d140564809b53c0f8b0a343b3f566686d9d27'}:version==='1.36.0'?{version:'1.36.0',digest:'ece36dafe20cbd5f3c3b43b9f7aca901df3d8a2534ad63cf7b5f62c5939f9d92'}:version===pilotBinding.version?pilotBinding:version===curriculum1Binding?.version?curriculum1Binding:null;
}
export function matchesCurriculum1Package(version:string,digest:string,binding:Curriculum1Binding|null=curriculum1BindingFor(version)):boolean{
 if(!binding||!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(binding.version))return false;
 const [major,minor,patch]=binding.version.split('.').map(Number);
 const future=major>1||(major===1&&(minor>32||(minor===32&&patch>0)));
 return future&&[major,minor,patch].every(Number.isSafeInteger)&&/^[a-f0-9]{64}$/.test(binding.digest)&&version===binding.version&&digest===binding.digest;
}
// Exact reviewed Stage 3 successor packages only; R2 changes teaching fields, not the assessment contracts.
export const isStage3Projection=(version?:string)=>version==='1.42.0'||version==='1.42.1'||version==='1.43.0'||version==='1.43.1'||version==='1.43.2'||version==='1.43.3'||version==='1.43.4';
// This additive package preserves all 1.42.1 lesson records. Reuse only
// the exactly bound base projection, not arbitrary future versions.
export function matchesReviewedBaseProjection(version:string|undefined,baseVersion:string,baseDigest:string){
 return (version===baseVersion||(version==='1.43.0'||version==='1.43.1')&&baseVersion==='1.42.1'||version==='1.43.1'&&baseVersion==='1.43.0'||version==='1.43.2'&&['1.42.1','1.43.0','1.43.1','1.43.2'].includes(baseVersion)||version==='1.43.3'&&['1.42.1','1.43.0','1.43.1','1.43.2','1.43.3'].includes(baseVersion)||version==='1.43.4'&&['1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(baseVersion))&&curriculum1BindingFor(baseVersion)?.digest===baseDigest&&!!curriculum1BindingFor(version);
}
export function matchesStage3Package(version:string,digest:string):boolean{return isStage3Projection(version)&&matchesCurriculum1Package(version,digest);}
export const phase2LessonIds=["SPE-A1-01","SPE-A2-01","SPE-B1-01","SPE-B1-02","SPE-B1-03","PRO-A2-01","PRO-A2-02","PRO-B1-01","PRO-B1-02"] as readonly string[];
export function isSpeProPhase2(version:string,lessonId:string):boolean{return ['1.40.0','1.40.1','1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(version)&&phase2LessonIds.includes(lessonId)}
export function isSpeProPilot(version:string,lessonId:string):boolean{
 return isSpeProPhase2(version,lessonId)||['1.37.0','1.38.0','1.39.0','1.40.0','1.40.1','1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(version)&&['SPE-A2-02','PRO-A2-03'].includes(lessonId);
}
export function isSpeProUxPilot(version:string,lessonId:string):boolean{
 return ['1.38.0','1.39.0','1.40.0','1.40.1','1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(version)&&isSpeProPilot(version,lessonId);
}
export type Curriculum1ProjectionLesson=SeedLesson&{curriculum1Projection?:string};
export function hasCurriculum1Projection(lesson:Curriculum1ProjectionLesson,version:string,binding:Curriculum1Binding|null=curriculum1BindingFor(version)):boolean{
 return !!binding&&version===binding.version&&lesson.curriculum1Projection===version&&matchesCurriculum1Package(version,binding.digest,binding);
}


// Optional route exercise uses the exact reviewed recording only. Do not bind
// this before the original bytes, rights and package identity are reconciled.
export type Curriculum1RouteAudio=Readonly<{url:string;duration:number;sha256:string}>;
export const curriculum1RouteAudio:Curriculum1RouteAudio|null={"url":"/foundation-audio/VOC-A1-03-TRANSFER-01-v1.mp3","duration":6.048,"sha256":"d2b0559afc5d279bc7cf16f63ad0680de2a3dae4dbe161d83474c24b960b127c"};
export function routePlaybackComplete(played:Pick<TimeRanges,'length'|'start'|'end'>,duration:number,expectedDuration:number,interrupted:boolean):boolean{
 if(interrupted||!Number.isFinite(duration)||!Number.isFinite(expectedDuration)||expectedDuration<=0||Math.abs(duration-expectedDuration)>.25||played.length!==1)return false;
 const start=played.start(0),end=played.end(0);
 return Number.isFinite(start)&&Number.isFinite(end)&&start>=0&&start<=.1&&end>=duration-.15&&end<=duration+.1;
}
