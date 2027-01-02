'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
require.extensions['.ts']=require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true}}).outputText,filename);
const {VocabularyKnowledgeV23,vocabularyKnowledgeV23Available,normalizeVocabularyRecall}=require('../app/vocabulary-knowledge-v23.tsx');
const data=require('../content/vocabulary-knowledge-v23-1.43.2.json'),base=require('../content/curriculum-1.28.0-candidate.json');
// Completion-development delta only. The historic 22-mapping check below remains intact.
if(process.argv[2]==='--completion'){
 require.extensions['.css']=()=>{}; // SSR fixture only; actual styles verified in browser.
 const crypto=require('node:crypto'),delta=require('../content/batches/voc-v23-approved-delta.json'),overlay=require('../content/vocabulary-knowledge-v23-completion.json'),candidate=require('../content/curriculum-1.43.2-candidate.json'),prior=require('../content/curriculum-1.43.1-candidate.json');
 const {vocabularyCompletionAvailable,normalizeVocabularyCompletionRecall}=require('../app/vocabulary-knowledge-v23.tsx');
 const {curriculum1KnowledgeAvailable,Curriculum1Knowledge}=require('../app/curriculum1-knowledge.tsx');
 const {validateSeed,mapSeed}=require('../domain/academic.ts'),{validateContent}=require('../domain/content-model.ts');
 const {interactiveReleases}=require('../domain/interactive-release.ts'),{academicService,sourceDigest}=require('../application/academic-service.ts');
 const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts'),{formativePracticeCatalog}=require('../domain/formative-practice-catalog.ts');
 // Independently reviewed Feedback Recall R1: verify the exact ten approved
 // additions, then reconstruct the immutable historical source to retain the
 // original full-blob guard for all other fields.
 const approvedRecallCriteria={
  "VOC-A1-01-RECALL-02": "Use lend for giving something temporarily, not borrow. Include the marker and your friend. Both “lend someone something” and “lend something to someone” work.",
  "VOC-A1-02-RECALL-02": "Describe two activities you do. Use often for the more frequent activity and sometimes for the less frequent one. Put the frequency word in a natural position, for example before the main verb.",
  "VOC-A1-03-RECALL-02": "Start politely and ask for help finding the market. A request with could or can is suitable. The wording can be different from the model.",
  "VOC-A1-04-RECALL-02": "Name an object in a living room and say where it is or something true about it. Use a complete sentence, with a suitable article for a singular countable noun if needed.",
  "VOC-A2-02-RECALL-02": "Describe an activity at the festival and how you travel there. Use at least two suitable phrases from the cards, such as get off the bus and join a group.",
  "VOC-A2-03-RECALL-02": "Clearly ask for a bag in a shop. Use a polite request such as Could I have ... , please? A different natural polite request is also fine.",
  "VOC-A2-04-RECALL-02": "Give two distinct ideas: a hobby you enjoy and a duty you have at home. Choose appropriate expressions, for example keen on + noun/-ing and responsible for + noun/-ing.",
  "VOC-A2-05-RECALL-02": "Give two feasible actions for preparing a cold snack. Use two different cooking verbs and name what each action is done to; for example, wash fruit and add it to yoghurt.",
  "VOC-A2-06-RECALL-02": "Suggest a practical way for the group to share the single glue stick. Use cautious wording, such as could or might, rather than promising a result.",
  "VOC-B1-02-RECALL-02": "Use a noun in one sentence and an adjective from the same word family in another. The noun should name a person, thing or idea; the adjective should describe a noun or follow a linking verb. Other suitable word families are welcome."
};
 const oldData=structuredClone(data),seen=new Set();
 for(const lesson of Object.values(oldData.lessons))for(const r of lesson.recalls){
  if(!Object.hasOwn(approvedRecallCriteria,r.id))continue;
  assert(!seen.has(r.id));seen.add(r.id);
  assert.equal(r.mode,'OPEN_UNSCORED');assert.equal(r.accepted,null);
  assert.equal(r.criteria,approvedRecallCriteria[r.id]);r.criteria='';
 }
 assert.equal(seen.size,Object.keys(approvedRecallCriteria).length);
 const oldBytes=Buffer.from(JSON.stringify(oldData,null,2)+'\n','utf8');
 assert.equal(crypto.createHash('sha1').update('blob '+oldBytes.length+'\0').update(oldBytes).digest('hex'),'65f8c49441ca405581e53a75a0f3d1a82d063847');
 assert.deepEqual(overlay.lessons,delta.lessons);assert.deepEqual(candidate,{...prior,schema_version:'1.43.2'});
 assert.deepEqual(validateSeed(candidate),[]);assert.deepEqual(validateContent(mapSeed(candidate)),[]);
 const ids=new Set(),voc=candidate.lessons.filter(l=>l.module==='vocabulary');assert.equal(voc.length,32);
 let total=[0,0,0,0,0,0],primary=0;
 for(const l of voc){
  const current={...l,curriculum1Projection:candidate.schema_version},old={...l,curriculum1Projection:prior.schema_version};
  assert(curriculum1KnowledgeAvailable(current,candidate.schema_version));
  const d=overlay.lessons[l.id];
  if(!d){assert(curriculum1KnowledgeAvailable(old,prior.schema_version));continue;}
  assert(vocabularyCompletionAvailable(current,candidate.schema_version));
  assert(!vocabularyCompletionAvailable(l,candidate.schema_version));assert(!vocabularyCompletionAvailable(old,candidate.schema_version));
  for(const v of ['1.28.0','1.28.1','1.42.1','1.43.0','1.43.1','1.99.0'])assert(!vocabularyKnowledgeV23Available({...l,curriculum1Projection:v},v));
  assert(!curriculum1KnowledgeAvailable(old,prior.schema_version));
  assert.deepEqual(d.deck.map(x=>x.cardId),d.cards.map(x=>x.id));assert.deepEqual(d.groups.flatMap(x=>x.cardIds),d.cards.map(x=>x.id));
  for(const item of [...d.cards,...d.recalls,...d.quickChecks]){assert(!ids.has(item.id));ids.add(item.id);}
  assert(d.cards.every(c=>c.speech.length===2&&c.speech[1]===c.exampleEn));
  for(const r of d.recalls)if(r.accepted){assert.equal(r.mode,'DETERMINISTIC_UNSCORED');for(const key of r.accepted){assert.equal(normalizeVocabularyCompletionRecall(' '+key.toUpperCase()+' '),key);assert.notEqual(normalizeVocabularyCompletionRecall(key+'!'),key);assert.notEqual(normalizeVocabularyCompletionRecall(key+' x'),key);}total[3]++;}else{assert.equal(r.mode,'OPEN_UNSCORED');assert(r.criteria&&r.model.en);total[4]++;}
  for(const q of d.quickChecks){assert.equal(q.options.length,3);assert.equal(q.options.filter(o=>o.id===q.key).length,1);assert(q.options.every(o=>o.feedbackEn&&o.feedbackVi))}
  for(const vi of [false,true]){const html=renderToStaticMarkup(React.createElement(Curriculum1Knowledge,{lesson:current,version:candidate.schema_version,showVi:vi}));assert.equal((html.match(/aria-label="Vocabulary Knowledge v2.3"/g)||[]).length,1);assert.equal((html.match(/class="sle-ms-card sle-voc-card"/g)||[]).length,d.cards.length);assert(html.includes('Original lesson notes')&&html.includes('Lesson notes'));assert.equal(html.includes('lang="vi"'),vi);if(!vi)for(const g of d.groups)assert(!html.includes(g.heading.split(' · ')[1]));assert(!html.includes('Correct choice')&&!html.includes('Self-comparison · no automatic grading'));assert(!html.includes('Vocabulary games'))}
  total[0]+=d.cards.length;total[1]+=d.recalls.length;total[2]+=d.quickChecks.length;total[5]++;primary+=l.activities.length;
 }
 assert.deepEqual(total,[92,20,20,10,10,10]);assert.equal(ids.size,132);assert.equal(primary,72);
 assert.equal(Object.keys(overlay.lessons).length+Object.keys(data.lessons).length,32);
 const counts=['cards','recalls','quickChecks'].map(k=>Object.values({...data.lessons,...overlay.lessons}).reduce((n,l)=>n+l[k].length,0));assert.deepEqual(counts,[347,64,64]);
 assert.deepEqual(require('../content/interactive-1.43.2.json').lessonDigests,require('../content/interactive-1.43.1.json').lessonDigests);
 const r2=require('../content/curriculum-1.43.3-candidate.json');
 for(const l of r2.lessons.filter(l=>l.module==='vocabulary')){
  const version=r2.schema_version,current={...l,curriculum1Projection:version};
  assert(curriculum1KnowledgeAvailable(current,version));
  const html=renderToStaticMarkup(React.createElement(Curriculum1Knowledge,{lesson:current,version,showVi:false}));
  assert.equal((html.match(/aria-label="Vocabulary Knowledge v2.3"/g)||[]).length,1);
  if(l.id==='VOC-B1-01')assert(html.includes(require('../content/vocabulary-knowledge-v23.json').lessons[l.id].goal.en));
 }
 (async()=>{
 const packages=[],attempts=new Map(),owner='synthetic-voc-completion',repo={packages:async()=>packages.slice(),addPackage:async x=>packages.push(x),attempts:async()=>[...attempts.values()],start:async(_,a)=>attempts.set(a.id,a),saveDraft:async(_,id,patch)=>attempts.set(id,{...attempts.get(id),...patch})};
 const svc=academicService(repo,{},owner,interactiveReleases);
 let preview=await svc.preview(prior);await svc.importPackage(prior,preview.token,true);
 const old=await svc.lesson('VOC-A1-05',prior.schema_version),a=await svc.start('VOC-A1-05','voc-completion-old-attempt');await svc.draft(a.id,{'VOC-A1-05-Q1':'A'});const previous=structuredClone([...attempts.values()]);
 preview=await svc.preview(candidate);assert.deepEqual(preview.errors,[]);assert.deepEqual(preview.counts,{add:0,update:0,skip:291,conflict:0});await svc.importPackage(candidate,preview.token,true);
 assert.deepEqual([...attempts.values()],previous);assert.deepEqual(await svc.lesson('VOC-A1-05',prior.schema_version),old);const fresh=await svc.lesson('VOC-A1-05',candidate.schema_version);assert.equal(fresh.lesson.curriculum1Projection,candidate.schema_version);assert(fresh.lesson.activities.every(q=>!q.answer&&!q.feedback));
 const catalog=await svc.catalog();assert.equal(catalog.lessons.length,291);const formative=formativePracticeCatalog(catalog.version);assert.deepEqual(formative,formativePracticeCatalog(prior.schema_version));const guide=unitGuideForCatalog([...catalog.lessons,...formative],catalog.course.sequence,catalog.curriculum1Projection);assert.equal(guide.units.length,60);assert.equal(guide.mappedLessonCount,323);assert.equal(guide.unmappedLessons.length,0);
 console.log(JSON.stringify({result:'PASS',scope:'Vocabulary completion source SSR and exact-version import',newMappings:10,totalMappings:32,cards:92,recalls:20,quickChecks:20,transfers:10,primaryUnchanged:72,unchangedCanonical:291,oldDraft:'preserved',unitRoutes:323,grammarUnchanged:true}));
 })().catch(e=>{console.error(e);process.exitCode=1});return;
}
const expected=base.lessons.filter(x=>x.module==='vocabulary').map(x=>x.id).sort();
assert.deepEqual(Object.keys(data.lessons).sort(),expected);assert.equal(expected.length,22);
let cards=0,recall=0,quick=0,renders=0,deterministic=0,open=0;
for(const id of expected){
 const d=data.lessons[id],lesson=base.lessons.find(l=>l.id===id);
 assert(vocabularyKnowledgeV23Available(lesson,'1.28.0'));
 for(const version of ['1.25.0','1.27.0','1.29.0','1.32.0'])assert(!vocabularyKnowledgeV23Available(lesson,version));
 assert(!vocabularyKnowledgeV23Available({...lesson,module:'grammar'},'1.28.0'));
 assert.deepEqual(d.deck.map(x=>x.cardId),d.cards.map(x=>x.id));
 assert.deepEqual(d.groups.flatMap(x=>x.cardIds),d.cards.map(x=>x.id));
 assert(d.cards.every(c=>c.speech.length===2&&c.speech[1]===c.exampleEn));
 assert.equal(d.recalls.length,2);assert.equal(d.quickChecks.length,2);
 for(const r of d.recalls){if(r.accepted){deterministic++;assert.equal(r.mode,'DETERMINISTIC_UNSCORED');assert(r.accepted.every(x=>typeof x==='string'&&x.length>0)&&r.model.en)}else{open++;assert.equal(r.mode,'OPEN_UNSCORED')}}
 for(const q of d.quickChecks){assert.equal(q.options.length,3);assert.equal(q.options.filter(o=>o.id===q.key).length,1);assert(q.options.every(o=>o.feedbackEn&&o.feedbackVi))}
 for(const showVi of [false,true]){
 const html=renderToStaticMarkup(React.createElement(VocabularyKnowledgeV23,{lesson,version:'1.28.0',showVi}));renders++;
 assert(html.includes('Vocabulary Knowledge v2.3'));assert.equal((html.match(/class="sle-ms-card sle-voc-card"/g)||[]).length,d.cards.length);
 assert.equal(html.includes('lang="vi"'),showVi);
 assert(!html.includes('correct_option_id')&&!html.includes('accepted_answers')&&!html.includes('Compare with the target phrase')&&!html.includes('Self-comparison · no automatic grading'));
 assert(!html.includes('Hide model'));assert(!html.includes('Correct choice'));
 }
 cards+=d.cards.length;recall+=d.recalls.length;quick+=d.quickChecks.length;
}
assert.deepEqual([cards,recall,quick,deterministic,open,renders],[255,44,44,23,21,44]);
assert.equal(normalizeVocabularyRecall('  ON   BALANCE! '),'on balance');
assert.notEqual(normalizeVocabularyRecall('on balances'),'on balance');
const code=fs.readFileSync('app/vocabulary-knowledge-v23.tsx','utf8'),foundation=fs.readFileSync('app/foundation.tsx','utf8');
assert(!/fetch\(|localStorage|sessionStorage|foundationRequest\(|\.getVoices\(|\.voice\s*=/.test(code));
// Speech moved from this view to the shared browser-voice session. Keep
// testing the actual behavior, not the pre-refactor component spelling.
assert(code.includes('useBrowserSpeech()')&&code.includes('speak(c.speech[i])'));
const {createBrowserVoiceSession}=require('../domain/browser-voice-session.ts');
const spoken=[],states=[];let cancelled=0;
const localVoice={lang:'en-GB',localService:true};
global.window={speechSynthesis:{getVoices:()=>[localVoice],cancel:()=>cancelled++,speak:u=>spoken.push(u)}};
global.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
try{
 const session=createBrowserVoiceSession(state=>states.push(state)),card=data.lessons[expected[0]].cards[0];
 session.speak(card.speech[0]);
 assert.equal(spoken.length,1);assert.equal(spoken[0].text,card.speech[0]);
 assert.equal(spoken[0].lang,'en-GB');assert.equal(spoken[0].rate,0.92);assert.equal(spoken[0].voice,localVoice);
 assert.equal(states.at(-1).status,'playing');assert.equal(cancelled,1);
 session.speak(card.speech[1]);assert.equal(spoken.length,2);assert.equal(spoken[1].text,card.speech[1]);assert(cancelled>1);
 spoken[0].onend();assert.equal(states.at(-1).status,'playing','stale speech completion cannot stop the new utterance');
 spoken[1].onend();assert.equal(states.at(-1).status,'finished');session.dispose();
 delete global.window.speechSynthesis;
 session.speak(card.speech[0]);assert.equal(states.at(-1).status,'unavailable');
}finally{delete global.window;delete global.SpeechSynthesisUtterance}
assert(foundation.includes('vocabularyKnowledgeV23Available(lesson,loadedLessonVersion.current)?<VocabularyKnowledgeV23'));
console.log(JSON.stringify({gate:'VOCABULARY_V23_SOURCE_SSR',result:'PASS',lessons:22,cards,recall,quick,deterministic,open,renders,scope:'unscored version pinned'}));
// The existing Vocabulary gate continues to exercise the historic mappings,
// then the explicitly bound completion when it is the active package.
if(['1.43.2','1.43.3','1.43.4'].includes(require('../content/active-release.json').version))
 require('node:child_process').execFileSync(process.execPath,[__filename,'--completion'],{stdio:'inherit'});
