'use client';
import {useRef,useState} from 'react';
import type {Catalog} from './foundation';
import type {PracticeProgress} from '../domain/practice-progress';
import {attemptStatusLabel,recentSkillWork,summarizeLessonProgress} from '../domain/attempt-navigation';
import {todayLearningPath} from '../domain/today-learning-path';
import {formativePracticeCatalog} from '../domain/formative-practice-catalog';
const skills=['grammar','vocabulary','reading','listening','writing','speaking','pronunciation'];
const title=(skill:string)=>skill.charAt(0).toUpperCase()+skill.slice(1);
type Props={
 name?:string;startingLevel?:string;suggestedLevel?:string;catalog:Catalog|null;catalogLoading:boolean;catalogError:string;
 course?:{title:string;nextActivity:string;progressLabel:string}|null;data:PracticeProgress|null;error:string;
 navigating:boolean;onNavigate:(view:string)=>void;onLesson:(id:string,skill:string,attemptId?:string)=>Promise<boolean>;onRefresh:()=>void;onRetryCatalog?:()=>void;
};
export function Dashboard({name,startingLevel,suggestedLevel,catalog,catalogLoading,catalogError,course,data,error,navigating,onNavigate,onLesson,onRefresh,onRetryCatalog}:Props){
 const opening=useRef(false);const [openingLesson,setOpeningLesson]=useState(false),[openError,setOpenError]=useState('');
 const catalogBusy=catalogLoading||navigating||openingLesson;
 async function openLesson(id:string,skill:string,attemptId?:string){
  if(opening.current||catalogLoading||navigating)return;
  opening.current=true;setOpeningLesson(true);setOpenError('');
  try{if(!await onLesson(id,skill,attemptId))setOpenError('Could not open this saved work. Please try again.');}
  catch{setOpenError('Could not open this saved work. Please try again.');}
  finally{opening.current=false;setOpeningLesson(false)}
 }
 const current=catalog?.imported?catalog:null;
 const plan=current?todayLearningPath(current,undefined,'auto',suggestedLevel):null;
 const practiceOnly=current?formativePracticeCatalog(current.curriculum1Projection):[];
 const resume=plan?.resume,learn=plan?.learn;
 const recent=current?recentSkillWork(current.attempts,current.lessons,undefined,3):[];
 const available=(id:string|null|undefined,skill:string)=>!!id&&!!current?.lessons.some(l=>l.id===id&&l.module===skill.toLowerCase());
 const pending=data?(data.writing.foundation.pending+data.writing.legacy.pending):0;
 return <div className="sle-dashboard">
  <header className="sle-dashboard-heading"><h1>{name?'Welcome, '+name:'Your learning journey'}</h1><button type="button" className="text-button" onClick={()=>onNavigate('diagnostic')}>{startingLevel?'Starting level: '+startingLevel:'Diagnostic assessment'}{startingLevel?' · estimate':''}</button></header>
  <section className="panel sle-dashboard-continue" aria-label="Continue learning">
   <div><h2>Continue learning</h2>{resume?<><strong>{resume.lesson.title}</strong><p>{title(resume.lesson.module)} · Saved draft</p></>:course?<><strong>{course.title} · {course.nextActivity}</strong><p>{course.progressLabel}</p></>:learn?<><strong>{learn.lesson.title}</strong><p>{title(learn.lesson.module)}{learn.unit?' · '+learn.unit:''}</p></>:<p>Choose a lesson or a course.</p>}</div>
   <div className="sle-dashboard-actions">{resume?<button className="primary-button" disabled={catalogBusy} onClick={()=>void openLesson(resume.lesson.id,resume.lesson.module,resume.attempt?.id)}>Resume saved draft</button>:course?<button className="primary-button" onClick={()=>onNavigate('writing-course')}>Continue course</button>:learn?<button className="primary-button" disabled={catalogBusy} onClick={()=>void openLesson(learn.lesson.id,learn.lesson.module)}>Open lesson</button>:<button className="primary-button" onClick={()=>onNavigate('foundation')}>Browse lessons</button>}<button className="secondary-button" onClick={()=>onNavigate('units')}>Browse units</button>{resume&&course&&<button className="text-button" onClick={()=>onNavigate('writing-course')}>My active course</button>}</div>
  </section>
  <section className="panel" aria-label="Learning progress">
   <div className="sle-dashboard-section"><h2>Learning progress</h2>{current&&<span>{current.lessons.length+practiceOnly.length} lessons available</span>}</div>
   {catalogError?<><p role="alert">{catalogError}</p>{onRetryCatalog&&<button className="secondary-button" onClick={onRetryCatalog}>Retry lesson progress</button>}</>:catalogLoading&&!current?<p>Loading lesson progress…</p>:!current?<p>Lesson progress is not available.</p>:<><div className="sle-dashboard-skills">{skills.map(skill=>{
      const progress=summarizeLessonProgress(current.lessons.filter(l=>l.module===skill),current.attempts);
      const optional=practiceOnly.filter(l=>l.module===skill).length;
      return <button className="sle-dashboard-skill" key={skill} onClick={()=>onNavigate(skill)}><span><strong>{title(skill)}</strong><small>{progress.submitted}/{progress.total} submitted</small></span><progress max={Math.max(1,progress.total)} value={progress.submitted} aria-label={title(skill)+' lessons submitted'}/><small>{progress.draft} in progress · {progress.unassessed} saved, unassessed · {progress.notStarted} not started{optional>0?' · '+optional+' practice-only':''}</small></button>
    })}</div>{practiceOnly.length>0&&<p className="muted">Practice-only lessons are available in the Skill Library and Units but have no saved submission count.</p>}</>}
  </section>
  <div className="sle-dashboard-grid">
   <section className="panel" aria-label="Suggested practice"><h2>Suggested practice</h2>{error?<p role="alert">{error}</p>:data?.suggestions.length?<div className="sle-dashboard-list">{data.suggestions.slice(0,3).map(row=><div key={row.skill+':'+row.tag}><div><strong>{row.lessonTitle??title(row.skill)}</strong><p>{row.correct}/{row.total} correct on saved answers in this topic.</p></div><button className="secondary-button" disabled={catalogBusy} onClick={()=>available(row.lessonId,row.skill)?void openLesson(row.lessonId!,row.skill.toLowerCase()):onNavigate(skills.includes(row.skill.toLowerCase())?row.skill.toLowerCase():'foundation')}>{available(row.lessonId,row.skill)?'Open lesson':'Browse lessons'}</button></div>)}</div>:<p>{data?'No specific recommendation yet. Choose any available lesson.':'Loading saved results…'}</p>}{!!data?.repeatedMistakes.length&&<button className="text-button" onClick={()=>onNavigate('progress')}>Review repeated mistakes ({data.repeatedMistakes.length})</button>}</section>
   <section className="panel" aria-label="Practice performance"><h2>Saved practice accuracy</h2>{error?<><p role="alert">{error}</p><button className="secondary-button" onClick={onRefresh}>Retry</button></>:data?.overall.total?<><strong className="sle-dashboard-score">{data.overall.accuracyPercent}%</strong><p>{data.overall.correct}/{data.overall.total} scored answers, including retakes.</p></>:<p>{data?'No scored objective answers yet.':'Loading saved answers…'}</p>}{!!data?.historical?.length&&<p>Earlier results kept separately ({data.historical.reduce((n,r)=>n+r.submitted,0)} submissions).</p>}<button className="text-button" onClick={()=>onNavigate('progress')}>View detailed progress</button>{pending>0&&<p><button className="text-button" onClick={()=>onNavigate('parent')}>{pending} Writing submissions awaiting review</button></p>}</section>
  </div>
  {openError&&<p className="notice" role="alert">{openError}</p>}
  {recent.length>0&&<section className="panel" aria-label="Recent work" aria-busy={catalogBusy}><h2>Recent work</h2><div className="sle-dashboard-list">{recent.map(({lesson,attempt})=><button type="button" key={attempt.id} className="sle-dashboard-recent" data-lesson-id={lesson.id} data-attempt-id={attempt.id} disabled={catalogBusy} onClick={()=>void openLesson(lesson.id,lesson.module,attempt.id)}><strong>{lesson.title}</strong><span>{attemptStatusLabel(attempt)} · {new Date(attempt.createdAt).toLocaleDateString()}</span></button>)}</div></section>}
 </div>
}
