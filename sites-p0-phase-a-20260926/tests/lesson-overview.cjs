'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
// SSR imports both TSX components and their TypeScript domain dependencies.
require.extensions['.ts']=require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true}}).outputText,f);
// Match the existing knowledge-compat SSR harness: CSS is handled by the real build/browser gates.
// Register after TS/TSX so extensionless component imports cannot resolve to a stylesheet.
require.extensions['.css']=()=>{};
assert.equal(require.resolve('../app/interactive-practice'),require('node:path').resolve(__dirname,'../app/interactive-practice.tsx'));
const {LessonOverviewNotes,learnerLessonText}=require('../app/lesson-overview-notes.tsx');
const {verifyActiveRelease}=require('../scripts/active-release.cjs');
const {source}=verifyActiveRelease(),skills=['listening','writing','speaking','pronunciation'];
const lessons=source.lessons.filter(l=>skills.includes(l.module));
let renders=0;
for(const lesson of lessons)for(const showVi of [false,true]){
 const pilot=['1.37.0','1.38.0','1.39.0'].includes(source.schema_version)&&['SPE-A2-02','PRO-A2-03'].includes(lesson.id),revised=pilot&&['1.38.0','1.39.0'].includes(source.schema_version);
 const html=renderToStaticMarkup(React.createElement(LessonOverviewNotes,{lesson,showVi,structuredPilot:pilot,revisedPilot:revised,modelAudio:revised&&lesson.id==='PRO-A2-03'?{url:'/pronunciation-audio/PRO-A2-03-v1.mp3',duration:13.536}:null,hideExamples:pilot}));
 if(revised){if(lesson.id==='SPE-A2-02')assert(html.includes('sle-oral-language')&&html.includes('A locker that will not open')&&!html.includes('Room 18'));else assert(html.includes('Notice voicing (optional)')&&html.includes('Browser voice: wanted')&&html.includes('/pronunciation-audio/PRO-A2-03-v1.mp3')&&html.includes('<details'));}
 else if(pilot){if(lesson.id==='SPE-A2-02')assert(html.includes('A locker that will not open')&&html.includes('<li>')&&!html.includes('Room 18'));else assert(html.includes('<table>')&&html.includes('Optional: notice voicing')&&html.includes('<details>'));}
 assert(html.includes('Learning goals')&&html.includes('sle-overview-heading'),lesson.id);
 assert(!/adult review|adult reviews|adult feedback|người lớn đánh giá|người lớn nhận xét|Real MP3 required before import/i.test(html),lesson.id+' learner copy');
 assert(!html.includes('correct_option_id')&&!html.includes('accepted_answers'),lesson.id+' no key exposure');
 assert.equal(html.includes('lang="vi"'),showVi,lesson.id+' bilingual heading');
 // Current revised source uses source-driven example cards instead of the old
 // fixed demos. Test the content actually supplied, not historic wording.
 if(!pilot&&['1.34.0','1.35.0','1.36.0','1.37.0','1.38.0','1.39.0'].includes(source.schema_version)&&['WRI-A2-03','LIS-A1-02','PRO-A2-03'].includes(lesson.id)){
  for(const example of lesson.examples){
   const ix=example.indexOf(' · '),labeled=ix>0&&ix<35;
   const text=learnerLessonText(labeled?example.slice(ix+3):example);
   assert(html.includes(renderToStaticMarkup(React.createElement('p',null,text))),lesson.id+' current example rendered from source');
  }
  if(lesson.id==='WRI-A2-03')assert(!html.includes('Audience and options'),'No stale fixed example substituted');
  if(lesson.id==='LIS-A1-02')assert(html.includes('First listen')&&html.includes('Second listen'));
 }
 renders++;
}

