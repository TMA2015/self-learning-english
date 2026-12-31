'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const map=require('../content/sle-unit-navigation-map-v1.json');
const doc=fs.readFileSync(path.join(root,'docs/curriculum/SLE_109_LESSON_UNIT_CROSSWALK_v1.0.md'),'utf8');
const original=[...doc.matchAll(/^\| \`([A-Z]{3}-(?:A1|A2|B1)-\d\d)\` \| [^\n]*? \| \`((?:A1|A2|B1|B2|C1|C2)-U\d\d)\` \| PLANNING_MAP \|$/gm)];
assert.equal(original.length,109);
assert.equal(Object.keys(map.baseline).length,109);
for(const m of original)assert.equal(map.baseline[m[1]],m[2],'Unit map must match canonical crosswalk');
assert.equal(Object.keys(map.conditional_v119).length,12);
for(const id of Object.keys(map.conditional_v119))assert(!map.baseline[id]);
const seed=require('../content/curriculum-1.18.1-candidate.json');
const out='.sites-runtime/today-learning-path';
execFileSync(process.execPath,[
 'node_modules/typescript/bin/tsc',
 'domain/today-learning-path.ts',
 'domain/attempt-navigation.ts',
 '--outDir',out,'--module','commonjs','--target','es2022',
 '--resolveJsonModule','--esModuleInterop','--skipLibCheck'
],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(root,out,'package.json'),'{"type":"commonjs"}');
const {todayLearningPath,primaryUnitForLesson,nextLessonAfterResult}=require('../'+out+'/domain/today-learning-path.js');
const {lessonProgressForLesson,summarizeLessonProgress}=require('../'+out+'/domain/attempt-navigation.js');
const lessons=seed.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes}));
const course={sequence:seed.course.sequence};
let catalog={lessons,attempts:[],course};
const auto=todayLearningPath(catalog);
assert.equal(auto.availableUnits.length,27,'Only released baseline Units with mapped lessons');
assert.equal(auto.focusUnit,'A1-U01');
assert.equal(auto.resume,undefined);
assert.equal(auto.learn?.lesson.id,'GRA-A1-01');
assert.equal(primaryUnitForLesson('VOC-B2-01'),'B2-U02',
 'Proposed mapping may exist but is never a released lesson by itself');
assert(!auto.availableUnits.includes('B2-U02'));
assert(!auto.learn?.lesson.id.includes('B2'));
const writing=todayLearningPath(catalog,'writing','A2-U09');
assert.equal(writing.focusUnit,'A2-U09');
assert.equal(writing.learn?.lesson.id,'WRI-A2-01');
const started={id:'attempt-old',lessonId:'WRI-A2-02',version:'1.18.0',createdAt:130,status:'started',results:[]};
const incorrect={id:'attempt-scored',lessonId:'WRI-A2-01',version:'1.18.1',createdAt:125,status:'scored',
 results:[{id:'WRI-A2-01-Q1',correct:false}]};
catalog={...catalog,attempts:[started,incorrect]};
let pathing=todayLearningPath(catalog,'writing','A2-U09');
assert.equal(pathing.resume?.attempt?.id,started.id);
assert.equal(pathing.resume?.attempt?.version,'1.18.0','Draft resumes original immutable version');
assert.equal(pathing.review?.lesson.id,'WRI-A2-01');
assert.equal(pathing.learn?.lesson.id,'WRI-A2-03');
assert.equal(pathing.focusUnit,'A2-U09');
assert(!pathing.resume?.reason.includes('assessed'));
catalog={...catalog,attempts:[incorrect]};
pathing=todayLearningPath(catalog,'writing','A2-U09');
assert.equal(pathing.resume,undefined);
assert.equal(pathing.review?.lesson.id,'WRI-A2-01');
catalog={...catalog,attempts:[incorrect,{...incorrect,id:'later-reviewed',createdAt:250,status:'approved'}]};
pathing=todayLearningPath(catalog,'writing','A2-U09');
assert.equal(pathing.review,undefined,'Old mistakes are not treated as current after newer feedback');
catalog={...catalog,attempts:[{...incorrect,status:'pending_review'}]};
assert.equal(todayLearningPath(catalog,'writing','A2-U09').review,undefined,
 'Pending writing is not a scored misconception');
catalog={...catalog,attempts:[{...incorrect,status:'unassessed'}]};
assert.equal(todayLearningPath(catalog,'writing','A2-U09').review,undefined,
 'Unassessed oral or planning practice cannot create a scored review');
catalog={...catalog,attempts:[started]};
assert.equal(todayLearningPath(catalog,'reading','A2-U09').resume,undefined,
 'Per-skill Today view only offers a visible lesson');
const hypothetical={id:'VOC-B2-01',title:'Precise stance and evidence-aware language',
 module:'vocabulary',cefr:'B2',minutes:25};
const withCandidate={lessons:[...lessons,hypothetical],attempts:[],course:{sequence:[...course.sequence,hypothetical.id]}};
const proposedToday=todayLearningPath(withCandidate,'vocabulary','B2-U02');
assert.equal(proposedToday.focusUnit,'B2-U02');
assert.equal(proposedToday.learn?.lesson.id,'VOC-B2-01',
 'Once genuinely imported, candidate Unit placement becomes navigable');
assert.equal(todayLearningPath({lessons:[],attempts:[],course}).learn,undefined);
assert.equal(todayLearningPath({lessons:[],attempts:[],course}).availableUnits.length,0);
// The exact bound current catalog must share every Unit with Unit Browser;
 // older packages without the verified marker must not activate new placement.
const {unitGuideForCatalog}=require('../'+out+'/domain/unit-guide-60.js');
for(const version of ['1.40.1','1.41.0']){
 const source=require('../content/curriculum-'+version+'-candidate.json');
 const ls=source.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes}));
 const c={lessons:ls,attempts:[],course:{sequence:source.course.sequence},curriculum1Projection:version};
 const guide=unitGuideForCatalog(ls,c.course.sequence,version);
 const plan=todayLearningPath(c);
 assert.equal(guide.mappedLessonCount,ls.length);
 assert.equal(plan.availableUnits.length,60);
 for(const unit of guide.units){
  assert.equal(todayLearningPath(c,undefined,unit.id).learn?.lesson.id,unit.lessons[0].id);
 }
}
const a={id:'LIS-A1-07',title:'Newly available listening',module:'listening',cefr:'A1',minutes:20};
const b={id:'LIS-B2-01',title:'Another Unit',module:'listening',cefr:'B2',minutes:20};
const c={id:'GRA-A1-01',title:'Grammar',module:'grammar',cefr:'A1',minutes:20};
const pathCatalog={lessons:[a,b,c],curriculum1Projection:'1.41.0',course:{sequence:[a.id,c.id,b.id]},attempts:[{id:'historical',lessonId:a.id,version:'1.40.1',createdAt:1,status:'scored',results:[{id:'q',correct:false}]}]};
const dailyPath=todayLearningPath(pathCatalog,'listening');
assert.equal(dailyPath.review.attempt.version,'1.40.1','Keep original review and lesson identity');
assert.equal(dailyPath.learn.lesson.id,b.id,'Completed Unit must not stall the next available lesson');
assert.equal(nextLessonAfterResult(pathCatalog,a.id,'listening').lesson.id,b.id,'Never cross skill or repeat a previous attempt');
assert.equal(todayLearningPath(pathCatalog,'listening',dailyPath.focusUnit).learn,undefined,'Explicit Unit scope does not silently expand');
assert.equal(nextLessonAfterResult({...pathCatalog,attempts:[...pathCatalog.attempts,{id:'b-attempt',lessonId:b.id,version:'1.41.0',createdAt:2,status:'scored',results:[{id:'q',correct:true}]}]},a.id,'listening'),undefined,'All attempted: do not restart automatically');
assert.equal(todayLearningPath({...pathCatalog,attempts:[{...pathCatalog.attempts[0],results:[{id:'format',correct:false,outcome:'format-only'}]}]},'listening').review,undefined,'Format check is not a knowledge mistake');
assert.equal(todayLearningPath({...pathCatalog,curriculum1Projection:undefined},'listening').availableUnits.includes(dailyPath.focusUnit),false,'Unbound placement is not exposed');
// Progress counts unique lessons and distinguishes submissions from drafts/unassessed work.
const five=lessons.slice(0,5),[one,two,three,four,fiveLesson]=five;
const records=[
 {id:'score',lessonId:one.id,status:'scored',createdAt:10},
 {id:'retake',lessonId:one.id,status:'scored',createdAt:20},
 {id:'draft-new',lessonId:one.id,status:'started',createdAt:30},
 {id:'pending',lessonId:two.id,status:'pending_review',createdAt:20},
 {id:'draft',lessonId:three.id,status:'started',createdAt:30},
 {id:'no-score',lessonId:four.id,status:'unassessed',createdAt:15},
 {id:'foreign',lessonId:'FAKE-OTHER',status:'scored',createdAt:99}
];
assert.deepEqual(summarizeLessonProgress(five,records),{total:5,submitted:2,draft:1,unassessed:1,notStarted:1});
assert.deepEqual(lessonProgressForLesson(records,one.id),{kind:'submitted',hasDraft:true,awaitingReview:false});
assert.deepEqual(lessonProgressForLesson(records,two.id),{kind:'submitted',hasDraft:false,awaitingReview:true});
assert.equal(lessonProgressForLesson(records,three.id).kind,'draft');
assert.equal(lessonProgressForLesson(records,four.id).kind,'unassessed');
assert.equal(lessonProgressForLesson(records,fiveLesson.id).kind,'not_started');
assert.equal(lessonProgressForLesson([{id:'approved',lessonId:two.id,status:'approved',createdAt:120},...records],two.id).awaitingReview,false);
assert.deepEqual(summarizeLessonProgress([],records),{total:0,submitted:0,draft:0,unassessed:0,notStarted:0});
const foundation=fs.readFileSync(path.join(root,'app/foundation.tsx'),'utf8');
assert(foundation.includes('Filter lessons by progress'));
assert(foundation.includes('summarizeLessonProgress(section.lessons,catalog.attempts).submitted'),
 'Grouped lesson headings must match green submitted ticks and not count unassessed work');
assert(!foundation.includes('section.attempted} attempted'),
 'Do not label unfinished/unassessed work as submitted');
assert.equal((foundation.match(/<LessonProgressMark \{\.\.\.lessonProgressForLesson/g)||[]).length,3,
 'Catalog, grouped sections and Recent Work all expose the same historical submitted status');
// The immutable 1.43.2 fixture includes 32 practice-only entries but
// never treats them as an endlessly unattempted tracked lesson.
const current=require('../content/curriculum-1.43.2-candidate.json');
const currentLessons=current.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes}));
const {formativePracticeCatalog}=require('../'+out+'/domain/formative-practice-catalog.js');
const practiceOnly=formativePracticeCatalog(current.schema_version);
const currentCatalog={lessons:[...currentLessons,...practiceOnly],course:current.course,attempts:[],curriculum1Projection:current.schema_version};
assert.equal(practiceOnly.length,32);
assert.equal(todayLearningPath(currentCatalog,undefined,'auto','A2').focusUnit,'A2-U01');
assert.equal(todayLearningPath(currentCatalog,undefined,'auto','B1').learn.lesson.cefr,'B1');
assert.equal(todayLearningPath(currentCatalog,'speaking','auto','B2').learn,undefined,'Do not recommend A1 when only practice-only lessons are available at the B2 starting level');
assert.match(todayLearningPath(currentCatalog,'speaking','auto','B2').emptyReason,/practice-only/);
assert.equal(todayLearningPath(currentCatalog,undefined,'auto','Not assessed').focusUnit,'A1-U01');
assert.equal(todayLearningPath(currentCatalog,undefined,'B2-U01','A2').focusUnit,'B2-U01');
const previous={id:'prior',lessonId:'GRA-A1-01',createdAt:1,status:'started',version:current.schema_version};
assert.equal(todayLearningPath({...currentCatalog,attempts:[previous]},undefined,'auto','B1').resume.attempt.id,'prior');
assert.equal(todayLearningPath({...currentCatalog,attempts:[previous]},undefined,'auto','B1').focusUnit,'A1-U01');
const allAttempted={...currentCatalog,attempts:currentLessons.map((l,i)=>({id:'completed-'+i,lessonId:l.id,status:'scored',createdAt:i,version:current.schema_version}))};
assert.equal(todayLearningPath(allAttempted).learn,undefined);
assert.equal(nextLessonAfterResult(allAttempted,currentLessons[0].id),undefined,'Practice-only entries cannot block completion of tracked recommendations');
console.log(JSON.stringify({result:'PASS',gate:'read-only-today-learning-path',canonicalLessonMap:109,
 candidateGuard:12,pilotUnit:'A2-U09',historicalDraftVersionPreserved:true,
 oldMistakeNonCarryover:true,unassessedWritingNotProficiency:true,
 productionWrites:0,actualBrowserGUI:'NOT_TESTED'}));
