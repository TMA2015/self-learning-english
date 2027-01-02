import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const load=p=>JSON.parse(read(p,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>sha(JSON.stringify(canonical(v))),version='1.43.1';
const base=load('content/curriculum-1.43.0-candidate.json'),prior=load('content/interactive-1.43.0.json'),old=load('content/grammar-knowledge-v23-stage01.json'),deltaPath='content/batches/grammar-final-approved-delta.json',d=load(deltaPath);
assert.equal(sha(read(deltaPath)),'8e4bc7d7171e3475fb023fb031f4a3ac6940da585e71a264da77bf4cc067cfb1');
assert.equal(digest(base),d.base.packageDigest);assert.equal(digest(base),prior.packageDigest);assert.equal(sha(read('content/curriculum-1.43.0-candidate.json')),d.base.rawSha256);
const ids=new Set(base.lessons.flatMap(l=>[l.id,...l.activities.map(q=>q.id)]));
for(const l of d.newLessonRecords)for(const q of [l,...l.activities]){assert(!ids.has(q.id));ids.add(q.id)}
assert.equal(d.newLessonRecords.length,15);assert.equal(d.newLessonRecords.flatMap(l=>l.activities).length,117);
const sequence=d.sequenceAfterFinal;assert.deepEqual(sequence.filter(id=>base.course.sequence.includes(id)),base.course.sequence);
const source={...base,schema_version:version,course:{...base.course,sequence},lessons:[...base.lessons,...d.newLessonRecords]};
assert.equal(new Set(sequence).size,291);assert.deepEqual(new Set(sequence),new Set(source.lessons.map(l=>l.id)));
const manifest={...prior.manifest,baseVersion:base.schema_version,baseDigest:prior.packageDigest,version};
const packageDigest=digest(source),manifestDigest=digest(manifest),lessonDigests=Object.fromEntries(source.lessons.map(l=>[l.id,digest(l)]));
const overlay={sourceVersion:version,packageDigest};for(const k of ['lessons','extensions','navigation']){const additions=d.overlayDelta[k];assert(Object.keys(additions).every(id=>!Object.hasOwn(old[k],id)));overlay[k]={...old[k],...additions}}
overlay.unitRehearsals=d.overlayDelta.unitRehearsals;overlay.unitLinks=d.overlayDelta.unitLinks;
const sourcePath='content/curriculum-'+version+'-candidate.json',reviewedPath='content/review-packets/curriculum-'+version+'-composite-reviewed-source.json',reviewReceiptPath='content/review-packets/SLE-GRA-FINAL-INTEGRATION.md';
const bytes=JSON.stringify(source)+'\n';const emit=(p,v)=>process.argv.includes('--write')?write(p,v):assert(read(p).equals(Buffer.from(v)),p);
emit(sourcePath,bytes);emit(reviewedPath,bytes);if(!process.argv.includes('--historical'))emit('content/active-curriculum.json',bytes);
emit('content/interactive-'+version+'.json',JSON.stringify({manifest,manifestDigest,packageDigest,lessonDigests},null,2)+'\n');
emit(process.argv.includes('--historical')&&['1.43.3','1.43.4'].includes(load('content/active-release.json').version)?'content/grammar-knowledge-v23-final-1.43.2.json':'content/grammar-knowledge-v23-final.json',JSON.stringify(overlay,null,2)+'\n');
if(!process.argv.includes('--historical'))emit('content/active-release.json',JSON.stringify({schema:1,version,sourcePath,reviewedPath,reviewReceiptPath,reviewReceiptSha256:sha(read(reviewReceiptPath)),rawSha256:sha(bytes),canonicalSha256:packageDigest,lessons:source.lessons.length,activities:source.lessons.flatMap(l=>l.activities).length,bundledAt:'2026-12-30T09:28:00.000Z'},null,2)+'\n');
console.log({version,packageDigest,manifestDigest,lessons:source.lessons.length,activities:source.lessons.flatMap(l=>l.activities).length});
