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
assert.equal(pilot.manifest.groups.length,8);
assert.throws(()=>compileInteractivePilot(source,fixture,baseline,'1.34.0'));
assert.throws(()=>compileInteractivePilot(source,fixture,'0'.repeat(64),'1.35.0'));
const altered=JSON.parse(JSON.stringify(fixture));altered.additionalConversions.items.find(x=>x.kind==='gap').after=' go to school.';
assert.throws(()=>compileInteractivePilot(source,altered,baseline,'1.35.0'));
const allIds=pilot.manifest.groups.flatMap(g=>g.sourceIds);
assert.equal(allIds.length,14);
assert.equal(new Set(allIds).size,14);
const oldQuestions=new Map(source.lessons.flatMap(l=>l.activities).map(q=>[q.id,q]));
const newQuestions=new Map(pilot.source.lessons.flatMap(l=>l.activities).map(q=>[q.id,q]));
assert.equal(newQuestions.size,oldQuestions.size);
assert.deepEqual([...newQuestions.keys()],[...oldQuestions.keys()]);
let changed=0;
for(const [id,q] of oldQuestions){
 const next=newQuestions.get(id);
 if(!allIds.includes(id))assert.deepEqual(next,q);
 else{assert.deepEqual(next.skill_tags,q.skill_tags);assert.equal(next.evidence_weight,q.evidence_weight);if(JSON.stringify(q)!==JSON.stringify(next))changed++}
}
assert.equal(changed,13);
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
 const [good,wrong,partial]=g.kind==='sequence'?[s.accepted[0],[...s.accepted[0]].reverse(),[s.accepted[0][0]]]:
 g.kind==='matching'?[s.answer,Object.fromEntries(Object.entries(s.answer).map(([id],i,a)=>[id,a[(i+1)%a.length][1]])),{}]:
 g.kind==='sort'?[s.key,Object.fromEntries(Object.keys(s.key).map(id=>[id,'at'])),{[s.cards[0].id]:s.key[s.cards[0].id]}]:
 g.kind==='error'?[{id:s.key,repair:s.accepted[0]},{id:s.key,repair:'practises'},{id:s.key,repair:''}]:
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
const match=pilot.manifest.groups.find(g=>g.kind==='matching');
assert.throws(()=>encodeInteractiveResponse(match,Object.fromEntries(match.items.map(t=>[t.id,match.options[0].id]))));
const seq=pilot.manifest.groups.find(g=>g.kind==='sequence');
assert.throws(()=>encodeInteractiveResponse(seq,[seq.tiles[0].id,seq.tiles[0].id]));
console.log('PASS_INTERACTIVE_PILOT_CONTRACT: eight groups, fourteen source IDs; draft projection only');