// R2 is a reviewed teaching projection, bound to the exact active immutable
// package. The source/assessment package itself must still pass active-release.
const r2=require('../content/listening-prelistening-r2.json');
const {TeachingBlocks}=require('../app/teaching-blocks.tsx');
const r2Baseline=require('../content/curriculum-1.42.1-candidate.json');
if(source.schema_version===r2.baseline_curriculum)assert.deepEqual(source,r2Baseline,'active package must remain identical to the reviewed baseline');
const listening=r2Baseline.lessons.filter(l=>l.module==='listening');
const crypto=require('node:crypto');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync('content/listening-prelistening-r2.json')).digest('hex'),'d499f33a7871a6b0ea5c0e2f93a9d4ced5419abb0e5bcb128929a5fc2f35ed23','exact Owner handoff');
assert.equal(r2.academic_review.verdict,'ACADEMIC PASS');
assert.equal(r2.academic_review.approved_lessons,41);
assert.equal(r2.baseline_curriculum,'1.42.1');
assert.equal(r2.lessons.length,41);
assert.equal(listening.length,41);
assert.equal(listening.reduce((n,l)=>n+l.activities.length,0),271);
const r2ById=new Map(r2.lessons.map(row=>[row.lesson_id,row]));
assert.equal(r2ById.size,41);
assert.deepEqual([...r2ById.keys()].sort(),listening.map(l=>l.id).sort());
const block=text=>renderToStaticMarkup(React.createElement(TeachingBlocks,{text}));
const render=(lesson,showVi,version)=>renderToStaticMarkup(React.createElement(LessonOverviewNotes,{lesson,showVi,version}));
// Exercise the exact approved R2 projection on every registered retained
// package, not just the original release: 1.43.2 exposed a real missing binding.
const reviewedVersions=[r2.baseline_curriculum,'1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'];
let listeningRenders=0;
for(const version of reviewedVersions){
 const retained=require('../content/curriculum-'+version+'-candidate.json').lessons.filter(l=>l.module==='listening');
 assert.deepEqual(retained,listening,version+' exact retained Listening records');
 for(const lesson of retained){
  const row=r2ById.get(lesson.id),projected={...lesson,curriculum1Projection:version};
  for(const key of ['how_to_listen_en','what_to_listen_for_en','optional_support_vi','independent_example_en'])assert(typeof row[key]==='string'&&row[key].trim(),lesson.id+' '+key);
  for(const showVi of [false,true]){
   const html=render(projected,showVi,version);
   assert.equal((html.match(/data-listening-prelisten="r2"/g)||[]).length,1,lesson.id+' '+version);
   for(const title of ['Learning goals','How to listen','What to listen for','Independent example'])assert.equal((html.match(new RegExp('>'+title+'<','g'))||[]).length,1,lesson.id+' '+title);
   for(const key of ['how_to_listen_en','what_to_listen_for_en','independent_example_en'])assert(html.includes(block(row[key])),lesson.id+' exact '+key);
   assert.equal(html.includes(renderToStaticMarkup(React.createElement('div',{className:'sle-overview-vi',lang:'vi'},row.optional_support_vi))),showVi,lesson.id+' VN toggle');
   assert(html.includes('The transcript is available after submission only')&&html.includes('Listening remains unassessed'),lesson.id+' safeguards');
   assert(!html.includes('correct_option_id')&&!html.includes('accepted_answers')&&!html.includes('<audio'),lesson.id+' no alternate assessment/player');
   assert(!html.includes('>Example 1<'),lesson.id+' no old example block');
   listeningRenders++;
  }
  assert(!render(projected,false,'1.42.0').includes('data-listening-prelisten'));
  assert(!render({...lesson,curriculum1Projection:'1.42.0'},false,'1.42.0').includes('data-listening-prelisten'));
  assert(!render({...lesson,curriculum1Projection:'1.99.0'},false,'1.99.0').includes('data-listening-prelisten'));
  assert(!render(lesson,false,version).includes('data-listening-prelisten'),'missing verified version marker');
 }
}
console.log(JSON.stringify({gate:'SLE_LISTENING_PRELISTEN_R2',result:'PASS',lessonCount:listening.length,scoredItems:271,versions:reviewedVersions,renders:listeningRenders,scope:'Exact retained source and actual renderer in both languages; version rejection; assessment source unchanged'}));

