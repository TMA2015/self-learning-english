'use client';
import {StructuredGrammarNotes,structuredGrammarAvailable} from './structured-grammar';
import {Curriculum1Knowledge,curriculum1KnowledgeAvailable} from './curriculum1-knowledge';
import {LessonOverviewNotes,learnerLessonText} from './lesson-overview-notes';
import './lesson-overview.css';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {orderedOptions,validateOptionOrder} from '../domain/option-order';
import type {AcademicAttempt,SeedLesson} from '../domain/academic';
import {compareVersions} from '../domain/academic';
import {grammarA2PilotHintsV102} from './foundation-pilot-hints';
import {summarizeFoundationResults} from '../domain/foundation-summary';
import {listeningCompletion,listeningSubmitHint,listeningAudioHint} from '../domain/listening-completeness';
import {catalogSections} from '../domain/catalog-taxonomy';
import {latestAttemptForLesson,attemptStatusLabel as savedAttemptStatusLabel,recentSkillWork,skillAttemptCount,hasOlderContent,lessonProgressForLesson,summarizeLessonProgress,type LessonProgressKind} from '../domain/attempt-navigation';
import {todayLearningPath} from '../domain/today-learning-path';
import {A2UnitGuidePilot} from './a2-unit-guide-pilot';
import {UnitBrowser} from './unit-browser';
import {LessonProgressMark} from './lesson-progress-mark';
import type {UnitLevel} from '../domain/unit-guide-60';
import {createNavigationGate,confirmLatestDraft} from '../domain/navigation-gate';
import {browserLearningEnabled,foundationRequest,openCurriculumWritingReview} from '../infrastructure/browser/client-services';
import {c2WritingContractIds} from '../ai/writing-formative-c2-sources.mjs';
import {CurriculumWritingReview} from './curriculum-writing-review.jsx';
import {WritingAIReview} from './writing-ai-review';
import {EnglishLessonTutor} from './english-lesson-tutor';
import {SpeakingPreparationGuide} from './speaking-preparation-guide';
import {OfflineLessonReview} from './offline-lesson-review';
import {WritingSourceBundle} from './writing-source-bundle';
import {VocabularyPilotTeaching,VocabularyPilotRepair} from './vocabulary-pilot';
import {RgwDepthTeaching} from './rgw-depth-pilot';
import {MultiskillKnowledgeV2,multiskillKnowledgeV2Available} from './multiskill-knowledge-v2';
import {VocabularyKnowledgeV23,vocabularyKnowledgeV23Available} from './vocabulary-knowledge-v23';
import {ReadingKnowledgeV23,readingKnowledgeV23Available} from './reading-knowledge-v23';
import {ListeningDictationPractice} from './listening-dictation';
import './foundation-practice-compact.css';
import {AdaptivePracticeGrid,ShortPracticeResponse,shortPracticeMode} from './adaptive-practice';
import {dictationPilotEligible} from '../domain/listening-dictation';
const curriculumFormativeWritingSupported=(id:string)=>c2WritingContractIds().includes(id);
function SavedCurriculumWritingReview({attemptId,activityId,showVi}:{attemptId:string;activityId:string;showVi:boolean}){
 const [session,setSession]=useState<Awaited<ReturnType<typeof openCurriculumWritingReview>>>(null),[ready,setReady]=useState(false);
 useEffect(()=>{let active=true;let opened:Awaited<ReturnType<typeof openCurriculumWritingReview>>=null;
  void openCurriculumWritingReview(attemptId,activityId).then(value=>{opened=value;if(active){setSession(value);setReady(true)}else value?.invalidate()}).catch(()=>{if(active)setReady(true)});
  return()=>{active=false;opened?.invalidate()};
 },[attemptId,activityId]);
 return session?<CurriculumWritingReview session={session} showVi={showVi}/>:<p className="muted" role="status">{ready?'AI review is unavailable for this saved task. Your writing remains saved.':'Reading saved writing…'}</p>;
}
async function call(url:string,body?:unknown){return foundationRequest(url,body)}
const api=(body:unknown)=>call('/api/foundation',body);
// Display-only status; leave review/scoring state intact.
function attemptStatusLabel(attempt?:Parameters<typeof savedAttemptStatusLabel>[0]){
 if(attempt?.status==='pending_review')return 'Submitted';
 if(attempt?.status==='approved')return 'View feedback';
 return savedAttemptStatusLabel(attempt);
}
export type Catalog={version:string;curriculum1Projection?:string;imported:boolean;warning?:string;course?:{sequence:string[]};journey:{steps:string[];title:string};lessons:{id:string;title:string;module:string;cefr:string;minutes:number}[];attempts:(AcademicAttempt&{hasAudio?:boolean})[]};
type LessonView={version:string;lesson:SeedLesson;audio:{url:string;duration:number}|null;pronunciationAudio:{url:string;duration:number}|null};
export function FoundationDemo({showVi=false,onEvidence,skill,entryMode='lessons',sharedCatalog,onCatalog,onSelectSkill,onNavigationGuard,writingIntro,requestedLessonId,onRequestedLessonHandled}:{showVi?:boolean;onEvidence?:()=>void;skill?:string;entryMode?:'units'|'lessons';sharedCatalog?:Catalog|null;onCatalog?:(next:Catalog)=>void;onSelectSkill?:(next:string)=>void;onNavigationGuard?:(guard:((target:string)=>Promise<boolean>)|null)=>void;writingIntro?:ReactNode;requestedLessonId?:string|null;onRequestedLessonHandled?:(id:string)=>void}){
 const routeScope=entryMode==='units'?'units':(skill??'foundation');
 const [draftFeedback,setDraftFeedback]=useState<{kind:'idle'|'restored'|'unsaved'|'saving'|'saved'|'error';at?:number}>({kind:'idle'}),[screen,setScreen]=useState<'catalog'|'overview'|'practice'>('catalog'),[cefrFilter,setCefrFilter]=useState('all'),[hintSteps,setHintSteps]=useState<Record<string,number>>({}),[catalog,setCatalog]=useState<Catalog|null>(sharedCatalog??null),[selected,setSelected]=useState(''),[lesson,setLesson]=useState<SeedLesson|null>(null),[attempt,setAttempt]=useState<AcademicAttempt|null>(null),[answers,setAnswers]=useState<Record<string,string>>({}),[pronunciationAudio,setPronunciationAudio]=useState<{url:string;duration:number}|null>(null),[audioInfo,setAudioInfo]=useState<{url:string;duration:number}|null>(null),[recording,setRecording]=useState<AcademicAttempt['audio']>(),[recordingURL,setRecordingURL]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[submitError,setSubmitError]=useState(''),[showMissing,setShowMissing]=useState(false),[showAudioWarning,setShowAudioWarning]=useState(false),[saved,setSaved]=useState(''),[transcript,setTranscript]=useState(''),[recordingNow,setRecordingNow]=useState(false),[playing,setPlaying]=useState(false),[openingId,setOpeningId]=useState('');
 const [currentKnowledgeView,setCurrentKnowledgeView]=useState<LessonView|null>(null);
 const [currentKnowledgeNotesError,setCurrentKnowledgeNotesError]=useState(false);
 const [transcriptVisible,setTranscriptVisible]=useState(false),[dictationOpen,setDictationOpen]=useState(false);
 const [formatNotice,setFormatNotice]=useState<{id:string;revision:number;ids:string[]}|null>(null);
 const [unitLevel,setUnitLevel]=useState<UnitLevel>('A1');
 const [selectedUnit,setSelectedUnit]=useState<string|null>(null);
 const [progressFilter,setProgressFilter]=useState<'all'|LessonProgressKind>('all');
 useEffect(()=>setProgressFilter('all'),[skill]);
 const submitPending=useRef(false);
 const guardPending=useRef(false);
 const catalogNavigationGate=useRef(createNavigationGate<string>());
 const playerRef=useRef<HTMLElement|null>(null),audioSectionRef=useRef<HTMLDivElement|null>(null),questionRefs=useRef<Record<string,HTMLFieldSetElement|null>>({}),draftRevision=useRef(0),draftSaveQueue=useRef<Promise<void>>(Promise.resolve()),saveDraftRef=useRef<()=>Promise<void>>(async()=>{}),preparedSkillSwitch=useRef<string|null>(null),routeGuardRef=useRef<(target:string)=>Promise<boolean>>(async()=>true),media=useRef<MediaRecorder|null>(null),audio=useRef<HTMLAudioElement|null>(null),playToken=useRef(''),heard=useRef(0),lastTime=useRef(0),stopTimer=useRef<ReturnType<typeof setTimeout>|null>(null),generation=useRef(0),previousSkill=useRef(routeScope),skillTransition=useRef(0),recordingGeneration=useRef(0),openingRequest=useRef(0),loadedLessonVersion=useRef(''),lessonCache=useRef(new Map<string,Promise<LessonView>>());
 useEffect(()=>{onNavigationGuard?.(target=>routeGuardRef.current(target));return()=>onNavigationGuard?.(null)},[onNavigationGuard]);
 useEffect(()=>{if(screen==='catalog')window.scrollTo({top:0,behavior:'auto'});else playerRef.current?.scrollIntoView({block:'start',behavior:'auto'});},[screen,selected]);
 const refresh=async()=>{const next:Catalog=await call('/api/foundation');setCatalog(next);onCatalog?.(next)};
 // Only versioned instructional views are cached in this mounted learner session.
 // Attempts, draft answers, playback status and review data always come from live records.
 function loadLesson(id:string,version?:string):Promise<LessonView>{
  const key=id+'@'+(version??'latest'),cached=lessonCache.current.get(key);if(cached)return cached;
  const url='/api/foundation?lesson='+encodeURIComponent(id)+(version?'&version='+encodeURIComponent(version):'');
  let task:Promise<LessonView>;
  task=call(url).catch(e=>{if(lessonCache.current.get(key)===task)lessonCache.current.delete(key);throw e});
  lessonCache.current.set(key,task);
  if(lessonCache.current.size>12){const oldest=lessonCache.current.keys().next().value;if(oldest&&oldest!==key)lessonCache.current.delete(oldest)}
  return task;
 }
 function prefetchLesson(id:string,entry?:AcademicAttempt){
  const version=entry?.version??latestAttemptForLesson(catalog?.attempts??[],id)?.version??catalog?.version;
  void loadLesson(id,version).catch(()=>{/* opening the lesson will retry and show its real error */});
 }
 useEffect(()=>{if(!sharedCatalog)void refresh().catch(e=>setError(e.message));return()=>{media.current?.stream.getTracks().forEach(t=>t.stop());if(stopTimer.current)clearTimeout(stopTimer.current)}},[]);
 // Reference Library can open only canonical lessons in the imported skill.
 // Navigation into this component has already passed the unsaved-draft guard.
 useEffect(()=>{
  if(!requestedLessonId||!catalog?.imported||!catalog.lessons.some(l=>
   l.id===requestedLessonId&&(!skill||l.module===skill)))return;
  onRequestedLessonHandled?.(requestedLessonId);
  void open(requestedLessonId);
 },[requestedLessonId,catalog,skill]);
 useEffect(()=>()=>{if(recordingURL.startsWith('blob:'))URL.revokeObjectURL(recordingURL)},[recordingURL]);
 async function open(id:string,entry?:AcademicAttempt){
  const request=++openingRequest.current;
  setBusy(true);setOpeningId(id);setError('');
  if(attempt?.status==='started'){
   try{await saveDraft()}catch(e){
    if(request===openingRequest.current){setError('Save failed. Stay on this lesson and retry. '+(e as Error).message);setBusy(false);setOpeningId('')}
    return;
   }
  }
  if(request!==openingRequest.current)return;
  try{
   const existing=entry??latestAttemptForLesson(catalog?.attempts??[],id);
   const view=await loadLesson(id,existing?.version??catalog?.version);
   if(existing)validateOptionOrder(view.lesson.activities,existing);
   if(request!==openingRequest.current)return;
   // A historical attempt owns its immutable Practice source, not the
   // current read-only teaching overview. Fetch reviewed current notes
   // separately; never replace the saved attempt's lesson or answers.
   let currentNotes:LessonView|null=null,notesError=false;
   if(catalog&&view.version!==catalog.version){
    try{
     const candidate=await loadLesson(id,catalog.version);
     if(candidate.lesson.id===id&&candidate.version===catalog.version&&candidate.lesson.module===view.lesson.module)currentNotes=candidate;
     else notesError=true;
    }catch{notesError=true}
   }
   if(request!==openingRequest.current)return;
   setCurrentKnowledgeView(currentNotes);setCurrentKnowledgeNotesError(notesError);
   setSubmitError('');setShowMissing(false);setShowAudioWarning(false);setHintSteps({});setTranscript('');setTranscriptVisible(false);setDictationOpen(false);setRecording(undefined);setRecordingURL('');setPlaying(false);
   audio.current?.pause();media.current?.stream.getTracks().forEach(t=>t.stop());
   draftRevision.current++;loadedLessonVersion.current=view.version;
   setDraftFeedback(existing?.status==='started'?{kind:'restored'}:{kind:'idle'});
   setSelected(id);setLesson(view.lesson);setScreen('overview');setAudioInfo(view.audio);setPronunciationAudio(view.pronunciationAudio??null);setAttempt(existing??null);
   if(existing&&(existing as any).hasAudio)setRecordingURL('/api/foundation?audio='+existing.id);
   setAnswers(existing?.answers??{});setSaved(existing?.status==='started'?'Saved draft restored':'');
   heard.current=0;lastTime.current=0;playToken.current='';
  }catch(e){if(request===openingRequest.current)setError((e as Error).message)}
  finally{if(request===openingRequest.current){setBusy(false);setOpeningId('')}}
 }
 async function newAttempt(revision=false){
  if(!lesson)return;setBusy(true);setError('');setSubmitError('');setShowMissing(false);setShowAudioWarning(false);setHintSteps({});
  try{
   // Preserve the exact current draft before creating an independent root.
   if(attempt?.status==='started')await confirmLatestDraft(()=>draftRevision.current,()=>saveDraftRef.current());
   const a=await api({action:'start',lessonId:lesson.id,id:crypto.randomUUID?.()??'attempt-'+Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-'),...(revision&&attempt?{parentId:attempt.id}:{})});
   // Reuse the already loaded immutable lesson if the new attempt uses the same version.
   if(loadedLessonVersion.current!==a.version){
    const v=await loadLesson(lesson.id,a.version);validateOptionOrder(v.lesson.activities,a);setLesson(v.lesson);setAudioInfo(v.audio);setPronunciationAudio(v.pronunciationAudio??null);loadedLessonVersion.current=v.version;
   }else{validateOptionOrder(lesson.activities,a)}
   setAttempt(a);setAnswers({});setRecording(undefined);setRecordingURL('');setTranscript('');setTranscriptVisible(false);setDictationOpen(false);draftRevision.current++;
   setDraftFeedback({kind:'saved',at:Date.now()});setSaved('New attempt saved');setScreen('practice');
   // A saved attempt exists independently of the recent-work list. Refresh in the background.
   void refresh().catch(e=>setError('Recent work refresh failed. The attempt was saved. '+(e as Error).message));
  }catch(e){setError('Could not open the attempt. If it was saved, reopen it from Recent Work. '+(e as Error).message);void refresh().catch(()=>{})}
  finally{setBusy(false)}
 }
 const currentAttemptRef=useRef<string|null>(null);
 currentAttemptRef.current=attempt?.id??null;
 const editable=attempt?.status==='started';
 const olderContent=hasOlderContent(attempt,catalog?.version);
 const currentNotes=olderContent&&lesson&&currentKnowledgeView?.lesson.id===lesson.id&&currentKnowledgeView.version===catalog?.version?currentKnowledgeView:null;
 const currentPracticeAction=olderContent?<button className="secondary-button" disabled={busy||recordingNow||playing} onClick={()=>void newAttempt()}>Start current practice</button>:null;
 function renderOverviewNotes(lesson:SeedLesson,loadedLessonVersion:{current:string}){if(curriculum1KnowledgeAvailable(lesson,loadedLessonVersion.current))return <Curriculum1Knowledge key={lesson.id+'@'+loadedLessonVersion.current} lesson={lesson} version={loadedLessonVersion.current} showVi={showVi}/>;return <>{structuredGrammarAvailable(lesson,loadedLessonVersion.current)?<StructuredGrammarNotes lesson={lesson} showVi={showVi} version={loadedLessonVersion.current}/>:vocabularyKnowledgeV23Available(lesson,loadedLessonVersion.current)?<VocabularyKnowledgeV23 lesson={lesson} version={loadedLessonVersion.current} showVi={showVi}/>:readingKnowledgeV23Available(lesson,loadedLessonVersion.current)?<ReadingKnowledgeV23 lesson={lesson} version={loadedLessonVersion.current} showVi={showVi}/>:multiskillKnowledgeV2Available(lesson,loadedLessonVersion.current)?<MultiskillKnowledgeV2 lesson={lesson} showVi={showVi}/>:<LessonOverviewNotes lesson={lesson} showVi={showVi} hideExamples={lesson.id==='SPE-A2-02'&&compareVersions(loadedLessonVersion.current,'1.18.1')>=0}/>}{!vocabularyKnowledgeV23Available(lesson,loadedLessonVersion.current)&&!multiskillKnowledgeV2Available(lesson,loadedLessonVersion.current)&&lesson.module==='vocabulary'&&<VocabularyPilotTeaching lessonId={lesson.id} version={loadedLessonVersion.current}/>}{!vocabularyKnowledgeV23Available(lesson,loadedLessonVersion.current)&&!multiskillKnowledgeV2Available(lesson,loadedLessonVersion.current)&&!readingKnowledgeV23Available(lesson,loadedLessonVersion.current)&&<RgwDepthTeaching lessonId={lesson.id} version={loadedLessonVersion.current}/>}{lesson.id==='SPE-A2-02'&&compareVersions(loadedLessonVersion.current,'1.18.1')>=0&&<SpeakingPreparationGuide/>}{lesson.module==='writing'&&<WritingSourceBundle lessonId={lesson.id} version={loadedLessonVersion.current} availableLessonIds={catalog?.lessons.map(l=>l.id)??[]} disabled={busy||recordingNow||playing} onOpenSource={id=>void open(id)}/>}</>}
 const resultSummary=summarizeFoundationResults(attempt?.results);
 const listeningProgress=lesson?.module==='listening'?listeningCompletion(lesson.activities,answers):null;
 const playbackVerified=attempt?.playbackCompleted===true;
 function markDraftChanged(){setFormatNotice(null);draftRevision.current++;setDraftFeedback({kind:'unsaved'})}
 const draftSaveText=draftFeedback.kind==='restored'?'Draft restored · saved previously':draftFeedback.kind==='unsaved'?'Unsaved changes · saving soon…':draftFeedback.kind==='saving'?'Saving draft…':draftFeedback.kind==='saved'?('All changes saved'+(draftFeedback.at?' · '+new Date(draftFeedback.at).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}):'')):draftFeedback.kind==='error'?'Save failed · Retry save':'';
 async function saveDraft(){if(!attempt||!editable)return;const revision=draftRevision.current;const payload={action:'draft',id:attempt.id,answers,...(recording?{audio:recording}:{})};setDraftFeedback({kind:'saving'});const task=draftSaveQueue.current.catch(()=>{}).then(async()=>{await api(payload)});draftSaveQueue.current=task;try{await task;if(revision===draftRevision.current)setDraftFeedback({kind:'saved',at:Date.now()})}catch(e){if(revision===draftRevision.current)setDraftFeedback({kind:'error'});throw e}}
 saveDraftRef.current=saveDraft;
 // The parent checks this guard before changing any sidebar destination. It keeps
 // the player mounted until the last edited revision has been confirmed by D1.
 routeGuardRef.current=async target=>{
  if(guardPending.current)return false;
  guardPending.current=true;
  try{
  if(preparedSkillSwitch.current===target)return true;
  if(recordingNow||media.current?.state==='recording'){
   setError('Stop recording and wait for the draft to save before leaving this lesson.');return false;
  }
  if(busy){setError('Finish the current lesson action before navigating.');return false}
  if(attempt?.status==='started'){
   setBusy(true);setError('');
   try{
    await confirmLatestDraft(()=>draftRevision.current,()=>saveDraftRef.current());
    // The saved draft is authoritative; the separate Recent Work refresh may finish later.
    void refresh().catch(e=>setError('Recent work refresh failed after saving. '+(e as Error).message));
   }catch(e){setError('Draft save failed. Stay on this lesson and retry. '+(e as Error).message);setBusy(false);return false}
   setBusy(false);
  }
  if(target===routeScope){
   preparedSkillSwitch.current=null;openingRequest.current++;setOpeningId('');
   audio.current?.pause();setPlaying(false);setScreen('catalog');
  }else preparedSkillSwitch.current=target;
  return true;
  }finally{guardPending.current=false}
 };
 // A single player instance stays mounted when switching skill tabs. Save the previous
 // in-progress lesson before returning to the new skill catalog. Keep loaded catalog.
 useEffect(()=>{if(previousSkill.current===routeScope)return;previousSkill.current=routeScope;openingRequest.current++;setOpeningId('');const prepared=preparedSkillSwitch.current===routeScope;preparedSkillSwitch.current=null;const transition=++skillTransition.current;const needsSave=attempt?.status==='started'&&!prepared;setBusy(!!needsSave);
  const change=async()=>{if(needsSave){try{await saveDraft();void refresh().catch(e=>setError('Recent work refresh failed after saving. '+(e as Error).message))}catch(e){if(transition===skillTransition.current){setBusy(false);setError('Draft save failed. Please retry before leaving this lesson. '+(e as Error).message)}return}}
   if(transition!==skillTransition.current)return;
   audio.current?.pause();++recordingGeneration.current;if(media.current?.state==='recording')media.current.stop();media.current?.stream.getTracks().forEach(t=>t.stop());media.current=null;setPlaying(false);setRecordingNow(false);
   if(stopTimer.current)clearTimeout(stopTimer.current);setBusy(false);setScreen('catalog');setCefrFilter('all');setSelected('');setLesson(null);setAttempt(null);setAnswers({});setRecording(undefined);setRecordingURL('');setHintSteps({});setTranscript('');setError('');setSubmitError('');setShowMissing(false);setShowAudioWarning(false);setSaved('');setDraftFeedback({kind:'idle'});
  };void change();
 },[routeScope]);
 // Drafts remain scoped server records. Do not overwrite a completed attempt on reload.
 useEffect(()=>{if(!editable)return;const current=++generation.current;const timer=setTimeout(()=>{void saveDraft().catch(()=>{/* saveDraft exposes the error in the draft status */})},1000);return()=>clearTimeout(timer)},[answers,recording,attempt?.id,editable]);
 async function backToCatalog(){await catalogNavigationGate.current(routeScope,target=>routeGuardRef.current(target),()=>{})}
 async function chooseSkill(next:string){if(next===skill){await backToCatalog();return}onSelectSkill?.(next)}
 async function submit(allowFormat=false){if(!attempt||!lesson||submitPending.current)return;
  if(lesson.module==='listening'&&listeningProgress?.unansweredIds.length){
   const firstId=listeningProgress.unansweredIds[0];setShowMissing(true);setSubmitError('');
   requestAnimationFrame(()=>{const target=questionRefs.current[firstId];target?.scrollIntoView({block:'center',behavior:'smooth'});target?.querySelector<HTMLInputElement|HTMLTextAreaElement>('input:not(:disabled), textarea:not(:disabled)')?.focus({preventScroll:true})});
   return;
  }
  setShowMissing(false);
  if(lesson.module==='listening'&&!playbackVerified){
    setSubmitError('Play the full audio for this attempt before submitting. Your answers are saved.');setShowAudioWarning(true);
    requestAnimationFrame(()=>audioSectionRef.current?.scrollIntoView({block:'center',behavior:'smooth'}));
    return;
  }
  submitPending.current=true;const revision=draftRevision.current;
  setSubmitError('');setShowAudioWarning(false);setBusy(true);setError('');
  try{await saveDraft();if(revision!==draftRevision.current)throw new Error('Your answer changed during saving. Review it and submit again.');const check=await api({action:'check-format',id:attempt.id});if(revision!==draftRevision.current)throw new Error('Your answer changed. Review it and submit again.');if(check.ids.length&&!(allowFormat&&formatNotice?.id===attempt.id&&formatNotice.revision===revision)){setFormatNotice({id:attempt.id,revision,ids:check.ids});return;}setFormatNotice(null);const a=await api({action:'submit',id:attempt.id});setAttempt(a);setSaved('Submission saved');await refresh();onEvidence?.()}
  catch(e){const message=(e as Error).message;setError(message);setSubmitError(message)}
  finally{submitPending.current=false;setBusy(false)}
 }
 async function revealPostSubmission(mode:'read'|'dictation'){
  if(!attempt||attempt.status!=='scored'||lesson?.module!=='listening')return;
  const requestedAttemptId=attempt.id;
  try{
   const response=await call('/api/foundation?transcript='+encodeURIComponent(requestedAttemptId));
   if(currentAttemptRef.current!==requestedAttemptId)return;
   if(!response||typeof response.text!=='string'||!response.text.trim())
    throw Error('An authorized transcript was not available for this completed attempt.');
   setTranscript(response.text);
   setTranscriptVisible(mode==='read');setDictationOpen(mode==='dictation');
  }catch(e){if(currentAttemptRef.current===requestedAttemptId)
   setError('Could not load post-submission Listening practice. '+(e as Error).message)}
 }
 async function play(){if(!attempt||!audio.current)return;setError('');setSubmitError('');setShowAudioWarning(false);setPlaying(true);try{heard.current=0;lastTime.current=0;audio.current.currentTime=0;const ticket=api({action:'play',id:attempt.id});await audio.current.play();playToken.current=(await ticket).token}catch(e){setPlaying(false);setError('Playback unavailable. No Listening score will be added. '+(e as Error).message)}}
 async function ended(){setPlaying(false);if(!attempt||!audioInfo||heard.current<audioInfo.duration*.9){setError('Audio was interrupted or skipped. Replay it fully before submitting.');return}try{await api({action:'play',id:attempt.id,token:playToken.current});setAttempt(a=>a?{...a,playbackCompleted:true}:a);setSaved('Audio completed and verified for this attempt.');setSubmitError('');setShowAudioWarning(false)}catch(e){setSubmitError('Audio verification failed. Replay the full audio.');setShowAudioWarning(true);setError((e as Error).message)}}
 async function startRecording(){setError('');try{if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('Recording is unavailable. Save a planning note instead.');const stream=await navigator.mediaDevices.getUserMedia({audio:true});const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));const rec=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:48000}:{audioBitsPerSecond:48000});media.current=rec;const capture=++recordingGeneration.current;const chunks:BlobPart[]=[];rec.ondataavailable=e=>chunks.push(e.data);rec.onerror=()=>setError('Recording failed. Keep a planning note; no speaking score is assigned.');rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());if(capture!==recordingGeneration.current)return;setRecordingNow(false);if(stopTimer.current)clearTimeout(stopTimer.current);const blob=new Blob(chunks,{type:rec.mimeType});if(blob.size>750000){setError('Recording exceeds 750 KB. Try a shorter response.');return}const bytes=new Uint8Array(await blob.arrayBuffer());if(capture!==recordingGeneration.current)return;let raw='';for(const x of bytes)raw+=String.fromCharCode(x);markDraftChanged();setRecording({type:blob.type.split(';')[0],data:btoa(raw)});setRecordingURL(URL.createObjectURL(blob));setSaved('Recording ready; saving…')};rec.start();setRecordingNow(true);stopTimer.current=setTimeout(()=>{if(rec.state==='recording')rec.stop()},95000)}catch(e){setError((e as Error).message)}}
 const recent=catalog?recentSkillWork(catalog.attempts,catalog.lessons,skill):[];
 const todayPlan=catalog?.imported?todayLearningPath(catalog,skill):null;
 const courseOrder=catalog?.course?.sequence??catalog?.journey?.steps??[];
 const scopeLessons=catalog?.lessons.filter(l=>!skill||l.module===skill)??[];
 const progressSummary=summarizeLessonProgress(scopeLessons,catalog?.attempts??[]);
 const visibleLessons=scopeLessons.filter(l=>progressFilter==='all'||lessonProgressForLesson(catalog?.attempts??[],l.id).kind===progressFilter);
 const catalogView=catalog?catalogSections(visibleLessons,courseOrder,catalog.attempts,skill,cefrFilter):null;
 const coursePosition=courseOrder.indexOf(selected);const nextId=coursePosition>=0?courseOrder[coursePosition+1]:undefined;
 return <>{entryMode!=='units'&&screen==='catalog'&&catalog?.imported&&<div className="foundation-path" aria-label="Skill navigation">{catalog.journey.steps.map((id,i)=>{const l=catalog.lessons.find(l=>l.id===id)!;const tried=skillAttemptCount(catalog.attempts,catalog.lessons,l.module);return <button key={id} className={l.module===skill?'primary-button':'secondary-button'} disabled={busy||recordingNow} onClick={()=>void chooseSkill(l.module)}>{i+1}. {l.module}<small>{tried?`${tried} lesson${tried===1?'':'s'} tried`:`${l.cefr} target`}</small></button>})}</div>}{entryMode!=='units'&&<div className="page-heading"><div><h1>{skill?skill[0].toUpperCase()+skill.slice(1):'English Learning Path'}</h1><p>{scopeLessons.length} {scopeLessons.length===1?'lesson':'lessons'} available</p>{writingIntro&&<div className="foundation-writing-action">{writingIntro}</div>}</div></div>}{openingId&&<p className="notice" role="status">Opening {openingId}…</p>}{catalog?.warning&&<p className="notice" role="alert">{catalog.warning}</p>}{error&&<p className="notice" role="alert">{error}</p>}{!catalog?<p>Loading your course…</p>:!catalog.imported?<section className="panel"><h2>Content import needed</h2><p>An administrator can import the curriculum content in Parent View. Your existing Writing course is ready as usual.</p></section>:<>{screen==='catalog'&&(entryMode==='units'?<UnitBrowser lessons={catalog.lessons} projectionVersion={catalog.curriculum1Projection} attempts={catalog.attempts} courseOrder={catalog.course?.sequence??[]} level={unitLevel} selectedId={selectedUnit} onLevel={setUnitLevel} onSelectUnit={setSelectedUnit} disabled={busy||recordingNow||playing} onOpenLesson={(id,entry)=>void open(id,entry)}/>:<><section className="panel foundation-today" aria-label="Today learning suggestion">
<div className="foundation-catalog-heading"><div><h2>What should I study today?</h2><p className="muted">Based on your recent saved work in this skill and lessons available on this device. This is not an AI assessment.</p></div>
<button type="button" className="secondary-button" disabled={busy||recordingNow} onClick={()=>void chooseSkill('units')}>Browse Units</button></div>
<p className="muted">Suggested Unit: <strong>{todayPlan?.focusUnit??'No available Unit'}</strong> · from your most recent saved lesson, or the first available Unit.</p>
<div className="foundation-today-actions">
{todayPlan?.resume?<button type="button" className="secondary-button foundation-today-card" disabled={busy||recordingNow} onPointerEnter={()=>prefetchLesson(todayPlan.resume!.lesson.id,todayPlan.resume!.attempt)} onFocus={()=>prefetchLesson(todayPlan.resume!.lesson.id,todayPlan.resume!.attempt)} onClick={()=>void open(todayPlan.resume!.lesson.id,todayPlan.resume!.attempt)}><strong>Resume saved draft · {todayPlan.resume.lesson.id}</strong><span>{todayPlan.resume.lesson.title}</span><small>{todayPlan.resume.reason}</small></button>:<>
{todayPlan?.review&&<button type="button" className="secondary-button foundation-today-card" disabled={busy||recordingNow} onPointerEnter={()=>prefetchLesson(todayPlan.review!.lesson.id,todayPlan.review!.attempt)} onFocus={()=>prefetchLesson(todayPlan.review!.lesson.id,todayPlan.review!.attempt)} onClick={()=>void open(todayPlan.review!.lesson.id,todayPlan.review!.attempt)}><strong>Review · {todayPlan.review.lesson.id}</strong><span>{todayPlan.review.lesson.title}</span><small>{todayPlan.review.reason}</small></button>}
{todayPlan?.learn&&<button type="button" className="secondary-button foundation-today-card" disabled={busy||recordingNow} onPointerEnter={()=>prefetchLesson(todayPlan.learn!.lesson.id)} onFocus={()=>prefetchLesson(todayPlan.learn!.lesson.id)} onClick={()=>void open(todayPlan.learn!.lesson.id)}><strong>Learn next · {todayPlan.learn.lesson.id}</strong><span>{todayPlan.learn.lesson.title}</span><small>{todayPlan.learn.reason}</small></button>}
{!todayPlan?.review&&!todayPlan?.learn&&<p role="status">{todayPlan?.emptyReason??'Choose a Unit or browse available lessons below.'}</p>}
</>}
</div><p className="muted">Browse other lessons below, or choose a specific Unit in Learn by Units.</p>
</section>{!skill&&<A2UnitGuidePilot lessons={catalog.lessons} attempts={catalog.attempts} courseOrder={catalog.course?.sequence??[]} disabled={busy||recordingNow} onOpen={id=>void open(id)}/>}<section className="panel foundation-progress-summary" aria-label="Learning progress summary">
<div className="foundation-catalog-heading"><div><h2>{skill?skill[0].toUpperCase()+skill.slice(1)+' progress':'My learning progress'}</h2><p className="muted">Your saved learning activity on this device.</p></div><strong>{progressSummary.submitted}/{progressSummary.total} submitted</strong></div>
<progress max={Math.max(1,progressSummary.total)} value={progressSummary.submitted} aria-label="Lessons submitted"/>
<div className="foundation-progress-stats">
<span><strong>{progressSummary.submitted}</strong> <span className="foundation-stats-check" aria-hidden="true">✓</span> Submitted</span>
<span><strong>{progressSummary.draft}</strong> In progress</span>
<span><strong>{progressSummary.unassessed}</strong> Saved, unassessed</span>
<span><strong>{progressSummary.notStarted}</strong> Not started</span></div>
<p className="muted foundation-progress-note">A green tick marks a submitted lesson. Drafts are shown separately.</p>
</section>{recent.length>0&&<section className="panel foundation-recent" aria-label="Recent work"><div className="foundation-catalog-heading"><h2>Recent work</h2><span className="muted">Your saved lesson attempts, not the Starter route</span></div><div className="foundation-recent-grid">{recent.map(({lesson:l,attempt:a})=><button key={l.id} className="secondary-button" disabled={busy||recordingNow} onPointerEnter={()=>prefetchLesson(l.id,a)} onFocus={()=>prefetchLesson(l.id,a)} onClick={()=>void open(l.id,a)}><span className="foundation-recent-top"><span className="foundation-lesson-id">{l.id}</span><LessonProgressMark {...lessonProgressForLesson(catalog.attempts,l.id)}/></span><strong>{l.title}</strong><span>{attemptStatusLabel(a)} · {new Date(a.createdAt).toLocaleDateString()}</span></button>)}</div></section>}<section className="panel foundation-catalog-panel" aria-label="Course catalog"><div className="foundation-catalog-heading"><h2>{skill?skill[0].toUpperCase()+skill.slice(1)+' lessons':`All ${catalog.lessons.length} lessons`}</h2><label>Progress <select aria-label="Filter lessons by progress" value={progressFilter} onChange={e=>setProgressFilter(e.target.value as 'all'|LessonProgressKind)}><option value="all">All lessons</option><option value="not_started">Not started</option><option value="draft">In progress</option><option value="submitted">Submitted</option><option value="unassessed">Saved, unassessed</option></select></label><label>Level <select aria-label="Filter lessons by CEFR target" value={cefrFilter} onChange={e=>setCefrFilter(e.target.value)}><option value="all">All targets</option>{[...new Set(catalog.lessons.filter(l=>!skill||l.module===skill).map(l=>l.cefr))].map(level=><option value={level} key={level}>{level}</option>)}</select></label></div><p className="muted">{skill?'Browse by topic or level.':'Recommended order follows the full learning path.'}</p>{catalogView?.sections.every(section=>section.lessons.length===0)?<p role="status">No lessons match these filters. Choose All lessons and All targets to see the full list.</p>:catalogView?.sections.map(section=>catalogView.grouped?<details className="foundation-catalog-group" key={section.id} open><summary><strong>{showVi?section.title?.vi:section.title?.en}</strong><span>{section.lessons.length} lessons · {summarizeLessonProgress(section.lessons,catalog.attempts).submitted} submitted</span></summary><div className="foundation-catalog">{section.lessons.map(l=><button key={l.id} className="secondary-button" disabled={busy||recordingNow} onPointerEnter={()=>prefetchLesson(l.id)} onFocus={()=>prefetchLesson(l.id)} onClick={()=>void open(l.id)}><span className="foundation-lesson-topline"><span className="foundation-lesson-id">{l.id}</span><LessonProgressMark {...lessonProgressForLesson(catalog.attempts,l.id)}/></span><strong>{l.title}</strong><span>{l.cefr} · {l.minutes} min</span><small className="foundation-lesson-status">{attemptStatusLabel(latestAttemptForLesson(catalog.attempts,l.id))}</small></button>)}</div></details>:<div className="foundation-catalog" key={section.id}>{section.lessons.map(l=><button key={l.id} className="secondary-button" disabled={busy||recordingNow} onPointerEnter={()=>prefetchLesson(l.id)} onFocus={()=>prefetchLesson(l.id)} onClick={()=>void open(l.id)}><span className="foundation-lesson-topline"><span className="foundation-lesson-id">{l.id}</span><LessonProgressMark {...lessonProgressForLesson(catalog.attempts,l.id)}/></span><strong>{l.title}</strong><span>{l.module} · {l.cefr} · {l.minutes} min</span><small className="foundation-lesson-status">{attemptStatusLabel(latestAttemptForLesson(catalog.attempts,l.id))}</small></button>)}</div>)}</section></>)}{screen!=='catalog'&&lesson&&<section className="panel foundation-lesson foundation-focus" data-lesson-id={lesson.id} ref={playerRef}><div className="foundation-player-nav"><button type="button" className="secondary-button" disabled={busy||recordingNow} onClick={()=>void backToCatalog()}>{entryMode==='units'?'← Back to Unit':'← Back to lessons'}</button>{screen==='practice'&&<button type="button" className="secondary-button" disabled={busy||recordingNow} onClick={()=>setScreen('overview')}>View lesson notes</button>}<span className="muted">{attemptStatusLabel(attempt??undefined)}</span></div><header className="sle-lesson-header"><p className="sle-lesson-kicker">{lesson.module} · {(screen==='overview'?currentNotes?.lesson:undefined)?.cefr_target??lesson.cefr_target}</p><h2>{(screen==='overview'?currentNotes?.lesson:undefined)?.title??lesson.title}</h2><div className="sle-lesson-meta"><span className="sle-lesson-level">{(screen==='overview'?currentNotes?.lesson:undefined)?.cefr_target??lesson.cefr_target}</span><span>{(screen==='overview'?currentNotes?.lesson:undefined)?.estimated_minutes??lesson.estimated_minutes} min</span></div></header>{screen==='practice'&&editable&&<p className={'foundation-draft-feedback '+(draftFeedback.kind==='error'?'is-error':'')} role="status" aria-live="polite">{draftSaveText}</p>}{screen==='overview'&&<>{olderContent&&currentKnowledgeNotesError&&!currentNotes?<p className="notice" role="status">Lesson notes could not be loaded. Reopen this lesson to retry. Your saved work is safe.</p>:renderOverviewNotes(currentNotes?.lesson??lesson,{current:currentNotes?.version??loadedLessonVersion.current})}<div className="learning-choices">{!attempt?<button className="primary-button" disabled={busy} onClick={()=>void newAttempt()}>Start practice</button>:<><button className="primary-button" disabled={busy} onClick={()=>setScreen('practice')}>{(editable?'Continue saved draft':'View saved result')}</button>{!editable&&(!olderContent||attempt.status==='pending_review'||attempt.status==='approved')&&<button className="secondary-button" disabled={busy} onClick={()=>void newAttempt(attempt.status==='pending_review'||attempt.status==='approved')}>{(attempt.status==='pending_review'||attempt.status==='approved'?'Start a revision':'Retake lesson')}</button>}{currentPracticeAction}</>}</div></>}{screen==='overview'&&<EnglishLessonTutor key={lesson.id+'@'+(currentNotes?.version??loadedLessonVersion.current)} lesson={(currentNotes?.lesson??lesson).title+' · '+lesson.module} cefrTarget={(currentNotes?.lesson??lesson).cefr_target} focus={learnerLessonText(['Learning goals:',...(currentNotes?.lesson??lesson).objectives,'Lesson notes:',(currentNotes?.lesson??lesson).explanation.en].join(' ')).slice(0,1800)}/>} {screen==='practice'&&<>{lesson.reading_asset&&<article className="foundation-passage"><h3>{lesson.reading_asset.title}</h3><p>{lesson.reading_asset.body}</p></article>}{lesson.module==='writing'&&<WritingSourceBundle lessonId={lesson.id} version={loadedLessonVersion.current} availableLessonIds={catalog?.lessons.map(l=>l.id)??[]} disabled={busy||recordingNow||playing} onOpenSource={id=>void open(id)}/>}{!attempt?<button className="primary-button" disabled={busy} onClick={()=>void newAttempt()}>Start practice</button>:<><p role="status">{saved}</p>{editable&&currentPracticeAction}{!editable&&attempt&&(attempt.results?.length??0)>0&&<section className="foundation-result-summary" aria-label="Lesson result summary" role="status"><div className="foundation-result-header"><span>{lesson.module==='speaking'?'Language preparation knowledge · Objective practice':'Objective questions · Result'}</span>{resultSummary.total>0&&<strong>{resultSummary.correct}/{resultSummary.total} · {resultSummary.percent}%</strong>}</div>{resultSummary.total>0&&<><progress max={resultSummary.total} value={resultSummary.correct} aria-label="Correct objective answers"/><p>{resultSummary.correct} correct · {resultSummary.incorrect} incorrect. Review the explanations below.</p></>}{resultSummary.reviewOnly>0&&<p>{resultSummary.reviewOnly} open response{resultSummary.reviewOnly===1?'':'s'} {attempt.status==='approved'?'reviewed separately':'saved for feedback'}; not included in the objective score.</p>}{(attempt.results?.some(r=>r.outcome==='format-only'))&&<p>{attempt.results?.filter(r=>r.outcome==='format-only').length} response(s) need an answer-format correction.</p>}</section>}{!editable&&attempt&&(attempt.results?.length??0)>0&&<OfflineLessonReview lesson={lesson} attempt={attempt} onReviewQuestion={id=>questionRefs.current[id]?.scrollIntoView({behavior:'smooth',block:'center'})}/>}{lesson.module==='listening'&&<div className="notice" ref={audioSectionRef}><p>Computer-generated English audio. Play the recording in full to complete this Listening activity.</p>{audioInfo?<><audio ref={audio} src={audioInfo.url} preload="metadata" onTimeUpdate={()=>{const current=audio.current?.currentTime??0;const delta=current-lastTime.current;if(delta>0&&delta<1.5)heard.current+=delta;lastTime.current=current}} onEnded={()=>void ended()} onError={()=>{setPlaying(false);setSubmitError('Audio playback failed. Please replay the full audio.');setShowAudioWarning(true);setError('Audio playback failed. Listening remains unassessed.')}}/><button className="secondary-button" disabled={!editable||busy||playing} onClick={()=>void play()}>{playing?'Playing…':'Play full audio'}</button><p role="status" aria-live="polite">{listeningAudioHint(playbackVerified,!!audioInfo,playing)}</p>{showAudioWarning&&!playbackVerified&&<p className="foundation-submit-warning" role="alert">Full audio must be verified for this attempt. Use Play full audio and wait for confirmation.</p>}</>:<p>Audio unavailable. Listening remains unassessed.</p>}{editable&&<button className="text-button" disabled={busy||playing} onClick={async()=>{try{const a=await api({action:'skip',id:attempt.id});setAttempt(a);await refresh()}catch(e){setError((e as Error).message)}}}>Audio unavailable? Continue without a Listening score</button>}</div>}{lesson.activities.map((q,index)=>{const result=attempt.results?.find(r=>r.id===q.id);const shortMode=q.type==='short_answer'?shortPracticeMode(q.prompt,answers[q.id]??''):null;return <fieldset ref={node=>{questionRefs.current[q.id]=node}} className={'foundation-question'+(lesson.module==='listening'&&showMissing&&listeningProgress?.unansweredIds.includes(q.id)?' is-unanswered':'')} key={q.id} disabled={!editable||busy}><legend>{index+1}. {shortMode?.kind==='inline'?'Fill in the blank.':q.prompt}</legend>{q.type==='single_choice'?<AdaptivePracticeGrid className="foundation-option-grid">{orderedOptions(q,attempt)?.map(o=><label className="foundation-option" key={o.id}><input type="radio" name={q.id} value={o.id} checked={answers[q.id]===o.id} onChange={()=>{setSubmitError('');markDraftChanged();setAnswers(s=>({...s,[q.id]:o.id}))}}/><span className="foundation-option-text">{o.text}</span></label>)}</AdaptivePracticeGrid>:shortMode&&shortMode.kind!=='textarea'?<ShortPracticeResponse mode={shortMode} prompt={q.prompt} id={q.id} value={answers[q.id]??''} onChange={value=>{setSubmitError('');markDraftChanged();setAnswers(s=>({...s,[q.id]:value}))}}/>:<label className="field">{q.type==='short_answer'?'Answer format: enter only the missing word or phrase, not the whole sentence. Follow any specific form requested above.':'Your own response or planning note'}<textarea rows={q.type==='short_answer'?2:7} value={answers[q.id]??''} onChange={e=>{setSubmitError('');markDraftChanged();setAnswers(s=>({...s,[q.id]:e.target.value}))}}/></label>}{q.type==='extended_response'&&<p className="muted">Write your own response. Check the task requirements before submitting.</p>}{lesson.module==='listening'&&showMissing&&listeningProgress?.unansweredIds.includes(q.id)&&<p className="foundation-question-warning">Answer this question before submitting.</p>}{editable&&lesson.id==='GRA-A2-01'&&['1.0.2','1.1.0'].includes(attempt?.version??'')&&grammarA2PilotHintsV102[q.id]&&<div className="foundation-hints"><button type="button" className="secondary-button" disabled={(hintSteps[q.id]??0)>=2} onClick={()=>setHintSteps(h=>({...h,[q.id]:Math.min((h[q.id]??0)+1,2)}))}>{(hintSteps[q.id]??0)===0?'Show hint 1':(hintSteps[q.id]??0)===1?'Show hint 2':'Both hints shown'}</button>{(hintSteps[q.id]??0)>0&&<div className="foundation-hint-content" aria-live="polite">{grammarA2PilotHintsV102[q.id].slice(0,hintSteps[q.id]).map((hint,i)=><p key={i}><strong>Hint {i+1}:</strong> {hint}</p>)}</div>}<small>Hints guide your thinking; they do not check your answer or add a score.</small></div>}{result&&<div className="exercise"><strong>{result.outcome==='format-only'?'Format-only · Unscored':result.correct===null?'Response saved':result.correct?'Correct':'Incorrect · Review explanation'}</strong><p>{result.correct===null?learnerLessonText(result.explanation):result.explanation}</p><VocabularyPilotRepair itemId={q.id} version={attempt?.version??''} correct={result.correct} outcome={result.outcome??''} chosen={attempt?.answers[q.id]}/>{result.correct===false&&<p>Answer: {result.answer}</p>}</div>}</fieldset>})}{['speaking','pronunciation'].includes(lesson.module)&&<div className="notice"><p>Recording and planning notes do not establish a Speaking or Pronunciation level. No automatic audio evaluation is connected.</p>{lesson.module==='pronunciation'&&<section aria-label="Pronunciation model audio"><h3>Listen to model audio</h3>{pronunciationAudio?<audio key={pronunciationAudio.url} controls preload="none" src={pronunciationAudio.url}/>:<p>No real audio model is available. This remains awareness practice; no pronunciation evidence is assigned.</p>}<p>Listen to the model, then practise aloud. There is no automatic pronunciation score.</p></section>}{browserLearningEnabled()&&<p>Practise aloud. Recording is unavailable here because recordings cannot be saved.</p>}{editable&&!browserLearningEnabled()&&(recordingNow?<button className="secondary-button" onClick={()=>media.current?.stop()}>Stop recording</button>:<button className="secondary-button" disabled={busy} onClick={()=>void startRecording()}>Record my response · maximum 95 seconds</button>)}{recordingURL&&<audio controls src={recordingURL}/>}</div>}{attempt.review&&<div className="exercise"><h3>Feedback</h3><p>{attempt.review.feedback}</p>{Object.entries(attempt.review.scores).map(([k,v])=><p key={k}>{k.replaceAll('_',' ')}: {v}/4</p>)}<p>No formal CEFR estimate is assigned from this activity.</p></div>}{editable?<>{lesson.module==='listening'&&listeningProgress&&<div className="foundation-listening-completion" role="status" aria-live="polite"><p>{listeningSubmitHint(listeningProgress)}{showVi&&listeningProgress.unansweredIds.length>0&&<span> · Em cần trả lời đủ các câu trước khi nộp.</span>}</p><p>{listeningAudioHint(playbackVerified,!!audioInfo,playing)}{showVi&&!playbackVerified&&<span> · Cần nghe hết audio của lượt làm bài này.</span>}</p>{listeningProgress.unansweredIds.length===0&&playbackVerified&&<p>Ready to submit this attempt.</p>}</div>}{lesson.module==='listening'&&showMissing&&listeningProgress&&listeningProgress.unansweredIds.length>0&&<p className="foundation-submit-warning" role="alert">Please answer all questions before submitting. {listeningProgress.unansweredIds.length} remaining. The first unanswered question is {lesson.activities.findIndex(q=>q.id===listeningProgress.unansweredIds[0])+1}; your draft is preserved.</p>}{submitError&&<p className="foundation-submit-warning" role="alert">{submitError}</p>}{formatNotice?.id===attempt.id&&formatNotice.revision===draftRevision.current&&<section className="notice" role="alert"><h3>Check your answer format</h3><p>Question(s) {formatNotice.ids.map(id=>lesson.activities.findIndex(q=>q.id===id)+1).join(', ')} match the supplied sentence. Enter only the missing word or phrase. No score has been recorded.</p><p>If submitted unchanged, these responses will be saved as unscored format-only work, with no credit or knowledge-error evidence.</p><button type="button" className="secondary-button" disabled={busy} onClick={()=>{const id=formatNotice.ids[0];setFormatNotice(null);questionRefs.current[id]?.querySelector('textarea')?.focus()}}>Edit my answer</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>void submit(true)}>Submit anyway · format-only unscored</button></section>}<div className="learning-choices"><button className="secondary-button" disabled={busy||recordingNow} onClick={()=>void saveDraft().catch(e=>setError(e.message))}>{draftFeedback.kind==='error'?'Retry save':'Save draft'}</button><button className="primary-button" disabled={busy||recordingNow||playing} onClick={()=>void submit()}>Submit my work</button></div><p className={'foundation-draft-feedback '+(draftFeedback.kind==='error'?'is-error':'')} aria-hidden="true">{draftSaveText}</p></>:<><p>{attempt.status==='pending_review'?(lesson.module==='writing'&&lesson.activities.some(q=>curriculumFormativeWritingSupported(q.id))?'Your submitted writing is saved. You can review it below.':'Your work is saved for an authorized adult to review.'):attempt.status==='unassessed'?(lesson.module==='speaking'?'Your notes were saved as unassessed practice. No oral Speaking or CEFR score was awarded.':'No Listening score or evidence was saved.'):'Your results are saved.'}</p>{lesson.module==='writing'&&['pending_review','approved'].includes(attempt.status)&&lesson.activities.filter(q=>q.type==='extended_response').map(q=>curriculumFormativeWritingSupported(q.id)?<SavedCurriculumWritingReview key={attempt.id+q.id} attemptId={attempt.id} activityId={q.id} showVi={showVi}/>:attempt.status==='pending_review'?<WritingAIReview key={attempt.id+q.id} reviewId={'foundation-'+attempt.id+'-'+q.id} task={q.prompt} fields={{draft:attempt.answers[q.id]??''}} kind="draft" enabled={!busy}/>:null)}{lesson.module==='listening'&&attempt.status==='scored'&&<section aria-label="Post-submission Listening practice">
 <div className="learning-choices">
  <button className="secondary-button" type="button" onClick={()=>void revealPostSubmission('read')}>Read transcript after submission</button>
  {audioInfo&&dictationPilotEligible(lesson.id)&&<button className="secondary-button" type="button" onClick={()=>void revealPostSubmission('dictation')}>Start fill-the-gaps listening practice</button>}
 </div>
 {transcriptVisible&&transcript&&<p style={{whiteSpace:'pre-wrap'}}>{transcript}</p>}
 {dictationOpen&&transcript&&audioInfo&&dictationPilotEligible(lesson.id)&&<ListeningDictationPractice
  key={'post-submit-dictation-'+attempt.id+'-'+attempt.version}
  attemptId={attempt.id} lessonId={lesson.id} transcript={transcript} audioUrl={audioInfo.url}
  durationSeconds={audioInfo.duration}/>}
 </section>}<div className="learning-choices">{(!olderContent||attempt.status==='pending_review'||attempt.status==='approved')&&<button className="secondary-button" disabled={busy} onClick={()=>void newAttempt(attempt.status==='pending_review'||attempt.status==='approved')}>{(attempt.status==='pending_review'||attempt.status==='approved'?'Start a revision':'Retake lesson')}</button>}{currentPracticeAction}{nextId&&<button className="primary-button" disabled={busy} onClick={()=>void open(nextId)}>Next step</button>}</div></>}<details className="progress-bottom"><summary>Attempt & revision history</summary>{catalog.attempts.filter(a=>a.lessonId===lesson.id).sort((a,b)=>b.createdAt-a.createdAt).map(a=><button className="secondary-button" disabled={busy||recordingNow} key={a.id} onClick={()=>void open(lesson.id,a)}>{new Date(a.createdAt).toLocaleString()} · {attemptStatusLabel(a)}</button>)}</details></>}</>}</section>}</>}</>;
}
export function ContentImporter({onImported}:{onImported?:()=>void}={}){
 const [source,setSource]=useState<unknown>(),[preview,setPreview]=useState<any>(),[confirmed,setConfirmed]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[versions,setVersions]=useState<{version:string;lessons:number}[]>([]);
 const load=async()=>setVersions((await call('/api/admin/content-import')).versions);useEffect(()=>{void load().catch(e=>setMessage(e.message))},[]);
 async function run(action:'preview'|'import'){setBusy(true);setMessage('');try{const result=await call('/api/admin/content-import',{action,source,token:preview?.token,confirmed});setPreview(result);setConfirmed(false);if(action==='import'){await load();onImported?.();setMessage(`Import complete: ${result.counts.add} added, ${result.counts.update} updated, ${result.counts.skip} skipped. Learner records were not changed.`)}}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
 return <section className="panel progress-bottom"><h2>Curriculum content importer</h2><p>Administrator only. Import instructional content, never learner profiles, attempts or assessment state. Run a preview and check every change before confirming. Existing Writing stays separate.</p><label className="field">Seed JSON file<input type="file" accept=".json,application/json" disabled={busy} onChange={async e=>{setSource(undefined);setPreview(undefined);setConfirmed(false);setMessage('');const f=e.target.files?.[0];if(!f)return;if(f.size>5000000){setMessage('Choose a JSON file smaller than 5 MB.');return}try{setSource(JSON.parse(await f.text()))}catch{setMessage('Invalid JSON file. No changes made.')}}}/></label><button className="secondary-button" disabled={!source||busy} onClick={()=>void run('preview')}>Preview import · no changes</button>{preview&&<><p>{preview.packageId} · version {preview.version}</p><div className="notice">Add {preview.counts.add} · Update {preview.counts.update} · Skip {preview.counts.skip} · Conflict {preview.counts.conflict}</div>{preview.errors?.length>0&&<ul role="alert">{preview.errors.map((e:string,i:number)=><li key={i}>{e}</li>)}</ul>}<div className="table-scroll"><table><thead><tr><th>Content ID</th><th>Title</th><th>Action</th></tr></thead><tbody>{preview.rows.map((r:any)=><tr key={r.id}><td>{r.id}</td><td>{r.title}</td><td>{r.action}</td></tr>)}</tbody></table></div><label className="support-toggle"><input type="checkbox" disabled={busy||!!preview.errors?.length} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I confirm this versioned content-only import.</label><button className="primary-button" disabled={busy||!confirmed||!!preview.errors?.length} onClick={()=>void run('import')}>Confirm content import</button></>}{message&&<p role="status">{message}</p>}<h3>Portable source exports</h3>{versions.map(v=><p key={v.version}><a href={'/api/admin/content-import?version='+encodeURIComponent(v.version)}>Export Foundation source v{v.version} · {v.lessons} lessons</a></p>)}</section>
}
export function FoundationReviews({onApproved}:{onApproved?:()=>void}){
 const [rows,setRows]=useState<any[]>([]),[selected,setSelected]=useState(''),[feedback,setFeedback]=useState(''),[scores,setScores]=useState<Record<string,number>>({}),[confirmed,setConfirmed]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);const load=async()=>setRows((await call('/api/admin/foundation-reviews')).reviews);useEffect(()=>{void load().catch(e=>setError(e.message))},[]);const row=rows.find(a=>a.id===selected);
 return <section className="panel progress-bottom"><h2>Foundation responses · adult review</h2><p>Review this account's original response and revisions. Planning notes cannot establish speaking ability. No automatic AI or pronunciation score is used.</p>{error&&<p role="alert">{error}</p>}<div className="review-queue">{rows.map(a=><button className="secondary-button" key={a.id} onClick={()=>{setSelected(a.id);setFeedback('');setScores({});setConfirmed(false)}}>{a.title} · {a.status.replaceAll('_',' ')} · {a.id.slice(0,6)}</button>)}{rows.length===0&&<p>No Foundation responses yet.</p>}</div>{row&&<><h3>{row.title}</h3><p>{row.prompt}</p>{Object.values(row.answers).map((v:any,i)=><p key={i} style={{whiteSpace:'pre-wrap'}}>{v}</p>)}{row.audio&&<audio controls src={'/api/foundation?audio='+row.id}/>}<details><summary>Revision History</summary>{rows.filter(a=>a.rootId===row.rootId).map(a=><div key={a.id}><p>{a.id.slice(0,8)} · {a.status}</p>{Object.values(a.answers).map((v:any,i)=><p key={i}>{v}</p>)}</div>)}</details>{row.status==='approved'?<p>{row.review.feedback}</p>:<><p>{row.rubric?.guidance}</p><label className="field">Specific feedback and one independent revision task<textarea value={feedback} rows={5} onChange={e=>setFeedback(e.target.value)}/></label><div className="score-grid">{row.rubric?.criteria.map((k:string)=><label className="field" key={k}>{k.replaceAll('_',' ')} / 4<input type="number" min={0} max={4} value={scores[k]??''} onChange={e=>setScores(s=>({...s,[k]:e.target.value===''?NaN:Number(e.target.value)}))}/></label>)}</div><label className="support-toggle"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I am an authorized adult and checked the actual response{row.module!=='writing'?' and listened to its audio':''}.</label><button className="primary-button" disabled={busy||!confirmed||!feedback.trim()||(row.module!=='writing'&&!row.audio)} onClick={async()=>{setBusy(true);setError('');try{await call('/api/admin/foundation-reviews',{id:row.id,feedback,scores,confirmed});await load();onApproved?.()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}>Approve reviewed feedback</button>{row.module!=='writing'&&!row.audio&&<p>No audio was saved. This planning note remains unassessed.</p>}</>}</>}</section>
}
