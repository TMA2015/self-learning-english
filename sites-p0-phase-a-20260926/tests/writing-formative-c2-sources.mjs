import assert from 'node:assert/strict';
import {c2WritingSourceContract as get,c2WritingContractIds as ids,checkC2WritingSource as check} from '../ai/writing-formative-c2-sources.mjs';
assert.deepEqual(ids().sort(),['WRI-C2-01-Q1','WRI-C2-02-Q1','WRI-C2-03-Q1','WRI-C2-04-Q1','WRI-C2-05-Q1']);
for(const id of ids()){
 const c=get(id);assert.ok(c.sourceText.length>1000);assert.ok(c.prompt.length>500);
 assert.ok(c.requirements.every(x=>c.prompt.includes(x)));
 assert.equal(check(id,c.prompt,c.sourceText),true);
 assert.equal(check(id,c.prompt+' changed',c.sourceText),false);
 assert.equal(check(id,c.prompt,c.sourceText+' changed'),false);
 const copy=get(id);copy.requirements.length=0;assert.ok(get(id).requirements.length);
 assert.equal(c.revisionScope,/0[12]-Q1$/.test(id)?'focused-repair':'full-draft-pair');
}
assert.equal(get('WRI-C2-05'),null);
assert.equal(get('WRI-C2-05-Q1').media.transferId,'C2-U10-TRANSFER-01');
assert.equal(get('C2-U10-TRANSFER-01'),null);
console.log('C2 source contract projection PASS');
