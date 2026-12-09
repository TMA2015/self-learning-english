// Run directly with Node from the repository's existing exact source and fixture.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileInteractivePilot,resolveInteractiveGroups,encodeInteractiveResponse,decodeInteractiveResponse,projectInteractiveAnswers} from '../domain/interactive-pilot-contract.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const source=load('../content/curriculum-1.34.0-candidate.json'),fixture=load('./fixtures/interactive-practice-pilot.json');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const baseline=digest(source);
assert.equal(baseline,fixture.curriculumCanonicalSha256);
const old=JSON.stringify(source),pilot=compileInteractivePilot(source,fixture,baseline,'1.35.0');
assert.equal(JSON.stringify(source),old);
assert.equal(pilot.source.schema_version,'1.35.0');
assert.equal(pilot.status,'author-draft');
assert.equal(pilot.manifest.format,2);
assert.equal(pilot.manifest.groups.length,3);
assert.equal(pilot.manifest.guidedGroups.length,5);
assert.throws(()=>compileInteractivePilot(source,fixture,baseline,'1.34.0'));
assert.throws(()=>compileInteractivePilot(source,fixture,'0'.repeat(64),'1.35.0'));
const altered=JSON.parse(JSON.stringify(fixture));altered.additionalConversions.items.find(x=>x.kind==='gap').after=' go to school.';
assert.throws(()=>compileInteractivePilot(source,altered,baseline,'1.35.0'));
const allIds=pilot.manifest.groups.flatMap(g=>g.sourceIds);
assert.equal(allIds.length,3);
assert.equal(new Set(allIds).size,3);
const guidedIds=pilot.manifest.guidedGroups.flatMap(g=>g.relatedSourceIds);
assert.equal(guidedIds.length,11);
assert.equal(new Set([...allIds,...guidedIds]).size,14);
const oldQuestions=new Map(source.lessons.flatMap(l=>l.activities).map(q=>[q.id,q]));
const newQuestions=new Map(pilot.source.lessons.flatMap(l=>l.activities).map(q=>[q.id,q]));
assert.equal(newQuestions.size,oldQuestions.size);
assert.deepEqual([...newQuestions.keys()],[...oldQuestions.keys()]);
let changed=0;
for(const [id,q] of oldQuestions){
 const next=newQuestions.get(id);
 if(!allIds.includes(id))assert.deepEqual(next,q);
 else{assert.deepEqual(next.skill_tags,id==='REA-B1-01-Q2'?['reading.detail']:q.skill_tags);assert.equal(next.evidence_weight,q.evidence_weight);if(JSON.stringify(q)!==JSON.stringify(next))changed++}
}
assert.equal(changed,2);
for(const id of guidedIds)assert.deepEqual(newQuestions.get(id),oldQuestions.get(id));
assert.equal(newQuestions.get('REA-B1-01-Q2').prompt,'Select the sentence that explains the specific situation in which longer sessions can be valuable.');
const pkg={id:source.package_id,version:pilot.source.schema_version,digest:digest(pilot.source),source:pilot.source};
const scope=lessonId=>({packageId:pkg.id,version:pkg.version,lessonId});
assert.equal(resolveInteractiveGroups(pilot.manifest,pkg.digest,pkg,{...scope('GRA-A1-08'),version:'1.34.0'}),null);
assert.throws(()=>resolveInteractiveGroups(pilot.manifest,'0'.repeat(64),pkg,scope('GRA-A1-08')));
assert.throws(()=>resolveInteractiveGroups(pilot.manifest,pkg.digest,pkg,{...scope('GRA-A1-08'),packageId:'wrong'}));
assert.throws(()=>resolveInteractiveGroups(pilot.manifest,pkg.digest,{...pkg,source},scope('GRA-A1-08')));
assert.deepEqual(resolveInteractiveGroups(pilot.manifest,pkg.digest,pkg,scope('WRI-A1-01')),[]);
const specs=[...fixture.mixedPractice.items,...fixture.additionalConversions.items];
for(const g of pilot.manifest.groups){
 const s=specs.find(x=>x.sourceIds[0]===g.sourceIds[0]);
 const [good,wrong,partial]=g.kind==='error'?[{id:s.key,repair:s.accepted[0]},{id:s.key,repair:'practises'},{id:s.key,repair:''}]:
 g.kind==='gap'?[s.key,s.options.find(x=>x.id!==s.key).id,'']:[s.key,s.sentences.find(x=>x.id!==s.key).id,''];
 for(const v of [good,wrong,partial])assert.deepEqual(decodeInteractiveResponse(g,encodeInteractiveResponse(g,v)),v);
 const saved={unrelated:'unchanged',...encodeInteractiveResponse(g,good)},before=JSON.stringify(saved);
 const projected=projectInteractiveAnswers([g],saved);
 assert.equal(JSON.stringify(saved),before);
 assert.equal(projected.unrelated,'unchanged');
 assert.throws(()=>projectInteractiveAnswers([g],encodeInteractiveResponse(g,partial)));
 assert.throws(()=>projectInteractiveAnswers([g,g],saved));
 const wrongProjected=projectInteractiveAnswers([g],encodeInteractiveResponse(g,wrong));
 // Assert the real projected answer values against the new explicit keys. This is not a
 // service-level grade or evidence verdict; production grading remains in academic-service.
 for(const id of g.sourceIds){
  const q=newQuestions.get(id);
  if(q.type==='single_choice')assert.equal(projected[id],q.answer.correct_option_id);
  else assert.ok(q.answer.accepted_answers.includes(projected[id]));
 }
 assert.ok(g.sourceIds.some(id=>projected[id]!==wrongProjected[id]));
 assert.throws(()=>decodeInteractiveResponse(g,{[g.sourceIds[0]]:'unknown-response-id'}));
}
const error=pilot.manifest.groups.find(g=>g.kind==='error');
assert.equal(projectInteractiveAnswers([error],encodeInteractiveResponse(error,{id:'w2',repair:'practice'}))[error.sourceIds[0]],'practises -> practice');
for(const g of pilot.manifest.guidedGroups){
 assert.equal(g.evidence_weight,0);
 assert.equal(g.placement,'post-submit-or-separate-guided');
 assert.equal(Object.hasOwn(g,'sourceIds'),false);
 assert.equal(Object.hasOwn(g,'sourceByItem'),false);
 assert.throws(()=>encodeInteractiveResponse(g,{}));
 assert.throws(()=>decodeInteractiveResponse(g,{}));
 assert.throws(()=>projectInteractiveAnswers([g],{}));
}
const museum=pilot.manifest.guidedGroups.find(g=>g.lessonId==='GRA-B1-12');
assert.equal(museum.accepted[0].map(id=>museum.tiles.find(x=>x.id===id).text).join(' '),'where the museum is');
const sort=pilot.manifest.guidedGroups.find(g=>g.kind==='sort');
assert.deepEqual(sort.items.map(x=>x.text),['Wednesday','October','6:45']);
assert.deepEqual(sort.key,{a:'on',b:'in',c:'at'});
assert.equal(sort.explanations.b,'Use in with a month name such as October.');
const roles=load('../content/interactive-pilot-argument-roles.json');
assert.equal(fixture.argumentRolesSource,'content/interactive-pilot-argument-roles.json');
assert.equal(roles.evidence_weight,0);
assert.equal(roles.status,'reviewer-r1-guided-pass');
assert.deepEqual(roles.relatedSourceIds,['FW-U03-A','FW-U05-A']);
assert.equal(new Set(roles.cards.map(c=>c.id)).size,4);
assert.deepEqual(roles.key,{a:'point',b:'explanation',c:'example',d:'link'});
assert.ok(roles.cards.every(c=>roles.zones.some(z=>z.id===roles.key[c.id])&&roles.rationales[c.id]));
assert.ok(roles.boundary.includes('independent writing task remains open'));
assert.deepEqual(resolveInteractiveGroups(pilot.manifest,pkg.digest,pkg,scope('VOC-A2-02')),[]);
const unsafe=JSON.parse(JSON.stringify(fixture));unsafe.mixedPractice.items[0].evidence_weight=1;
assert.throws(()=>compileInteractivePilot(source,unsafe,baseline,'1.35.0'));
console.log('PASS_INTERACTIVE_PILOT_CONTRACT: three independent groups, five separate guided groups; draft only');

