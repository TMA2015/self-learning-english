'use client';
import {useMemo} from 'react';
import {GrammarUnitRehearsal,grammarUnitLinks} from './grammar-knowledge-v23';
import type {AcademicAttempt} from '../domain/academic';
import {formativeSupplement} from '../domain/speaking-formative-r31';
import {isFormativePractice} from '../domain/formative-practice-catalog';
import {UnitTransferPractice,hasUnitTransferPractice} from './curriculum1-unit-transfer';
import {LessonProgressMark} from './lesson-progress-mark';
import {unitLearningPathForUnit,relatedUnitPractice,unitCheckpointGuidance,type RelatedUnitPractice} from '../domain/unit-learning-path';
import {a2Unit10TransferSummary} from '../domain/a2-u10-transfer-summary';
import {
 UNIT_LEVELS,unitGuideForCatalog,type UnitCatalogLesson,type UnitLevel
} from '../domain/unit-guide-60';
import {
 lessonProgressForLesson,latestAttemptForLesson,attemptStatusLabel
} from '../domain/attempt-navigation';

type Props={
 lessons:UnitCatalogLesson[];
 projectionVersion?:string;
 showVi?:boolean;
 attempts:AcademicAttempt[];
 courseOrder:string[];
 level:UnitLevel;
 selectedId:string|null;
 onLevel:(level:UnitLevel)=>void;
 onSelectUnit:(id:string|null)=>void;
 disabled:boolean;
 onOpenLesson:(lessonId:string,attempt?:AcademicAttempt)=>void;
 onOpenGrammarNote?:(lessonId:string)=>void;
};
/**
 * Dedicated Learn by Units destination.
 * Uses the SAME canonical player, attempts, rubrics and audio as Skill Library.
 * The Unit screen never writes a second learner-progress record.
 */
