const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','domain/catalog-taxonomy.ts','domain/formative-practice-catalog.ts','--outDir','.sites-runtime/catalog-test','--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck'],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(root,'.sites-runtime/catalog-test/package.json'),'{'+'"type":"commonjs"'+'}');
const {catalogSections}=require('../.sites-runtime/catalog-test/domain/catalog-taxonomy.js');
const source=require('../content/releases/curriculum-1.2.0-production-import.json');
const lessons=source.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes}));
const sequence=source.course.sequence;
const attempts=[{lessonId:'GRA-A1-01',status:'scored'},{lessonId:'GRA-A1-02',status:'started'}];
const grammar=catalogSections(lessons,sequence,attempts,'grammar');
assert(grammar.grouped);
assert.deepEqual(grammar.sections.map(s=>s.id),['GRA-FOUND','GRA-NOUNS','GRA-TENSE','GRA-PLACE']);
assert.equal(grammar.sections[0].attempted,1);
assert.deepEqual(new Set(grammar.sections.flatMap(s=>s.lessons.map(l=>l.id))),new Set(lessons.filter(l=>l.module==='grammar').map(l=>l.id)));
const filtered=catalogSections(lessons,sequence,attempts,'grammar','A1');
assert(filtered.grouped);
assert(filtered.sections.every(s=>s.lessons.every(l=>l.cefr==='A1')));
assert(!catalogSections(lessons,sequence,attempts,'listening').grouped);
assert(catalogSections(lessons,sequence,attempts,'reading').grouped);
assert(!catalogSections(lessons,sequence,attempts,'writing','B1').grouped);
const expanded=catalogSections([...lessons,{id:'GRA-A2-99',title:'Future topic',module:'grammar',cefr:'A2',minutes:8}],[...sequence,'GRA-A2-99'],attempts,'grammar');
assert.equal(expanded.sections.at(-1).id,'grammar-additional');
assert.equal(expanded.sections.at(-1).lessons[0].id,'GRA-A2-99');
const all=catalogSections(lessons,sequence,attempts);
assert.deepEqual(all.sections[0].lessons.map(l=>l.id),sequence);
console.log('PASS: Grammar topic sections, independent CEFR filter, grouping thresholds, attempt counts and course order.');

const current=require('../content/curriculum-1.42.1-candidate.json');
const formative=require('../.sites-runtime/catalog-test/domain/pronunciation-formative-r1.js').pronunciationFormativeCatalog('1.42.1');
const allPro=current.lessons.filter(l=>l.module==='pronunciation').map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes})).concat(formative);
const order=['PRO-A1-06','PRO-A1-03','PRO-A1-02','PRO-A1-04','PRO-A1-05','PRO-A2-01','PRO-A2-02','PRO-A2-03','PRO-A2-04','PRO-A2-05','PRO-B1-03','PRO-B1-01','PRO-B1-02'];
assert.deepEqual(catalogSections(allPro,current.course.sequence,[],'pronunciation').sections.flatMap(s=>s.lessons.map(l=>l.id)),order);
assert.deepEqual(catalogSections(allPro,current.course.sequence,[],'pronunciation','A2').sections.flatMap(s=>s.lessons.map(l=>l.id)),order.filter(id=>id.startsWith('PRO-A2')));
console.log('PASS: 13 Pronunciation lessons follow Unit progression, independent CEFR filter.');

// Active 1.43.2 taxonomy: test the same canonical + formative projection as the UI.
// The old v1 manifest remains intact for versioned historical compatibility checks.
const active=require('../content/active-curriculum.json');
const taxonomy=require('../content/lesson-groups-v2.json');
const formativeAll=require('../.sites-runtime/catalog-test/domain/formative-practice-catalog.js').formativePracticeCatalog(active.schema_version);
const activeLessons=active.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes})).concat(formativeAll);
const expectedCounts={grammar:76,vocabulary:32,reading:73,listening:41,writing:58,speaking:30,pronunciation:13};
assert.equal(taxonomy.source_content_version,active.schema_version);
assert.equal(activeLessons.length,323);
assert.equal(formativeAll.length,32);
assert.equal(new Set(activeLessons.map(l=>l.id)).size,323);
const allAssigned=new Set();
const currentAttempts=[{lessonId:'GRA-A1-01',status:'scored'},{lessonId:'GRA-A1-02',status:'started'},{lessonId:'SPE-A2-01',status:'scored'}];
const flatten=r=>r.sections.flatMap(s=>s.lessons.map(l=>l.id));
const rank=new Map(active.course.sequence.map((id,i)=>[id,i]));
for(const [skill,count] of Object.entries(expectedCounts)){
 const subset=activeLessons.filter(l=>l.module===skill);
 assert.equal(subset.length,count);
 if(skill!=='pronunciation'){
  const groupIds=new Set();
  for(const g of taxonomy.groups[skill]){
   assert.ok(!groupIds.has(g.id));groupIds.add(g.id);
   assert.ok(g.title.en.trim()&&g.title.vi.trim()&&g.lesson_ids.length);
   for(const id of g.lesson_ids){
    assert.ok(subset.some(l=>l.id===id),'wrong/unknown ID '+id);
    assert.ok(!allAssigned.has(id),'duplicate '+id);allAssigned.add(id);
   }
  }
 }
 for(const cefr of ['all','A1','A2','B1','B2','C1','C2']){
  const result=catalogSections(activeLessons,active.course.sequence,currentAttempts,skill,cefr);
  const want=subset.filter(l=>cefr==='all'||l.cefr===cefr);
  const ids=flatten(result);
  assert.equal(ids.length,want.length,skill+' '+cefr);
  assert.deepEqual(new Set(ids),new Set(want.map(l=>l.id)),skill+' '+cefr);
  assert.ok(!result.sections.some(s=>s.id.endsWith('-additional')),skill+' '+cefr);
  for(const s of result.sections){
   assert.equal(s.attempted,s.lessons.filter(l=>currentAttempts.some(a=>a.lessonId===l.id&&a.status!=='started')).length);
   if(skill!=='pronunciation'){
    const ranks=s.lessons.map(l=>rank.get(l.id)??Infinity);
    assert.deepEqual(ranks,[...ranks].sort((a,b)=>a-b),'course order '+s.id);
   }
  }
  if(skill!=='pronunciation'&&cefr==='all'){
   assert.ok(result.grouped);assert.equal(result.sections.length,taxonomy.groups[skill].length);
  }
 }
}
assert.equal(allAssigned.size,310);
assert.deepEqual(taxonomy.groups.pronunciation,require('../content/lesson-groups-v1.json').groups.pronunciation);
assert.deepEqual(flatten(catalogSections(activeLessons,active.course.sequence,[],'pronunciation')),order);
for(const formativeOnly of [true,false]){
 const filteredLessons=activeLessons.filter(l=>!!l.formative===formativeOnly);
 for(const skill of Object.keys(expectedCounts)){
  const result=catalogSections(filteredLessons,active.course.sequence,[],skill);
  assert.deepEqual(new Set(flatten(result)),new Set(filteredLessons.filter(l=>l.module===skill).map(l=>l.id)));
  assert.equal(flatten(result).length,filteredLessons.filter(l=>l.module===skill).length);
 }
}
console.log('PASS: 323 active lessons, 310 uniquely grouped, 13 retain Unit order; 49 skill/CEFR combinations, practice subsets, progress counts and course order.');
