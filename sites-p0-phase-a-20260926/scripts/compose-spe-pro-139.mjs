import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Compose immutable Phase 1 source/manifest without activating it.
const load=p=>JSON.parse(read(new URL('../'+p,import.meta.url),'utf8'));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const sha=v=>createHash('sha256').update(v).digest('hex');
const digest=v=>sha(JSON.stringify(canonical(v)));
const base=load('content/curriculum-1.38.0-candidate.json'),prior=load('content/interactive-1.38.0.json'),media=load('content/spe-pro-phase1-media.json');
assert.equal(base.schema_version,'1.38.0');assert.equal(digest(base),'a1b291ae3552bef3ac64857b8ca9d16e16401abfc5ab36140d7823f1fabbae93');assert.equal(prior.packageDigest,digest(base));assert.equal(digest(prior.manifest),prior.manifestDigest);
for(const [id,h] of Object.entries(prior.lessonDigests))assert.equal(digest(base.lessons.find(l=>l.id===id)),h,id);
assert.equal(media.assetId,'SPE-A2-02-MODEL-01');assert.equal(media.lessonId,'SPE-A2-02');assert.equal(media.sha256,'561ab68c3b884a50c2e51b43716f1a65fc9662b05ec13ccd3747a03d1a669f3e');assert.equal(media.ownerAudioQA,'PASS');assert.equal(media.ownerWebsiteUse,'APPROVED_EXACT_SHA_ONLY');
const source={...base,schema_version:'1.39.0'};
const guidedListenSourceSha256=sha(read(new URL('../domain/pro-guided-listen.ts',import.meta.url)));
assert.equal(guidedListenSourceSha256,'2f186d9379a5635add16b594c7cc24db510196796e2604a332649e7db2461e17');
const manifest={...prior.manifest,baseVersion:base.schema_version,baseDigest:prior.packageDigest,version:'1.39.0',phase1:{speakingLessonId:media.lessonId,modelAssetId:media.assetId,modelSha256:media.sha256,pronunciationLessonId:'PRO-A2-03',guidedListenId:'PRO-A2-03-GUIDED-LISTEN-01',guidedListenSourceSha256,evidence_weight:0}};
const binding={manifest,manifestDigest:digest(manifest),packageDigest:digest(source),lessonDigests:prior.lessonDigests};
assert.equal(binding.packageDigest,'39af4512b3e8892cf5392c108828a4cd456b8561a7147d0641593a31f72a8057');assert.equal(binding.manifestDigest,'91d688e9dc81d7c92e7a0a56a1189b758da990d9fe851dbf5af0bb23837a0cd7');
assert.deepEqual({...source,schema_version:'1.38.0'},base);
const counts=source.lessons.flatMap(l=>l.activities).reduce((a,q)=>(a[q.type]=(a[q.type]??0)+1,a),{});
assert.equal(source.lessons.length,244);assert.deepEqual(counts,{"single_choice":1311,"short_answer":163,"extended_response":68});
for(const [path,value] of [['content/curriculum-1.39.0-candidate.json',JSON.stringify(source)+'\n'],['content/interactive-1.39.0.json',JSON.stringify(binding,null,2)+'\n']]){
 const url=new URL('../'+path,import.meta.url);if(existsSync(url))assert.equal(read(url,'utf8'),value,path);else if(process.argv.includes('--write'))write(url,value,{flag:'wx'});else throw Error('Missing artifact '+path)
}
console.log({result:'PASS',packageDigest:binding.packageDigest,manifestDigest:binding.manifestDigest,lessons:244,activities:1542,...counts});
