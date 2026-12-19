'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2017,esModuleInterop:true}}).outputText,f);
const {curriculum1Binding,matchesCurriculum1Package,hasCurriculum1Projection,routePlaybackComplete}=require('../domain/curriculum1-knowledge-projection.ts');
const binding={version:'99.99.99',digest:'a'.repeat(64)},lesson={id:'GRA-A2-01',curriculum1Projection:binding.version};
assert(!matchesCurriculum1Package(binding.version,binding.digest,null));
// Verify default binding behavior without requiring a future release to remain dormant.
assert.equal(matchesCurriculum1Package(binding.version,binding.digest),matchesCurriculum1Package(binding.version,binding.digest,curriculum1Binding));
assert(matchesCurriculum1Package(binding.version,binding.digest,binding));
assert(!matchesCurriculum1Package(binding.version,'b'.repeat(64),binding));
assert(!matchesCurriculum1Package('99.99.98',binding.digest,binding));
assert(!matchesCurriculum1Package('1.32.0',binding.digest,{...binding,version:'1.32.0'}));
assert(!matchesCurriculum1Package('1.28.1',binding.digest,{...binding,version:'1.28.1'}));
assert(!matchesCurriculum1Package('1.25.0',binding.digest,{...binding,version:'1.25.0'}));
assert(matchesCurriculum1Package('1.32.1',binding.digest,{...binding,version:'1.32.1'}));
assert(!matchesCurriculum1Package('01.33.0',binding.digest,{...binding,version:'01.33.0'}));
assert(!matchesCurriculum1Package(binding.version,'short',{...binding,digest:'short'}));
assert(!hasCurriculum1Projection(lesson,binding.version,null));
assert.equal(hasCurriculum1Projection(lesson,binding.version),hasCurriculum1Projection(lesson,binding.version,curriculum1Binding));
assert(hasCurriculum1Projection(lesson,binding.version,binding));
assert(!hasCurriculum1Projection(lesson,'99.99.98',binding));
assert(!hasCurriculum1Projection({id:lesson.id},binding.version,binding));
assert(!hasCurriculum1Projection({...lesson,curriculum1Projection:'1.28.1'},binding.version,binding));
const ranges=(pairs)=>({length:pairs.length,start:i=>pairs[i][0],end:i=>pairs[i][1]});
assert(routePlaybackComplete(ranges([[0,6.048]]),6.048,6.048,false));
assert(!routePlaybackComplete(ranges([[0,6.048]]),6.048,6.048,true));
assert(!routePlaybackComplete(ranges([[0,2],[3,6.048]]),6.048,6.048,false));
assert(!routePlaybackComplete(ranges([[3,6.048]]),6.048,6.048,false));
assert(!routePlaybackComplete(ranges([[0,4]]),6.048,6.048,false));
assert(!routePlaybackComplete(ranges([]),6.048,6.048,false));
assert(!routePlaybackComplete(ranges([[0,8]]),8,6.048,false));
assert(!routePlaybackComplete(ranges([[0,6.048]]),NaN,6.048,false));
const {focusedGrammarTransfers,focusedB2,focusedB2Task,focusedTransferComplete}=require('../domain/curriculum1-focused-transfer.ts');
const voc=require('../content/vocabulary-knowledge-v23.json');
// Vocabulary academic repair: reviewed self-practice only, never use an unrelated worked example.
const allRecalls=Object.values(voc.lessons).flatMap(d=>d.recalls);
assert.equal(Object.keys(voc.lessons).length,22);
assert.equal(allRecalls.length,44);
assert.equal(allRecalls.filter(t=>t.mode==='OPEN_UNSCORED').length,21);
for(const [id,d] of Object.entries(voc.lessons)){
 for(const t of d.recalls){
  assert(t.model.en.trim(),t.id+' must have a direct model');
  if(t.mode==='OPEN_UNSCORED')assert.equal(t.accepted,null,t.id+' remains open, unscored');
 }
 assert(d.transfer.prompt.en.trim()&&d.transfer.model.en.trim()&&d.transfer.criteria.trim(),id+' transfer must have usable guidance');
}
for(const id of ["VOC-B1-01-RECALL-02","VOC-B1-03-RECALL-02","VOC-B1-04-RECALL-02","VOC-B1-05-RECALL-02","VOC-B1-06-RECALL-02","VOC-B1-07-RECALL-02","VOC-B2-01-RECALL-02","VOC-B2-02-RECALL-02","VOC-B2-03-RECALL-02","VOC-B2-04-RECALL-02"]){
 const lesson=voc.lessons[id.replace(/-RECALL-02$/,'')],task=lesson.recalls.find(t=>t.id===id);
 assert(task&&task.mode==='OPEN_UNSCORED'&&task.model.vi.trim()&&task.criteria.trim()&&task.vi.trim(),id+' reviewed direct model and self-check');
 assert.notEqual(task.model.en,lesson.worked.en,id+' must not substitute the teaching example');
}
for(const id of ["VOC-A1-01","VOC-A1-03","VOC-A2-01","VOC-A2-03","VOC-A2-06","VOC-B1-01","VOC-B1-02","VOC-B1-03","VOC-B1-04","VOC-B1-05","VOC-B1-06","VOC-B1-07","VOC-B2-02","VOC-B2-03","VOC-B2-04","VOC-C2-01"]){
 const t=voc.lessons[id].transfer;
 assert(t.prompt.vi.trim()&&t.model.vi.trim(),id+' reviewed bilingual transfer');
}

