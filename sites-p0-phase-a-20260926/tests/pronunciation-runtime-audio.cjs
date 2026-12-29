// Focused Batch A checks only. Does not run the assessment simulation suite.
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','domain/academic.ts','application/academic-service.ts','domain/pronunciation-formative-r1.ts','domain/formative-practice-catalog.ts','domain/unit-guide-60.ts','--outDir','.sites-runtime/pronunciation-runtime-tests','--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck'],{stdio:'inherit'});fs.writeFileSync('.sites-runtime/pronunciation-runtime-tests/package.json','{"type":"commonjs"}');
const {academicService}=require('../.sites-runtime/pronunciation-runtime-tests/application/academic-service.js');const {validateSeed,mapSeed}=require('../.sites-runtime/pronunciation-runtime-tests/domain/academic.js');const seed=require('../content/academic-seed-v1.json');
class Store{p=[];a=new Map();e=new Map();states=new Map();async packages(){return structuredClone(this.p)}async addPackage(v){const old=this.p.find(x=>x.version===v.version);if(old){assert.equal(old.digest,v.digest);return}this.p.push(structuredClone(v))}async attempts(o){return structuredClone(this.a.get(o)??[])}async start(o,v){const a=this.a.get(o)??[];if(!a.some(x=>x.id===v.id))a.push(structuredClone(v));this.a.set(o,a)}async saveDraft(o,id,p){const a=this.a.get(o).find(x=>x.id===id);if(a.status==='started')Object.assign(a,structuredClone(p))}async finish(o,v){const a=this.a.get(o).find(x=>x.id===v.id);if(a.status==='started'){Object.assign(a,structuredClone(v));await this.appendEvidence({ownerId:o},v.evidence)}return structuredClone(a)}async approve(o,v){const a=this.a.get(o).find(x=>x.id===v.id);if(a.status==='pending_review'){Object.assign(a,structuredClone(v));await this.appendEvidence({ownerId:o},v.evidence)}return structuredClone(a)}async readState(s){return this.states.get(s.ownerId)??null}async readEvidence(s){return this.e.get(s.ownerId)??[]}async appendEvidence(s,v){const a=this.e.get(s.ownerId)??[];for(const e of v)if(!a.some(x=>x.id===e.id))a.push(e);this.e.set(s.ownerId,a)}async readAssessments(){return []}async legacyImported(){return true}async markLegacyImported(){}async appendSnapshot(){} }
(async()=>{
 const db=new Store(),s=academicService(db,db,'local-fixture'),pkg=require('../content/curriculum-1.15.0-candidate.json'),manifest=require('../content/pronunciation-audio.json');
 const p=await s.preview(pkg);assert.deepEqual(p.errors,[]);await s.importPackage(pkg,p.token,true);
 for(const id of ['PRO-A2-01','PRO-A2-02','PRO-A2-03','PRO-B1-01','PRO-B1-02']){
  const before=JSON.stringify(db);const v=await s.lesson(id);assert.equal(JSON.stringify(db),before);
  assert.deepEqual(v.pronunciationAudio,{url:manifest[id].url,duration:manifest[id].duration});assert.equal(v.audio,null);
  assert(fs.existsSync('public'+v.pronunciationAudio.url));assert(v.lesson.activities.every(q=>!q.answer&&!q.feedback));
  const a=await s.start(id,'fixture-'+id);const snapshot=JSON.stringify(db);
  await s.lesson(id,a.version);await assert.rejects(()=>s.play(a.id),/No audio available/);assert.equal(JSON.stringify(db),snapshot);
  assert.equal((await db.attempts('local-fixture')).find(x=>x.id===a.id).playbackCompleted,undefined);
  const l=pkg.lessons.find(l=>l.id===id);await s.draft(a.id,Object.fromEntries(l.activities.map(q=>[q.id,q.type==='extended_response'?'My own planning note':q.answer.correct_option_id??q.answer.accepted_answers[0]])));
  const result=await s.submit(a.id);assert.equal(result.status,'pending_review');assert.equal(result.evidence.length,0);
  for(const q of l.activities.filter(q=>q.type==='extended_response'))assert.equal(q.evidence_weight,0);
 }
 const pro=db.p[0].source.lessons.find(l=>l.id==='PRO-A2-03');pro.module='speaking';assert.equal((await s.lesson(pro.id)).pronunciationAudio,null);pro.module='pronunciation';pro.audio_model.text[0]+=' mismatch';assert.equal((await s.lesson(pro.id)).pronunciationAudio,null);
 pro.id='PRO-UNKNOWN';assert.equal((await s.lesson(pro.id)).pronunciationAudio,null);
 const lis=await s.lesson('LIS-A2-01');const lm=require('../content/foundation-audio.json')['LIS-A2-01'];assert.deepEqual(lis.audio,{url:lm.url,duration:lm.duration});assert.equal(lis.pronunciationAudio,null);
 const a=await s.start('LIS-A2-01','listening-fixture');await assert.rejects(()=>s.submit(a.id));const token=await s.play(a.id);await assert.rejects(()=>s.play(a.id,token.token));await assert.rejects(()=>s.transcript(a.id));
 const ui=fs.readFileSync('app/foundation.tsx','utf8');const block=ui.split('aria-label="Pronunciation model audio"')[1].split('</section>')[0];assert(block.includes('controls'));assert(block.includes('src={pronunciationAudio.url}'));assert(!/onPlay|onEnded|playToken|playbackCompleted|api\(/.test(block));assert(block.includes('No real audio model is available'));assert(block.includes('no automatic pronunciation score'));assert(!ui.includes('Audio word models are not included in this preview'));
 // New reviewed formative-only projection; no package import or assessment record.
 const {pronunciationFormativeEntries,pronunciationFormativeView}=require('../.sites-runtime/pronunciation-runtime-tests/domain/pronunciation-formative-r1.js');
 const {formativePracticeCatalog,isFormativePractice}=require('../.sites-runtime/pronunciation-runtime-tests/domain/formative-practice-catalog.js');
 const {unitGuideForCatalog}=require('../.sites-runtime/pronunciation-runtime-tests/domain/unit-guide-60.js');
 const active=require('../content/curriculum-1.42.1-candidate.json'),record=require('../content/pronunciation-formative-r1.json'),crypto=require('node:crypto');
 const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
 assert.equal(hash('content/review-packets/'+record.sourceFile),record.sourceSha256);
 assert.equal(hash('content/review-packets/'+record.verdictFile),record.verdictSha256);
 const folder='media-staging/pronunciation-pilot-r1-20261228/';
 assert.equal(hash(folder+'PILOT-CUE-CANDIDATE.json'),record.cueManifestSha256);
 const b02=record.b02,b02Folder='media-staging/pronunciation-b02-20261229/';
 assert.equal(hash('content/review-packets/'+b02.sourceFile),b02.sourceSha256);
 assert.equal(hash('content/review-packets/'+b02.verdictFile),b02.verdictSha256);
 assert.equal(hash(b02Folder+'B02-CUE-MANIFEST.json'),b02.cueManifestSha256);
 const b02Tracks=require('../media-staging/pronunciation-b02-20261229/B02-CUE-MANIFEST.json').tracks;
 const lessons=pronunciationFormativeEntries('1.42.1');assert.equal(lessons.length,8);assert.equal(pronunciationFormativeEntries('1.42.0').length,0);
 assert.deepEqual(lessons.map(l=>[l.workKey,l.id,l.unit,l.model.examples.length,l.items.length]),[['PRN-A1-C1','PRO-A1-06','A1-U01',10,6],['PRN-A1-V1','PRO-A1-03','A1-U02',10,6],['PRN-A1-F','PRO-A1-02','A1-U03',12,6],['PRN-A1-S','PRO-A1-04','A1-U05',12,6],['PRN-A1-C2','PRO-A1-05','A1-U07',10,6],['PRN-A2-W','PRO-A2-04','A2-U05',8,6],['PRN-A2-K','PRO-A2-05','A2-U08',11,6],['PRN-B1-L','PRO-B1-03','B1-U04',5,4]]);
 const oldIds=new Set(active.lessons.map(l=>l.id));const extra=formativePracticeCatalog('1.42.1');assert.equal(new Set(extra.map(x=>x.id)).size,extra.length);assert(!extra.some(x=>oldIds.has(x.id)));
 const all=active.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes})).concat(extra);
 assert.equal(all.filter(l=>l.module==='pronunciation').length,13);assert.equal(all.filter(l=>l.module==='speaking').length,30);assert.equal(active.lessons.length,265);assert.equal(active.lessons.flatMap(l=>l.activities).length,1678);
 const guide=unitGuideForCatalog(all,active.course.sequence,'1.42.1');assert.equal(guide.units.length,60);assert.equal(guide.mappedLessonCount,297);assert.equal(guide.unmappedLessons.length,0);
 const {referenceModelCue,soundReference,advancedPronunciationBridge}=require('../.sites-runtime/pronunciation-runtime-tests/domain/pronunciation-formative-r1.js');
 assert.equal(soundReference.groups.length,13);for(const g of soundReference.groups)for(const id of g.lessonIds)assert(all.some(l=>l.id===id&&l.module==='pronunciation'));
 assert(referenceModelCue('sheep','1.42.1'));assert.equal(referenceModelCue('thin','1.42.1').track.url,'/pronunciation-audio/PRO-A1-06-model-v1.mp3');assert(!referenceModelCue('Look','1.42.1'));
 for(const b of record.advancedBridges){assert.equal(advancedPronunciationBridge(b.lessonId).id,b.id);assert(guide.units.find(u=>u.id===b.unit).lessons.some(l=>l.id===b.lessonId));}
 assert.equal(record.advancedBridges.length,3);
 for(const lesson of lessons){
  const isB02=lesson.sourceSha256===b02.sourceSha256;
  const srcText=fs.readFileSync('content/review-packets/'+(isB02?b02.sourceFile:record.sourceFile),'utf8');
  for(const text of [lesson.learn,lesson.vi,lesson.hearDirection,...lesson.selfCheck,lesson.sayAfter])assert(srcText.includes(text),'Unchanged learner-facing source: '+lesson.id);
  for(const item of lesson.items){
   const row=srcText.split('\n').find(line=>line.includes('| '+(isB02?item.id:item.workId)+' |')&&line.endsWith('| '+item.options[0]+' | '+item.options[1]+' | '+item.key+' | '+item.feedback+' |'));assert(row,lesson.id+' exact options/key/feedback '+item.workId);
  }
  assert.equal(lesson.evidenceWeight,0);assert.equal(lesson.oralProficiencyWeight,0);assert.equal(pronunciationFormativeView(lesson).activities.length,0);
  assert(isFormativePractice(lesson.id,'1.42.1'));assert(!isFormativePractice(lesson.id,'1.42.0'));assert(guide.units.find(u=>u.id===lesson.unit).lessons.some(l=>l.id===lesson.id));
  for(const kind of ['model','blind']){
   const track=lesson[kind],media=isB02?b02Folder:folder;assert.equal(hash('public'+track.url),track.sha256);assert.equal(hash(media+track.sourceJson),track.sourceJsonSha256);
   const source=JSON.parse(fs.readFileSync(media+track.sourceJson,'utf8'));const normalize=s=>s.toLowerCase().replace(/[.!?]$/,'');
   assert.deepEqual(source.script.text.split('\n').map(normalize),(kind==='model'?lesson.model.examples:lesson.items.map(q=>q.options[q.key==='A'?0:1])).map(normalize));
   if(isB02){const m=b02Tracks.find(t=>t.workKey===lesson.workKey&&t.kind===kind.toUpperCase());assert.equal(hash(media+track.syncJson),track.syncJsonSha256);assert.equal(track.sha256,m.mp3_sha256);assert.deepEqual(track.rangesMs,m.cues.map(c=>[Math.round(c.start*1000),Math.round(c.end*1000)]));if(kind==='model')assert.deepEqual(lesson.model.examples,source.script.text.split('\n'));}
   const rights=require('../content/audio-rights-register.json').entries.find(e=>e.asset_path==='public'+track.url);assert.equal(rights.sha256,track.sha256);
  }
 }
 assert.equal(lessons.reduce((n,l)=>n+l.model.examples.length,0),78);assert.equal(lessons.reduce((n,l)=>n+l.items.length,0),46);
 console.log('PASS: 8 exact formative Pronunciation lessons, 124 cue ranges, 16 assets and approved source/IDs, no scored records, Unit and curriculum invariants, Sound Reference and bridges.');
 console.log('PASS: pronunciation resolution/parity, safe fallback, no evidence or playback mutation, unchanged Listening token gates, UI controls without scoring callbacks.');
})().catch(e=>{console.error(e);process.exitCode=1});
