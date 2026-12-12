import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const bytes=p=>read(new URL('../'+p,import.meta.url)),load=p=>JSON.parse(bytes(p));
const sha=v=>createHash('sha256').update(v).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>sha(JSON.stringify(canonical(v)));
const blob=v=>createHash('sha1').update('blob '+v.length+'\0').update(v).digest('hex');
const base=load('content/curriculum-1.39.0-candidate.json'),prior=load('content/interactive-1.39.0.json');
const delta=load('content/spe-pro-phase2-delta.json'),media=load('content/spe-pro-phase2-media.json'),guides=load('content/spe-pro-phase2-guided-listen.json');
assert.equal(sha(bytes('content/review-packets/SLE_SPE_PRO_PHASE2_R1.md')),'137428640ead2299a2b443de47ae04b9924fc399a6b1266c45fe65154deb6c7a');
assert.equal(sha(bytes('content/spe-pro-phase2-delta.json')),'f98605854d4a7b261ff48b60d1bba9fe0bf543a61376fb49ec85b151a6db12bf');
assert.equal(sha(bytes('content/spe-pro-phase2-media.json')),'bf441da167ba312b47919e565741e8a2cc86a49b63f1938a30e002f0bca3615e');
assert.equal(sha(bytes('content/spe-pro-phase2-guided-listen.json')),'ad4e7d0ab7296a24843ec6787f3a9104efeaa3780fea94bc692340f6e9319ff1');
assert.equal(digest(base),prior.packageDigest);assert.equal(prior.packageDigest,delta.baseDigest);assert.equal(digest(prior.manifest),prior.manifestDigest);
assert.equal(delta.academicVerdict,'PASS');assert.deepEqual(delta.lessons.map(l=>l.id),["SPE-A1-01","SPE-A2-01","SPE-B1-01","SPE-B1-02","SPE-B1-03","PRO-A2-01","PRO-A2-02","PRO-B1-01","PRO-B1-02"]);
const source=structuredClone(base);source.schema_version=delta.version;
const manifest=structuredClone(prior.manifest);Object.assign(manifest,{baseVersion:base.schema_version,baseDigest:prior.packageDigest,version:delta.version});
manifest.guidedGroups.push(...delta.guidedDialogues);
const lessonDigests={...prior.lessonDigests};let retained=0,added=0;const keys={A:0,B:0,C:0,D:0};
for(const d of delta.lessons){
 const l=source.lessons.find(l=>l.id===d.id),old=base.lessons.find(l=>l.id===d.id);assert.equal(digest(old),prior.lessonDigests[d.id]);const original=l.activities;
 l.explanation=d.explanation;l.examples=[];
 if(d.objectiveReplacement){assert.equal(d.id,'PRO-A2-02');const ix=l.objectives.indexOf(d.objectiveReplacement.from);assert(ix>=0);l.objectives[ix]=d.objectiveReplacement.to;}
 l.activities=[...d.questions.map(q=>{assert.deepEqual(q.options.map(o=>o.id),['A','B','C','D']);assert(q.options.some(o=>o.id===q.answer.correct_option_id));keys[q.answer.correct_option_id]++;const before=original.find(a=>a.id===q.id);if(before){retained++;return {...before,...q}}added++;return {type:'single_choice',evidence_weight:1,...q}}),{...original.find(a=>a.id===d.oral.id),prompt:d.oral.prompt,feedback:{pending_message:d.oral.pending_message}}];
 for(const q of original){const next=l.activities.find(x=>x.id===q.id);assert(next,q.id);assert.equal(next.evidence_weight,q.evidence_weight);assert.equal(next.type,q.type);assert.deepEqual(next.skill_tags,q.skill_tags)}
 assert.equal(l.activities.at(-1).evidence_weight,0);assert.equal(l.activities.at(-1).answer,null);lessonDigests[d.id]=digest(l);
}
assert.equal(retained,32);assert.equal(added,9);assert.deepEqual(keys,{A:9,B:11,C:12,D:9});assert.equal(source.lessons.length,244);assert.equal(source.lessons.flatMap(l=>l.activities).length,1551);
assert.equal(new Set(source.lessons.flatMap(l=>l.activities.map(q=>q.id))).size,1551);
assert.equal(digest(source),'817cdfa0915c2fe609d20ec603ad4f7de38fef737f1ceed2a007b36abf4cd600');assert.equal(digest(manifest),'57de5c871539b496778bf1ab3e3328bb2a45588779f9598f962d8fbbeb90d64a');
assert.equal(bytes('content/curriculum-1.40.0-candidate.json').toString('utf8'),JSON.stringify(source)+'\n');
assert.equal(bytes('content/interactive-1.40.0.json').toString('utf8'),JSON.stringify({manifest,manifestDigest:digest(manifest),packageDigest:digest(source),lessonDigests},null,2)+'\n');
const rights=load('content/audio-rights-register.json').entries;
assert.equal(media.packageDigest,digest(source));assert.equal(media.assets.length,5);
for(const a of media.assets){
 const l=source.lessons.find(l=>l.id===a.lessonId),raw=bytes('public'+a.url),side=bytes(a.producerMetadataPath);
 assert.equal(raw.length,a.bytes);assert.equal(sha(raw),a.sha256);assert.equal(blob(raw),a.gitBlobSha1);assert.equal(blob(side),a.producerMetadataGitBlobSha1);
 assert.equal(JSON.parse(side).script.text,a.source);assert.equal(l.explanation.en.split('\n').filter(line=>/^[AB]: /.test(line)).join('\n'),a.source);
 assert.equal(a.ownerWebsiteUse,'APPROVED_EXACT_SHA_ONLY');assert.equal(a.ownerAudioQA,'PASS');
 const row=rights.filter(r=>r.asset_path==='public'+a.url);assert.equal(row.length,1);assert.equal(row[0].sha256,a.sha256);assert.equal(row[0].release_clearance,'APPROVED');
}
for(const g of delta.guidedDialogues){assert.equal(g.evidence_weight,0);assert.deepEqual(g.relatedSourceIds,[]);const walk=(id,seen=[])=>{if(id==='end')return 1;assert(!seen.includes(id));const t=g.turns.find(t=>t.id===id);assert(t);assert.equal(t.choices.filter(c=>c.next===null).length,1);return t.choices.filter(c=>c.next!==null).reduce((n,c)=>n+walk(c.next,[...seen,id]),0)};assert.equal(walk(g.start),8)}
const pronunciation=load('content/pronunciation-audio.json');
for(const g of guides){const d=delta.guidedListening.find(x=>x.id===g.id);assert(d);assert.equal(g.evidence_weight,0);assert.equal(g.mode,d.mode);assert.deepEqual(g.items,d.items);
 const l=source.lessons.find(l=>l.id===g.lessonId),m=pronunciation[g.lessonId];assert.deepEqual(l.audio_model.text,m.source_text);assert.equal(sha(bytes('public'+m.url)),m.sha256);assert(rights.some(r=>r.asset_path==='public'+m.url&&r.sha256===m.sha256&&r.release_clearance==='APPROVED'));
 assert.equal(g.items.length,g.mode==='optional-browser-voice'?6:0);
}
console.log(JSON.stringify({result:'PASS',scope:'Phase 2 exact source composition and media integrity',lessons:244,activities:1551,retained,added,keys,dialogues:5,media:5,pronunciationModels:4}));
