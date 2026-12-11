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
