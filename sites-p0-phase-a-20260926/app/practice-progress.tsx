'use client';
import type {PracticeProgress} from '../domain/practice-progress';

export function PracticeSummary({data,error,onRefresh,onSkill,onLesson,lessonTitle}:{data:PracticeProgress|null;error:string;onRefresh:()=>void;onSkill:(skill:string)=>void;onLesson?:(id:string,skill:string)=>void;lessonTitle?:(id:string,skill:string)=>string|undefined}){
 return <section className="panel practice-performance" aria-label="Practice performance"><details className="dashboard-progress-guidance"><summary>Understanding your results</summary><p>Lesson scores reflect your submitted answers and help you track improvement. CEFR labels show each lesson's target level; any broader level estimate is approximate and depends on available evidence across skills.</p></details><div className="section-head"><div><span className="eyebrow">SAVED ANSWERS</span><h2>Practice performance</h2></div><button className="secondary-button" onClick={onRefresh}>Refresh</button></div>
  {error&&<p role="alert">{error}</p>}
  {!data?<p>Loading saved practice answers…</p>:<>
   <p><strong>{data.overall.total?`${data.overall.correct}/${data.overall.total} correct · ${data.overall.accuracyPercent}%`:'No scored objective answers yet'}</strong></p>
   <p>{data.overall.uniqueQuestions} distinct question(s) · {data.formatOnly??0} format-only responses (unscored).</p>
   <details><summary>How practice results are counted</summary><p>The accuracy denominator counts every scored objective answer across attempts; each question counts once per attempt even when it has several tags. Coverage counts a question ID together with its package and exact content version.</p><p>Format-only responses are saved but excluded from accuracy, scored coverage, repeated mistakes and recommendations. Submission records participation, not mastery.</p><p>{data.diagnosticNote} Diagnostic results and any working-level estimate belong to the separate assessment view; this page does not issue a CEFR certificate.</p></details>
   <div className="debug-table"><table><thead><tr><th>Skill</th><th>Correct / attempts</th><th>Distinct questions</th></tr></thead><tbody>{data.skills.map(row=><tr key={row.skill}><td>{row.skill}</td><td>{row.correct}/{row.total} · {row.accuracyPercent}%</td><td>{row.uniqueQuestions}</td></tr>)}</tbody></table></div>
   <details className="practice-tags"><summary>Detailed tags and denominators</summary><div className="debug-table"><table><thead><tr><th>Skill / tag</th><th>Correct / attempts</th><th>Distinct questions</th></tr></thead><tbody>{data.tags.map(row=><tr key={`${row.skill}:${row.tag}`}><td>{row.skill} · {row.tag}</td><td>{row.correct}/{row.total} · {row.accuracyPercent}%</td><td>{row.uniqueQuestions}</td></tr>)}</tbody></table></div><p>A question with multiple tags appears once in each relevant tag, and once overall. No data for a tag means unobserved, not 0% mastery.</p></details>
   <div className="practice-blocks">
    <section className="practice-block" aria-labelledby="practice-mistakes-heading">
     <div className="practice-block-heading"><h3 id="practice-mistakes-heading">Repeated mistakes</h3><p>Past questions answered incorrectly at least twice, including retakes.</p></div>
     {data.repeatedMistakes.length?<ul className="practice-mistake-list">{data.repeatedMistakes.map(row=><li key={row.version+':'+row.questionId}><div><strong>{lessonTitle?.(row.lessonId,row.skill)??row.skill+' practice'}</strong><details><summary>Question details</summary><span>{row.questionId} · Content {row.version}</span></details></div><span className="practice-pill practice-pill-warning">Incorrect {row.incorrect}/{row.total} attempts</span>{onLesson&&lessonTitle?.(row.lessonId,row.skill)&&<button className="secondary-button" onClick={()=>onLesson(row.lessonId,row.skill)}>Open lesson</button>}</li>)}</ul>:<p className="practice-empty">No question has two saved incorrect objective answers.</p>}
    </section>
    <section className="practice-block" aria-labelledby="practice-writing-heading">
     <div className="practice-block-heading"><h3 id="practice-writing-heading">Writing review</h3><p>Only adult-approved work receives a quality score.</p></div>
     <div className="practice-writing-rows"><div><strong>Foundation</strong><span>{data.writing.foundation.pending} awaiting adult review</span><span>{data.writing.foundation.approved} approved</span></div><div><strong>Writing Coach</strong><span>{data.writing.legacy.pending} submitted without approved review</span><span>{data.writing.legacy.approved} approved</span></div></div>
     <p className="practice-footnote">Drafts and pending reviews receive no quality score.</p>
    </section>
    <section className="practice-block" aria-labelledby="practice-suggestions-heading">
     <div className="practice-block-heading"><h3 id="practice-suggestions-heading">Suggested practice</h3><p>Based on saved answers. You choose which lesson to open.</p></div>
     {data.suggestions.length?<div className="practice-suggestion-list">{data.suggestions.map(row=><div key={row.skill+':'+row.tag} className="practice-suggestion"><div><strong>{row.lessonTitle??row.skill}</strong><p>{row.correct}/{row.total} correct on saved answers in this topic.</p><details><summary>Topic details</summary><p>{row.reason}</p></details></div><button className="secondary-button" onClick={()=>row.lessonId&&onLesson&&lessonTitle?.(row.lessonId,row.skill)?onLesson(row.lessonId,row.skill):onSkill(row.skill)}>{row.lessonId&&onLesson&&lessonTitle?.(row.lessonId,row.skill)?'Open lesson':'Choose '+row.skill+' lessons'}</button></div>)}</div>:<p className="practice-empty">Not enough repeated, documented weak answers for a specific suggestion. You can choose any lesson in the Course Catalog.</p>}
    </section>
   </div>
  </>}
 </section>
}
