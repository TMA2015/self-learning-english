import type {SeedLesson} from './academic';

/** Exact package identity, not a general future-version allowlist. Set only
 * after a unique immutable Curriculum 1.0 package is assembled and verified.
 * The working source's 1.32.0 version is not a release identity. */
export type Curriculum1Binding=Readonly<{version:string;digest:string}>;
export const curriculum1Binding:Curriculum1Binding|null={version:"1.33.0",digest:"b293fa94e3acce3139a11be2e15441339c58663dc2aaa591102087af4d240c74"};

export function matchesCurriculum1Package(version:string,digest:string,binding:Curriculum1Binding|null=curriculum1Binding):boolean{
 if(!binding||!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(binding.version))return false;
 const [major,minor,patch]=binding.version.split('.').map(Number);
 const future=major>1||(major===1&&(minor>32||(minor===32&&patch>0)));
 return future&&[major,minor,patch].every(Number.isSafeInteger)&&/^[a-f0-9]{64}$/.test(binding.digest)&&version===binding.version&&digest===binding.digest;
}
export type Curriculum1ProjectionLesson=SeedLesson&{curriculum1Projection?:string};
export function hasCurriculum1Projection(lesson:Curriculum1ProjectionLesson,version:string,binding:Curriculum1Binding|null=curriculum1Binding):boolean{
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
