const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const {unitGuideForCatalog}=require('../domain/unit-guide-60.ts');
const {formativePracticeCatalog}=require('../domain/formative-practice-catalog.ts');
const {unitLearningPathForUnit,relatedUnitPractice,unitCheckpointGuidance}=require('../domain/unit-learning-path.ts');
require.extensions['.css']=()=>{};
const {UnitBrowser}=require('../app/unit-browser.tsx');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const a=require('../content/active-curriculum.json'),data=require('../content/unit-learning-path-r1.json');
const contracts=require('../content/writing-source-contracts-v1.json').lessons;
const lessons=[...a.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes})),...formativePracticeCatalog(a.schema_version)];
const snapshot=JSON.stringify(lessons),guide=unitGuideForCatalog(lessons,a.course.sequence,a.schema_version);
assert.equal(lessons.length,323);assert.equal(guide.units.length,60);assert.equal(guide.unmappedLessons.length,0);
assert.deepEqual(Object.keys(data.units).sort(),guide.units.map(u=>u.id).sort());
const framework=fs.readFileSync('docs/curriculum/SLE_MASTER_CURRICULUM_FRAMEWORK_v1.0.md','utf8');
const goals=new Map([...framework.matchAll(/^#### (\w\d-U\d\d) — .*\n- \*\*Role \/ learning outcome:\*\* (.*)/gm)].map(m=>[m[1],m[2]]));
const paths=new Map();let groups=0;
for(const unit of guide.units){
 const definition=data.units[unit.id],path=unitLearningPathForUnit(unit);
 const planned=definition.groups.flatMap(g=>g.lessonIds),flat=path.groups.flatMap(g=>g.lessons);
 assert.deepEqual([...planned].sort(),unit.lessons.map(l=>l.id).sort(),unit.id);
 assert.equal(new Set(planned).size,planned.length);
 assert.deepEqual(flat.map(l=>l.id),planned);
 assert(flat.every(l=>unit.lessons.includes(l)));
 assert.equal(path.goal,goals.get(unit.id));assert(path.goalVi);
 assert.equal(path.minutes,unit.lessons.reduce((sum,l)=>sum+l.minutes,0));
 assert(path.groups.every(g=>g.lessons.length&&g.title&&g.titleVi&&g.minutes===g.lessons.reduce((n,l)=>n+l.minutes,0)));
 paths.set(unit.id,flat.map(l=>l.id));groups+=path.groups.length;
 // Older/subset catalog and later new IDs: keep visible original references, no phantom lesson.
 const future={id:'FUTURE-'+unit.id,title:'Future lesson',module:'grammar',cefr:unit.level,minutes:5};
 const reduced={...unit,lessons:[unit.lessons.at(-1),future]};
 assert.deepEqual(unitLearningPathForUnit(reduced).groups.flatMap(g=>g.lessons),reduced.lessons);
 assert.equal(unitLearningPathForUnit({...unit,lessons:[]}).groups.length,0);
}
assert.equal(groups,103);assert.equal(JSON.stringify(lessons),snapshot);
for(const [id,c] of Object.entries(contracts)){
 const order=paths.get(c.unit);assert(order.includes(id));
 for(const source of [c.readingLessonId,c.listeningLessonId].filter(Boolean))assert(order.includes(source)&&order.indexOf(source)<order.indexOf(id),id+' depends on '+source);
}
const pilots={
 'A1-U01':[['GRA-A1-01','GRA-A1-02'],['LIS-A1-07','SPE-A1-01','WRI-A1-01'],['PRO-A1-06']],
 'A2-U08':[['GRA-A2-24','GRA-A2-25','VOC-A2-02','LIS-A2-04','SPE-A2-08'],['REA-A2-02','REA-A2-03','REA-A2-04','REA-A2-05','REA-A2-07','LIS-A2-01','LIS-A2-05'],['REA-A2-01','REA-A2-06'],['PRO-A2-05']],
 'C1-U10':[['REA-C1-12','LIS-C1-04'],['WRI-C1-07']]
};
for(const [id,expected] of Object.entries(pilots))assert.deepEqual(data.units[id].groups.map(g=>g.lessonIds),expected);
const attempt=(lessonId,status,createdAt)=>({lessonId,status,createdAt,id:lessonId+'-'+createdAt,version:'1.42.1'});
const attempts=[attempt('VOC-A2-02','scored',1),attempt('REA-A2-02','scored',2),attempt('REA-A2-02','started',3),attempt('REA-A2-03','started',4),attempt('REA-A2-04','unassessed',5),attempt('WRI-A2-04','scored',6),attempt('WRI-A2-04','started',7),attempt('WRI-B1-03','scored',8)];
const view=(id,showVi=false,available=lessons)=>renderToStaticMarkup(React.createElement(UnitBrowser,{lessons:available,projectionVersion:a.schema_version,courseOrder:a.course.sequence,attempts,level:id.slice(0,2),selectedId:id,showVi,onLevel(){},onSelectUnit(){},onOpenLesson(){},disabled:false}));
const expectedRelated={'A2-U05':'WRI-A2-04','B1-U08':'WRI-B1-03'};
let checked=0;
for(const unit of guide.units){
 const html=view(unit.id);assert.deepEqual([...html.matchAll(/data-lesson-id="([^"]+)"/g)].map(m=>m[1]),paths.get(unit.id));
 assert(html.includes('Open any lesson, in any order.')&&html.includes('One learning history'));
 assert.deepEqual([...html.matchAll(/data-related-lesson-id="([^"]+)"/g)].map(m=>m[1]),expectedRelated[unit.id]?[expectedRelated[unit.id]]:[]);
 checked++;
}
const html=view('A2-U08',true);
assert(html.includes('2 submitted')&&html.includes('2 saved drafts')&&html.includes('2 practice-only'));
assert(html.includes('previous submission also saved')&&html.includes('Resume / Review')&&html.includes('View result')&&html.includes('Saved · Unassessed'));
assert(html.includes('Unscored practice')&&html.includes('Rút ra các chi tiết thực tế'));
assert(html.includes('Back to A2 Units'));
assert(view('A2-U05').includes('Optional Speaking rehearsal'));
assert(view('A2-U10').includes('A2-U10 · Review your transfer practice'));
assert(view('C2-U10').includes('Integrated report and revision'));
assert(view('A2-U10').includes('See the transfer learning review below.'));
assert(!view('A2-U10').includes('Transfer practice is available below the lesson list.'));
assert(!view('C2-U10').includes('Transfer practice is available below the lesson list.'));
// Optional reuse links never become primary rows, counts or additional records.
for(const [unitId,id] of Object.entries(expectedRelated)){
 const unit=guide.units.find(u=>u.id===unitId);
 const [link]=relatedUnitPractice(unit,guide.units);
 assert.equal(link.lesson.id,id);
 assert(guide.units.find(u=>u.id===link.homeUnit).lessons.includes(link.lesson));
 assert(!unit.lessons.includes(link.lesson));
 assert.equal(relatedUnitPractice({...unit,available:false,lessons:[]},guide.units).length,0);
 assert.equal(relatedUnitPractice(unit,guide.units.filter(u=>u.id!==link.homeUnit)).length,0);
 const missing=lessons.filter(l=>l.id!==id);
 assert(!view(unitId,false,missing).includes('data-related-lesson-id'));
 assert(view(unitId,true).includes('Not in Unit total')&&view(unitId,true).includes(link.reasonVi));
 assert(view(unitId).includes(unit.lessonCount+' available lessons'));
 const row=view(unitId).split('data-related-lesson-id="'+id+'"')[1].split('</button>')[0];
 assert(row.includes(unitId==='A2-U05'?'Resume / Review':'View result'));
 assert(row.includes('From '+link.homeUnit));
 assert(view(link.homeUnit).includes('data-lesson-id="'+id+'"'));
 assert(!view(link.homeUnit).includes('data-related-lesson-id="'+id+'"'));
}
for(const level of ['A1','A2','B1']){
 const u=guide.units.find(u=>u.id===level+'-U10');
 assert(unitCheckpointGuidance(u,false)?.en.includes('linked Reading and Listening sources'));
 assert.equal(unitCheckpointGuidance({...u,lessons:u.lessons.filter(l=>l.module!=='listening')},false),null);
 assert(view(u.id).includes('You can open Writing directly'));
}
for(const level of ['B2','C1']){
 const u=guide.units.find(u=>u.id===level+'-U10');
 assert(unitCheckpointGuidance(u,true)?.en.includes('separate transfer practice'));
 assert.equal(unitCheckpointGuidance(u,false),null);
 assert(view(u.id,true).includes('Phần vận dụng bên dưới là một nhiệm vụ khác'));
}
assert.equal(unitCheckpointGuidance(guide.units.find(u=>u.id==='C2-U10'),true),null);
console.log(JSON.stringify({result:'PASS',units:checked,groups,lessons:lessons.length,writingContracts:Object.keys(contracts).length,pilotGroups:3,actualReactSSR:true,historyLabels:true,subsetAndFutureFallback:60,optionalReuseLinks:2,checkpointGuidance:5,browser:'NOT_TESTED'}));
