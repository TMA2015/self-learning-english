'use strict';
// The Stage 3 content package can be academically sound while the browser
// runtime still bundles an earlier curriculum. Fail closed before release QA
// can report a misleading PASS for an unactivated candidate.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const args=process.argv.slice(2);
assert(args.length===0||(args.length===1&&args[0]==='--source-only'),'Invalid activation QA mode');
const candidate=require('../content/curriculum-1.28.1-candidate.json');
const released=require('../content/curriculum-1.25.0-candidate.json');
const crypto=require('node:crypto');
const candidateBytes=fs.readFileSync(path.join(root,'content/curriculum-1.28.1-candidate.json'));
assert.equal(crypto.createHash('sha1').update('blob '+candidateBytes.length+'\0').update(candidateBytes).digest('hex'),'ef69d4a9d4ed13fb3de7702ce6600e062c1039f2');
assert(candidateBytes.equals(fs.readFileSync(path.join(root,'content/review-packets/curriculum-1.28.1-wording-candidate.json'))),'Activated bytes must equal independently reviewed candidate');
assert.equal(released.schema_version,'1.25.0');
assert.equal(released.lessons.length,154);
assert.equal(released.lessons.reduce((n,l)=>n+l.activities.length,0),1125);
assert.equal(candidate.schema_version,'1.28.1');
assert.equal(candidate.lessons.length,176);
assert.equal(candidate.lessons.reduce((n,l)=>n+l.activities.length,0),1224);
assert.deepEqual(candidate.lessons.slice(0,released.lessons.length),released.lessons,
 'v1.28.1 must not modify any of the 154 released v1.25 lessons');
assert.deepEqual(candidate.course.sequence.slice(0,released.course.sequence.length),released.course.sequence,
 'v1.28.1 must preserve the exact released v1.25 course sequence');
for(const [id,oldRubric] of Object.entries(released.rubrics))
 assert.deepEqual(candidate.rubrics[id],oldRubric,'Released rubric modified: '+id);
assert.deepEqual(Object.keys(candidate.rubrics).filter(id=>!Object.hasOwn(released.rubrics,id)).sort(),
 ['RUBRIC-WRITING-B2'],'Only reviewed B2 Writing rubric may be newly added');