export function UnitBrowser({lessons,projectionVersion,showVi=false,attempts,courseOrder,level,selectedId,onLevel,onSelectUnit,disabled,onOpenLesson,onOpenGrammarNote}:Props){
 const guide=useMemo(()=>unitGuideForCatalog(lessons,courseOrder,projectionVersion),[lessons,courseOrder,projectionVersion]);
 const selected=guide.units.find(u=>u.id===selectedId)??null;
 const path=selected?unitLearningPathForUnit(selected):null;
 const related=selected?relatedUnitPractice(selected,guide.units):[];
 const independentTransferAvailable=!!selected&&hasUnitTransferPractice(selected.id,projectionVersion);
 const checkpoint=selected?unitCheckpointGuidance(selected,independentTransferAvailable):null;
 const levelUnits=guide.units.filter(u=>u.level===level);
 const activeUnits=guide.units.filter(u=>u.available).length;
 const transfer=selected?.id==='A2-U10'?a2Unit10TransferSummary(selected.id,selected.lessons,attempts):null;
 function summary(items:UnitCatalogLesson[]){
  const submitted=items.filter(x=>lessonProgressForLesson(attempts,x.id).kind==='submitted').length;
  const draft=items.filter(x=>lessonProgressForLesson(attempts,x.id).hasDraft).length;
  const practiceOnly=items.filter(x=>isFormativePractice(x.id,projectionVersion)).length;
  return {submitted,draft,practiceOnly};
 }
 function lessonRow(item:UnitCatalogLesson,relatedItem?:RelatedUnitPractice){
  const progress=lessonProgressForLesson(attempts,item.id);
  const latest=latestAttemptForLesson(attempts,item.id);
  const practice=isFormativePractice(item.id,projectionVersion);
  return <div className="unit-lesson-row" key={item.id} data-lesson-id={relatedItem?undefined:item.id} data-related-lesson-id={relatedItem?item.id:undefined}>
   <div className="unit-lesson-info">
    <span className="unit-card-id">{item.id}</span>
    <strong>{item.title}</strong>
    <small>{item.module.charAt(0).toUpperCase()+item.module.slice(1)} · {item.minutes} min · {practice?'No saved submission':attemptStatusLabel(latest)}
     {progress.hasDraft&&progress.kind==='submitted'?' · previous submission also saved':''}
     {practice&&<span className="unit-path-practice-mobile"> · Unscored practice</span>}
    </small>
    {relatedItem&&<small>{relatedItem.reason} · From {relatedItem.homeUnit}{showVi&&<span lang="vi"> · {relatedItem.reasonVi}</span>}</small>}
   </div>
   <div className="unit-path-status">{practice?<><span className="unit-path-practice">Unscored practice</span><span className="unit-path-practice-dash" aria-hidden="true">—</span></>:<LessonProgressMark {...progress}/>}</div>
   <button type="button" className="secondary-button" disabled={disabled}
    onClick={()=>onOpenLesson(item.id,latest)}>
    {progress.hasDraft?'Resume / Review':progress.kind==='submitted'?'View result':'Open lesson'}
   </button>
  </div>;
 }
 return <div className="sle-unit-browser" aria-label="Learn by Units">
  {!selected?<><div className="unit-browser-hero">
   <span className="eyebrow">LEARN BY UNITS · A1–C2</span>
   <h2>Your English learning path</h2>
   <p>Choose a level, open a Unit and study its available lessons. Every lesson also remains accessible from the Skill Library.</p>
   <div className="unit-browser-metrics" aria-label="Available programme overview">
    <div><strong>60</strong><span>Curriculum Units</span></div>
    <div><strong>{activeUnits}</strong><span>Units with lessons</span></div>
    <div><strong>{guide.mappedLessonCount}</strong><span>Mapped available lessons</span></div>
   </div>
  </div>
  <div className="unit-level-tabs" role="group" aria-label="Choose CEFR target">
   {UNIT_LEVELS.map(v=><button type="button" className={v===level?'is-active':''}
    aria-pressed={v===level} key={v} onClick={()=>onLevel(v)}>{v}</button>)}
  </div>
  <div className="unit-browser-heading"><h3>{level} · 10 Units</h3>
   <p>Lesson counts show the available lessons in each Unit.</p>
  </div>
  <div className="unit-card-grid">
   {levelUnits.map(u=>{
    const count=summary(u.lessons);
    return <button key={u.id} type="button" className="unit-card"
     onClick={()=>onSelectUnit(u.id)}>
     <span className="unit-card-top"><span className="unit-card-id">{u.id}</span>
      <span className={'unit-card-tag '+(u.available?'':'is-planned')}>
       {u.available?u.lessonCount+' lesson'+(u.lessonCount===1?'':'s'):'Planned'}
      </span>
     </span>
     <strong>{u.title}</strong>
     <small>{u.available?
      count.submitted+' submitted · '+count.draft+' draft'+(count.draft===1?'':'s')+(count.practiceOnly?' · '+count.practiceOnly+' practice-only':''):
      u.isCheckpoint?'Transfer checkpoint · content to be reviewed':'Content not available yet'}
     </small>
    </button>;
   })}
  </div>
  {guide.unmappedLessons.length>0&&<p className="unit-unmapped-note" role="note">
   {guide.unmappedLessons.length} current lesson{guide.unmappedLessons.length===1?' has':'s have'} no approved primary Unit assignment yet. {guide.unmappedLessons.map(x=>x.id).join(', ')} remain available in Skill Library.
  </p>}
  </>:<><button type="button" className="text-button unit-back" onClick={()=>onSelectUnit(null)}>
   ← Back to {selected.level} Units
  </button>
  <section className="panel unit-detail-heading">
   <span className="eyebrow">{selected.id} · LEARN BY UNITS</span>
   <h2>{selected.title}</h2>
   {path?.goal&&<p><strong>Learning goal:</strong> {path.goal}{showVi&&path.goalVi&&<small lang="vi" className="unit-path-goal-vi">{path.goalVi}</small>}</p>}
   <div className="unit-detail-counters">
    <span>{selected.lessonCount} available lessons</span>
    <span>~{path?.minutes??0} min in total</span>
    <span>{summary(selected.lessons).submitted} submitted</span>
    <span>{summary(selected.lessons).draft} saved drafts</span>
    {summary(selected.lessons).practiceOnly>0&&<span>{summary(selected.lessons).practiceOnly} practice-only</span>}
   </div>
   <small>Submitted means an attempt was saved, not that the Unit or CEFR level has been mastered.</small>
  </section>
  <section className="unit-path-list" aria-label={'Lessons in '+selected.id}>
   <div className="unit-path-heading"><h3>Suggested learning path</h3><small>Open any lesson, in any order.</small></div>
   {checkpoint&&<p className="unit-path-help">{checkpoint.en}{showVi&&<span lang="vi" className="unit-path-goal-vi">{checkpoint.vi}</span>}</p>}
   {selected.lessons.length===0?
    <div className="unit-empty-note">No lesson is mapped to this Unit in the available curriculum. This is a planned learning outcome, not a failed or completed Unit.</div>:
    path?.groups.map(group=><details className="unit-path-group" key={selected.id+'-'+group.key} open>
     <summary><span className="unit-path-group-title">{group.title}{showVi&&<small lang="vi">{group.titleVi}</small>}</span><small className="unit-path-group-count">{group.lessons.length} {group.lessons.length===1?'lesson':'lessons'} · {group.minutes} min</small></summary>
     <div className="unit-path-rows">
      {group.lessons.map(item=>lessonRow(item))}
     </div>
    </details>)}
   {related.length>0&&<details className="unit-path-group" open>
    <summary><span className="unit-path-group-title">Related practice (optional){showVi&&<small lang="vi">Luyện tập liên quan (tùy chọn)</small>}</span><small className="unit-path-group-count">Not in Unit total</small></summary>
    <div className="unit-path-rows">{related.map(link=>lessonRow(link.lesson,link))}</div>
   </details>}
  </section>
  <details className="unit-path-help">
   <summary>How to study this Unit · One learning history</summary>
   <ol>
    <li>Learn each available concept and worked example.</li>
    <li>Complete independent practice at your own pace.</li>
    <li>Review feedback, mistakes and unfinished drafts.</li>
    <li>Use an integrated transfer checkpoint when reviewed content is available.</li>
   </ol>
   <p>The same Lesson ID, answers, draft, grading rubric and submission history are used whether a learner enters from this Unit or the Skill Library.</p>
  </details>
  {!!transfer?.available&&<p className="unit-checkpoint-note">See the transfer learning review below.</p>}
  {independentTransferAvailable&&!checkpoint&&<p className="unit-checkpoint-note">Transfer practice is available below the lesson list.</p>}
  {transfer&&<section className="panel" aria-label="A2-U10 transfer learning review">
   <h3>A2-U10 · Review your transfer practice</h3>
   <p>Use the existing Reading, Listening and Writing lessons together.
    This is a summary of saved work, not a new test or a Unit pass grade.</p>
   <p><strong>{transfer.available} of {transfer.total} reviewed lessons available</strong> in this device's imported catalog.</p>
   <ul className="unit-transfer-summary-list">
    {transfer.rows.map(row=><li key={row.id}>
     <strong>{row.skill} · {row.id}</strong>
     <p>{row.description}</p>
     {row.hasDraft&&row.submitted&&<small>There is also an unfinished draft. An earlier submission is preserved.</small>}
    </li>)}
   </ul>
   <p><strong>Suggested next step:</strong> {transfer.nextAction}</p>
   <small>{transfer.boundary}</small>
  </section>}
  {selected.id==='C2-U10'&&selected.lessons.some(l=>l.id==='WRI-C2-05')?<section className="panel" aria-label="Integrated transfer status"><h3>Integrated report and revision</h3><p>Open WRI-C2-05 in the lesson list above. It is the same transfer task, with one saved history and no separate Listening score.</p></section>:<UnitTransferPractice unitId={selected.id} projectionVersion={projectionVersion} showVi={showVi}/>}
  {selected.id==='A2-U05'&&formativeSupplement(selected.id,projectionVersion)&&<section className="panel"><h3>Optional Speaking rehearsal</h3><p>Change a confirmed study meeting in Speaking Role-play.</p><button type="button" className="secondary-button" disabled={disabled} onClick={()=>onOpenLesson('SPE-A2-01')}>Open Speaking · change a confirmed study meeting</button></section>}
  <GrammarUnitRehearsal key={selected.id} unitId={selected.id} version={projectionVersion} showVi={showVi}/>
  {grammarUnitLinks(selected.id,projectionVersion).filter(l=>lessons.some(x=>x.id===l.lessonId)).map(l=><section key={l.workKey} className="panel"><h3>Optional Grammar note</h3><button type="button" className="secondary-button" disabled={disabled} onClick={()=>onOpenGrammarNote?onOpenGrammarNote(l.lessonId):onOpenLesson(l.lessonId)}>{l.label}</button></section>)}
 </>}
 </div>;
}
