'use strict';
// Issue #65 — data-derived coverage of current curriculum, no hard-coded subset-only PASS.
// Place in sites-p0-phase-a-20260926/tests and run with `node tests/current-curriculum-audio-readiness.cjs`.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
// Explicit preflight of the isolated integration input. Never runs as a
// substitute for active-release or browser/player QA; never writes public files.
if(process.argv[2]==='--curriculum1-staging'){
  const workingPath=process.argv[3];
  assert(workingPath&&process.argv.length===4,'Supply the exact working authoring JSON path');
  const digest=(algorithm,bytes)=>crypto.createHash(algorithm).update(bytes).digest('hex');
  const gitBlob=bytes=>digest('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]));
  // Git's object header ends with one NUL byte, not a printable escape.
  assert.equal(gitBlob(Buffer.alloc(0)),'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391','Git blob hashing self-check');
  const input=JSON.parse(fs.readFileSync(path.join(root,'content/curriculum-working-media-integrated.json'),'utf8'));
  const workingBytes=fs.readFileSync(workingPath);
  assert.equal(gitBlob(workingBytes),input.working_blob,'exact authoring source blob');
  assert.equal(input.release_authorized,false);assert.equal(input.import_authorized,false);
  const working=JSON.parse(workingBytes).curriculum,lessons=working.lessons.filter(l=>l.module==='listening');
  assert.equal(lessons.length,Object.keys(input.lesson_manifest).length);
  for(const l of lessons){
    const entry=input.lesson_manifest[l.id];
    assert(entry,l.id+' missing candidate manifest');
    const recordings=[entry,...(entry.revisions??[])];
    assert.equal(new Set(recordings.map(row=>row.source)).size,recordings.length,l.id+' duplicate script');
    assert.equal(new Set(recordings.map(row=>row.url)).size,recordings.length,l.id+' duplicate recording URL');
    assert.equal(recordings.filter(row=>row.source===l.audio_asset.source_text).length,1,l.id+' exact script');
    assert.equal(l.audio_asset.requires_real_playback,true);assert.equal(l.audio_asset.transcript_reveal,'after_submission');
  }
  const verifyBytes=fs.readFileSync(path.join(root,'media-staging/curriculum1/VERIFICATION.json'));
  assert.equal(gitBlob(verifyBytes),input.verification_blob,'exact verification record');
  const verify=JSON.parse(verifyBytes);
  const ownerBytes=fs.readFileSync(path.join(root,'..','docs/curriculum/SLE_CURRICULUM_1_AUDIO_OWNER_RIGHTS_DECISION_20261128.md'));
  assert.equal(gitBlob(ownerBytes),input.owner_decision_blob,'exact owner permission');
  const owner=ownerBytes.toString('utf8');
  assert.equal(input.staged_assets.length,verify.assets.length);assert.equal(input.staged_assets.length,input.rights_additions.length);
  assert.equal(new Set(input.staged_assets.map(a=>a.id)).size,input.staged_assets.length);
  assert.equal(new Set(input.staged_assets.map(a=>a.target_path)).size,input.staged_assets.length);
  const baseline=fs.readFileSync(path.join(root,'content/foundation-audio.json'));
  assert.equal(gitBlob(baseline),input.baseline_manifest_blob,'active manifest unchanged');
  const baselineRights=fs.readFileSync(path.join(root,'content/audio-rights-register.json'));
  assert.equal(gitBlob(baselineRights),input.baseline_rights_blob,'active rights unchanged');
  let lessonsStaged=0,transfersStaged=0,sidecars=0,bytesTotal=0;
  for(const a of input.staged_assets){
    assert.match(a.id,/^(?:LIS-[ABC][12]-[0-9]+|[ABC][12]-U[0-9]+-TRANSFER-[0-9]+)$/);
    assert.equal(a.file,a.id+'-v1.mp3');assert.equal(a.source_path,'media-staging/curriculum1/'+a.file);assert.equal(a.target_path,'public/foundation-audio/'+a.file);
    const b=verify.assets.find(x=>x.id===a.id),rights=input.rights_additions.find(x=>x.asset_path===a.target_path);
    assert(b&&rights,a.id+' receipt/rights missing');
    assert.equal(b.git_blob_sha1,a.git_blob_sha1);assert.equal(b.bytes,a.bytes);assert.equal(b.sha256,a.sha256);
    assert.equal(rights.release_clearance,'OWNER_WEBSITE_USE_APPROVED_EXACT_SHA_ONLY');assert.equal(rights.owner_audio_qa,'PASS');
    assert.equal(rights.sha256,a.sha256);assert.equal(rights.git_blob_sha1,a.git_blob_sha1);assert(owner.includes(a.sha256));
    const lessonRow=input.lesson_manifest[a.id],transferRow=input.transfer_manifest[a.id];
    assert(Boolean(lessonRow)!==Boolean(transferRow),a.id+' manifest partition');
    const row=lessonRow??transferRow;
    assert.equal(row.sha256,a.sha256);assert.equal(row.duration,b.container_seconds);assert.equal(row.url,'/'+a.target_path.slice('public/'.length));
    if(transferRow){assert.equal(transferRow.evidence_weight,0);assert.match(transferRow.delivery_status,/^HOLD_/);transfersStaged++;}else lessonsStaged++;
    assert(!fs.existsSync(path.join(root,a.target_path)),a.id+' staging must not be public');
    const bytes=fs.readFileSync(path.join(root,a.source_path));
    assert.equal(bytes.length,a.bytes);assert.equal(gitBlob(bytes),a.git_blob_sha1);assert.equal(digest('sha256',bytes),a.sha256);
    assert(bytes.subarray(0,3).toString('ascii')==='ID3'||(bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0),a.id+' invalid MP3 header');
    bytesTotal+=bytes.length;
    if(b.sidecar_git_blob_sha1){
      assert.equal(b.sidecar,a.id+'-v1.json');const side=fs.readFileSync(path.join(root,'media-staging/curriculum1',b.sidecar));
      assert.equal(gitBlob(side),b.sidecar_git_blob_sha1);assert.equal(digest('sha256',side),b.sidecar_sha256);sidecars++;
    }
  }
  // Exact additional Owner approval, 2026-12-05, Issue #112 / 7428355112.
  // The original 17-record approval stays immutable; recovered original producer metadata is linked to its exact prior Git evidence.
  const additional={
    'LIS-B1-04':{file:'LIS-B1-04-v2',sha:'5dde5cf6514d40c37dd4e04d0c1dd21b43fefbc722fba700e3278c8dae017a51',side:'85cf49b2517811e76bd3e6f755b5b04f27894f66',seconds:84.576},
    'VOC-A1-03-TRANSFER-01':{file:'VOC-A1-03-TRANSFER-01-v1',sha:'d2b0559afc5d279bc7cf16f63ad0680de2a3dae4dbe161d83474c24b960b127c',side:'5563f9c6f60f382c540c0b915caab179cad41211',seconds:6.048}
  };
  assert.equal(input.staged_assets.length,17,'original scoped approval inventory');
  assert.deepEqual(input.pending_assets.map(a=>a.id).sort(),Object.keys(additional).sort(),'exact additional approval inventory');
  const all=[...input.staged_assets,...input.pending_assets];
  for(const key of ['id','source_path','target_path','sha256'])assert.equal(new Set(all.map(a=>a[key])).size,all.length,'duplicate '+key);
  const oldManifest=JSON.parse(baseline),oldRights=JSON.parse(baselineRights).entries;
  for(const a of input.pending_assets){
    const expected=additional[a.id],isRevision=a.id==='LIS-B1-04';
    assert.equal(a.sha256,expected.sha);assert.equal(a.sidecar_git_blob_sha1,expected.side);
    assert.equal(a.container_seconds,expected.seconds);
    assert.equal(a.release_clearance,'OWNER_WEBSITE_USE_APPROVED_EXACT_SHA_ONLY');
    assert.equal(a.owner_audio_qa,'PASS');assert.equal(a.approved_on,'2026-12-05');
    assert.equal(a.owner_decision_quote,'Đồng ý sử dụng.');
    assert.equal(a.rights_decision_ref,'Owner reply in SLE conversation to exact two-file website-use request recorded at https://github.com/TMA2015/self-learning-english/issues/112#issuecomment-7427253808');
    assert.equal(a.academic_packet_blob,'748d8d4f1eb4af623c3d86c4b0d849aa9506d07b');
    assert.equal(a.delivery_status,'HOLD_PLAYER_PACKAGE');
    assert.equal(a.source_path,'media-staging/curriculum1-pending/'+expected.file+'.mp3');
    assert.equal(a.sidecar_path,'media-staging/curriculum1-pending/'+expected.file+'.json');
    assert.equal(a.target_path,'public/foundation-audio/'+expected.file+'.mp3');
    assert(!fs.existsSync(path.join(root,a.target_path)),a.id+' must not be public');
    assert(!oldRights.some(row=>row.asset_path===a.target_path),a.id+' must not be in active rights');
    const bytes=fs.readFileSync(path.join(root,a.source_path)),sideBytes=fs.readFileSync(path.join(root,a.sidecar_path)),side=JSON.parse(sideBytes);
    assert.equal(bytes.length,a.bytes);assert.equal(gitBlob(bytes),a.git_blob_sha1);assert.equal(digest('sha256',bytes),a.sha256);
    assert(bytes.subarray(0,3).toString('ascii')==='ID3'||(bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0),a.id+' invalid MP3 header');
    assert.equal(gitBlob(sideBytes),a.sidecar_git_blob_sha1);
    assert.equal(side.sha256,a.sha256);assert.equal(side.duration_seconds,a.decoded_seconds);
    assert.equal(side.source_text_sha256,a.source_text_sha256);
    assert.equal(digest('sha256',Buffer.from(side.source_text,'utf8')),a.source_text_sha256);
    assert.equal(side.owner_audio_qa,'PENDING','producer receipt must remain original');
    if(isRevision){
      const old=oldManifest[a.id],entry=input.lesson_manifest[a.id];
      assert.equal(entry.revisions?.length,1);
      const {revisions,...historical}=entry,row=revisions[0];
      assert.deepEqual(historical,old,'historical recording must remain byte-equivalent as metadata');
      assert(old&&row);assert.equal(old.url,a.historical_url);
      assert.equal(old.url,'/foundation-audio/LIS-B1-04-v1.mp3');
      assert.notEqual(old.source,a.source);assert.notEqual(old.url,row.url);
      assert.equal(oldRights.find(r=>r.asset_path==='public'+old.url)?.sha256,a.historical_sha256);
      assert.equal(a.historical_sha256,'4f515a56283db80d5342f4b6ce408b65d7a1888db6dad5b39d6c046d1c28511d');
      assert.equal(row.source,a.source);assert.equal(row.sha256,a.sha256);assert.equal(row.duration,a.container_seconds);assert.equal(row.url,'/'+a.target_path.slice('public/'.length));
      assert.equal(a.source.replace(/^Nina: /gm,'A: ').replace(/^Omar: /gm,'B: ').replace(/\n\n/g,'\n').replaceAll('Ms Patel','Miz Patel'),side.source_text);
      lessonsStaged++;
    }else{
      assert.equal(a.evidence_weight,0);assert.equal(a.source,side.source_text);
      assert(!input.lesson_manifest[a.id],'optional route is not a Listening lesson');
      const route=input.transfer_manifest[a.id];
      assert(route);assert.equal(route.lesson_id,'VOC-A1-03');assert.equal(route.evidence_weight,0);
      assert.equal(route.delivery_status,'HOLD_PLAYER_PACKAGE');assert.equal(route.source,a.source);
      assert.equal(route.sha256,a.sha256);assert.equal(route.duration,a.container_seconds);assert.equal(route.url,'/'+a.target_path.slice('public/'.length));
      transfersStaged++;
    }
    bytesTotal+=bytes.length;sidecars++;
  }
  assert.equal(lessonsStaged+transfersStaged,19);
  assert.equal(sidecars,19);
  assert.equal(Object.keys(input.transfer_manifest).length,6);
  const lessonRecordings=Object.values(input.lesson_manifest).flatMap(row=>[row,...(row.revisions??[])]);
  assert.equal(lessonRecordings.length,lessons.length+1,'retain only the approved extra historical revision');
  assert.equal(new Set([...lessonRecordings,...Object.values(input.transfer_manifest)].map(row=>row.url)).size,lessonRecordings.length+6,'manifest URLs must not collide');
  for(const [id,old] of Object.entries(oldManifest)){
    const {revisions,...historical}=input.lesson_manifest[id];
    assert.deepEqual(historical,old,id+' historical manifest changed');
    if(id!=='LIS-B1-04')assert.equal(revisions,undefined,id+' unexpected revision');
  }
  console.log(JSON.stringify({result:'STAGING_BYTE_PARITY_PASS_NOT_RELEASE',lessons:lessons.length,lessonsStaged,transfersStaged,sidecars,bytesTotal,decode:'prior receipt only',player:'NOT_TESTED',release:false}));
  process.exit(0);
}
const {source:curriculum,manifest:activeRelease}=require('../scripts/active-release.cjs').verifyActiveRelease();
const rights=require('../content/audio-rights-register.json');
const rightsByPath=new Map(rights.entries.map(e=>[e.asset_path,e]));
const listeningManifest = {...require('../content/foundation-audio.json')};
for(const version of (['1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(activeRelease.version)?['1.41.0','1.42.0']:activeRelease.version==='1.41.0'?['1.41.0']:[])){
 for(const [id,recording] of Object.entries(require('../content/foundation-audio-'+version+'.json'))){
  assert(!Object.hasOwn(listeningManifest,id),'Audio overlay must not overwrite a historical recording: '+id);
  listeningManifest[id]=recording;
 }
}
const ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f);
const {listeningRecordings,resolveListeningAudio}=require('../domain/foundation-audio.ts');
const pronunciationManifest = require('../content/pronunciation-audio.json');
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
assert.equal(curriculum.schema_version,activeRelease.version);
assert.equal(curriculum.lessons.length,activeRelease.lessons);
const listening = curriculum.lessons.filter(l => l.module === 'listening');
const pronunciation = curriculum.lessons.filter(l => l.module === 'pronunciation');
assert(listening.length>0&&pronunciation.length>0,'Active audio domains must be represented');
function validateAudio(lesson, entry, family, expectedSource) {
  assert(entry, `${lesson.id} missing ${family} manifest entry`);
  const currentSource = family === 'Listening' ? entry.source : entry.source_text;
  assert.deepEqual(currentSource, expectedSource, `${lesson.id} source mismatch`);
  assert(Number.isFinite(entry.duration) && entry.duration > 0, `${lesson.id} missing duration`);
  assert.equal(lesson.module, family.toLowerCase());
  const expectedPrefix = family === 'Listening' ? 'foundation-audio' : 'pronunciation-audio';
  const prefix='/'+expectedPrefix+'/'+lesson.id+'-v';
  assert(entry.url.startsWith(prefix)&&/^[1-9][0-9]*\.mp3$/.test(entry.url.slice(prefix.length)),`${lesson.id} invalid audio path`);
  const asset = path.join(root, 'public', entry.url.slice(1));
  assert(fs.existsSync(asset), `${lesson.id} MP3 not found`);
  const bytes = fs.readFileSync(asset);
  assert(bytes.length >= (family==='Listening'?10000:4000), `${lesson.id} MP3 too short`);
  assert(bytes.subarray(0,3).toString('ascii') === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0), `${lesson.id} invalid MP3 header`);
  const record=rightsByPath.get('public'+entry.url);
  assert(record&&record.release_clearance==='APPROVED',`${lesson.id} missing audio rights`);
  assert.equal(sha256(bytes),record.sha256,`${lesson.id} audio differs from rights record`);
  if (entry.sha256) {
    assert.match(entry.sha256, /^[a-f0-9]{64}$/, `${lesson.id} invalid sha256 format`);
    assert.equal(sha256(bytes), entry.sha256, `${lesson.id} bytes differ from manifest sha256`);
  }
}
for (const lesson of listening) {
  assert.equal(lesson.audio_asset?.requires_real_playback, true, `${lesson.id}: playback requirement changed`);
  assert.equal(lesson.audio_asset?.transcript_reveal, 'after_submission', `${lesson.id}: transcript must remain protected`);
  const entry=listeningManifest[lesson.id];
  const recordings=listeningRecordings(lesson.id,entry);
  assert(recordings.length>0,lesson.id+' invalid or ambiguous recording manifest');
  // Validate every retained recording, not only the active curriculum script.
  for(const recording of recordings)validateAudio(lesson,recording,'Listening',recording.source);
  validateAudio(lesson,resolveListeningAudio(lesson.id,lesson.audio_asset.source_text,entry),'Listening',lesson.audio_asset.source_text);
}
// Verified turn replay is optional practice: exact recording and reviewed gaps only.
{
 const {verifiedWholeTrackReplay,dictationWholeTrackExtension,buildWholeTrackDictationSheet,checkDictationAnswers}=require('../domain/listening-dictation.ts');
 const replay=require('../content/listening-dictation-verified-replay.json');
 const resolved=new Set();
 for(const lesson of listening){
  const recording=resolveListeningAudio(lesson.id,lesson.audio_asset.source_text,listeningManifest[lesson.id]);
  const spec=dictationWholeTrackExtension(lesson.id);
  if(!spec||!recording||spec.url!==recording.url)continue;
  const source=recording.source;
  const actual=verifiedWholeTrackReplay(lesson.id,source,recording.url);
  assert.deepEqual(actual,replay[lesson.id],lesson.id+' replay eligibility');
  assert.equal(verifiedWholeTrackReplay(lesson.id,source+' ',recording.url),undefined);
  assert.equal(verifiedWholeTrackReplay(lesson.id,source,recording.url+'?modified'),undefined);
  if(actual){
   resolved.add(lesson.id);
   assert.equal(actual.duration,recording.duration);
   assert.equal(actual.sha256,sha256(fs.readFileSync(path.join(root,'public',recording.url.slice(1)))));
   assert.equal(actual.textOffsets.length,actual.rangesMs.length+1);
  }
  for(const mode of ['light','focus']){
   const sheet=buildWholeTrackDictationSheet(source,lesson.id,mode);
   const expected=spec.gaps.map(([offset,length,light],index)=>({id:'G'+String(index+1).padStart(2,'0'),answer:source.slice(offset,offset+length),light})).filter(g=>mode==='focus'||g.light).map(({id,answer},index)=>({id,answer,ordinal:index+1}));
   assert.deepEqual(sheet.gaps.map(({id,answer,ordinal})=>({id,answer,ordinal})),expected,lesson.id+' reviewed gaps unchanged');
   assert.equal(sheet.lines.map(line=>line.displayText).join(''),source);
   assert(checkDictationAnswers(sheet,Object.fromEntries(expected.map(g=>[g.id,g.answer]))).every(g=>g.correct));
   if(actual)assert.equal(sheet.lines.length,actual.rangesMs.length);
  }
 }
 assert.deepEqual([...resolved].sort(),Object.keys(replay).sort(),'All verified replay records bind to the active recordings');
}
const {pronunciationModelReplay}=require('../domain/pronunciation-model-replay.ts');
const stage4PronunciationIds=new Set(['PRO-A2-01','PRO-A2-02','PRO-A2-03','PRO-B1-01','PRO-B1-02']);
let pronunciationExamples=0;
for (const lesson of pronunciation) {
  assert.equal(lesson.audio_model?.requires_real_playback, true, `${lesson.id}: playback requirement changed`);
  assert(Array.isArray(lesson.audio_model?.text), `${lesson.id}: invalid ordered model text`);
  const entry=pronunciationManifest[lesson.id];
  validateAudio(lesson, entry, 'Pronunciation', lesson.audio_model.text);
  const replay=pronunciationModelReplay({url:entry.url,duration:entry.duration});
  if(!stage4PronunciationIds.has(lesson.id)&&!entry.replay)continue;
  assert.ok(replay,`${lesson.id}: exact example replay`);
  assert.deepEqual(replay.examples,lesson.audio_model.text);
  assert.equal(replay.sha256,sha256(fs.readFileSync(path.join(root,'public',entry.url.slice(1)))));
  assert.equal(replay.rangesMs.length,replay.examples.length);
  assert.equal(pronunciationModelReplay({url:entry.url+'?other',duration:entry.duration}),undefined);
  assert.equal(pronunciationModelReplay({url:entry.url,duration:entry.duration+1}),undefined);
  for(const mutate of [
   x=>{x.replay.sha256='0'.repeat(64)},
   x=>{x.replay.source_text[0]+=' changed'},
   x=>{x.replay.ranges_ms[1][0]+=1},
   x=>{x.replay.ranges_ms.pop()}
  ]){
   const changed=JSON.parse(JSON.stringify(entry));mutate(changed);
   assert.equal(pronunciationModelReplay({url:entry.url,duration:entry.duration},{[lesson.id]:changed}),undefined);
  }
  if(stage4PronunciationIds.has(lesson.id))pronunciationExamples+=replay.examples.length;
}
assert.equal(pronunciationExamples,29,'All original Pronunciation model examples covered');
// Integrated Writing audio is not an extra Listening lesson or score.
const integrated=curriculum.lessons.filter(l=>l.module==='writing'&&l.audio_asset?.requires_real_playback);
if(integrated.length){
 const media=require('../content/c2-writing-media.json');
 assert.equal(integrated.length,1);
 const lesson=integrated[0];
 assert.equal(lesson.id,media.lessonId);assert.equal(lesson.activities[0].id,media.activityId);
 assert.equal(lesson.activities[0].evidence_weight,0);
 assert.equal(lesson.audio_asset.source_text,media.source);
 assert.equal(lesson.audio_asset.transcript_reveal,'after_submission');
 assert.equal(media.transferId,'C2-U10-TRANSFER-01');
 assert.equal(media.url,'/foundation-audio/'+media.transferId+'-v1.mp3');
 assert(Number.isFinite(media.duration)&&media.duration>0);
 assert.match(media.sha256,/^[a-f0-9]{64}$/);
 const bytes=fs.readFileSync(path.join(root,'public',media.url.slice(1)));
 assert(bytes.length>=10000);assert.equal(sha256(bytes),media.sha256);
 const record=rightsByPath.get('public'+media.url);
 assert(record&&record.release_clearance==='APPROVED');assert.equal(record.sha256,media.sha256);
 assert(!lesson.explanation.en.includes(media.source.slice(0,80)),'Recording-only transcript leaked in learner explanation');
}
// A released manifest must cover exactly the active lessons. Future staged
// media can be integrated only with the separately reviewed candidate, not
// by allowing an unexplained extra entry in this active release gate.
assert.deepEqual(Object.keys(listeningManifest).sort(),listening.map(l=>l.id).sort());
assert.deepEqual(Object.keys(pronunciationManifest).sort(),pronunciation.map(l=>l.id).sort());
// Pure synthetic revision cases: no new recording or approval is claimed.
const id='LIS-B1-04',old={source:'old exact script',url:'/foundation-audio/LIS-B1-04-v1.mp3',duration:80.457143},next={source:'revised exact script',url:'/foundation-audio/LIS-B1-04-v2.mp3',duration:82,sha256:'a'.repeat(64)},entry={...old,revisions:[next]};
const r=resolveListeningAudio,l=listeningRecordings;
assert.equal(r(id,old.source,old),old);assert.equal(r(id,next.source,old),null);assert.equal(r(id,old.source,entry),entry);assert.equal(r(id,next.source,entry),next);assert.equal(r(id,next.source+' ',entry),null);assert.equal(r(id,undefined,entry),null);assert.equal(r('LIS-B1-05',old.source,entry),null);assert.equal(l(id,entry).length,2);
for(const revision of [{...next,source:old.source},{...next,url:old.url},{...next,sha256:undefined},{...next,sha256:'wrong'},{...next,duration:0},{...next,url:'https://external.test/x.mp3'},{...next,url:'/foundation-audio/LIS-B1-05-v2.mp3'}]){assert.equal(r(id,old.source,{...old,revisions:[revision]}),null)}
assert.deepEqual(l(id,{...old,revisions:{}}),[]);assert.equal(r(id,old.source,{...old,duration:NaN}),null);assert.equal(r(id,'',entry),null);
console.log(JSON.stringify({result:'PASS',curriculum:curriculum.schema_version,listening:listening.length,pronunciation:pronunciation.length,integratedWriting:integrated.length,allRequiredAudioVerified:true,revisionSelectionVerified:true}));