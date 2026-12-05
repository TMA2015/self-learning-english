import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {curriculumWritingContract, curriculumWritingContractIds, resolveCurriculumWritingSource} from '../ai/writing-formative-curriculum-sources.mjs';
import {rubricFor} from '../domain/writing-formative-score.mjs';
const p=JSON.parse(readFileSync(new URL('../content/curriculum-1.34.0-candidate.json',import.meta.url),'utf8'));
const ids=curriculumWritingContractIds();
assert.equal(ids.length,37);
assert.equal(ids.filter(id=>id.startsWith('WRI-B2-')).length,12);
for(const id of ids){
 const t=curriculumWritingContract(id),r=rubricFor(id);
 assert.equal(r.level,t.level);
 assert.equal(r.requiresMedia,false);
 assert.equal(r.mask.includes('F'),t.sources.length>0);
 assert.equal(r.mask.includes('V'),t.revisionMode!=='none');
 assert.ok(t.requirements.every(x=>t.prompt.includes(x)));
 assert.deepEqual(resolveCurriculumWritingSource(p,id),t);
 const lesson=p.lessons.find(l=>l.id===t.lessonId),fixture={lessons:[structuredClone(lesson)]};
 const q=fixture.lessons[0].activities.find(q=>q.id===id);
 q.prompt+=' changed';assert.equal(resolveCurriculumWritingSource(fixture,id),null);
 q.prompt=t.prompt;
 if(t.sourceBoundary){fixture.lessons[0].explanation.en=fixture.lessons[0].explanation.en.replace(t.sources[0],t.sources[0]+' changed');assert.equal(resolveCurriculumWritingSource(fixture,id),null);}
 if(t.baselineBoundary){const changed=structuredClone(lesson);changed.explanation.en=changed.explanation.en.replace(t.baselineText,t.baselineText+' changed');assert.equal(resolveCurriculumWritingSource({lessons:[changed]},id),null);assert.equal(t.revisionMode,'baselineOnly');}
 const duplicate={lessons:[lesson,lesson]};assert.equal(resolveCurriculumWritingSource(duplicate,id),null);
 t.requirements.length=0;assert.ok(curriculumWritingContract(id).requirements.length);
}
assert.equal(curriculumWritingContract('WRI-B2-09-Q1').revisionMode,'baselineOnly');
assert.ok(!curriculumWritingContract('WRI-B2-04-Q1').sources[0].includes('Question format:'));
assert.ok(!curriculumWritingContract('WRI-B2-12-Q1').sources[0].includes('Four-part task model'));
for(const id of ['WRI-B1-08-Q1','WRI-C2-05-Q1','unknown'])assert.equal(resolveCurriculumWritingSource(p,id),null);
console.log('Curriculum exact source projection PASS: '+ids.length+' tasks; no provider, scoring or runtime activation');
