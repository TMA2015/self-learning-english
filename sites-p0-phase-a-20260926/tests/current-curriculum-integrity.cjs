'use strict';
// Current curriculum schema and objective answer identity. Historical source files are immutable evidence, not current lesson-count rules.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),ts=require('typescript');
// Explicit authoring preflight: no import, no map of held listening items,
// and no change to the current-release test below.
if(process.argv[2]==='--curriculum1-staging'){
 const path=require('node:path'),root=path.resolve(__dirname,'..');
 const working=fs.readFileSync(path.join(root,'content/curriculum-working-1.0.json'));
 const receipt=JSON.parse(fs.readFileSync(path.join(root,'content/curriculum-working-media-integrated.json'),'utf8'));
 assert.equal(crypto.createHash('sha1').update('blob '+working.length+'\0').update(working).digest('hex'),receipt.working_blob,'exact authoring input');
 const wrapper=JSON.parse(working),source=wrapper.curriculum;
 assert.equal(wrapper.status,'AUTHORING_ONLY_NOT_IMPORTABLE_NOT_RELEASED');
 assert.equal(receipt.import_authorized,false);assert.equal(receipt.release_authorized,false);
 require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
 const {validateSeed,mapSeed,tagMap}=require('../domain/academic.ts');
 const {validateContent}=require('../domain/content-model.ts');
 const held=source.lessons.flatMap(l=>l.activities.filter(q=>q.type!=='extended_response'&&q.evidence_weight!==1).map(q=>({lesson:l,id:q.id,weight:q.evidence_weight})));
 assert(held.length>0,'This preflight is for the held authoring snapshot only');
 for(const h of held){assert.equal(h.lesson.module,'listening');assert.equal(h.weight,0);}
 const expected=held.map(h=>h.id+': objective explanation/weight required.').sort();
 const actual=validateSeed(source).sort();
 assert.deepEqual(actual,expected,'Unreconciled importer errors beyond the known listening hold');
 // Exercise the actual map/consumer using approved source Grammar lessons in
 // an isolated, non-imported synthetic fixture. No rewriting of held weights.
 const expectedTags={'grammar.discourse_reference':'discourse-reference','grammar.information_structure':'information-structure','grammar.concession':'concession'};
 for(const [k,v] of Object.entries(expectedTags))assert.equal(tagMap[k],v);
 const grammar=source.lessons.filter(l=>l.activities.some(q=>q.skill_tags.some(t=>Object.hasOwn(expectedTags,t))));
 assert(grammar.length>0);
 const seed=require('../content/academic-seed-v1.json');
 const fixture={...seed,lessons:[...seed.lessons,...grammar],course:{...seed.course,sequence:[...seed.course.sequence,...grammar.map(l=>l.id)]}};
 assert.deepEqual(validateSeed(fixture),[]);
 const bundle=mapSeed(fixture);
 assert.deepEqual(validateContent(bundle),[]);
 let advanced=0;
 for(const l of grammar)for(const q of l.activities)if(q.skill_tags.some(t=>Object.hasOwn(expectedTags,t))){
  const exercise=bundle.exercises.find(e=>e.id===q.id);
  assert(exercise);assert.deepEqual(exercise.subskillTags,q.skill_tags.map(t=>tagMap[t]));assert.equal(exercise.evidence.tag,tagMap[q.skill_tags[0]]);advanced++;
 }
 assert(!require('../content/skills.json').Grammar.some(t=>Object.values(expectedTags).includes(t)),'Do not widen diagnostic coverage implicitly');
 console.log(JSON.stringify({gate:'CURRICULUM1_AUTHORING_PREFLIGHT',result:'KNOWN_HOLD_ONLY_NOT_IMPORTABLE',lessons:source.lessons.length,activities:source.lessons.reduce((n,l)=>n+l.activities.length,0),advancedGrammar:advanced,heldListening:held.length,importable:false}));
 process.exit(0);
}
// Grammar Stage 01 candidate: actual importer, scoring and preserved projections.
if(process.argv[2]==='--grammar-stage01'){
 const base=require('../content/curriculum-1.42.1-candidate.json'),candidate=require('../content/curriculum-1.43.0-candidate.json'),staging=require('../content/batches/grammar-a1a2-stage01-staging.json'),knowledge=require('../content/grammar-knowledge-v23-stage01.json');
 require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
 const {validateSeed,mapSeed,normalizeObjectiveAnswer,tagMap}=require('../domain/academic.ts');
 const {validateContent}=require('../domain/content-model.ts');
 const {academicService,sourceDigest}=require('../application/academic-service.ts');
 const {interactiveReleases}=require('../domain/interactive-release.ts');
 const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts');
 const {formativePracticeCatalog}=require('../domain/formative-practice-catalog.ts');
 const {conversationsFor}=require('../domain/speaking-conversation-pilot.ts');
 const {stage3TransferForUnit}=require('../domain/curriculum2-stage3-delivery.ts');
 const {answerFormat}=require('../domain/answer-format.ts');
 const plain=s=>s.replaceAll('**','').replaceAll('*','').replaceAll('`','').replaceAll('~~','');
 assert.deepEqual(validateSeed(candidate),[]);assert.deepEqual(validateContent(mapSeed(candidate)),[]);
 assert.deepEqual(candidate.lessons.slice(0,265),base.lessons);
 assert.deepEqual(candidate.course.sequence.filter(id=>base.course.sequence.includes(id)),base.course.sequence);
 const newLessons=candidate.lessons.slice(265);assert.equal(newLessons.length,11);
 const rows=newLessons.flatMap(l=>l.activities);assert.equal(rows.length,86);assert.equal(rows.filter(q=>q.type==='single_choice').length,72);assert.equal(rows.filter(q=>q.type==='short_answer').length,14);
 assert.equal(new Set(rows.map(q=>q.id)).size,86);assert.equal(Object.keys(knowledge.extensions).length,8);
 const flatten=b=>typeof b==='string'?b:Array.isArray(b)?b.map(flatten).join(' '):flatten(b.children??[]);
 const compact=s=>plain(s).replace(/\s+/g,'');
 const contains=(block,text)=>assert(compact(flatten(block)).includes(compact(text)),text.slice(0,100));
 for(const [i,l] of staging.lessons.entries()){
  const n=newLessons[i];assert.equal(n.id,l.proposedLessonId);assert.equal(n.title,l.title);assert.deepEqual(n.objectives,l.objectives.map(plain));assert.equal(knowledge.navigation[n.id],l.targetUnitId);
  const sec=knowledge.lessons[n.id].sections;
  for(const key of ['coreEN','helpVI','guidedSelfCheckMarkdown','commonMistakesMarkdown','transferMarkdown','workedExamplesMarkdown','decisionTableMarkdown','context']){
   if(!l.teaching[key])continue;
   for(const line of l.teaching[key].split('\n').filter(x=>x.trim()&&!/^\|[ :|-]+\|$/.test(x))){
    if(line.startsWith('|'))for(const cell of line.split('|').slice(1,-1))contains(sec.flatMap(s=>s.blocks),cell.trim());
    else contains(sec.flatMap(s=>s.blocks),line.replace(/^- /,''));
   }
  }
  for(const [j,q] of l.items.entries()){const a=n.activities[j];assert.equal(a.id,q.proposedItemId);assert.equal(a.prompt,plain(q.promptMarkdown));assert.deepEqual(a.answer,q.answer);assert.equal(a.feedback.explanation_en,plain(q.feedbackMarkdown));assert.equal(a.evidence_weight,1);assert(a.skill_tags.every(t=>tagMap[t]));
   if(q.options)assert.deepEqual(a.options,q.options.map(o=>({id:o.id,text:plain(o.textMarkdown)})));
   else for(const key of q.answer.accepted_answers){assert.equal(normalizeObjectiveAnswer(a,'  '+key.toUpperCase()+'  '),key);assert.notEqual(normalizeObjectiveAnswer(a,key+'.'),key);assert.notEqual(normalizeObjectiveAnswer(a,key+' extra'),key);assert.notEqual(answerFormat(a,'x '+key,'grammar'),'accepted');}
  }
 }
 for(const e of staging.extensions){const ext=knowledge.extensions[e.targetLessonId];assert.equal(ext.title,e.title);for(const t of [e.noteEN,e.helpVI,e.workedContrast,e.selfCheck.prompt,e.selfCheck.reveal])contains(ext.blocks,t);}
 class Store{p=[];a=new Map();e=new Map();states=new Map();async packages(){return structuredClone(this.p)}async addPackage(v){const old=this.p.find(x=>x.version===v.version);if(old){assert.equal(old.digest,v.digest);return}this.p.push(structuredClone(v))}async attempts(o){return structuredClone(this.a.get(o)??[])}async start(o,v){const a=this.a.get(o)??[];if(!a.some(x=>x.id===v.id))a.push(structuredClone(v));this.a.set(o,a)}async saveDraft(o,id,p){const a=this.a.get(o).find(x=>x.id===id);if(a.status==='started')Object.assign(a,structuredClone(p))}async finish(o,v){const a=this.a.get(o).find(x=>x.id===v.id);if(a.status==='started'){Object.assign(a,structuredClone(v));await this.appendEvidence({ownerId:o},v.evidence)}return structuredClone(a)}async readState(s){return this.states.get(s.ownerId)??null}async readEvidence(s){return this.e.get(s.ownerId)??[]}async appendEvidence(s,v){const a=this.e.get(s.ownerId)??[];for(const e of v)if(!a.some(x=>x.id===e.id))a.push(e);this.e.set(s.ownerId,a)}async readAssessments(){return []}async legacyImported(){return true}async markLegacyImported(){}async appendSnapshot(){}}
 const correct=l=>Object.fromEntries(l.activities.map(q=>[q.id,q.answer.correct_option_id??' '+q.answer.accepted_answers[0].toUpperCase()+' ']));
 (async()=>{
  const db=new Store(),owner='synthetic-stage01',svc=academicService(db,db,owner,interactiveReleases);
  let preview=await svc.preview(base);await svc.importPackage(base,preview.token,true);
  const old=base.lessons.find(l=>l.id==='GRA-A1-10');
  let a=await svc.start(old.id,'stage01-baseline-result');await svc.draft(a.id,correct(old));a=await svc.submit(a.id);assert(a.results.every(q=>q.correct));
  const history=structuredClone(await db.attempts(owner)),oldView=await svc.lesson(old.id,base.schema_version);
  preview=await svc.preview(candidate);assert.deepEqual(preview.counts,{add:11,update:0,skip:265,conflict:0});assert.deepEqual(preview.errors,[]);await svc.importPackage(candidate,preview.token,true);
  preview=await svc.preview(candidate);assert.deepEqual(preview.counts,{add:0,update:0,skip:276,conflict:0});await svc.importPackage(candidate,preview.token,true);assert.equal(db.p.length,2);
  assert.deepEqual(await db.attempts(owner),history);assert.deepEqual(await svc.lesson(old.id,base.schema_version),oldView);
  const catalog=await svc.catalog(),formative=formativePracticeCatalog(catalog.version);
  assert.equal(catalog.lessons.length,276);assert.equal(formative.length,32);assert.deepEqual(formative,formativePracticeCatalog(base.schema_version));
  const guide=unitGuideForCatalog([...catalog.lessons,...formative],catalog.course.sequence,catalog.curriculum1Projection);
  assert.equal(guide.units.length,60);assert.equal(guide.mappedLessonCount,308);assert.equal(guide.unmappedLessons.length,0);
  const expectedIds=new Set(newLessons.map(l=>l.id));
  for(const l of staging.lessons){assert(guide.units.find(u=>u.id===l.targetUnitId).lessons.some(x=>x.id===l.proposedLessonId));}
  assert.deepEqual(conversationsFor('SPE-A2-01',candidate.schema_version),conversationsFor('SPE-A2-01',base.schema_version));
  assert.deepEqual(stage3TransferForUnit('B2-U08',candidate.schema_version),stage3TransferForUnit('B2-U08',base.schema_version));
  for(const id of ['LIS-A1-01','LIS-B2-05','SPE-A1-01','SPE-A2-02','PRO-A2-01','PRO-A2-03']){const o=await svc.lesson(id,base.schema_version),n=await svc.lesson(id,candidate.schema_version);assert.deepEqual(n.audio,o.audio);assert.deepEqual(n.pronunciationAudio,o.pronunciationAudio);for(const f of ['phase1Speaking','phase2Speaking','phase1Pronunciation','phase2Pronunciation','interactivePractice','hasGuidedPractice','stage3PrePlayback'])assert.deepEqual(n.lesson[f],o.lesson[f],id+' '+f);}
  for(const l of newLessons){
   const view=await svc.lesson(l.id);assert(view.lesson.activities.every(q=>!('answer' in q)&&!('feedback' in q)));
   let a=await svc.start(l.id,'stage01-correct-'+l.id);await svc.draft(a.id,correct(l));let stored=(await db.attempts(owner)).find(x=>x.id===a.id);assert.deepEqual(stored.answers,correct(l));assert.equal(stored.version,candidate.schema_version);
   a=await svc.submit(a.id);assert(a.results.every(q=>q.correct),l.id);assert.equal(a.evidence.length,l.activities.length);assert.deepEqual(await svc.submit(a.id),a);
   const w=await svc.start(l.id,'stage01-wrong-'+l.id,a.id);
   const wrong=Object.fromEntries(l.activities.map(q=>[q.id,q.options?q.options.find(o=>o.id!==q.answer.correct_option_id).id:'wrong-word']));
   await svc.draft(w.id,wrong);const r=await svc.submit(w.id);assert(r.results.every(q=>q.correct===false),l.id);
  }
  assert.deepEqual((await db.attempts(owner)).filter(a=>history.some(x=>x.id===a.id)),history);
  // Native storage upgrade and Recovery use the actual candidate binding and
  // a synthetic browser profile; no real learner storage is accessed.
  const runtime=require('../infrastructure/browser/local-runtime.ts');
  const recovery=require('../infrastructure/browser/local-recovery.ts');
  const {englishNativeBrowserStore}=require('../infrastructure/browser/lossless-browser-storage.ts');
  const {BrowserLocalAcademicRepository,BrowserLocalLearningRepository}=require('../infrastructure/storage/browser-local-repositories.ts');
  class NativeStorage{
   constructor(limit=20_000_000){this.map=new Map();this.limit=limit}
   get length(){return this.map.size}
   key(i){return [...this.map.keys()][i]??null}
   getItem(k){return this.map.get(k)??null}
   setItem(k,v){const next=new Map(this.map);next.set(k,String(v));if([...next].reduce((n,[key,val])=>n+2*(key.length+val.length),0)>this.limit){const e=Error('quota');e.name='QuotaExceededError';throw e}this.map=next}
   removeItem(k){this.map.delete(k)}
  }
  global.Storage=NativeStorage;
  const native=new NativeStorage(),storage=englishNativeBrowserStore(native),repo=new BrowserLocalAcademicRepository(storage);
  await repo.addPackage({id:base.package_id,version:base.schema_version,digest:await sourceDigest(base),source:base,bundle:mapSeed(base),at:1});
  const nativeSvc=academicService(repo,new BrowserLocalLearningRepository(storage),runtime.LOCAL_OWNER_ID,interactiveReleases);
  let oldDraft=await nativeSvc.start(old.id,'stage01-native-old-draft');await nativeSvc.draft(oldDraft.id,{[old.activities[0].id]:'B'});
  const oldRows=await repo.attempts(runtime.LOCAL_OWNER_ID),beforeNative=new Map(native.map);
  const tight=new NativeStorage([...beforeNative].reduce((n,[k,v])=>n+2*(k.length+v.length),0)+1024);
  tight.map=new Map(beforeNative);global.window={localStorage:tight};
  const paused=await runtime.localAcademicRuntime();assert.match(paused.warning??'',/could not be saved/i);assert.equal((await paused.service.catalog()).version,base.schema_version);assert.deepEqual(tight.map,beforeNative);
  global.window={localStorage:native};
  const upgraded=await runtime.localAcademicRuntime();assert.equal(upgraded.warning,undefined);assert.equal((await upgraded.service.catalog()).version,candidate.schema_version);
  assert.deepEqual(await upgraded.academic.attempts(runtime.LOCAL_OWNER_ID),oldRows);
  for(const [k,v] of beforeNative)if(!k.endsWith(':academic:packages'))assert.equal(native.getItem(k),v);
  const newer=await upgraded.service.start(newLessons[0].id,'stage01-native-new-draft');await upgraded.service.draft(newer.id,correct(newLessons[0]));
  const installed=new Map(native.map);await runtime.localAcademicRuntime();assert.deepEqual(native.map,installed);
  const allRows=await upgraded.academic.attempts(runtime.LOCAL_OWNER_ID),backup=await recovery.exportLocalRecoveryV2();
  const verified=await recovery.verifyLocalRecoveryV2(backup.text);assert.equal(verified.versions,2);assert.equal(verified.attempts,2);
  assert(!(await recovery.previewLocalRecoveryV2(backup.text)).valid);
  const empty=new NativeStorage();global.window={localStorage:empty};const restore=await recovery.previewLocalRecoveryV2(backup.text);assert(restore.valid);
  await recovery.restoreLocalRecoveryV2(backup.text,restore.token,true);
  const restored=await runtime.localAcademicRuntime();assert.deepEqual(await restored.academic.attempts(runtime.LOCAL_OWNER_ID),allRows);
  assert.equal((await restored.service.catalog()).version,candidate.schema_version);
  console.log('PASS: native automatic upgrade, read-only quota fallback, exact old/new drafts, idempotent reload, Recovery V2 into empty synthetic profile.');
  console.log('PASS: Stage01 exact source/86 keys and incorrect responses, 14 trim/casefold, 72 choices by stable ID, 11 add/265 skip, idempotent import/submit, history exact, 8 notes, 60 Units/308 routes, prior projections.');
 })().catch(e=>{console.error(e);process.exitCode=1});return;
}