// Generic notes use the actual shared component. Exercise every canonical
// explanation and example (not just the two screenshots) with content-fidelity
// checks. Semantic formatting and authoring labels may change; words may not.
const compact=x=>x.replace(/\s+/g,'');
const visibleMarkup=x=>compact(x.replace(/<[^>]*>/g,''));
const escapeText=x=>renderToStaticMarkup(React.createElement(React.Fragment,null,x));
function expectedVisible(text){
 return text.replace(/\r\n?/g,'\n').split('\n').map(line=>{
  line=line.replace(/^(\s*(?:#{1,6}\s+)?(?:\*\*)?)CORE[- ]+[1-4]\s*[:—–-]\s*/i,'$1');
  if(/^\|/.test(line)){
   const cells=line.split('|').slice(1,-1).map(s=>s.trim());
   if(cells.every(c=>/^:?-+:?$/.test(c)))return '';
   line=cells.join(' ');
  }
  return (/^#{1,6}\s+/.test(line)?line.replace(/^#{1,6}\s+/,''):line.replace(/^[-*] |^\d{1,2}[.)] /,''))
   .replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\*([^*]+)\*/g,'$1');
 }).join(' ');
}
let teachingBlocks=0;
for(const lesson of source.lessons){
 for(const raw of [lesson.explanation.en,lesson.explanation.vi,...lesson.examples]){
  const text=learnerLessonText(raw||'');
  const html=renderToStaticMarkup(React.createElement(TeachingBlocks,{text,overview:true}));
  assert.equal(visibleMarkup(html).replace(/\*/g,''),compact(escapeText(expectedVisible(text))).replace(/\*/g,''),lesson.id+' no wording or punctuation (other than Markdown asterisks) lost in formatted teaching blocks');
  assert(!/(?:^|>)\s*(?:<strong>)?CORE[- ]+[1-4]\s*[:—–-]/i.test(html),lesson.id+' authoring marker');
  teachingBlocks++;
 }
}
// A literal asterisk and HTML must be preserved as inert text, not interpreted.
const safe=renderToStaticMarkup(React.createElement(TeachingBlocks,{overview:true,text:'### Heading\n**CORE-2 — Model.** *example*\n| A | B |\n|---|---|\n| * | <script>alert(1)</script> |\n- One\n- Two\n1. First'}));
for(const token of ['<h4 class="sle-overview-subheading">Heading</h4>','<strong>Model.</strong>','<em>example</em>','<table>','<td>*</td>','&lt;script&gt;','<ul','<ol'])assert(safe.includes(token),token);
assert(!safe.includes('<script>')&&!safe.includes('CORE-2'));
assert(block('### Heading').includes('### Heading'),'specialised TeachingBlocks default remains unchanged');

const {curriculum1KnowledgeAvailable,Curriculum1Knowledge}=require('../app/curriculum1-knowledge.tsx');
const {structuredGrammarAvailable,StructuredGrammarNotes}=require('../app/structured-grammar.tsx');
const {readingKnowledgeV23Available,ReadingKnowledgeV23}=require('../app/reading-knowledge-v23.tsx');
const {vocabularyKnowledgeV23Available,VocabularyKnowledgeV23}=require('../app/vocabulary-knowledge-v23.tsx');
let routeRenders=0,genericRoutes=0,originalNotes=0;
for(const lesson of source.lessons.filter(l=>!['speaking','pronunciation'].includes(l.module))){
 const version=source.schema_version,projected={...lesson,curriculum1Projection:version};
 // The same ordered projection predicates used by FoundationPlayer; no
 // substitute sample data. Oral Golden routes are protected separately.
 const View=curriculum1KnowledgeAvailable(projected,version)?Curriculum1Knowledge:structuredGrammarAvailable(projected,version)?StructuredGrammarNotes:vocabularyKnowledgeV23Available(projected,version)?VocabularyKnowledgeV23:readingKnowledgeV23Available(projected,version)?ReadingKnowledgeV23:LessonOverviewNotes;
 for(const showVi of [false,true]){
  const html=renderToStaticMarkup(React.createElement(View,{lesson:projected,showVi,version}));
  assert(html.length>100,lesson.id+' nonempty notes');
  if(lesson.module==='listening')assert(html.includes('data-listening-prelisten="r2"'),lesson.id+' current pre-listening projection');
  if(['GRA-B2-03','GRA-B2-04','GRA-C1-02','GRA-C1-03','GRA-C1-04'].includes(lesson.id)){
   assert(html.includes('sle-overview-teaching')&&html.includes('<table>')&&!html.includes('CORE-1')&&!html.includes('|---'),lesson.id+' screenshot bug regression');
  }
  if(html.includes('sle-overview-teaching'))assert(!/(?:^|>)\s*(?:<strong>)?CORE[- ]+[1-4]\s*[:—–-]/i.test(html),lesson.id+' no raw author labels in generic notes');
  if(!showVi&&html.includes('sle-overview-teaching'))genericRoutes++;
  if(!showVi&&html.includes('Original lesson notes'))originalNotes++;
  routeRenders++;
 }
}
console.log(JSON.stringify({gate:'SLE_GENERIC_NOTE_FORMAT',result:'PASS',canonicalLessons:source.lessons.length,teachingBlocks,routeRenders,genericRoutes,originalNotes,scope:'Actual React SSR, canonical text fidelity, projection predicates, no executable markup'}));

// Historical fixed demos are valid only for their unchanged source fixture.
const historical=require('../content/curriculum-1.28.1-candidate.json');
for(const id of ['WRI-A2-03','LIS-A1-02','PRO-A2-03'])for(const showVi of [false,true]){
 const lesson=historical.lessons.find(l=>l.id===id);assert(lesson);
 const html=renderToStaticMarkup(React.createElement(LessonOverviewNotes,{lesson,showVi}));
 if(id==='WRI-A2-03')assert(html.includes('Art Club')&&html.includes('Before you submit')&&html.includes('<table>'));
 if(id==='LIS-A1-02')assert(html.includes('First listen')&&html.includes('Second listen'));
 if(id==='PRO-A2-03')assert(html.includes('sle-overview-ipa')&&html.includes('worked late'));
}
const f=fs.readFileSync('app/foundation.tsx','utf8');
assert(f.indexOf('className="foundation-player-nav"')<f.indexOf('className="sle-lesson-header"'));
assert(f.includes('data-lesson-id={lesson.id}'),'Stable non-visible player identity');
for(const token of ['This saved attempt uses content','View archived notes','View current lesson notes','historicalVersionSuffix','foundation-attempt-details'])assert(!f.includes(token),token);
assert(f.includes('const view=await loadLesson(id,existing?.version??catalog?.version)'));
assert(f.includes('if(existing)validateOptionOrder(view.lesson.activities,existing)'));
assert(f.includes('renderOverviewNotes(currentNotes?.lesson??lesson'));
assert(f.includes('WritingAIReview')&&f.includes('listeningAudioHint(playbackVerified'));
console.log(JSON.stringify({gate:'SLE_LESSON_OVERVIEW',result:'PASS',lessons:lessons.length,renders,scope:'SSR and source; browser regression separate'}));
