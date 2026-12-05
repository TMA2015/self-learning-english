// Loopback-only development rehearsal. Never use an existing learner profile.
import React from 'react';
import {createRoot} from 'react-dom/client';
import {FoundationDemo} from '../app/foundation';
import {UnitBrowser} from '../app/unit-browser';
import {localAcademicRuntime} from '../infrastructure/browser/local-runtime';
import {Curriculum1RouteTransfer} from '../app/curriculum1-route-transfer';
import receipt from '../content/curriculum-working-media-integrated.json';
import working from '../content/curriculum-working-1.0.json';
import seed from '../content/academic-seed-v1.json';
import candidate from '../content/curriculum-1.33.0-candidate.json';
import {curriculum1Binding} from '../domain/curriculum1-knowledge-projection';
import {unitGuideForCatalog} from '../domain/unit-guide-60';
async function boot(){
 if(location.hostname!=='127.0.0.1')throw Error('Loopback only');
 if(!sessionStorage.getItem('synthetic-c1-session') && localStorage.length)throw Error('Fresh QA profile required');
 sessionStorage.setItem('synthetic-c1-session','1');
 const {service}=await localAcademicRuntime();
 const source=working.curriculum;
 const held=source.lessons.flatMap(l=>l.activities.filter(q=>q.type!=='extended_response'&&q.evidence_weight!==1).map(q=>q.id));
 const full=await service.preview(source);
 if(full.token||JSON.stringify(full.errors.sort())!==JSON.stringify(held.map(id=>id+': objective explanation/weight required.').sort())||held.length!==66)throw Error('Unexpected full importer result');
 const unitId=new URLSearchParams(location.search).get('unit');
 if(unitId!==null){
  const preview=await service.preview(candidate);
  if(preview.errors.length||!preview.token||preview.digest!==curriculum1Binding?.digest)throw Error('Exact package preview failed');
  if((await service.catalog()).version!==candidate.schema_version)await service.importPackage(candidate,preview.token,true);
  const catalog=await service.catalog();
  if(catalog.curriculum1Projection!==candidate.schema_version)throw Error('Projection not granted');
  const units=unitGuideForCatalog(catalog.lessons,catalog.course.sequence,catalog.curriculum1Projection);
  if(!units.units.some(u=>u.id===unitId))throw Error('Unknown Unit');
  window.readSyntheticAttempts=async()=>(await service.catalog()).attempts;
  document.querySelector('#status').textContent='Exact Unit transfer QA '+unitId;
  function UnitPilot(){
   const [selected,setSelected]=React.useState(unitId),[level,setLevel]=React.useState(unitId.slice(0,2));
   return React.createElement(UnitBrowser,{lessons:catalog.lessons,projectionVersion:catalog.curriculum1Projection,attempts:catalog.attempts,courseOrder:catalog.course.sequence,level,selectedId:selected,onLevel:setLevel,onSelectUnit:setSelected,disabled:false,onOpenLesson:()=>{}});
  }
  createRoot(document.querySelector('#app')).render(React.createElement(UnitPilot));
  return;
 }
 const packageLesson=new URLSearchParams(location.search).get('package');
 if(packageLesson!==null){
  const selectedLesson=candidate.lessons.find(l=>l.id===packageLesson);
  if(!selectedLesson)throw Error('Unknown package lesson');
  const preview=await service.preview(candidate);
  if(preview.errors.length||!preview.token||preview.digest!==curriculum1Binding?.digest||preview.version!==curriculum1Binding?.version)throw Error('Exact package preview failed: '+preview.errors.slice(0,3).join(';'));
  if((await service.catalog()).version!==candidate.schema_version)await service.importPackage(candidate,preview.token,true);
  const catalog=await service.catalog();
  if(catalog.version!==candidate.schema_version||catalog.curriculum1Projection!==candidate.schema_version||catalog.lessons.length!==239||candidate.lessons.reduce((n,l)=>n+l.activities.length,0)!==1537)throw Error('Full candidate projection/catalog mismatch');
  const guide=unitGuideForCatalog(catalog.lessons,catalog.course.sequence,catalog.curriculum1Projection);
  if(guide.mappedLessonCount!==239||guide.unmappedLessons.length||guide.units.length!==60)throw Error('Unit navigation mismatch');
  // Check all exact media bindings once in this isolated profile, not every playback cycle again.
  if(!sessionStorage.getItem('package-media-verified')){
   for(const lesson of candidate.lessons.filter(l=>l.module==='listening')){
    const row=receipt.lesson_manifest[lesson.id],expected=[row,...(row.revisions??[])].find(x=>x.source===lesson.audio_asset.source_text);
    const actual=await service.lesson(lesson.id,candidate.schema_version);
    if(!expected||actual.audio?.url!==expected.url||actual.audio.duration!==expected.duration||'audio_asset' in actual.lesson||actual.lesson.activities.some(q=>'answer' in q||'feedback' in q))throw Error('Package media/disclosure mismatch '+lesson.id);
   }
   sessionStorage.setItem('package-media-verified','1');
  }
  window.readSyntheticAttempts=async()=>(await service.catalog()).attempts;
  document.querySelector('#status').textContent='Exact Curriculum 1.0 package '+candidate.schema_version+' · 239 lessons / 1537 activities · 239 mapped · 33 Listening bindings';
  function PackagePilot(){
   const [requested,setRequested]=React.useState(packageLesson);
   return React.createElement(FoundationDemo,{skill:selectedLesson.module,requestedLessonId:requested,onRequestedLessonHandled:()=>setRequested(null)});
  }
  createRoot(document.querySelector('#app')).render(React.createElement(PackagePilot));
  return;
 }
 // Distinct synthetic package: never label this subset as the full candidate.
 const heldLessonIds=source.lessons.filter(l=>l.activities.some(q=>held.includes(q.id))).map(l=>l.id);
 const selected=new URLSearchParams(location.search).get('held');
 if(selected!==null&&!heldLessonIds.includes(selected))throw Error('Unknown held QA lesson');
 const heldMode=selected!==null;
 // A small, separate test-only package preserves all base lessons and the seven-step path.
 // The only content transformation is evidence_weight 0 -> 1 on the 66 held items.
 // This exercises the existing scorer, not authorization to activate real evidence.
 const baseIds=new Set([...seed.lessons.map(l=>l.id),...source.integrated_journey.steps,...heldLessonIds]);
 const lessons=heldMode?source.lessons.filter(l=>baseIds.has(l.id)).map(l=>heldLessonIds.includes(l.id)?
 {...l,activities:l.activities.map(q=>{
  if(!held.includes(q.id)||q.type!=='single_choice'||q.evidence_weight!==0||!q.feedback?.explanation_en?.trim())throw Error('Unexpected held item');
  return {...q,evidence_weight:1};
 })}:l):source.lessons.filter(l=>!l.activities.some(q=>held.includes(q.id)));
 const included=new Set(lessons.map(l=>l.id));
 const fixture={...source,schema_version:heldMode?'99.99.98':'99.99.99',lessons,
 course:{...source.course,sequence:source.course.sequence.filter(id=>included.has(id))},
 integrated_journey:{...source.integrated_journey,steps:source.integrated_journey.steps.filter(id=>included.has(id))}};
 const view=await service.preview(fixture);
 if(view.errors.length)throw Error(view.errors.slice(0,3).join(';'));
 if((await service.catalog()).version!==fixture.schema_version)await service.importPackage(fixture,view.token,true);
 window.readSyntheticAttempts=async()=>(await service.catalog()).attempts;
 const catalog=await service.catalog();
 if(catalog.lessons.length!==lessons.length)throw Error('Catalog mismatch');
 const id=selected??'LIS-B1-04';
 if(heldMode){
  if(catalog.version!==fixture.schema_version||catalog.curriculum1Projection)throw Error('Fixture must not bind production projection');
  const result=await service.lesson(id,fixture.schema_version);
  const media=receipt.lesson_manifest[id];
  if(!media||!result.audio||result.audio.url!==media.url||result.audio.duration!==media.duration||'audio_asset' in result.lesson||result.lesson.activities.some(q=>'answer' in q||'feedback' in q))throw Error('Held media or disclosure regression');
  window.probeHeldGuards=async attemptId=>{
   const rejected=async fn=>{try{await fn();return false}catch{return true}};
   return {submit:await rejected(()=>service.submit(attemptId)),transcript:await rejected(()=>service.transcript(attemptId))};
  };
 }else for(const [version,expected] of [['1.28.1','v1'],[fixture.schema_version,'v2']]){
 const result=await service.lesson(id,version);
 if(!result.audio?.url.endsWith('/'+id+'-'+expected+'.mp3')||result.lesson.audio_asset||result.lesson.activities.some(q=>'answer' in q))throw Error('Version or disclosure regression');
 }
 document.querySelector('#status').textContent='Full import blocked: '+held.length+' held items. Isolated catalog: '+lessons.length+' lessons; '+(heldMode?'held QA fixture '+id:'historical v1 and staged v2 resolve.');
 function Pilot(){
  const [requested,setRequested]=React.useState(id);
  return React.createElement(FoundationDemo,{skill:'listening',requestedLessonId:requested,onRequestedLessonHandled:()=>setRequested(null)});
 }
 const route=receipt.transfer_manifest['VOC-A1-03-TRANSFER-01'];
 if(route.evidence_weight!==0||route.delivery_status!=='HOLD_PLAYER_PACKAGE')throw Error('Route scope changed');
 createRoot(document.querySelector('#app')).render(location.hash==='#route'?React.createElement(Curriculum1RouteTransfer,{audio:route}):React.createElement(Pilot));
}
boot().catch(e=>{document.querySelector('#status').textContent='ERROR: '+e.message});