const {manifest:active,source}=require('../scripts/active-release.cjs').verifyActiveRelease();
const versionParts=v=>v.split('.').map(Number);
const oldParts=versionParts(candidate.schema_version),newParts=versionParts(active.version);
const firstDifference=newParts.findIndex((n,i)=>n!==oldParts[i]);
assert(firstDifference===-1||newParts[firstDifference]>oldParts[firstDifference],'Active release cannot downgrade the last reviewed baseline');
if(['1.34.0','1.35.0','1.36.0','1.37.0','1.38.0','1.39.0','1.40.0','1.40.1','1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.version)){
 const q5=['1.40.1','1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.version),phase2=active.version==='1.40.0'||q5,phase1=active.version==='1.39.0'||phase2,ux=active.version==='1.38.0'||phase1,spePro=active.version==='1.37.0'||ux,successor=active.version==='1.36.0'||spePro,pilot=active.version==='1.35.0'||successor;
 if(pilot)require('node:child_process').execFileSync(process.execPath,['scripts/compose-interactive-135.mjs',...(successor?['--historical']:[])],{cwd:root,stdio:'inherit'});
 if(successor)require('node:child_process').execFileSync(process.execPath,['scripts/compose-interactive-136.mjs'],{cwd:root,stdio:'inherit'});
 if(spePro)require('node:child_process').execFileSync(process.execPath,['scripts/compose-spe-pro-137.mjs'],{cwd:root,stdio:'inherit'});
 if(ux)require('node:child_process').execFileSync(process.execPath,['scripts/compose-spe-pro-138.mjs'],{cwd:root,stdio:'inherit'});
 if(phase1){
  require('node:child_process').execFileSync(process.execPath,['scripts/compose-spe-pro-139.mjs'],{cwd:root,stdio:'inherit'});
  const media=require('../content/spe-pro-phase1-media.json');
  assert.equal(media.stagingStatus,'VERIFIED_BINARY_AND_PACKAGE_BINDING','Phase1 media not ready');
  const mediaPath='public'+media.url;
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,mediaPath))).digest('hex'),media.sha256,'Phase1 exact MP3');
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,media.producerMetadataPath))).digest('hex'),media.producerMetadataSha256,'Phase1 exact producer sidecar');
  const rows=require('../content/audio-rights-register.json').entries.filter(r=>r.asset_path===mediaPath);
  assert.equal(rows.length,1);assert.equal(rows[0].sha256,media.sha256);assert.equal(rows[0].release_clearance,'APPROVED');assert.equal(rows[0].owner_audio_qa,'PASS');
 }
 if(phase2)require('node:child_process').execFileSync(process.execPath,['scripts/compose-spe-pro-140.mjs'],{cwd:root,stdio:'inherit'});
 if(q5)require('node:child_process').execFileSync(process.execPath,['scripts/compose-spe-a2-q5-1401.mjs'],{cwd:root,stdio:'inherit'});
 const baseBytes=fs.readFileSync(path.join(root,'content/curriculum-1.34.0-candidate.json'));
 const baseline=JSON.parse(baseBytes);
 const readPinned=(p,blob)=>{const bytes=fs.readFileSync(path.join(root,p));assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),blob,p+' exact reviewed composition');return JSON.parse(bytes);};
 const working=readPinned('content/curriculum-working-1.0.json','fce3d00c68a13cb63b2992c9e390365fedc286e5').curriculum;
 const predecessor=readPinned('content/curriculum-1.33.0-candidate.json','363c96cc76d3670285aa05a46b58a2085b4345be');
 assert.equal(pilot?crypto.createHash('sha256').update(baseBytes).digest('hex'):active.rawSha256,'9670eb3252ecad18cd9c258b541c2850bb5bb97e4291747d86793974d1f82725');
 assert.equal(pilot?require('../content/interactive-1.35.0.json').manifest.baseDigest:active.canonicalSha256,'090cde9147b61d477ec47ee0a702cbd5745ea78197784180da3af09e6c5162da');
 const back=structuredClone(predecessor);back.schema_version=working.schema_version;back.status=working.status;let weights=0;const heldLessons=new Set();
 for(const l of working.lessons)for(const q of l.activities)if(q.type!=='extended_response'&&q.evidence_weight===0){
  assert.equal(l.module,'listening');const item=back.lessons.find(x=>x.id===l.id).activities.find(x=>x.id===q.id);
  assert.equal(item.evidence_weight,1);item.evidence_weight=0;weights++;heldLessons.add(l.id);
 }
 assert.equal(weights,66);assert.equal(heldLessons.size,11);assert.deepEqual(back,working,'Only reviewed 66 Listening weights and assembly metadata differ from reconciled source');
 const prior=structuredClone(pilot?baseline:source);
 assert.deepEqual(prior.lessons.slice(predecessor.lessons.length).map(l=>l.id),['WRI-C2-01','WRI-C2-02','WRI-C2-03','WRI-C2-04','WRI-C2-05']);
 assert.deepEqual(prior.course.sequence.slice(predecessor.course.sequence.length),prior.lessons.slice(predecessor.lessons.length).map(l=>l.id));
 prior.lessons=prior.lessons.slice(0,predecessor.lessons.length);prior.course.sequence=prior.course.sequence.slice(0,predecessor.course.sequence.length);
 const newRubrics=Object.keys(prior.rubrics).filter(id=>!Object.hasOwn(predecessor.rubrics,id));assert.deepEqual(newRubrics,['RUBRIC-WRITING-C2']);delete prior.rubrics[newRubrics[0]];
 prior.schema_version=predecessor.schema_version;assert.deepEqual(prior,predecessor,'Only five reviewed C2 lessons and their rubric metadata appended');
 assert.deepEqual(source.lessons.filter(l=>candidate.lessons.some(c=>c.id===l.id)).map(l=>l.id),candidate.lessons.map(l=>l.id),'Preserve historical lesson identity/order');
}else assert.deepEqual(source.lessons.slice(0,candidate.lessons.length),candidate.lessons,'Current accumulation milestone preserves released lessons; reviewed corrections require explicit change-specific gate');
assert.deepEqual(source.course.sequence.filter(id=>candidate.course.sequence.includes(id)),candidate.course.sequence,'Current milestone preserves relative released sequence');
if(['1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.version)){
 const prior=require('../content/curriculum-1.40.1-candidate.json'),batch01=require('../content/curriculum-1.41.0-candidate.json');
 assert.deepEqual(batch01.lessons.filter(l=>prior.lessons.some(p=>p.id===l.id)),prior.lessons);
 assert.deepEqual(batch01.course.sequence.filter(id=>prior.course.sequence.includes(id)),prior.course.sequence);
 assert.deepEqual(batch01.rubrics,prior.rubrics);
 const lineageSource=['1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.version)?require('../content/curriculum-1.42.0-candidate.json'):source;
 assert.deepEqual(lineageSource.lessons.filter(l=>batch01.lessons.some(p=>p.id===l.id)),batch01.lessons);
 assert.deepEqual(source.course.sequence.filter(id=>batch01.course.sequence.includes(id)),batch01.course.sequence);
 assert.deepEqual(source.rubrics,batch01.rubrics);
 if(['1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.version)){
  require('node:child_process').execFileSync(process.execPath,['scripts/compose-stage3-runtime.cjs'],{cwd:root,stdio:'inherit'});
  const composed=fs.readFileSync(path.join(root,'.sites-runtime/curriculum2-stage3/runtime-candidate.json'));
  assert(composed.equals(fs.readFileSync(path.join(root,'content/curriculum-1.42.0-candidate.json'))),'Stage 3 base must exactly equal approved composition');
  if(active.version==='1.42.0')assert.equal(active.canonicalSha256,require('../content/interactive-1.42.0.json').packageDigest);
  else require('node:child_process').execFileSync(process.execPath,['tests/authenticity-delta-gate.cjs',...args],{cwd:root,stdio:'inherit'});
  if(['1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.version)){
   require('node:child_process').execFileSync(process.execPath,['scripts/compose-grammar-stage01.mjs',...(active.version!=='1.43.0'?['--historical']:[])],{cwd:root,stdio:'inherit'});
   if(active.version!=='1.43.0')require('node:child_process').execFileSync(process.execPath,['scripts/compose-grammar-final.mjs',...(['1.43.2','1.43.3','1.43.4'].includes(active.version)?['--historical']:[])],{cwd:root,stdio:'inherit'});
   if(['1.43.2','1.43.3','1.43.4'].includes(active.version))require('node:child_process').execFileSync(process.execPath,['scripts/compose-voc-v23-completion.mjs',...(['1.43.3','1.43.4'].includes(active.version)?['--historical']:[])],{cwd:root,stdio:'inherit'});
   const expected=['1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.version)?[291,1881]:[276,1764];
   assert.deepEqual([active.lessons,active.activities],expected);
  }else{assert.equal(active.lessons,265);assert.equal(active.activities,1678);}
 }
}
for(const [id,rubric] of Object.entries(candidate.rubrics))assert.deepEqual(source.rubrics[id],rubric,'Historical rubric modified: '+id);
const coreRunner=fs.readFileSync(path.join(root,'scripts/qa-free-first.mjs'),'utf8');
assert(coreRunner.includes('"automatic-curriculum-v120.cjs"'),
 'RELEASE NO-GO: automatic on-device 1.20 update and no-data-loss quota tests must run.');
assert(coreRunner.includes('"stage3-import-preview.cjs"'),
 'STAGE3 NO-GO: real importer regression test must remain registered in qa:core.');
console.log(JSON.stringify({result:'PASS',gate:'stage3-bundled-curriculum-activation',target:active.version,mode:args[0]==='--source-only'?'source-only':'full',requiresFullQa:true}));