const {resolveVocabularyGames,wordPath,normalizeGameWord,wordSearchCellAt}=require('../domain/vocabulary-games.ts');
const layouts=require('../content/vocabulary-game-layouts.json');
let memory=0,crossword=0,wordSearch=0,sprint=0,eligible=0;
for(const [id,d] of Object.entries(voc.lessons)){
 const games=resolveVocabularyGames(id,d.cards);if(Object.keys(games).length)eligible++;
 if(games.memory){memory++;assert(games.memory.every(c=>d.cards.includes(c)));}
 if(games.crossword){crossword++;assert(games.crossword.words.every(w=>d.cards.includes(w.card)&&w.cells.length===normalizeGameWord(w.card.term).length));}
 if(games.wordSearch){wordSearch++;for(const w of games.wordSearch.words){
  assert(d.cards.includes(w.card));const size=games.wordSearch.grid.length;
  assert.equal(w.cells.map(n=>games.wordSearch.grid[Math.floor(n/size)][n%size]).join(''),normalizeGameWord(w.card.term));
  assert.deepEqual(wordPath(size,w.cells.at(-1),w.cells[0]),[...w.cells].reverse());
 }}
 if(games.sprint){sprint++;const items=games.sprint.flatMap(g=>g.cards);assert(items.every(c=>d.cards.includes(c)));assert.equal(new Set(items.map(c=>c.id)).size,items.length);}
 if(layouts[id])for(const kind of Object.keys(layouts[id]))assert(games[kind],id+' '+kind+' must bind exact reviewed cards');
}
assert.deepEqual([eligible,memory,crossword,wordSearch,sprint],[19,13,17,9,2]);
assert.deepEqual(resolveVocabularyGames('VOC-B1-02',voc.lessons['VOC-B1-02'].cards),{});
assert.deepEqual(resolveVocabularyGames('VOC-A1-03',[]),{});
const bad=structuredClone(layouts);bad['VOC-A1-03'].crossword.entries[0].row=-1;bad['VOC-A1-03'].wordSearch.entries[0].end=63;bad['VOC-A1-03'].memory[0]='unknown';bad['VOC-A1-03'].sprint[0].cardIds.push(bad['VOC-A1-03'].sprint[1].cardIds[0]);
assert.deepEqual(resolveVocabularyGames('VOC-A1-03',voc.lessons['VOC-A1-03'].cards,bad),{});
assert.equal(normalizeGameWord('bus stop'),'BUSSTOP');
for(const size of [8,10])for(let n=0;n<size*size;n++){
 const x=12+(n%size+.5)*253/size,y=21+(Math.floor(n/size)+.5)*253/size;
 assert.equal(wordSearchCellAt(size,x,y,12,21,253,253),n);
}
assert.equal(wordSearchCellAt(8,11,21,12,21,253,253),null);
assert.equal(wordSearchCellAt(8,265,21,12,21,253,253),null);
assert.equal(wordSearchCellAt(8,12,274,12,21,253,253),null);
assert.equal(wordSearchCellAt(8,NaN,21,12,21,253,253),null);
assert.equal(resolveVocabularyGames('VOC-A1-03',voc.lessons['VOC-A1-03'].cards).wordSearch.words.length,8);
assert.equal(resolveVocabularyGames('VOC-A1-04',voc.lessons['VOC-A1-04'].cards).wordSearch.words.length,7);
assert.deepEqual(wordPath(8,0,10),[]);assert.deepEqual(wordPath(8,0,0),[]);assert.deepEqual(wordPath(8,63,0),[63,54,45,36,27,18,9,0]);

assert.equal(focusedGrammarTransfers.length,2);
for(const t of [...focusedGrammarTransfers,focusedB2]){
 assert.equal(t.maxScore,6);assert.equal(t.criteria.length,3);assert.equal(t.proficiencyWeight,0);assert.equal(t.oralProficiencyWeight,0);
}
const b2=focusedB2Task(voc.lessons['VOC-B2-01'].transfer);
assert(b2);assert(b2.prompt.en.startsWith(voc.lessons['VOC-B2-01'].transfer.prompt.en+' '));assert(b2.feedback.startsWith(voc.lessons['VOC-B2-01'].transfer.model.en));assert.equal(b2.fields.length,2);
assert.equal(focusedB2Task({...voc.lessons['VOC-B2-01'].transfer,criteria:'wrong'}),null);
assert(focusedTransferComplete(['response'],1));assert(!focusedTransferComplete([' '],1));assert(!focusedTransferComplete(['intro','a','b',''],4));assert(focusedTransferComplete(['intro','a','b','c'],4));assert(!focusedTransferComplete(['a'],4));assert(!focusedTransferComplete([],0));
console.log('PASS: exact package gate and focused transfer contracts; synthetic cases only. No validated marking/runtime/browser claim.');