if(process.argv[2]==='--grammar-final'){
 const base=require('../content/curriculum-1.43.0-candidate.json'),candidate=require('../content/curriculum-1.43.1-candidate.json'),staging=require('../content/batches/grammar-final-approved-delta.json'),knowledge=require('../content/grammar-knowledge-v23-final-1.43.2.json');
 require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
 const {validateSeed,mapSeed,normalizeObjectiveAnswer,tagMap}=require('../domain/academic.ts');
 const {validateContent}=require('../domain/content-model.ts');
 const {academicService,sourceDigest}=require('../application/academic-service.ts');
 const {interactiveReleases}=require('../domain/interactive-release.ts');
 const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts');
 const {formativePracticeCatalog}=require('../domain/formative-practice-catalog.ts');
 const {conversationsFor}=require('../domain/speaking-conversation-pilot.ts');
 const {stage3TransferForUnit}=require('../domain/curriculum2-stage3-delivery.ts');
 const {answerFormat}=require('../domain/answer-format.ts');
 const plain=s=>s.replaceAll('**','').replaceAll('*','').replaceAll('`','').replaceAll('~~','');
 assert.deepEqual(validateSeed(candidate),[]);assert.deepEqual(validateContent(mapSeed(candidate)),[]);
 assert.deepEqual(candidate.lessons.slice(0,276),base.lessons);
 assert.deepEqual(candidate.course.sequence.filter(id=>base.course.sequence.includes(id)),base.course.sequence);
 const newLessons=candidate.lessons.slice(276),rows=newLessons.flatMap(l=>l.activities);
 assert.deepEqual(newLessons,staging.newLessonRecords);assert.equal(rows.length,117);assert.equal(new Set(rows.map(q=>q.id)).size,117);
 assert.equal(candidate.lessons.filter(l=>l.module==='grammar').length,76);
 const old=require('../content/grammar-knowledge-v23-stage01.json');
 for(const k of ['lessons','extensions','navigation']){assert.deepEqual(knowledge[k],{...old[k],...staging.overlayDelta[k]});}
 assert.deepEqual(knowledge.unitRehearsals,staging.overlayDelta.unitRehearsals);assert.deepEqual(knowledge.unitLinks,staging.overlayDelta.unitLinks);
 assert.equal(Object.keys(knowledge.lessons).length,26);assert.equal(Object.keys(knowledge.extensions).length,17);assert.equal(Object.keys(knowledge.unitRehearsals).length,2);
 assert.equal(candidate.lessons.slice(265).flatMap(l=>l.activities).length,203);
 assert.deepEqual(candidate.lessons.slice(0,265),require('../content/curriculum-1.42.1-candidate.json').lessons);
 for(const q of rows){assert.equal(q.evidence_weight,1);assert(q.skill_tags.every(t=>tagMap[t]));if(q.type==='short_answer')for(const key of q.answer.accepted_answers){assert.equal(normalizeObjectiveAnswer(q,'  '+key.toUpperCase()+'  '),key);assert.notEqual(normalizeObjectiveAnswer(q,key+'.'),key);assert.notEqual(normalizeObjectiveAnswer(q,key+' extra'),key);}}
 for(const [k,v] of Object.entries(staging.proposedTagMapAdditions))assert.equal(tagMap[k],v);
 const oldSkills=require('../content/skills.json');assert(Object.values(staging.proposedTagMapAdditions).every(t=>!oldSkills.Grammar.includes(t)));
 class Store{p=[];a=new Map();e=new Map();states=new Map();async packages(){return structuredClone(this.p)}async addPackage(v){const old=this.p.find(x=>x.version===v.version);if(old){assert.equal(old.digest,v.digest);return}this.p.push(structuredClone(v))}async attempts(o){return structuredClone(this.a.get(o)??[])}async start(o,v){const a=this.a.get(o)??[];if(!a.some(x=>x.id===v.id))a.push(structuredClone(v));this.a.set(o,a)}async saveDraft(o,id,p){const a=this.a.get(o).find(x=>x.id===id);if(a.status==='started')Object.assign(a,structuredClone(p))}async finish(o,v){const a=this.a.get(o).find(x=>x.id===v.id);if(a.status==='started'){Object.assign(a,structuredClone(v));await this.appendEvidence({ownerId:o},v.evidence)}return structuredClone(a)}async readState(s){return this.states.get(s.ownerId)??null}async readEvidence(s){return this.e.get(s.ownerId)??[]}async appendEvidence(s,v){const a=this.e.get(s.ownerId)??[];for(const e of v)if(!a.some(x=>x.id===e.id))a.push(e);this.e.set(s.ownerId,a)}async readAssessments(){return []}async legacyImported(){return true}async markLegacyImported(){}async appendSnapshot(){}}
 const correct=l=>Object.fromEntries(l.activities.map(q=>[q.id,q.answer.correct_option_id??' '+q.answer.accepted_answers[0].toUpperCase()+' ']));
 (async()=>{
  const db=new Store(),owner='synthetic-grammar-final',svc=academicService(db,db,owner,interactiveReleases);
  let preview=await svc.preview(base);await svc.importPackage(base,preview.token,true);
  const old=base.lessons.find(l=>l.id==='GRA-A1-15');
  let a=await svc.start(old.id,'grammar-final-baseline-result');await svc.draft(a.id,correct(old));a=await svc.submit(a.id);assert(a.results.every(q=>q.correct));
  const history=structuredClone(await db.attempts(owner)),oldView=await svc.lesson(old.id,base.schema_version);
  preview=await svc.preview(candidate);assert.deepEqual(preview.counts,{add:15,update:0,skip:276,conflict:0});assert.deepEqual(preview.errors,[]);await svc.importPackage(candidate,preview.token,true);
  preview=await svc.preview(candidate);assert.deepEqual(preview.counts,{add:0,update:0,skip:291,conflict:0});await svc.importPackage(candidate,preview.token,true);assert.equal(db.p.length,2);
  assert.deepEqual(await db.attempts(owner),history);assert.deepEqual(await svc.lesson(old.id,base.schema_version),oldView);
  const catalog=await svc.catalog(),formative=formativePracticeCatalog(catalog.version);
  assert.equal(catalog.lessons.length,291);assert.equal(formative.length,32);assert.deepEqual(formative,formativePracticeCatalog(base.schema_version));
  const guide=unitGuideForCatalog([...catalog.lessons,...formative],catalog.course.sequence,catalog.curriculum1Projection);
  assert.equal(guide.units.length,60);assert.equal(guide.mappedLessonCount,323);assert.equal(guide.unmappedLessons.length,0);
  const expectedIds=new Set(newLessons.map(l=>l.id));
  for(const [id,unit] of Object.entries(knowledge.navigation)){assert(guide.units.find(u=>u.id===unit).lessons.some(x=>x.id===id));}
  assert.deepEqual(conversationsFor('SPE-A2-01',candidate.schema_version),conversationsFor('SPE-A2-01',base.schema_version));
  assert.deepEqual(stage3TransferForUnit('B2-U08',candidate.schema_version),stage3TransferForUnit('B2-U08',base.schema_version));
  for(const id of ['LIS-A1-01','LIS-B2-05','SPE-A1-01','SPE-A2-02','PRO-A2-01','PRO-A2-03']){const o=await svc.lesson(id,base.schema_version),n=await svc.lesson(id,candidate.schema_version);assert.deepEqual(n.audio,o.audio);assert.deepEqual(n.pronunciationAudio,o.pronunciationAudio);for(const f of ['phase1Speaking','phase2Speaking','phase1Pronunciation','phase2Pronunciation','interactivePractice','hasGuidedPractice','stage3PrePlayback'])assert.deepEqual(n.lesson[f],o.lesson[f],id+' '+f);}
  for(const l of newLessons){
   const view=await svc.lesson(l.id);assert(view.lesson.activities.every(q=>!('answer' in q)&&!('feedback' in q)));
   let a=await svc.start(l.id,'grammar-final-correct-'+l.id);await svc.draft(a.id,correct(l));let stored=(await db.attempts(owner)).find(x=>x.id===a.id);assert.deepEqual(stored.answers,correct(l));assert.equal(stored.version,candidate.schema_version);
   a=await svc.submit(a.id);assert(a.results.every(q=>q.correct),l.id);assert.equal(a.evidence.length,l.activities.length);assert.deepEqual(await svc.submit(a.id),a);
   const w=await svc.start(l.id,'grammar-final-wrong-'+l.id,a.id);
   const wrong=Object.fromEntries(l.activities.map(q=>[q.id,q.options?q.options.find(o=>o.id!==q.answer.correct_option_id).id:'wrong-word']));
   await svc.draft(w.id,wrong);const r=await svc.submit(w.id);assert(r.results.every(q=>q.correct===false),l.id);
  }
  assert.deepEqual((await db.attempts(owner)).filter(a=>history.some(x=>x.id===a.id)),history);
  // Native storage upgrade and Recovery use the actual candidate binding and
  // a synthetic browser profile; no real learner storage is accessed.
  const runtime=require('../infrastructure/browser/local-runtime.ts');
  const recovery=require('../infrastructure/browser/local-recovery.ts');
  const {englishNativeBrowserStore}=require('../infrastructure/browser/lossless-browser-storage.ts');
  const {BrowserLocalAcademicRepository,BrowserLocalLearningRepository}=require('../infrastructure/storage/browser-local-repositories.ts');
  class NativeStorage{
   constructor(limit=20_000_000){this.map=new Map();this.limit=limit}
   get length(){return this.map.size}
   key(i){return [...this.map.keys()][i]??null}
   getItem(k){return this.map.get(k)??null}
   setItem(k,v){const next=new Map(this.map);next.set(k,String(v));if([...next].reduce((n,[key,val])=>n+2*(key.length+val.length),0)>this.limit){const e=Error('quota');e.name='QuotaExceededError';throw e}this.map=next}
   removeItem(k){this.map.delete(k)}
  }
  global.Storage=NativeStorage;
  const native=new NativeStorage(),storage=englishNativeBrowserStore(native),repo=new BrowserLocalAcademicRepository(storage);
  await repo.addPackage({id:base.package_id,version:base.schema_version,digest:await sourceDigest(base),source:base,bundle:mapSeed(base),at:1});
  const nativeSvc=academicService(repo,new BrowserLocalLearningRepository(storage),runtime.LOCAL_OWNER_ID,interactiveReleases);
  let oldDraft=await nativeSvc.start(old.id,'grammar-final-native-old-draft');await nativeSvc.draft(oldDraft.id,{[old.activities[0].id]:'B'});
  const oldRows=await repo.attempts(runtime.LOCAL_OWNER_ID),beforeNative=new Map(native.map);
  const tight=new NativeStorage([...beforeNative].reduce((n,[k,v])=>n+2*(k.length+v.length),0)+1024);
  tight.map=new Map(beforeNative);global.window={localStorage:tight};
  const paused=await runtime.localAcademicRuntime();assert.match(paused.warning??'',/could not be saved/i);assert.equal((await paused.service.catalog()).version,base.schema_version);assert.deepEqual(tight.map,beforeNative);
  global.window={localStorage:native};
  const upgraded=await runtime.localAcademicRuntime();assert.equal(upgraded.warning,undefined);assert.equal((await upgraded.service.catalog()).version,candidate.schema_version);
  assert.deepEqual(await upgraded.academic.attempts(runtime.LOCAL_OWNER_ID),oldRows);
  for(const [k,v] of beforeNative)if(!k.endsWith(':academic:packages'))assert.equal(native.getItem(k),v);
  const newer=await upgraded.service.start(newLessons[0].id,'grammar-final-native-new-draft');await upgraded.service.draft(newer.id,correct(newLessons[0]));
  const installed=new Map(native.map);await runtime.localAcademicRuntime();assert.deepEqual(native.map,installed);
  const allRows=await upgraded.academic.attempts(runtime.LOCAL_OWNER_ID),backup=await recovery.exportLocalRecoveryV2();
  const verified=await recovery.verifyLocalRecoveryV2(backup.text);assert.equal(verified.versions,2);assert.equal(verified.attempts,2);
  assert(!(await recovery.previewLocalRecoveryV2(backup.text)).valid);
  const empty=new NativeStorage();global.window={localStorage:empty};const restore=await recovery.previewLocalRecoveryV2(backup.text);assert(restore.valid);
  await recovery.restoreLocalRecoveryV2(backup.text,restore.token,true);
  const restored=await runtime.localAcademicRuntime();assert.deepEqual(await restored.academic.attempts(runtime.LOCAL_OWNER_ID),allRows);
  assert.equal((await restored.service.catalog()).version,candidate.schema_version);
  console.log('PASS: native automatic upgrade, read-only quota fallback, exact old/new drafts, idempotent reload, Recovery V2 into empty synthetic profile.');
  console.log('PASS: Final delta exact 117 keys and incorrect responses, 15 add/276 skip, all 203 cumulative items, 19 notes/bridges, 60 Units/323 routes, history exact and prior projections.');
 })().catch(e=>{console.error(e);process.exitCode=1});return;
}


