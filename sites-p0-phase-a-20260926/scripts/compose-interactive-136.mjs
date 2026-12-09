// Reviewed Batch 02 source-only composition; no active package or learner-store writes.
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function applyBatch02(source,binding,delta){
 const check=(ok,msg)=>{if(!ok)throw Error("Batch 02: "+msg)};
 const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),unique=a=>new Set(a).size===a.length;
 check(source.schema_version==="1.35.0"&&delta.baseVersion==="1.35.0"&&delta.version==="1.36.0"&&binding.manifest.version===source.schema_version&&binding.packageDigest===delta.baseDigest&&binding.manifest.packageId===source.package_id,"wrong baseline identity");
 check(delta.academicVerdict==="PASS"&&delta.packet==="SLE-ILE-257-B02-20261208-R2"&&same(delta.corrections.map(c=>c.id),["GRA-A2-12-Q5","GRA-A2-12-Q6"]),"wrong approved delta");
 const candidate=clone(source),manifest=clone(binding.manifest);
 candidate.schema_version=delta.version;
 manifest.baseVersion=source.schema_version;manifest.baseDigest=binding.packageDigest;manifest.version=delta.version;
 const lesson=candidate.lessons.find(l=>l.id==="GRA-A2-12");
 check(lesson,"missing advice lesson");
 for(const c of delta.corrections){
  const q=lesson.activities.find(q=>q.id===c.id);
  check(q&&q.type==="short_answer"&&q.evidence_weight===1&&q.prompt===c.oldPrompt&&same(q.answer.accepted_answers,c.oldAnswers)&&same(q.skill_tags,["grammar.should_advice"]),"correction baseline drift "+c.id);
  q.prompt=c.prompt;q.answer.accepted_answers=clone(c.accepted_answers);q.feedback.explanation_en=c.explanation_en;
 }
 check(same(delta.guidedGroups.map(g=>g.id),["GRA-A1-04-GUIDED-ARTICLES-01","VOC-A2-03-GUIDED-SHOPPING-01"]),"wrong guided group scope");
 for(const g of delta.guidedGroups){
  const l=candidate.lessons.find(l=>l.id===g.lessonId);
  const itemIds=g.items.map(t=>t.id),optionIds=g.options.map(t=>t.id);
  check(l&&g.evidence_weight===0&&g.placement==="post-submit-or-separate-guided"&&["sort","matching"].includes(g.kind)&&unique(itemIds)&&unique(optionIds)&&g.relatedSourceIds.length>0&&unique(g.relatedSourceIds)&&g.relatedSourceIds.every(id=>l.activities.some(q=>q.id===id&&q.evidence_weight===1)),"guided identity or mapping");
  check(itemIds.every(id=>optionIds.includes(g.key[id])&&typeof g.explanations[id]==="string"&&g.explanations[id].trim())&&Object.keys(g.key).length===itemIds.length&&Object.keys(g.explanations).length===itemIds.length,"invalid guided key/feedback");
  check(g.kind!=="matching"||unique(Object.values(g.key)),"nonunique matching key");
  check(![...manifest.groups,...manifest.guidedGroups].some(x=>x.id===g.id||(x.lessonId===g.lessonId&&(x.sourceIds??x.relatedSourceIds).some(id=>g.relatedSourceIds.includes(id)))),"overlap");
  manifest.guidedGroups.push(clone(g));
 }
 return {source:candidate,manifest};
}
const load=p=>JSON.parse(read(new URL('../'+p,import.meta.url),'utf8'));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const source=load('content/curriculum-1.35.0-candidate.json'),binding=load('content/interactive-1.35.0.json'),delta=load('content/interactive-batch-02.json');
 assert.equal(digest(source),'67dc9b63743df71b8929e32f3a1ba30ec1274210734273522f692a64fb4d91d9');
 assert.equal(digest(binding.manifest),'10dd4dabb9f62c744b180db554be9750757fb26c964a67407672cb7528b71061');
 for(const l of source.lessons)assert.equal(digest(l),binding.lessonDigests[l.id]);
 const result=applyBatch02(source,binding,delta);
 const packageDigest=digest(result.source),manifestDigest=digest(result.manifest),lessonDigests=Object.fromEntries(result.source.lessons.map(l=>[l.id,digest(l)]));
 const changed=result.source.lessons.flatMap((l,i)=>l.activities.filter((q,j)=>digest(q)!==digest(source.lessons[i].activities[j])).map(q=>q.id));
 assert.deepEqual(changed,delta.corrections.map(c=>c.id));
 assert.equal(result.source.lessons.length,244);
 assert.equal(result.source.lessons.flatMap(l=>l.activities).length,1542);
 const outputs=[['content/curriculum-1.36.0-candidate.json',JSON.stringify(result.source)+'\n'],['content/interactive-1.36.0.json',JSON.stringify({manifest:result.manifest,manifestDigest,packageDigest,lessonDigests},null,2)+'\n']];
 for(const [path,escaped] of outputs){const url=new URL('../'+path,import.meta.url),value=escaped;if(existsSync(url))assert.equal(read(url,'utf8'),value,path);else if(process.argv.includes('--write'))write(url,value,{flag:'wx'});else throw Error('Missing generated artifact: '+path);}
 assert.equal(packageDigest,'ece36dafe20cbd5f3c3b43b9f7aca901df3d8a2534ad63cf7b5f62c5939f9d92');
 assert.equal(manifestDigest,'a56c60af70578330096b726a6cf671c008822fe9d492fe79a2532746ced4f25f');
 const active=load('content/active-release.json');
 if(active.version===result.source.schema_version){
  assert.equal(active.canonicalSha256,packageDigest);
  assert.equal(read(new URL('../content/active-curriculum.json',import.meta.url),'utf8'),JSON.stringify(result.source)+'\n');
 }
 console.log({packageDigest,manifestDigest,changed,independent:result.manifest.groups.length,guided:result.manifest.guidedGroups.length,activeVersion:active.version});
}
