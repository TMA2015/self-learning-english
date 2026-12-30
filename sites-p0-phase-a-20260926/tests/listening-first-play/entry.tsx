import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {FoundationDemo} from '../../app/foundation';
import {foundationRequest} from '../../infrastructure/browser/client-services';
import {localAcademicRuntime,LOCAL_OWNER_ID} from '../../infrastructure/browser/local-runtime';
import {sourceDigest} from '../../application/academic-service';
import {mapSeed,type Seed,type AcademicAttempt} from '../../domain/academic';
import {createOptionOrder} from '../../domain/option-order';
import active from '../../content/active-curriculum.json';
import legacy from '../../content/curriculum-1.28.1-candidate.json';
import '../../app/globals.css';
import '../../app/foundation-practice-compact.css';
const owner=LOCAL_OWNER_ID;
const timing={startDelay:0,completeDelay:0,draftDelay:0,events:[] as {kind:string;at:number;id?:string}[]};
(window as any).__firstPlayTiming=timing;
let root:ReturnType<typeof createRoot>|undefined;
function Route({id,skill}:{id:string;skill:string}){const [requested,setRequested]=useState<string|null>(id);return <FoundationDemo key={id} skill={skill} requestedLessonId={requested} onRequestedLessonHandled={()=>setRequested(null)}/>}
function answers(l:Seed['lessons'][number]){return Object.fromEntries(l.activities.map(q=>[q.id,q.answer?.correct_option_id??q.answer?.accepted_answers?.[0]??'Synthetic writing response for testing only.']));}
(window as any).qa={
 timing, async ready(){return foundationRequest('/api/foundation')},
 mount(id:string){root?.unmount();root=createRoot(document.getElementById('app')!);root.render(<Route id={id} skill={id.startsWith('WRI-')?'writing':'listening'}/>)},
 async catalog(){return foundationRequest('/api/foundation')},
 source(id:string,version?:string){return (version===legacy.schema_version?legacy:active).lessons.find(l=>l.id===id)},
 answers(id:string,version?:string){return answers((version===legacy.schema_version?legacy:active).lessons.find(l=>l.id===id)! as unknown as Seed['lessons'][number])},
 async seedOld(id:string){const r=await localAcademicRuntime(),s=legacy as unknown as Seed;const l=s.lessons.find(l=>l.id===id)!;
  if(!(await r.academic.packages()).some(p=>p.version===s.schema_version))await r.academic.addPackage({id:s.package_id,version:s.schema_version,digest:await sourceDigest(s),source:s,bundle:mapSeed(s),at:1});
  const a:AcademicAttempt={id:'first-play-old-fixture',rootId:'first-play-old-fixture',packageId:s.package_id,version:s.schema_version,lessonId:id,status:'started',createdAt:Date.now(),answers:answers(l),evidence:[],optionOrder:createOptionOrder(l.activities)};
  await r.academic.start(owner,a);return a;
 },
 async attempt(id:string){return (await localAcademicRuntime()).deferred.findAttempt(owner,id)},
 async servicePlay(id:string,token?:string){return (await localAcademicRuntime()).service.play(id,token)},
 async coverage(){const {service}=await localAcademicRuntime();const ids=active.lessons.filter(l=>l.module==='listening'||l.id==='WRI-C2-05').map(l=>l.id);return Promise.all(ids.map(async id=>({id,audio:(await service.lesson(id,active.schema_version)).audio})));}
};
