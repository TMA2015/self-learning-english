'use strict';
// Development-only candidate composition; does NOT select a release or import data.
// Existing approved packets and media bytes are immutable inputs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p));
const json=p=>JSON.parse(read(p));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>sha(JSON.stringify(canonical(v)));
const emit=(p,v)=>{const bytes=JSON.stringify(v,null,2)+'\n';if(process.argv.includes('--write'))fs.writeFileSync(path.join(root,p),bytes);else assert.equal(read(p).toString(),bytes,p+' stale runtime projection');};
const normalize=s=>s.replace(/\s+/g,' ').trim();
execFileSync(process.execPath,['scripts/compose-curriculum2-stage3.cjs','--verify-b12-media=media-staging/curriculum2'],{cwd:root,stdio:'inherit'});
const dir='.sites-runtime/curriculum2-stage3';
const seed=json(dir+'/capacity-fixture.json'),wrapper=json(dir+'/staging-wrapper.json');
const base=json('content/curriculum-1.41.0-candidate.json'),prior=json('content/interactive-1.41.0.json');
assert.equal(digest(base),prior.packageDigest);
seed.schema_version='1.42.0';
seed.status='STAGING_ONLY_NOT_RELEASED';
const packageDigest=digest(seed);
const manifest={...prior.manifest,baseVersion:base.schema_version,baseDigest:prior.packageDigest,version:seed.schema_version};
const binding={manifest,manifestDigest:digest(manifest),packageDigest,lessonDigests:Object.fromEntries(seed.lessons.map(l=>[l.id,digest(l)]))};
assert.equal(Object.keys(binding.lessonDigests).length,265);
for(const l of base.lessons)assert.equal(binding.lessonDigests[l.id],prior.lessonDigests[l.id],l.id);
const b02=json('content/batches/curriculum2-b1-batch02-integration.json').plannedListeningManifest['LIS-B1-09'];
const assets=[
 {id:'LIS-B1-09',mp3:b02.sha256,producer:'7b2e4b6a6ee5840269849da5216289c3f87dd64ef0eda5a2a1879f64fe086c76',sync:b02.sync_sha256,duration:b02.duration,receipt:b02.media_receipt,rights:b02.rights_decision_ref,approvedOn:'2026-12-16'},
 {id:'LIS-B2-05',...wrapper.mediaReceipts['AUD-LIS-B2-05'],rights:wrapper.mediaReceipts['AUD-LIS-B2-05'].receipt,approvedOn:'2026-12-17'}
];
const listen={},replay={},rightsRows=[];
for(const a of assets){
 const p='media-staging/curriculum2/'+a.id.toLowerCase();
 const bytes=read(p+'.mp3'),producer=json(p+'.json'),sync=json(p+'.sync.json');
 for(const [suffix,hash] of [['.mp3',a.mp3],['.json',a.producer],['.sync.json',a.sync]])assert.equal(sha(read(p+suffix)),hash,a.id+suffix);
 const source=seed.lessons.find(l=>l.id===a.id).audio_asset.source_text;
 const url='/foundation-audio/'+a.id+'-v1.mp3';
 assert.equal(normalize(producer.script.text),normalize(source),a.id+' exact script');
 assert.equal(sync.schema,'lexivoice-sync-v1');
 assert.equal(sync.audio_filename,a.id.toLowerCase()+'.mp3');
 assert(Math.abs(sync.duration_sec-a.duration)<.1,a.id+' duration');
 assert.deepEqual(sync.settings,producer.settings);
 assert.deepEqual(sync.speakers,producer.speakers);
 const dialogue=producer.mode==='dialogue';
 const ranges=[],texts=[];let previous;
 for(const s of sync.sentences){
  const {speaker,text,speechStartSec:start,speechEndSec:end}=s;
  assert(typeof text==='string'&&text.trim()&&Number.isFinite(start)&&Number.isFinite(end)&&start>=(ranges.at(-1)?.[1]??0)&&end>start&&end<=a.duration,a.id+' timing');
  if(dialogue&&speaker===previous){ranges.at(-1)[1]=end;texts[texts.length-1]+=' '+text;}
  else {ranges.push([start,end]);texts.push(dialogue?speaker+': '+text:text);}
  previous=speaker;
 }
 assert.equal(normalize(texts.join(dialogue?'\n':' ')),normalize(source),a.id+' replay text');
 listen[a.id]={source,url,duration:a.duration,sha256:a.mp3};
 replay[a.id]={url,dialogue,ranges};
 const dest='public'+url;
 if(process.argv.includes('--write'))fs.copyFileSync(path.join(root,p+'.mp3'),path.join(root,dest));
 assert(read(dest).equals(bytes),a.id+' public byte match');
 const voices=producer.speakers.map(s=>[s.slot,s.name+'/'+s.voice_model].filter(Boolean).join('=')).join(', ');
 rightsRows.push({asset_path:dest,sha256:a.mp3,git_blob_sha1:crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),
  source_originality:'VERIFIED',source_originality_basis:'Project-authored Academy PASS source and exact producer-sidecar script parity; not independent legal determination.',
  release_clearance:'APPROVED',owner_audio_qa:'PASS',approved_on:a.approvedOn,approved_by:'Project owner (scoped exact-file SLE use acceptance)',
  rights_decision_ref:a.rights,model_or_engine:'LexiVoice (Gemini TTS; exact model ID not recorded)',
  voice_or_processing:producer.accent+' '+voices+'; speed '+producer.settings.speed+'; period pause '+producer.settings.period_pause_sec+' s; original MP3 unchanged',
  provenance_evidence:a.receipt+'; producer SHA-256 '+a.producer+'; sync SHA-256 '+a.sync,
  remaining_rights_gate:'Exact SLE website-use clearance; no release authorization; sentence/turn replay runtime and browser/device QA pending.'});
}
// Approved exact transfer audio; source and sync identity were independently reconciled in the cited receipts.
const transferMedia={};
const transferAssets=[
 {id:'B2-U10-TRANSFER-01',mp3:'dc9ca3f4c1e6f0160b34f618ddeb8accf4828826208d7419f8364a64e73d5cef',producer:'37f36253259c86adb7d7d059a6146c39558e584968e0d99567c5efc717ac9bbb',sync:'1d9112f631ad61810c8b79b5e225a274368f1538c68c445aab5aad184c161627',duration:79.392,receipt:'https://github.com/TMA2015/self-learning-english/issues/112#issuecomment-7764125398',approvedOn:'2026-12-16'},
 {id:'C2-U07-TRANSFER-01',...wrapper.mediaReceipts['C2-U07-TRANSFER-01'],duration:125.016,approvedOn:'2026-12-17'}
];
for(const a of transferAssets){
 const p='media-staging/curriculum2/'+a.id.toLowerCase(),bytes=read(p+'.mp3'),producer=json(p+'.json'),sync=json(p+'.sync.json');
 for(const [suffix,hash] of [['.mp3',a.mp3],['.json',a.producer],['.sync.json',a.sync]])assert.equal(sha(read(p+suffix)),hash,a.id+suffix);
 assert.equal(sync.schema,'lexivoice-sync-v1');assert.equal(sync.audio_filename,a.id.toLowerCase()+'.mp3');assert(Math.abs(sync.duration_sec-a.duration)<.1);assert.deepEqual(sync.settings,producer.settings);assert.deepEqual(sync.speakers,producer.speakers);
 const url='/foundation-audio/'+a.id+'-v1.mp3',dest='public'+url;
 if(process.argv.includes('--write'))fs.copyFileSync(path.join(root,p+'.mp3'),path.join(root,dest));assert(read(dest).equals(bytes),a.id+' public byte match');
 const voices=producer.speakers.map(s=>[s.slot,s.name+'/'+s.voice_model].filter(Boolean).join('=')).join(', ');
 transferMedia[a.id]={url,duration:a.duration,sha256:a.mp3}; // never project transcript or estimated word alignment into transfer UI
 rightsRows.push({asset_path:dest,sha256:a.mp3,git_blob_sha1:crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),source_originality:'VERIFIED',source_originality_basis:'Project-authored Academic PASS source and exact producer-sidecar script parity in cited receipt; not independent legal determination.',release_clearance:'APPROVED',owner_audio_qa:'PASS',approved_on:a.approvedOn,approved_by:'Project owner (scoped exact-file SLE use acceptance)',rights_decision_ref:a.receipt,model_or_engine:'LexiVoice (Gemini TTS; exact model ID not recorded)',voice_or_processing:producer.accent+' '+voices+'; speed '+producer.settings.speed+'; period pause '+producer.settings.period_pause_sec+' s; original MP3 unchanged',provenance_evidence:a.receipt+'; producer SHA-256 '+a.producer+'; sync SHA-256 '+a.sync,remaining_rights_gate:'Exact SLE website-use clearance; no release authorization; actual transfer player/browser QA pending.'});
}
const {projectSupports,projectTransfers}=require('./stage3-delivery.cjs');
const delivery={version:seed.schema_version,packageDigest,supports:projectSupports(wrapper),transfers:projectTransfers(wrapper,read,transferMedia)};
assert.equal(Object.keys(delivery.supports).length,13);assert.equal(Object.keys(delivery.transfers).length,6);
emit('content/curriculum2-stage3-delivery.json',delivery);
const rights=json('content/audio-rights-register.json');
for(const row of rightsRows){
 const existing=rights.entries.filter(e=>e.asset_path===row.asset_path);
 if(existing.length)assert.deepEqual(existing,[row]);
 else {assert(process.argv.includes('--write'),'Missing rights record '+row.asset_path);rights.entries.push(row);}
}
if(process.argv.includes('--write'))fs.writeFileSync(path.join(root,'content/audio-rights-register.json'),JSON.stringify(rights,null,2)+'\n');
const context=wrapper.supports['LIS-B2-05'].prePractice.split(/\n\s*\n/)[0];
assert(context.startsWith('An educator gives a short talk'));
const projection={version:seed.schema_version,packageDigest,navigation:wrapper.plannedNavigation,replay,deliveryDigest:digest(delivery),prePlayback:{'LIS-B2-05':context},
 status:'STAGED_RUNTIME_NOT_RELEASED'};
emit('content/interactive-1.42.0.json',binding);
emit('content/foundation-audio-1.42.0.json',listen);
emit('content/curriculum2-stage3-runtime.json',projection);
fs.writeFileSync(path.join(root,dir,'runtime-candidate.json'),JSON.stringify(seed));
console.log(JSON.stringify({status:'STAGED_RUNTIME_NOT_RELEASED',version:seed.schema_version,packageDigest,manifestDigest:binding.manifestDigest,lessons:265,listening:Object.keys(listen),transfers:Object.keys(delivery.transfers),supports:Object.keys(delivery.supports).length}));