// Batch 02 composition is a forward-only delta, independent of active release selection.
const b02=await import('../scripts/compose-interactive-136.mjs');
const source135=load('../content/curriculum-1.35.0-candidate.json'),binding135=load('../content/interactive-1.35.0.json'),delta=load('../content/interactive-batch-02.json');
const source136=load('../content/curriculum-1.36.0-candidate.json'),binding136=load('../content/interactive-1.36.0.json');
assert.equal(digest(source135),binding135.packageDigest);
assert.equal(digest(source136),binding136.packageDigest);
assert.equal(digest(binding136.manifest),binding136.manifestDigest);
const composed=b02.applyBatch02(source135,binding135,delta);
assert.deepEqual(composed.source,source136);
assert.deepEqual(composed.manifest,binding136.manifest);
assert.deepEqual(binding136.manifest.groups,binding135.manifest.groups);
assert.deepEqual(binding136.manifest.guidedGroups.slice(0,5),binding135.manifest.guidedGroups);
assert.equal(binding136.manifest.guidedGroups.length,7);
for(const l of source136.lessons)assert.equal(digest(l),binding136.lessonDigests[l.id]);
assert.deepEqual(source136.lessons.flatMap((l,i)=>l.activities.filter((q,j)=>digest(q)!==digest(source135.lessons[i].activities[j])).map(q=>q.id)),['GRA-A2-12-Q5','GRA-A2-12-Q6']);
assert.deepEqual(source136.lessons.flatMap(l=>l.activities.map(q=>q.id)),source135.lessons.flatMap(l=>l.activities.map(q=>q.id)));
for(const g of binding136.manifest.guidedGroups.slice(5)){
 assert.equal(g.evidence_weight,0);assert.ok(g.transfer);assert.throws(()=>encodeInteractiveResponse(g,{}));assert.throws(()=>projectInteractiveAnswers([g],{}));
}
console.log('PASS_INTERACTIVE_BATCH_02_COMPOSITION');
