'use client';
import type {SeedLesson} from '../domain/academic';
import {hasCurriculum1Projection} from '../domain/curriculum1-knowledge-projection';
import {GrammarKnowledgeV23,grammarKnowledgeV23Available,grammarKnowledgeV23Baseline,grammarStage01Version,isGrammarFinalProjection,hasGrammarExtension,GrammarOptionalExtension} from './grammar-knowledge-v23';
import {VocabularyKnowledgeV23,vocabularyKnowledgeV23Available,vocabularyCompletionAvailable} from './vocabulary-knowledge-v23';
import {ReadingKnowledgeV23,readingKnowledgeV23Available} from './reading-knowledge-v23';
import {LessonOverviewNotes} from './lesson-overview-notes';
import {TeachingBlocks} from './teaching-blocks';
import {Curriculum1MaterialTransfer,politeDesireTeaching} from './curriculum1-material-transfer';

// The earlier version is the reviewed *teaching overlay*, never the attempt
// version. The service grants the new projection only for the exact package.
const overlayVersion='1.28.1';
// The content comes from the exact versioned lesson, not a second copy of
// approved text. Only the three reviewed append-only sections may be split.
const supplementHeadings:Readonly<Record<string,string>>={
 'GRA-A2-09':'Independent transfer preparation — A2-U07-TRANSFER-01',
 'GRA-A2-11':'Independent transfer — A2-U05 (unscored self-practice)',
 'GRA-A2-12':'Independent transfer preparation — A2-U06-TRANSFER-01'
};
function grammarSupplementText(lesson:SeedLesson):string|undefined{
 const heading=Object.prototype.hasOwnProperty.call(supplementHeadings,lesson.id)?supplementHeadings[lesson.id]:undefined;
 const baseline=grammarKnowledgeV23Baseline(lesson);
 if(!heading||baseline===undefined||!lesson.explanation.en.startsWith(baseline+'\n\n### '+heading+'\n\n'))return;
 return lesson.explanation.en.slice(baseline.length);
}
function grammarBase(lesson:SeedLesson):SeedLesson{
 const suffix=grammarSupplementText(lesson);
 return suffix?{...lesson,explanation:{...lesson.explanation,en:lesson.explanation.en.slice(0,-suffix.length)}}:lesson;
}
function GrammarSupplement({lesson,showVi}:{lesson:SeedLesson;showVi:boolean}){
 if(lesson.id==='GRA-A2-15')return <article className="sle-ms-model"><p>{politeDesireTeaching}</p></article>;
 const suffix=grammarSupplementText(lesson);
 if(!suffix)return null;
 const [heading,...body]=suffix.trim().split('\n');
 const content=body.join('\n').trim();
 const viIndex=content.lastIndexOf(' VI: ');
 return <article className="sle-ms-panel"><h4>{heading.includes('preparation')?'Prepare for a new situation':'Try a new situation (unscored self-practice)'}</h4><TeachingBlocks text={viIndex<0?content:content.slice(0,viIndex)}/>{showVi&&viIndex>=0&&<p lang="vi">{content.slice(viIndex+5)}</p>}</article>;
}
export function curriculum1KnowledgeAvailable(lesson:SeedLesson,version:string){
 if(!hasCurriculum1Projection(lesson,version))return false;
 return ((version===grammarStage01Version||isGrammarFinalProjection(version))&&grammarKnowledgeV23Available(lesson,version))||hasGrammarExtension(lesson.id,version)||grammarKnowledgeV23Available(grammarBase(lesson),overlayVersion)
  ||vocabularyCompletionAvailable(lesson,version)||vocabularyKnowledgeV23Available(lesson,overlayVersion)
  ||readingKnowledgeV23Available(lesson,overlayVersion)
  ||(lesson.id==='SPE-A1-01'&&lesson.module==='speaking');
}
export function Curriculum1Knowledge({lesson,version,showVi}:{lesson:SeedLesson;version:string;showVi:boolean}){
 if(!curriculum1KnowledgeAvailable(lesson,version))return null;
 const base=grammarBase(lesson);
 return <div key={lesson.id+'@'+version} data-curriculum1-knowledge={version}>
  {(isGrammarFinalProjection(version)||version===grammarStage01Version)&&grammarKnowledgeV23Available(lesson,version)?<GrammarKnowledgeV23 lesson={lesson} version={version} showVi={showVi}/>:grammarKnowledgeV23Available(base,overlayVersion)?<GrammarKnowledgeV23 lesson={base} version={overlayVersion} showVi={showVi} extensionVersion={version} afterContext={<GrammarSupplement lesson={lesson} showVi={showVi}/>}/>
   :vocabularyCompletionAvailable(lesson,version)?<><VocabularyKnowledgeV23 lesson={lesson} version={version} showVi={showVi}/><details className="panel" aria-label="Original lesson notes"><summary>Original lesson notes</summary><LessonOverviewNotes lesson={lesson} showVi={showVi}/></details></>:vocabularyKnowledgeV23Available(lesson,overlayVersion)?<VocabularyKnowledgeV23 lesson={lesson} version={overlayVersion} projectionVersion={version} showVi={showVi} focusedTransfer={lesson.id==='VOC-B2-01'}/>
   :readingKnowledgeV23Available(lesson,overlayVersion)?<ReadingKnowledgeV23 lesson={lesson} version={overlayVersion} showVi={showVi}/>
   :<><LessonOverviewNotes lesson={lesson} showVi={showVi}/><GrammarOptionalExtension lessonId={lesson.id} version={version} showVi={showVi}/></>}
  <Curriculum1MaterialTransfer lessonId={lesson.id} version={version} showVi={showVi}/>
 </div>;
}
