'use strict';
// Curriculum 1.0 integrated media input — source checks, no import, no live or CI action.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p));
const json=p=>JSON.parse(read(p));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const gitBlob=b=>crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const source=json('content/curriculum-working-1.0.json');
const input=json('content/curriculum-working-media-integrated.json');
const old=json('content/foundation-audio.json');
const rights=json('content/audio-rights-register.json');
assert.equal(source.status,'AUTHORING_ONLY_NOT_IMPORTABLE_NOT_RELEASED');
assert.equal(input.import_authorized,false);assert.equal(input.release_authorized,false);
assert.equal(gitBlob(read('content/curriculum-working-1.0.json')),input.working_blob);
assert.equal(gitBlob(read('content/foundation-audio.json')),input.baseline_manifest_blob);
assert.equal(gitBlob(read('content/audio-rights-register.json')),input.baseline_rights_blob);
assert.equal(Object.keys(old).length,21);assert.equal(rights.entries.length,44);
for(const [id,a] of Object.entries(old))assert.deepEqual(input.lesson_manifest[id],a);
assert.equal(Object.keys(input.lesson_manifest).length,33);assert.equal(Object.keys(input.transfer_manifest).length,5);
const lessons=source.curriculum.lessons.filter(l=>l.module==='listening');
assert.equal(lessons.length,33);
for(const l of lessons){const a=input.lesson_manifest[l.id];assert.equal(a.source,l.audio_asset.source_text);assert.equal(l.audio_asset.requires_real_playback,true);assert.equal(l.audio_asset.transcript_reveal,'after_submission')}
assert.equal(input.staged_assets.length,17);assert.equal(input.rights_additions.length,17);
assert.equal(new Set(input.staged_assets.map(a=>a.id)).size,17);
for(const a of input.staged_assets){const b=read(a.source_path);assert.equal(b.length,a.bytes);assert.equal(sha(b),a.sha256);assert.equal(gitBlob(b),a.git_blob_sha1);const m=input.lesson_manifest[a.id]??input.transfer_manifest[a.id];assert.equal(m.sha256,a.sha256);assert.equal(a.target_path,'public'+m.url);const e=input.rights_additions.filter(x=>x.asset_path===a.target_path);assert.equal(e.length,1);assert.equal(e[0].sha256,a.sha256);assert.equal(e[0].release_clearance,'OWNER_WEBSITE_USE_APPROVED_EXACT_SHA_ONLY');assert(!rights.entries.some(x=>x.asset_path===a.target_path));assert(!fs.existsSync(path.join(root,a.target_path)),'Candidate media must remain isolated before release integration');}
for(const [id,t] of Object.entries(input.transfer_manifest)){assert(!lessons.some(l=>l.id===id));assert.equal(t.evidence_weight,0)}
assert.equal(input.transfer_manifest['C2-U10-TRANSFER-01'].delivery_status,'HOLD_WRITING_VALIDATION_AND_MEDIA');
assert.equal(lessons.filter(l=>l.activities.some(q=>q.evidence_weight===0)).length,11);
console.log(JSON.stringify({status:'PASS_SOURCE_PREFLIGHT_ONLY',lessonManifest:33,transfers:5,physicalStaged:17,ownerRights:17,media01:'NOT_TESTED',imported:false,deployed:false}));
