// Focused Batch A checks only. Does not run the assessment simulation suite.
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','domain/academic.ts','application/academic-service.ts','--outDir','.sites-runtime/academic-tests','--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck'],{stdio:'inherit'});fs.writeFileSync('.sites-runtime/academic-tests/package.json','{"type":"commonjs"}');
const {academicService}=require('../.sites-runtime/academic-tests/application/academic-service.js');const {validateSeed,mapSeed}=require('../.sites-runtime/academic-tests/domain/academic.js');const seed=require('../content/academic-seed-v1.json');
class Store{p=[];a=new Map();e=new Map();states=new Map();async packages(){return structuredClone(this.p)}async addPackage(v){const old=this.p.find(x=>x.version===v.version);if(old){assert.equal(old.digest,v.digest);return}this.p.push(structuredClone(v))}async attempts(o){return structuredClone(this.a.get(o)??[])}async start(o,v){const a=this.a.get(o)??[];if(!a.some(x=>x.id===v.id))a.push(structuredClone(v));this.a.set(o,a)}async saveDraft(o,id,p){const a=this.a.get(o).find(x=>x.id===id);if(a.status==='started')Object.assign(a,structuredClone(p))}async finish(o,v){const a=this.a.get(o).find(x=>x.id===v.id);if(a.status==='started'){Object.assign(a,structuredClone(v));await this.appendEvidence({ownerId:o},v.evidence)}return structuredClone(a)}async approve(o,v){const a=this.a.get(o).find(x=>x.id===v.id);if(a.status==='pending_review'){Object.assign(a,structuredClone(v));await this.appendEvidence({ownerId:o},v.evidence)}return structuredClone(a)}async readState(s){return this.states.get(s.ownerId)??null}async readEvidence(s){return this.e.get(s.ownerId)??[]}async appendEvidence(s,v){const a=this.e.get(s.ownerId)??[];for(const e of v)if(!a.some(x=>x.id===e.id))a.push(e);this.e.set(s.ownerId,a)}async readAssessments(){return []}async legacyImported(){return true}async markLegacyImported(){}async appendSnapshot(){} }
(async()=>{const db=new Store(),s=academicService(db,db,'a'),other=academicService(db,db,'b');assert.deepEqual(validateSeed(seed),[]);assert.equal(mapSeed(seed).lessons.length,13);let p=await s.preview(seed);assert.equal(p.counts.add,13);await assert.rejects(()=>s.importPackage(seed,p.token,false));await s.importPackage(seed,p.token,true);p=await s.preview(seed);assert.deepEqual(p.counts,{add:0,update:0,skip:13,conflict:0});await s.importPackage(seed,p.token,true);assert.equal((await s.catalog()).lessons.length,13);assert.equal(db.p.length,1);
 const modified=structuredClone(seed);modified.lessons[0].title+=' changed';assert.equal((await s.preview(modified)).counts.conflict,13);modified.schema_version='1.0.1';const update=await s.preview(modified);assert.equal(update.counts.update,1);assert.equal(update.counts.skip,12);assert(validateSeed({...seed,learner:{}}).length);const nested=structuredClone(seed);nested.lessons[0].student_profile={name:'not content'};assert(validateSeed(nested).length);assert(validateSeed({...seed,lessons:[{}]}).length);
 let a=await s.start('GRA-A2-01','test-attempt-grammar');const answers=Object.fromEntries(seed.lessons[0].activities.map(q=>[q.id,q.answer.correct_option_id??q.answer.accepted_answers[0]]));await s.draft(a.id,answers);a=await s.submit(a.id);assert(a.results.every(r=>r.correct));const count=db.e.get('a').length;await s.submit(a.id);assert.equal(db.e.get('a').length,count);await assert.rejects(()=>s.draft(a.id,{}));await assert.rejects(()=>other.submit(a.id));assert.equal((await other.catalog()).attempts.length,0);
 const retake=await s.start('GRA-A2-01','test-attempt-retake');await s.draft(retake.id,{...answers,'GRA-A2-01-Q1':'B'});assert.equal((await s.submit(retake.id)).results[0].correct,false);assert.equal(db.a.get('a')[0].results[0].correct,true);
 const listening=await s.start('LIS-A2-01','test-attempt-listening');await assert.rejects(()=>s.submit(listening.id));await assert.rejects(()=>s.transcript(listening.id));const played=await s.play(listening.id);await assert.rejects(()=>s.play(listening.id,played.token));assert.equal((await s.skipListening(listening.id)).status,'unassessed');assert(!(db.e.get('a')??[]).some(e=>e.skill==='Listening'));
 const writing=await s.start('WRI-A2-01','test-attempt-writing');await s.draft(writing.id,{'WRI-A2-01-Q1':'B','WRI-A2-01-Q2':'B','WRI-A2-01-Q3':'Hello Sam. We can meet on Saturday at ten. Take the bus to the garden. We can water the plants.'});assert.equal((await s.submit(writing.id)).status,'pending_review');assert(!(db.e.get('a')??[]).some(e=>e.skill==='Writing'));const revision=await s.start('WRI-A2-01','test-attempt-revision',writing.id);assert.equal(revision.rootId,writing.id);const rubric=seed.rubrics['RUBRIC-WRITING-A2'];const reviewed=await s.approve(writing.id,'The time and travel details are clear. Add a greeting and check your ending.',Object.fromEntries(rubric.criteria.map(k=>[k,3])),true);assert.equal(reviewed.status,'approved');assert(reviewed.evidence.every(e=>!e.level&&e.mode!=='ai'));
 const speaking=await s.start('SPE-A2-01','test-attempt-speaking');await s.draft(speaking.id,{'SPE-A2-01-Q1':'B','SPE-A2-01-Q2':'I will talk about my school day.'});assert.equal((await s.submit(speaking.id)).status,'pending_review');await assert.rejects(()=>s.approve(speaking.id,'A planning note is not audio.',Object.fromEntries(seed.rubrics['RUBRIC-SPEAKING-A2'].criteria.map(k=>[k,3])),true));assert(!(db.e.get('a')??[]).some(e=>e.skill==='Speaking'));
 const candidate=require('../content/curriculum-1.34.0-candidate.json'),fresh=new Store(),curr=academicService(fresh,fresh,'owner'),foreign=academicService(fresh,fresh,'other');
 const check=await curr.preview(candidate);assert.equal(check.errors.length,0);await curr.importPackage(candidate,check.token,true);
 const listeningLesson=candidate.lessons.find(l=>l.id==='LIS-A2-07'),writingLesson=candidate.lessons.find(l=>l.id==='WRI-A2-07');
 const la=await curr.start(listeningLesson.id,'test-linked-listening');await curr.draft(la.id,Object.fromEntries(listeningLesson.activities.map(q=>[q.id,q.answer.correct_option_id])));
 const ticket=await curr.play(la.id);await assert.rejects(()=>curr.play(la.id,ticket.token));
 // Synthetic clock only for service contract test; actual playback tested in Chromium.
 const realNow=Date.now;try{Date.now=()=>realNow()+60000;await curr.play(la.id,ticket.token);}finally{Date.now=realNow;}
 const now=Date.now;let listened;try{Date.now=()=>now()+60000;listened=await curr.submit(la.id);}finally{Date.now=now;}
 assert.equal(listened.status,'scored');
 const wa=await curr.start(writingLesson.id,'test-linked-writing');await curr.draft(wa.id,{[writingLesson.activities[0].id]:'Synthetic response.'});
 await assert.rejects(()=>curr.submit(wa.id,'missing-listening-id'));
 await assert.rejects(()=>foreign.submit(wa.id,la.id));
 await assert.rejects(()=>curr.submit(wa.id,la.id)); // Listening submission timestamp is in the future.
 const clock=Date.now;let ws;try{Date.now=()=>clock()+120000;ws=await curr.submit(wa.id,la.id);}finally{Date.now=clock;}
 assert.equal(ws.linkedListeningAttemptId,la.id);assert.equal(ws.status,'pending_review');assert.equal(ws.evidence.length,0);
 assert.deepEqual(await curr.submit(wa.id,'wrong-replacement'),ws);
 // Current exact release package, real academic service, isolated store and synthetic clock.
 const active=require('../content/active-curriculum.json'),{interactiveReleases}=require('../.sites-runtime/academic-tests/domain/interactive-release.js');
 const latestStore=new Store(),latest=academicService(latestStore,latestStore,'current-owner',interactiveReleases);
 const preview=await latest.preview(active);assert.deepEqual(preview.errors,[]);await latest.importPackage(active,preview.token,true);
 const listeningScope=active.lessons.filter(l=>l.module==='listening');assert.equal(listeningScope.length,41);
 for(const target of [...listeningScope,active.lessons.find(l=>l.id==='WRI-C2-05')]){
  const view=await latest.lesson(target.id,active.schema_version);
  assert.equal(view.version,active.schema_version);assert.equal(view.lesson.id,target.id);
  assert.ok(view.audio?.duration>0&&fs.existsSync('public'+view.audio.url),'exact active audio source '+target.id);
 }
 console.log('PASS: verified common audio service source for 41 Listening lessons + WRI-C2-05');
 const l=active.lessons.find(l=>l.id==='LIS-A2-07');
 const completeAnswers=Object.fromEntries(l.activities.map(q=>[q.id,q.answer.correct_option_id??q.answer.accepted_answers[0]]));
 const firstId=l.activities[0].id,attempt=await latest.start(l.id,'current-listening-guard');
 await latest.draft(attempt.id,completeAnswers);
 await assert.rejects(()=>latest.submit(attempt.id),/Finish genuine audio playback/);
 assert.equal((await latest.catalog()).attempts.find(a=>a.id===attempt.id).status,'started');
 assert.equal((await latestStore.readEvidence({ownerId:'current-owner'})).length,0);
 const token=await latest.play(attempt.id);
 const beforeBadToken=structuredClone((await latestStore.attempts('current-owner')).find(a=>a.id===attempt.id));
 for(const invalid of ['',null,'wrong-ticket',123])await assert.rejects(()=>latest.play(attempt.id,invalid),/Playback was not completed/);
 assert.deepEqual((await latestStore.attempts('current-owner')).find(a=>a.id===attempt.id),beforeBadToken,'invalid completion must not start a new ticket or mark completed');
 await assert.rejects(()=>latest.play(attempt.id,token.token),/Playback was not completed/);

 const originalClock=Date.now;try{Date.now=()=>originalClock()+60000;await latest.play(attempt.id,token.token);}finally{Date.now=originalClock;}
 for(const partial of [Object.fromEntries(Object.entries(completeAnswers).filter(([id])=>id!==firstId)),{...completeAnswers,[firstId]:'  '}]){
  await latest.draft(attempt.id,partial);
  const before=structuredClone((await latestStore.attempts('current-owner')).find(a=>a.id===attempt.id));
  await assert.rejects(()=>latest.submit(attempt.id),/Answer each question/);
  assert.deepEqual((await latestStore.attempts('current-owner')).find(a=>a.id===attempt.id),before);
  assert.equal((await latestStore.readEvidence({ownerId:'current-owner'})).length,0);
 }
 await latest.draft(attempt.id,completeAnswers);
 const scored=await latest.submit(attempt.id);
 assert.equal(scored.status,'scored');assert(scored.results.every(r=>r.correct===true));assert(scored.evidence.length>0);
 const beforeEvidence=await latestStore.readEvidence({ownerId:'current-owner'});
 const retry=await latest.start(l.id,'current-listening-retake',attempt.id);
 await latest.draft(retry.id,completeAnswers);
 await assert.rejects(()=>latest.submit(retry.id),/Finish genuine audio playback/);
 assert.deepEqual(await latestStore.readEvidence({ownerId:'current-owner'}),beforeEvidence);
 assert.deepEqual((await latestStore.attempts('current-owner')).find(a=>a.id===attempt.id),scored);
 console.log('PASS: active Listening service rejects unplayed, missing and whitespace responses; retake resets audio, prior score and evidence preserved (synthetic clock).');
 console.log('PASS: linked Writing submission service, owner isolation, invalid/future proof, immutable selection (synthetic clock).');
 console.log(JSON.stringify({lessons:13,domains:7,path:1,secondImport:p.counts,versionConflict:true,updatePreview:true,scoring:true,idempotence:true,retake:true,accountIsolation:true,noPlaybackNoScore:true,transcriptGuard:true,revisionHistory:true,pendingNoWritingSpeakingProficiency:true,liveAI:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