// Batch 01 candidate preflight: real importer/model checks, exact media, no active alias or learner writes.
if(process.argv[2]==='--curriculum2-batch01'){
 const base=require('../content/curriculum-1.40.1-candidate.json');
 const candidate=require('../content/curriculum-1.41.0-candidate.json');
 const wrapper=require('../content/batches/curriculum2-a1-a2-audio-batch01-cumulative-staging.json');
 const delta=require('../content/batches/curriculum2-a1-a2-audio-batch01-integration.json');
 const previousBinding=require('../content/interactive-1.40.1.json');
 const binding=require('../content/interactive-1.41.0.json');
 const nav=require('../content/sle-unit-navigation-map-v1.json');
 const rights=require('../content/audio-rights-register.json');
 const manifest=require('../content/foundation-audio.json');
 const path=require('node:path'),root=path.resolve(__dirname,'..');
 const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
 const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 const digest=v=>hash(JSON.stringify(canonical(v)));
 assert.equal(delta.importAuthorized,false);assert.equal(delta.releaseAuthorized,false);
 assert.equal(wrapper.status,'STAGING_ONLY_NOT_IMPORTABLE_NOT_RELEASED');
 assert.deepEqual(candidate,wrapper.curriculum);
 assert.equal(candidate.schema_version,'1.41.0');
 assert.equal(candidate.lessons.length,250);assert.equal(candidate.lessons.flatMap(l=>l.activities).length,1586);
 assert.deepEqual(candidate.lessons.slice(0,base.lessons.length),base.lessons);
 assert.deepEqual(candidate.course.sequence.filter(id=>base.course.sequence.includes(id)),base.course.sequence);
 assert.deepEqual(candidate.lessons.slice(base.lessons.length),delta.lessons);
 assert.equal(new Set(candidate.course.sequence).size,250);
 assert(Buffer.byteLength(JSON.stringify(candidate),'utf8')<5_000_000);
 require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
 const {validateSeed,mapSeed}=require('../domain/academic.ts');
 const {validateContent}=require('../domain/content-model.ts');
 const {resolveListeningAudio}=require('../domain/foundation-audio.ts');
 assert.deepEqual(validateSeed(candidate),[]);
 const bundle=mapSeed(candidate);assert.deepEqual(validateContent(bundle),[]);
 assert.equal(bundle.lessons.length,250);assert.equal(bundle.exercises.length,1586);
 assert.equal(digest(base),previousBinding.packageDigest);
 assert.equal(digest(candidate),binding.packageDigest);
 assert.equal(digest(binding.manifest),binding.manifestDigest);
 assert.equal(binding.manifest.baseVersion,base.schema_version);assert.equal(binding.manifest.baseDigest,previousBinding.packageDigest);
 assert.equal(binding.manifest.version,candidate.schema_version);
 for(const key of ['groups','phase1'])assert.deepEqual(binding.manifest[key],previousBinding.manifest[key]);
 assert.deepEqual(binding.manifest.guidedGroups.slice(0,previousBinding.manifest.guidedGroups.length),previousBinding.manifest.guidedGroups);
 const repairGroups=binding.manifest.guidedGroups.slice(previousBinding.manifest.guidedGroups.length);
 assert.equal(repairGroups.length,6);
 const candidateMedia=require('../content/foundation-audio-1.41.0.json');
 assert.deepEqual(Object.keys(candidateMedia).sort(),delta.insertions.map(x=>x.id).sort());
 for(const l of candidate.lessons)assert.equal(binding.lessonDigests[l.id],digest(l),l.id+' exact lesson digest');
 const priorAssignments=Object.assign({},...Object.entries(nav).filter(([k])=>k==='baseline'||k.startsWith('conditional_')||k.startsWith('confirmed_')&&k!=='confirmed_curriculum2_batch01').map(([,v])=>v));
 assert.deepEqual(nav.confirmed_curriculum2_batch01,Object.fromEntries(delta.insertions.map(x=>[x.id,x.unit])));
 for(const step of delta.insertions){
  assert(!priorAssignments[step.id]);assert.equal(candidate.course.sequence.indexOf(step.id),candidate.course.sequence.indexOf(step.after)+1);
  const l=candidate.lessons.find(row=>row.id===step.id),a=delta.plannedListeningManifest[step.id];
  assert.equal(a.rights_status,'APPROVED_EXACT_SLE_WEBSITE_USE');assert.equal(l.audio_asset.transcript_reveal,'after_submission');assert.equal(l.audio_asset.requires_real_playback,true);
  const row={source:a.source,url:a.url,duration:a.duration,sha256:a.sha256};
  assert.deepEqual(candidateMedia[l.id],row);
  const sync=require('../media-staging/curriculum2/'+l.id.toLowerCase()+'.sync.json');
  const ranges=[],lines=[];
  let previous;
  for(const part of sync.sentences){
   const {speaker,text,speechStartSec:start,speechEndSec:end}=part;
   assert(start>=(ranges.at(-1)?.[1]??0)&&start<end&&end<=row.duration);
   if(speaker&&speaker===previous){
    ranges.at(-1)[1]=end;lines[lines.length-1]+=' '+text;
   }else{ranges.push([start,end]);lines.push(speaker?speaker+': '+text:text)}
   previous=speaker;
  }
  assert.equal(lines.join(previous?'\n':' '),row.source,l.id);
  assert.deepEqual(require('../content/batch01-replay.json')[l.id],{url:row.url,dialogue:!!previous,ranges});
  assert.deepEqual(resolveListeningAudio(l.id,l.audio_asset.source_text,candidateMedia[l.id]),row);
  const repair=repairGroups.find(g=>g.lessonId===l.id);
  assert(repair&&repair.evidence_weight===0&&repair.placement==='post-submit-or-separate-guided');
  assert.deepEqual(repair.relatedSourceIds,l.activities.map(q=>q.id));
  assert.equal(resolveListeningAudio(l.id,l.audio_asset.source_text+' ',row),null);
  assert(!manifest[l.id],'active manifest must remain unchanged in this staged preflight');
  const publicPath='public'+a.url;
  const right=rights.entries.find(x=>x.asset_path===publicPath);
  assert(right&&right.release_clearance==='APPROVED');assert.equal(right.sha256,a.sha256);
  const bytes=fs.readFileSync(path.join(root,publicPath));
  assert.equal(hash(bytes),a.sha256);assert(bytes.equals(fs.readFileSync(path.join(root,a.staging_path))));
 }
 for(const a of delta.pronunciation.items){
  assert.equal(a.rights_status,'APPROVED_EXACT_SLE_WEBSITE_USE');
  assert.equal(a.evidence_weight,0);assert.equal(a.oral_proficiency_weight,0);assert.match(a.activation,/^HOLD/);
  assert.equal(hash(fs.readFileSync(path.join(root,a.staging_path))),a.sha256);
  assert(!rights.entries.some(r=>r.sha256===a.sha256),'held clip must not enter public rights inventory');
 }
 // Exercise actual services against synthetic in-memory data, without writing learner storage.
 (async()=>{
  const {academicService,sourceDigest}=require('../application/academic-service.ts');
  const {interactiveReleases,requireBinding}=require('../domain/interactive-release.ts');
  const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts');
  const {resolvePilotLesson,pilotEvidenceDisposition}=require('../domain/interactive-pilot-runtime.ts');
  const pkg=(s,d,bundle)=>({id:s.package_id,version:s.schema_version,digest:d,source:s,bundle,at:1});
  const oldPkg=pkg(base,previousBinding.packageDigest,mapSeed(base)),newPkg=pkg(candidate,binding.packageDigest,bundle);
  const rows=[oldPkg];const attempts=new Map();const deny=()=>{throw Error('Unexpected learner write')};
  const repo={packages:async()=>rows.slice(),addPackage:async()=>deny(),attempts:async()=>Array.from(attempts.values()),start:async(_,a)=>attempts.set(a.id,a),saveDraft:async()=>deny(),finish:async()=>deny(),approve:async()=>deny()};
  const service=academicService(repo,{},'synthetic-batch01',interactiveReleases);
  const preview=await service.preview(candidate);assert.deepEqual(preview.errors,[]);assert.deepEqual(preview.counts,{add:6,update:0,skip:244,conflict:0});
  await assert.rejects(()=>service.importPackage(candidate,preview.token,false));
  await assert.rejects(()=>requireBinding(candidate.schema_version,'0'.repeat(64),interactiveReleases,sourceDigest));
  const oldView=await service.lesson('LIS-A1-01',base.schema_version);
  rows.push(newPkg);
  const catalog=await service.catalog();assert.equal(catalog.version,candidate.schema_version);assert.equal(catalog.curriculum1Projection,candidate.schema_version);
  const guide=unitGuideForCatalog(catalog.lessons,catalog.course.sequence,catalog.curriculum1Projection);
  assert.equal(guide.mappedLessonCount,250);assert.equal(guide.unmappedLessons.length,0);
  assert.equal(unitGuideForCatalog(catalog.lessons,catalog.course.sequence,base.schema_version).mappedLessonCount,244);
  for(const step of delta.insertions){
   assert(guide.units.find(u=>u.id===step.unit).lessons.some(l=>l.id===step.id));
   const view=await service.lesson(step.id,candidate.schema_version),l=candidate.lessons.find(x=>x.id===step.id),m=candidateMedia[step.id];
   assert.deepEqual(view.audio,{url:m.url,duration:m.duration});assert.equal(view.lesson.hasGuidedPractice,true);
   assert(!Object.hasOwn(view.lesson,'audio_asset'));assert(view.lesson.activities.every(q=>!Object.hasOwn(q,'answer')&&!Object.hasOwn(q,'feedback')));
   const a=await service.start(step.id,'synthetic-'+step.id);
   await assert.rejects(()=>service.guidedPractice(a.id));await assert.rejects(()=>service.transcript(a.id));await assert.rejects(()=>service.submit(a.id),/audio playback/i);
   const prior={...a,status:'scored',playbackCompleted:true,results:l.activities.map(q=>({id:q.id,correct:true}))};attempts.set(a.id,prior);
   const guided=await service.guidedPractice(a.id);assert.equal(guided.groups.length,1);assert.equal(guided.groups[0].evidence_weight,0);
   assert.equal((await service.transcript(a.id)).text,m.source);
   const pilot=await resolvePilotLesson(interactiveReleases,newPkg,step.id,sourceDigest);
   assert.equal(pilotEvidenceDisposition(pilot,{...a,id:a.id+'-retake'},l.activities[0],[prior]),'repeat-practice');
  }
  assert.deepEqual(await service.lesson('LIS-A1-01',base.schema_version),oldView);
  for(const id of ['SPE-A1-01','SPE-A2-02','PRO-A2-01','PRO-A2-03']){
   const before=await service.lesson(id,base.schema_version),after=await service.lesson(id,candidate.schema_version);
   for(const field of ['phase1Speaking','phase2Speaking','phase1Pronunciation','phase2Pronunciation','interactivePractice','hasGuidedPractice'])assert.deepEqual(after.lesson[field],before.lesson[field],id+' '+field);
  }
  console.log(JSON.stringify({gate:'CURRICULUM2_BATCH01_CANDIDATE_PREFLIGHT',result:'PASS_NOT_RELEASE',lessons:250,activities:1586,priorInteractiveGroups:18,newGuidedGroups:6,media:16,importAuthorized:false,releaseAuthorized:false}));
 })().catch(e=>{console.error(e);process.exitCode=1});
 return;
}
const {source,manifest}=require('../scripts/active-release.cjs').verifyActiveRelease();
const historical=[
  ["content/curriculum-1.33.0-candidate.json","363c96cc76d3670285aa05a46b58a2085b4345be"],
  [
    "content/batches/f2-bulk12-a1a2b1-12-lessons-v125-draft.json",
    "82cbfb238bf227c180cc9a00462bb32fc98ab24f"
  ],
  [
    "content/batches/grammar-b1-wave2a.json",
    "49387f854f527fe4e708b4f6a3cd588843b25588"
  ],
  [
    "content/batches/grammar-b1-wave2b.json",
    "688bb5afa5c407c9b883e0b2646b7ba858214d1a"
  ],
  [
    "content/batches/grammar-b1-wave2c.json",
    "1fe86299a8bcfb12b0272d1d3aa41b752a0478a9"
  ],
  [
    "content/batches/listening-writing-density-wave2.json",
    "89a1161e607f73dc9445b2e88ef2ceb859b5a45e"
  ],
  [
    "content/batches/v120-c1c2-first-pilot-draft.json",
    "45033a8f97c60962bd65cf651e77d801c5b532a4"
  ],
  [
    "content/batches/vocab-reading-b1-density-wave1.json",
    "ccda8faa3c9e917fdfb6ba161bb1d5fc56c48d57"
  ],
  [
    "content/batches/vocab-reading-listening-density-wave6.json",
    "c1f909709c69a193178d2938a53d64618a17a806"
  ],
  [
    "content/curriculum-1.1.0-candidate.json",
    "84d90b6c2d150bcb88cede98cea6ead4534d8fd8"
  ],
  [
    "content/curriculum-1.10.0-candidate.json",
    "5759874c56d277e6825aecafc848baefc961946a"
  ],
  [
    "content/curriculum-1.11.0-candidate.json",
    "e8843f370361614ebd622ae501f80573423a90fd"
  ],
  [
    "content/curriculum-1.12.0-candidate.json",
    "ce24d5787ab02036404b5aae2c3da6673d9efdc7"
  ],
  [
    "content/curriculum-1.13.0-candidate.json",
    "9ab922e5adc1d1393a8a31eba33954a044dcebc5"
  ],
  [
    "content/curriculum-1.14.0-candidate.json",
    "68de8e1f6d1ed16d513679419227be63b66e795d"
  ],
  [
    "content/curriculum-1.15.0-candidate.json",
    "4cdfa75f07686aa1c9ebbd7c5548684969b275d6"
  ],
  [
    "content/curriculum-1.16.0-candidate.json",
    "d9cfb880fb110257545a3d19f32557c7ea7e34d6"
  ],
  [
    "content/curriculum-1.17.0-candidate.json",
    "b97253b39b86fbefaa2cdaf72975225dfef8be84"
  ],
  [
    "content/curriculum-1.18.0-candidate.json",
    "2f93506f673d9a82372750921fa69cbbae1ea353"
  ],
  [
    "content/curriculum-1.18.1-candidate.json",
    "7c4a9f1186fd11c47b8e1ee2951e5aad908102a3"
  ],
  [
    "content/curriculum-1.19.0-candidate.json",
    "ebfeeb87a683df09abbd18e09f14c304b7fc2e77"
  ],
  [
    "content/curriculum-1.2.0-candidate.json",
    "be78d802a0508118a0e76533f4684c7ea50e5f2e"
  ],
  [
    "content/curriculum-1.20.0-candidate.json",
    "55eb811c99ba5afeaf7e623ce5afe871c2a144ec"
  ],
  [
    "content/curriculum-1.21.0-candidate.json",
    "8538b4f516f6045d4b5a921ba7b5a0bd06ac20e7"
  ],
  [
    "content/curriculum-1.22.0-candidate.json",
    "e6b3e3a99f5ce06ac8c68b40905e93732583389e"
  ],
  [
    "content/curriculum-1.23.0-candidate.json",
    "b97c4d54524aab1d1de36504551a9962b9181467"
  ],
  [
    "content/curriculum-1.24.0-candidate.json",
    "eb1a34cf0c50d0a1e7857f2c94736818a37a76d9"
  ],
  [
    "content/curriculum-1.25.0-candidate.json",
    "eb6016669023b4a4d75df7278408da1e60894369"
  ],
  [
    "content/curriculum-1.26.0-candidate.json",
    "bb53bcc1e64de546e1363f5ba6d5ac7f57f8e32c"
  ],
  [
    "content/curriculum-1.27.0-candidate.json",
    "9bd52aba940d4eec734c54c0606cae241b18cf0a"
  ],
  [
    "content/curriculum-1.28.0-candidate.json",
    "9d931a6930b8cd3ed918db1fa22e8708b7a9f884"
  ],
  [
    "content/curriculum-1.28.1-candidate.json",
    "ef69d4a9d4ed13fb3de7702ce6600e062c1039f2"
  ],
  [
    "content/curriculum-1.6.0-candidate.json",
    "be7d147906238145f865bb058e639b166409ca7f"
  ],
  [
    "content/curriculum-1.6.1-candidate.json",
    "56e839ae16acac9558e98e8a96c5528efcede3d9"
  ],
  [
    "content/curriculum-1.7.0-candidate.json",
    "e02bba5d86f94e88954b09909e8850e95a6f82b9"
  ],
  [
    "content/curriculum-1.8.0-candidate.json",
    "fb9c37b3df6d657713eec44a706a80304a2351c0"
  ],
  [
    "content/curriculum-1.9.0-candidate.json",
    "9acbd7eb9769a354b76db1e1c0532e50c5941133"
  ],
  [
    "content/review-packets/EN-GRA-B1-W2A-20261004.md",
    "ecb1bf384de72097be0eea8586514eab39be47d9"
  ],
  [
    "content/review-packets/EN-GRA-B1-W2B-20261004.md",
    "64ec399cbf25d58711564bc8eda4e96c72c7e2e1"
  ],
  [
    "content/review-packets/EN-GRA-B1-W2C-20261004.md",
    "294200183b4d2815f3c9be1ca731d882a7158c5a"
  ],
  [
    "content/review-packets/EN-LIS-WRI-DENSITY-W2-20261004.md",
    "77c69c1bf830db6704a384e5878b4b7c40afb330"
  ],
  [
    "content/review-packets/EN-VOC-REA-B1-DENSITY-W1-20261004.md",
    "031a0e8b77d866586d8947b4da040823c3624827"
  ],
  [
    "content/review-packets/EN-VOC-REA-LIS-DENSITY-W6-20261008.md",
    "fa112a5c2fa9629498cdb2377eacaccc8663cd6f"
  ],
  [
    "content/review-packets/SLE_C1C2_FIRST_PILOT_NOTEBOOKLM_REVIEW_20261104.md",
    "9fb89c81c2a30474d35830a3448182098c2e6e9e"
  ]
];
for(const [file,expected] of historical){const bytes=fs.readFileSync(file);assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected,file+' historical source changed');}
require.extensions['.ts']=(mod,name)=>mod._compile(ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true}}).outputText,name);
const {validateSeed,mapSeed}=require('../domain/academic.ts');
const {validateContent}=require('../domain/content-model.ts');
const {createOptionOrder,orderedOptions,validateOptionOrder}=require('../domain/option-order.ts');
assert.deepEqual(validateSeed(source),[]);assert.deepEqual(validateContent(mapSeed(source)),[]);
const lessons=new Set(),items=new Set();let objective=0;
for(const l of source.lessons){assert(!lessons.has(l.id));lessons.add(l.id);
 const order=createOptionOrder(l.activities,()=>0);validateOptionOrder(l.activities,{version:manifest.version,optionOrder:order});
 for(const q of l.activities){assert(!items.has(q.id));items.add(q.id);
  if(q.type==='single_choice'){const options=orderedOptions(q,{optionOrder:order});assert.equal(options.length,q.options.length);assert.deepEqual(options.map(o=>o.id).sort(),q.options.map(o=>o.id).sort());assert(options.some(o=>o.id===q.answer.correct_option_id));objective++;}
 }
}
assert.equal(lessons.size,manifest.lessons);assert.equal(items.size,manifest.activities);
const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts');
const {matchesCurriculum1Package}=require('../domain/curriculum1-knowledge-projection.ts');
if(['1.34.0','1.35.0','1.36.0','1.37.0','1.38.0','1.39.0','1.40.0','1.40.1','1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(manifest.version)){
 assert(matchesCurriculum1Package(manifest.version,manifest.canonicalSha256),'Exact package projection must be active');
 const catalog=source.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes}));
 const guide=unitGuideForCatalog(catalog,source.course.sequence,manifest.version);
 assert.equal(guide.units.length,60);assert.equal(guide.units.filter(u=>u.available).length,60);
 assert.equal(guide.mappedLessonCount,catalog.length);assert.equal(guide.unmappedLessons.length,0);
 const mapped=guide.units.flatMap(u=>u.lessons);
 assert.equal(new Set(mapped.map(l=>l.id)).size,catalog.length);
 assert(mapped.every(l=>catalog.find(x=>x.id===l.id)===l),'No duplicate learner history');
 assert.equal(unitGuideForCatalog(catalog,source.course.sequence,manifest.version,null).mappedLessonCount<catalog.length,true,'Unverified package cannot activate extended mapping');
}

console.log(JSON.stringify({gate:'CURRENT_CURRICULUM_INTEGRITY',result:'PASS',version:manifest.version,lessons:lessons.size,activities:items.size,objective,historicalSources:historical.length}));
