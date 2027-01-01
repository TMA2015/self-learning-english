"use client";
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from "react";
import {BookOpen,LayoutDashboard,ChartNoAxesCombined,Users,CheckCircle2,ArrowRight,ArrowLeft,Lightbulb,PenLine,Save,ClipboardList,Target,Menu,X,UserRound,Map as MapIcon,GraduationCap,Headphones,Mic,Library,Volume2,Database,Sparkles} from "lucide-react";
import {pronunciationFormativeLesson} from "../domain/pronunciation-formative-r1";
import {FoundationDemo,ContentImporter,FoundationReviews,type Catalog as FoundationCatalog} from "./foundation";
import {ReferenceLibrary,REFERENCE_ENTRIES,type ReferenceNavigationMemory} from "./reference-library";
import {StudyNotebook} from "./study-notebook";
import {saveReviewedReference,removeReviewCard} from "../domain/study-notebook";
import {loadStudyNotebook,persistStudyNotebook} from "../infrastructure/browser/study-notebook-storage";
import {AssistedReviewPanel} from "./assisted-review-panel";
import {TeachingFeedback,SavedWriting,type WritingReply} from "./writing-coach";
import type {TeachingRating} from "../domain/writing";
import lessonContent from "../content/garden-lesson.json";
import {ModulePlaceholder,LearnerProfile,DiagnosticAssessment,LearningPlan,SkillMap,ErrorBank,initialProfile,initialDiagnostic,type Profile,type Diagnostic,type moduleInfo} from "./platform";
import {type DiagnosticV2,type Evidence,type LearnerModel,type LearningPlanModel,type DiagnosticResult,type WritingRating,deriveLearner,derivePlan,writingEvidence} from "./learning-model";
import {DeveloperView,type LearningChoice} from "./core-panels";
import {Progress} from "@/components/ui/progress";
import {createNavigationGate} from "../domain/navigation-gate";
import {browserRouteHash,browserHistoryState,readBrowserRoute,equalBrowserRoutes,FOUNDATION_VIEWS,type BrowserRoute,type AppView} from "../domain/browser-route";
import {loadLearnerState,saveLearnerState,loadPracticeProgress,loadMyCourses,selectMyCourse,loadCapabilities,finishDiagnosticAssessment,evaluateWritingProcess,saveGardenRelevantIdea,browserLearningEnabled,foundationRequest} from "../infrastructure/browser/client-services";
import {MyCourses,type MyCoursesData} from './my-courses';
import {FoundationWritingCourse} from './foundation-writing-course';
import {WRITING_COURSE_ID} from '../domain/course-p1';
import {PracticeSummary} from './practice-progress';
import {Dashboard} from './dashboard';
import {LocalBackupPanel} from './local-backup-panel';
import {publicPath} from '../infrastructure/browser/public-path';
import type {PracticeProgress} from '../domain/practice-progress';
import {CourseOverview,Foundations,WeekCards,WeekLearn,GuidedPractice,WeekReview,StepByStepHelper,QuestionAnalysisFields} from "./writing-course-v2";
import {analysisHelper,currentAnalysis,checkGuided,guidedProgress,emptyPilot,workSignature,completeOwnAttempt,type PilotState,type PilotRoute} from "../domain/writing-course-v2";
import {WritingWeekPage} from './writing-course-v2-b';
import {LaterWeekPage} from './writing-course-v2-c';
import {EnglishLessonTutor} from './english-lesson-tutor';
import {WritingStudio} from './writing-studio';
import {ConversationStudio} from './speaking-conversation';
import {FoundationWritingU01} from './foundation-writing-u01';
import {FoundationWritingNextUnit} from './foundation-writing-u02-u03';
import {FoundationWritingWave2} from './foundation-writing-u04-u06';
import {FoundationWritingWave3} from './foundation-writing-u07-u09';
import {FoundationWritingWave4} from './foundation-writing-wave4';
import {browserTutorService} from '../infrastructure/browser/firebase-ai-browser';
import wave4ReviewedContent from '../content/foundation-writing-wave4-reviewed.json';
import type {Wave4Lesson} from '../domain/foundation-writing-wave4-content';
import {edit as editWave4,stage as stageWave4,verifyReadback as verifyWave4Readback,
 rollback as rollbackWave4,wave4Work,type Wave4Id,type Wave4Draft,type Scope as Wave4Scope}
 from '../domain/foundation-writing-wave4-readiness';
import {appendWave3Version,wave3Work,type Wave3Id,type Wave3Draft} from '../domain/foundation-writing-u07-u09';
import {appendWave2Version,wave2Work,type Wave2Id,type Wave2Draft} from '../domain/foundation-writing-u04-u06';
import {appendNextVersion,nextUnitWork,type NextDraft,type NextUnitId} from '../domain/foundation-writing-u02-u03';
import {appendU01Version,emptyFoundationWritingV1,u01Work,
 type U01Draft,type FoundationWritingV1} from '../domain/foundation-writing-u01';
import {LATER_WEEKS,laterWork,editLater,copyLaterSource,learnerSources,submitLater,checkLaterGuided,laterGuidedProgress,finishLaterReview,type LaterWeek,type LaterWork,type LaterBlock,type DraftSource} from '../domain/writing-course-v2-c';
import {WRITING_WEEKS,weekWork,editWeek,submitWeek,weekGuidedProgress,checkWeekGuided,canCompareWeek,finishWeekReview,confirmWeekNavigation,type WritingWeek,type WeekScreen,type WeekWork,type WritingBlockState} from '../domain/writing-course-v2-b';
import {weeks,task,stages,skillLabels,demoHistory} from "./content";

type View=AppView;
type Feedback={summary:string;strengths:string[];improvements:string[];exercise:string;scores:Record<string,number>|null;corrections:{original:string;revised:string;why:string;tag:string}[];tags:string[]};
type Entry={learnerModel?:LearnerModel;learningPlan?:LearningPlanModel;submissionId?:string;evaluationStatus?:string;aiFailureReason?:string;evidence?:Evidence[];mode:"ai"|"guided";feedback:Feedback;rating?:WritingRating;evaluation?:{provider?:string;model?:string}};
type State={foundationWritingV1?:FoundationWritingV1;writingCourseV2C?:LaterBlock;writingCourseV2B?:WritingBlockState;writingCourseV2?:PilotState;learningChoice?:LearningChoice;week:number;stage:number;analysis:{topic:string;task:string;keywords:string;limits:string;offtopic:string};brainstorm:{ideas:string;selected:string;support:string;example:string};outline:{opening:string;reason1:string;detail:string;example:string;ending:string};writing:string;miniAnswer:string;miniDone:boolean;completed:number[];feedbacks:Record<string,Entry>;history:typeof demoHistory;revision:string;profile?:Profile;diagnostic?:Diagnostic;diagnosticV2?:DiagnosticV2;diagnosticArchive?:DiagnosticV2[];evidence?:Evidence[];learnerModel?:LearnerModel;learningPlan?:LearningPlanModel;vietnameseSupport?:boolean};
const seed:State={week:0,stage:0,analysis:{topic:"",task:"",keywords:"",limits:"",offtopic:""},brainstorm:{ideas:"",selected:"",support:"",example:""},outline:{opening:"",reason1:"",detail:"",example:"",ending:""},writing:"",miniAnswer:"",miniDone:false,completed:[],feedbacks:{},history:demoHistory,revision:"",profile:initialProfile,diagnostic:initialDiagnostic,evidence:[],vietnameseSupport:false};
const navGroups=[
 {heading:"TODAY",items:[{key:"dashboard",label:"Dashboard",icon:LayoutDashboard}]},
 {heading:"LEARN",items:[{key:"units",label:"Learn by Units",icon:BookOpen},{key:"reference",label:"Reference Library",icon:BookOpen},{key:"study-notebook",label:"Study Notebook",icon:ClipboardList},{key:"courses",label:"My Courses",icon:Target},{key:"tutor",label:"Writing Studio",icon:Sparkles},{key:"conversation-studio",label:"Conversation Studio",icon:Mic}]},
 {heading:"SKILL LIBRARY",items:[{key:"grammar",label:"Grammar",icon:BookOpen},{key:"reading",label:"Reading",icon:Library},{key:"writing",label:"Writing",icon:PenLine},{key:"listening",label:"Listening",icon:Headphones},{key:"speaking",label:"Speaking",icon:Mic},{key:"vocabulary",label:"Vocabulary",icon:BookOpen},{key:"pronunciation",label:"Pronunciation",icon:Volume2}]},
 {heading:"ASSESSMENTS & EXAM PREP",items:[{key:"diagnostic",label:"Diagnostic Assessment",icon:ClipboardList},{key:"specialization",label:"IELTS / TOEFL Reference",icon:GraduationCap}]},
 {heading:"PROGRESS & REVIEW",items:[{key:"progress",label:"Progress",icon:ChartNoAxesCombined},{key:"skillmap",label:"Skill Map",icon:MapIcon},{key:"errorbank",label:"Error Bank",icon:Database}]},
 {heading:"SETTINGS & FAMILY",items:[{key:"profile",label:"Learner Settings",icon:UserRound},{key:"parent",label:"Parent Center",icon:Users}]},
] as const;
const {fieldNames,brainLabels,outlineLabels}=lessonContent;
function countWords(s:string){return s.trim()?s.trim().split(/\s+/).length:0}
export default function Home(){
 const browserMode=browserLearningEnabled();
 const [isAdmin,setIsAdmin]=useState(false);useEffect(()=>{void loadCapabilities().then(d=>setIsAdmin(d.isAdmin)).catch(()=>setIsAdmin(false))},[]);
 // Resolve optional AI availability after mount; never crash rendering if browser
 // configuration is absent in offline QA or the SDK is unsupported on this device.
 const [foundationAIReady,setFoundationAIReady]=useState(false);
 useEffect(()=>{try{setFoundationAIReady(browserTutorService().available)}
   catch{setFoundationAIReady(false)}},[]);

 const [studyNotice,setStudyNotice]=useState("");const [referenceLookup,setReferenceLookup]=useState("");const referenceMemory=useRef<ReferenceNavigationMemory|null>(null);
 const [catalogRetry,setCatalogRetry]=useState(0);const [foundationCatalog,setFoundationCatalog]=useState<FoundationCatalog|null>(null);const [planFoundationLoading,setPlanFoundationLoading]=useState(false);const [planFoundationError,setPlanFoundationError]=useState("");const [view,setView]=useState<View>("dashboard");const [browserRoute,setBrowserRoute]=useState<BrowserRoute>({view:"dashboard"});const routeRef=useRef<BrowserRoute>({view:"dashboard"});const historyIndex=useRef(0),routeReady=useRef(false),ignorePop=useRef(false);const [state,setState]=useState<State>(seed);const [loaded,setLoaded]=useState(false);const [saving,setSaving]=useState("Loading progress...");const [busy,setBusy]=useState(false);const [menu,setMenu]=useState(false);const [hint,setHint]=useState(false);const [navigating,setNavigating]=useState(false);const latestState=useRef(state);latestState.current=state;const storageReady=useRef(false);const dirty=useRef(false);const saveQueue=useRef<Promise<boolean>>(Promise.resolve(true));
 const [courseData,setCourseData]=useState<MyCoursesData|null>(null),[courseError,setCourseError]=useState(''),[courseBusy,setCourseBusy]=useState(false);
 const [blockWeek,setBlockWeek]=useState<WritingWeek>(2);const [blockScreen,setBlockScreen]=useState<WeekScreen>("learn");const [blockError,setBlockError]=useState("");const blockCheckPending=useRef(false);const blockNavigationPending=useRef(false);
 const [laterWeek,setLaterWeek]=useState<LaterWeek>(7);const [laterScreen,setLaterScreen]=useState<WeekScreen>("learn");const [laterError,setLaterError]=useState("");const laterPending=useRef(false);const laterNavigationPending=useRef(false);
 const [foundationUnit,setFoundationUnit]=useState("task");const [pilotError,setPilotError]=useState("");const pilotCheckPending=useRef(false);
 const [practiceData,setPracticeData]=useState<PracticeProgress|null>(null),[practiceError,setPracticeError]=useState('');
 const pendingSelection=useRef<{activeCourseId:string|null;expectedRevision:number;requestId:string}|null>(null);
 const courseRequestGeneration=useRef(0);
 const foundationNavigationGuard=useRef<((target:string)=>Promise<boolean>)|null>(null);
 const navigationGate=useRef(createNavigationGate<View>());
 const registerFoundationNavigationGuard=useCallback((guard:((target:string)=>Promise<boolean>)|null)=>{foundationNavigationGuard.current=guard},[]);
 async function refreshCourses(){const request=++courseRequestGeneration.current;try{const data=await loadMyCourses() as MyCoursesData;if(request===courseRequestGeneration.current){setCourseData(data);setCourseError('')}}catch(e){if(request===courseRequestGeneration.current)setCourseError(e instanceof Error?e.message:'My Courses unavailable')}}
 useEffect(()=>{if(view==="dashboard"||view==="courses"||view==="writing-course")void refreshCourses()},[view]);
 async function refreshPractice(){try{const data=await loadPracticeProgress() as PracticeProgress;setPracticeData(data);setPracticeError('')}catch(e){setPracticeError(e instanceof Error?e.message:'Practice progress unavailable')}}
 useEffect(()=>{if(view==='dashboard'||view==='progress')void refreshPractice()},[view]);
 // Read-only Foundation catalog shared by Learning Plan and the existing player.
 useEffect(()=>{
  if(view!=='plan'&&view!=='dashboard'&&view!=='progress')return;
  let active=true;
  setPlanFoundationLoading(true);setPlanFoundationError('');
  void foundationRequest('/api/foundation').then((data:FoundationCatalog)=>{
   if(active){setFoundationCatalog(data);setPlanFoundationError('')}
  }).catch((error:unknown)=>{
   if(active){setPlanFoundationError(error instanceof Error?error.message:'Could not load saved objective attempts. Retry to read saved work.');setFoundationCatalog(null)}
  }).finally(()=>{if(active)setPlanFoundationLoading(false)});
  return ()=>{active=false};
 },[view,catalogRetry]);
 async function selectCourse(activeCourseId:string|null):Promise<boolean>{
  if(!courseData||courseBusy)return false;
  if(courseData.activeCourseId===activeCourseId)return true;
  const previous=pendingSelection.current;
  const request=previous&&previous.activeCourseId===activeCourseId?previous:{activeCourseId,expectedRevision:courseData.selectionRevision,requestId:crypto.randomUUID()};
  ++courseRequestGeneration.current;pendingSelection.current=request;setCourseBusy(true);setCourseError('');
  try{const data=await selectMyCourse(request.activeCourseId,request.expectedRevision,request.requestId);
   pendingSelection.current=null;setCourseData(previous=>previous?{...previous,activeCourseId,activeCourse:activeCourseId?previous.courses[0]:null,selectionRevision:data.selection.revision}:previous);await refreshCourses();return true;
  }catch(e){pendingSelection.current=null;await refreshCourses();setCourseError((e instanceof Error?e.message:'Could not select course')+' · Retry Set active if needed.');return false}
  finally{setCourseBusy(false)}
 }
 useEffect(()=>{loadLearnerState().then(d=>{storageReady.current=true;if(d.state){const restored=d.state as State;const baseline=restored.diagnosticV2?.result??restored.diagnosticArchive?.slice().reverse().find(a=>a.result)?.result;const model=baseline?deriveLearner(baseline,restored.evidence??[],restored.profile?.goal??initialProfile.goal):restored.learnerModel;setState({...seed,...restored,learnerModel:model,learningPlan:model?derivePlan(model):restored.learningPlan,profile:{...initialProfile,...restored.profile},diagnostic:{...initialDiagnostic,...restored.diagnostic},evidence:restored.evidence??[],vietnameseSupport:restored.vietnameseSupport??false})};setSaving(d.storage==="local-browser"?"Saved on this device":"Saved across devices")}).catch(e=>setSaving(e instanceof Error?e.message:"Storage unavailable — do not close this page")).finally(()=>setLoaded(true))},[]);
 useEffect(()=>{if(!loaded||!dirty.current)return;const id=setTimeout(()=>{void saveNow(state)},800);return()=>clearTimeout(id)},[state,loaded]);
 function saveNow(next:State):Promise<boolean>{if(!storageReady.current){setSaving("Progress was not loaded — reload before saving");return Promise.resolve(false)}setSaving("Saving...");const operation=saveQueue.current.catch(()=>false).then(async()=>{try{const result=await saveLearnerState(next);if(latestState.current===next)dirty.current=false;setSaving(result.storage==="local-browser"?"Saved on this device":"Saved across devices");void refreshCourses();return true}catch{setSaving("Save failed — retry before closing");return false}});saveQueue.current=operation;return operation}
 function update(p:Partial<State>){dirty.current=true;const previous=latestState.current;let next={...previous,...p};if(p.writing!==undefined&&p.writing!==previous.writing){const feedbacks={...previous.feedbacks};delete feedbacks[3];next={...next,feedbacks,completed:previous.completed.filter(i=>i!==3),writingCourseV2:{...(previous.writingCourseV2??emptyPilot()),reviewDone:false}}}latestState.current=next;setState(next)}
 function editFoundationU01(draft:U01Draft){
  const previous=latestState.current.foundationWritingV1??emptyFoundationWritingV1();
  if(previous.schemaVersion!==1)throw Error('Unknown Foundation Writing version. Existing data was not overwritten.');
  const existing=u01Work(previous);
  update({foundationWritingV1:{...previous,units:{...previous.units,'FW-U01':{...existing,draft}}}});
 }
 async function saveFoundationU01():Promise<boolean>{
  const current=latestState.current;
  const previous=current.foundationWritingV1??emptyFoundationWritingV1();
  if(previous.schemaVersion!==1)return false;
  let nextWork;
  try{nextWork=appendU01Version(u01Work(previous),Date.now())}catch{return false}
  const next:State={...current,foundationWritingV1:{...previous,units:{...previous.units,'FW-U01':nextWork}}};
  dirty.current=true;latestState.current=next;setState(next);
  const verified=await saveNow(next);
  if(verified)return true;
  const prior=u01Work(previous),live=latestState.current,scope=live.foundationWritingV1??emptyFoundationWritingV1();
  if(scope.schemaVersion===1&&nextWork.versions.length>prior.versions.length){
   const present=u01Work(scope),last=present.versions.at(-1),failed=nextWork.versions.at(-1);
   if(last&&failed&&last.version===failed.version&&last.signature===failed.signature){
    const rolled:State={...live,foundationWritingV1:{...scope,units:{...scope.units,['FW-U01']:{...present,versions:prior.versions}}}};
    latestState.current=rolled;setState(rolled);dirty.current=true;
   }
  }
  return false;
 }
 function editFoundationNext(unit:NextUnitId,draft:NextDraft){
  const previous=latestState.current.foundationWritingV1??emptyFoundationWritingV1();
  if(previous.schemaVersion!==1)throw Error('Unknown Foundation Writing version. Preserve original learner data.');
  const current=nextUnitWork(previous,unit);
  update({foundationWritingV1:{...previous,units:{...previous.units,[unit]:{...current,draft}}}});
 }
 async function saveFoundationNext(unit:NextUnitId):Promise<boolean>{
  const current=latestState.current;
  const previous=current.foundationWritingV1??emptyFoundationWritingV1();
  if(previous.schemaVersion!==1)return false;
  let saved;
  try{saved=appendNextVersion(nextUnitWork(previous,unit),Date.now())}catch{return false}
  const next:State={...current,foundationWritingV1:{...previous,units:{...previous.units,[unit]:saved}}};
  dirty.current=true;latestState.current=next;setState(next);
  const verified=await saveNow(next);
  if(verified)return true;
  const prior=nextUnitWork(previous,unit),live=latestState.current,scope=live.foundationWritingV1??emptyFoundationWritingV1();
  if(scope.schemaVersion===1&&saved.versions.length>prior.versions.length){
   const present=nextUnitWork(scope,unit),last=present.versions.at(-1),failed=saved.versions.at(-1);
   if(last&&failed&&last.version===failed.version&&last.signature===failed.signature){
    const rolled:State={...live,foundationWritingV1:{...scope,units:{...scope.units,[unit]:{...present,versions:prior.versions}}}};
    latestState.current=rolled;setState(rolled);dirty.current=true;
   }
  }
  return false;
 }
 function editFoundationWave2(unit:Wave2Id,draft:Wave2Draft){
  const previous=latestState.current.foundationWritingV1??emptyFoundationWritingV1();
  if(previous.schemaVersion!==1)throw Error('Unknown Foundation Writing schema; preserve learner backup.');
  const current=wave2Work(previous,unit);
  update({foundationWritingV1:{...previous,units:{...previous.units,[unit]:{...current,draft}}}});
 }
 async function saveFoundationWave2(unit:Wave2Id):Promise<boolean>{
  const current=latestState.current;
  const previous=current.foundationWritingV1??emptyFoundationWritingV1();
  if(previous.schemaVersion!==1)return false;
  const prior=wave2Work(previous,unit);
  let saved;
  try{saved=appendWave2Version(prior,Date.now())}catch{return false}
  const next:State={...current,foundationWritingV1:{...previous,units:{...previous.units,[unit]:saved}}};
  dirty.current=true;latestState.current=next;setState(next);
  const verified=await saveNow(next);
  if(verified)return true;
  // A failed actual storage write must not leave a phantom saved version eligible for AI.
  const live=latestState.current,scope=live.foundationWritingV1??emptyFoundationWritingV1();
  if(saved.versions.length>prior.versions.length&&scope.schemaVersion===1){
   const present=wave2Work(scope,unit),failed=saved.versions.at(-1),last=present.versions.at(-1);
   if(failed&&last?.version===failed.version&&last.signature===failed.signature){
    const rolled:State={...live,foundationWritingV1:{...scope,
      units:{...scope.units,[unit]:{...present,versions:prior.versions}}}};
    latestState.current=rolled;setState(rolled);dirty.current=true;
   }
  }
  return false;
 }
 function editFoundationWave3(unit:Wave3Id,draft:Wave3Draft){
  const foundation=latestState.current.foundationWritingV1??emptyFoundationWritingV1();
  if(foundation.schemaVersion!==1)throw Error('Unknown Foundation Writing state; preserve learner backup.');
  const prior=wave3Work(foundation,unit);
  update({foundationWritingV1:{...foundation,units:{...foundation.units,[unit]:{...prior,draft}}}});
 }
 async function saveFoundationWave3(unit:Wave3Id):Promise<boolean>{
  const before=latestState.current,scope=before.foundationWritingV1??emptyFoundationWritingV1();
  if(scope.schemaVersion!==1)return false;
  let previous,saved;
  try{previous=wave3Work(scope,unit);saved=appendWave3Version(previous,Date.now(),unit)}catch{return false}
  const next:State={...before,foundationWritingV1:{...scope,units:{...scope.units,[unit]:saved}}};
  dirty.current=true;latestState.current=next;setState(next);
  const verified=await saveNow(next);
  if(verified)return true;
  // A failed save must NOT expose an unpersisted version or firstDraftV1 to AI.
  const latest=latestState.current,currentScope=latest.foundationWritingV1??emptyFoundationWritingV1();
  if(saved.versions.length>previous.versions.length&&currentScope.schemaVersion===1){
   const present=wave3Work(currentScope,unit),last=present.versions.at(-1),failed=saved.versions.at(-1);
   if(last&&failed&&last.version===failed.version&&last.signature===failed.signature){
    const restored={...present,versions:previous.versions,firstDraftV1:previous.firstDraftV1};
    const back:State={...latest,foundationWritingV1:{...currentScope,
     units:{...currentScope.units,[unit]:restored}}};
    latestState.current=back;setState(back);dirty.current=true;
   }
  }
  return false;
 }
 function editFoundationWave4(unit:Wave4Id,draft:Wave4Draft){
  const before=latestState.current.foundationWritingV1??emptyFoundationWritingV1();
  const nextScope=editWave4(before as unknown as Wave4Scope,unit,draft);
  update({foundationWritingV1:nextScope as unknown as FoundationWritingV1});
 }
 async function saveFoundationWave4(unit:Wave4Id):Promise<boolean>{
  const before=latestState.current;
  const scope=(before.foundationWritingV1??emptyFoundationWritingV1()) as unknown as Wave4Scope;
  let staged:ReturnType<typeof stageWave4>;
  try{staged=stageWave4(scope,unit,Date.now())}catch{return false}
  const next:State={...before,foundationWritingV1:staged.after as unknown as FoundationWritingV1};
  dirty.current=true;latestState.current=next;setState(next);
  const wrote=await saveNow(next);
  if(wrote){
   try{
    const persisted=(await loadLearnerState()).state as State|undefined;
    if(persisted&&verifyWave4Readback(staged,persisted.foundationWritingV1))return true;
   }catch{/* An unconfirmed save never grants AI eligibility. */}
  }
  const latest=latestState.current;
  const latestScope=latest.foundationWritingV1 as unknown as Wave4Scope|undefined;
  if(latestScope?.schemaVersion===1){
   const result=rollbackWave4(latestScope,staged);
   if(result.rolledBack){
    const back:State={...latest,foundationWritingV1:result.scope as unknown as FoundationWritingV1};
    dirty.current=true;latestState.current=back;setState(back);
   }
  }
  return false;
 }
 function patch(group:"analysis"|"brainstorm"|"outline",key:string,value:string){dirty.current=true;const previous=latestState.current;const stageIndex=group==="analysis"?0:group==="brainstorm"?1:2;const feedbacks={...previous.feedbacks};delete feedbacks[String(stageIndex)];const next={...previous,feedbacks,completed:previous.completed.filter(item=>item!==stageIndex),[group]:{...previous[group],[key]:value}};latestState.current=next;setState(next)}
 async function finishDiagnostic(diagnosticV2:DiagnosticV2){
  const data=await finishDiagnosticAssessment(diagnosticV2);
  const result=data.result;
  const currentState=latestState.current;
  const completedDiagnostic={...diagnosticV2,attempts:data.attempts,result,writingReviews:data.writingReviews,finishedAt:result.at};
  const evidence=[...(currentState.evidence??[]),...result.evidence];
  const learnerModel=deriveLearner(result,evidence,currentState.profile?.goal??initialProfile.goal);
  const learningPlan=derivePlan(learnerModel);
  const next={...currentState,diagnosticV2:completedDiagnostic,evidence,learnerModel,learningPlan};
  dirty.current=true;setState(next);
  if(!await saveNow(next))throw new Error("Result is on this page but saving failed. Retry before closing.");
 }
 function receiveWriting(result:WritingReply){const current=latestState.current;const evidence=[...new Map([...(current.evidence??[]),...result.evidence].map(e=>[e.id,e])).values()];update({evidence,learnerModel:result.learnerModel??current.learnerModel,learningPlan:result.learningPlan??current.learningPlan,completed:[...new Set([...current.completed,4])]})}
 function updateProfile(profile:Profile){const learnerModel=state.learnerModel?{...state.learnerModel,goals:profile.goal,updatedAt:Date.now()}:undefined;const learningPlan=learnerModel?derivePlan(learnerModel):state.learningPlan;update({profile,learnerModel,learningPlan})}
 async function confirmLeave(target:View):Promise<boolean>{
   setNavigating(true);
   try{// A player guard owns only its mounted Foundation route. A recently unmounted
    // guard must not veto a new route from Dashboard/Progress.
    if(FOUNDATION_VIEWS.has(routeRef.current.view)&&!await (foundationNavigationGuard.current?.(target)??Promise.resolve(true)))return false;
    if(dirty.current){let snapshot:State;do{snapshot=latestState.current;if(!await saveNow(snapshot)){setCourseError('Writing changes could not be saved. Stay here and retry.');return false}}while(snapshot!==latestState.current)}
    return true
   }finally{setNavigating(false)}
 }
 function applyRoute(next:BrowserRoute,mode:'push'|'replace'|'pop'='push'){
  if(mode!=='pop'&&routeReady.current){
   if(mode==='push'&&!equalBrowserRoutes(routeRef.current,next)){
    historyIndex.current++;
    window.history.pushState(browserHistoryState(next,historyIndex.current,window.history.state),'',browserRouteHash(next));
   }else if(mode==='replace'){
    window.history.replaceState(browserHistoryState(next,historyIndex.current,window.history.state),'',browserRouteHash(next));
   }
  }
  if(!FOUNDATION_VIEWS.has(next.view))foundationNavigationGuard.current=null;
  routeRef.current=next;setBrowserRoute(next);setView(next.view);setMenu(false);
  if(next.view==='writing-week'&&next.writingWeek&&next.writingStep){setBlockWeek(next.writingWeek as WritingWeek);setBlockScreen(next.writingStep)}
  else if(next.view==='writing-later-week'&&next.writingWeek&&next.writingStep){setLaterWeek(next.writingWeek as LaterWeek);setLaterScreen(next.writingStep)}
 }
 function updateFoundationRoute(next:BrowserRoute,replace=false){
  if(next.view!==routeRef.current.view)return;
  if(!equalBrowserRoutes(routeRef.current,next))applyRoute(next,replace?'replace':'push');
 }
 const forwardScroll=useRef(false);
 useLayoutEffect(()=>{
  if(!forwardScroll.current)return;
  forwardScroll.current=false;
  // The Reference Library owns its detail/result return position.
  if(browserRoute.view!=='reference'||!referenceMemory.current||referenceLookup)
   window.scrollTo({top:0,behavior:'instant'});
 },[browserRoute,referenceLookup]);
 async function navigateRoute(next:BrowserRoute):Promise<boolean>{
  return navigationGate.current(next.view,confirmLeave,()=>{forwardScroll.current=!equalBrowserRoutes(routeRef.current,next);applyRoute(next)});
 }
 async function navigate(v:View):Promise<boolean>{return navigateRoute({view:v})}
 useEffect(()=>{
  const warn=(event:BeforeUnloadEvent)=>{if(!dirty.current)return;event.preventDefault();event.returnValue=''};
  window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)
 },[]);
 useEffect(()=>{
  const first=readBrowserRoute(window.location.hash,window.history.state);
  const index=window.history.state?.__sleNavigationIndex;
  historyIndex.current=Number.isSafeInteger(index)?index:0;
  window.history.replaceState(browserHistoryState(first,historyIndex.current,window.history.state),'',browserRouteHash(first));
  routeReady.current=true;applyRoute(first,'pop');
  let handling=false;
  const reconcile=(chosen:BrowserRoute,chosenIndex:number)=>{
   const at=window.history.state?.__sleNavigationIndex;
   if(Number.isSafeInteger(at)&&at!==chosenIndex){ignorePop.current=true;window.history.go(chosenIndex-at);}
   else window.history.replaceState(browserHistoryState(chosen,chosenIndex,window.history.state),'',browserRouteHash(chosen))
  };
  async function onPop(event:PopStateEvent){
   if(ignorePop.current){ignorePop.current=false;window.history.replaceState(browserHistoryState(routeRef.current,historyIndex.current,window.history.state),'',browserRouteHash(routeRef.current));return}
   if(handling)return;
   const next=readBrowserRoute(window.location.hash,event.state),previous=routeRef.current,previousIndex=historyIndex.current;
   const proposed=event.state?.__sleNavigationIndex,targetIndex=Number.isSafeInteger(proposed)?proposed:previousIndex;
   if(equalBrowserRoutes(previous,next)){historyIndex.current=targetIndex;return}
   handling=true;
   try{
    const accepted=await navigationGate.current(next.view,confirmLeave,()=>{historyIndex.current=targetIndex;applyRoute(next,'pop')});
    reconcile(accepted?next:previous,accepted?targetIndex:previousIndex)
   }catch{reconcile(previous,previousIndex)}
   finally{handling=false}
  }
  window.addEventListener('popstate',onPop);
  return()=>{window.removeEventListener('popstate',onPop);routeReady.current=false}
 },[]);
 const pilot=state.writingCourseV2??emptyPilot();
 async function pilotGo(route:PilotRoute,unit?:string){const target:View=route==='writing'?'writing':route==='overview'?'writing-overview':route==='foundations'?'writing-foundations':route==='learn'?'writing-learn':route==='guided'?'writing-guided':route==='review'?'writing-review':route==='main'?'lesson':'writing-course';if(await navigate(target)){if(unit)setFoundationUnit(unit);if(route==='main'&&latestState.current.week!==0)update({week:0})}}
 async function blockGo(week:WritingWeek,screen:WeekScreen){
  if(blockNavigationPending.current)return;blockNavigationPending.current=true;setNavigating(true);
  try{if(!await confirmWeekNavigation(()=>latestState.current,()=>dirty.current,saveNow)){setBlockError('Your changes could not be saved. Stay here and retry.');return;}
   if(await navigateRoute({view:'writing-week',writingWeek:week,writingStep:screen})){setBlockError('');window.scrollTo({top:0,behavior:'smooth'});}}
  finally{blockNavigationPending.current=false;setNavigating(false)}
 }
 function changeBlock(work:WeekWork){const current=latestState.current;update({writingCourseV2B:{...current.writingCourseV2B,weeks:{...current.writingCourseV2B?.weeks,[blockWeek]:work}}})}
 async function persistBlock(week:WritingWeek,work:WeekWork){const current=latestState.current;const next={...current,writingCourseV2B:{...current.writingCourseV2B,weeks:{...current.writingCourseV2B?.weeks,[week]:work}}};dirty.current=true;latestState.current=next;setState(next);if(!await saveNow(next))throw Error('Your work is still here. Retry save before leaving.');}
 async function checkBlock(id:string,answer:number){if(blockCheckPending.current)return;blockCheckPending.current=true;setBusy(true);setBlockError('');try{const work=weekWork(latestState.current.writingCourseV2B,blockWeek);const record=checkWeekGuided(blockWeek,work.guided,id,answer);await persistBlock(blockWeek,{...work,guided:[...work.guided,record]});}catch(e){setBlockError(e instanceof Error?e.message:'Could not save this answer.')}finally{blockCheckPending.current=false;setBusy(false)}}
 async function submitBlock(){if(blockCheckPending.current)return;blockCheckPending.current=true;setBusy(true);setBlockError('');try{
  // Save learner-owned draft before recording a completed progress-only snapshot. No AI request.
  if(!await confirmWeekNavigation(()=>latestState.current,()=>dirty.current,saveNow))throw Error('Save failed. Your work is still here.');
  const work=weekWork(latestState.current.writingCourseV2B,blockWeek);await persistBlock(blockWeek,submitWeek(blockWeek,work));applyRoute({view:'writing-week',writingWeek:blockWeek,writingStep:'feedback'});
 }catch(e){setBlockError(e instanceof Error?e.message:'Could not save your attempt.')}finally{blockCheckPending.current=false;setBusy(false)}}
 async function finishBlock(){if(blockCheckPending.current)return;const work=weekWork(latestState.current.writingCourseV2B,blockWeek);if(!canCompareWeek(blockWeek,work,'review')||weekGuidedProgress(blockWeek,work.guided).finished!==4)return;blockCheckPending.current=true;setBusy(true);try{await persistBlock(blockWeek,finishWeekReview(blockWeek,work));setBlockError('');}catch(e){setBlockError(e instanceof Error?e.message:'Could not save review.')}finally{blockCheckPending.current=false;setBusy(false)}}
 async function laterGo(week:LaterWeek,screen:WeekScreen){
  if(laterNavigationPending.current||laterPending.current)return;laterNavigationPending.current=true;setNavigating(true);
  try{if(!await confirmWeekNavigation(()=>latestState.current,()=>dirty.current,saveNow)){setLaterError('Your changes could not be saved. Stay here and retry.');return;}
   if(await navigateRoute({view:'writing-later-week',writingWeek:week,writingStep:screen})){setLaterError('');window.scrollTo({top:0,behavior:'smooth'});}}
  finally{laterNavigationPending.current=false;setNavigating(false)}
 }
 function changeLater(work:LaterWork){const current=latestState.current;update({writingCourseV2C:{...current.writingCourseV2C,weeks:{...current.writingCourseV2C?.weeks,[laterWeek]:work}}})}
 async function persistLater(week:LaterWeek,work:LaterWork){const current=latestState.current;const next={...current,writingCourseV2C:{...current.writingCourseV2C,weeks:{...current.writingCourseV2C?.weeks,[week]:work}}};dirty.current=true;latestState.current=next;setState(next);if(!await saveNow(next))throw Error('Your work is still here. Retry save before leaving.');}
 function chooseLaterSource(source:DraftSource){try{changeLater(copyLaterSource(laterWork(latestState.current.writingCourseV2C,laterWeek),source));setLaterError('')}catch(e){setLaterError(e instanceof Error?e.message:'Source unavailable')}}
 async function checkLater(id:string,answer:number){if(laterPending.current)return;laterPending.current=true;setBusy(true);setLaterError('');try{const work=laterWork(latestState.current.writingCourseV2C,laterWeek);const record=checkLaterGuided(laterWeek,work.guided,id,answer);await persistLater(laterWeek,{...work,guided:[...work.guided,record]});}catch(e){setLaterError(e instanceof Error?e.message:'Could not save this answer.')}finally{laterPending.current=false;setBusy(false)}}
 async function submitLaterWork(){if(laterPending.current)return;laterPending.current=true;setBusy(true);setLaterError('');try{
  // Save learner work first. Completed snapshots are progress-only and never request AI.
  if(!await confirmWeekNavigation(()=>latestState.current,()=>dirty.current,saveNow))throw Error('Save failed. Your work is still here.');
  const work=laterWork(latestState.current.writingCourseV2C,laterWeek);await persistLater(laterWeek,submitLater(laterWeek,work));applyRoute({view:'writing-later-week',writingWeek:laterWeek,writingStep:'feedback'});
 }catch(e){setLaterError(e instanceof Error?e.message:'Could not save your attempt.')}finally{laterPending.current=false;setBusy(false)}}
 async function finishLater(){if(laterPending.current)return;laterPending.current=true;setBusy(true);try{const work=laterWork(latestState.current.writingCourseV2C,laterWeek);await persistLater(laterWeek,finishLaterReview(laterWeek,work));setLaterError('')}catch(e){setLaterError(e instanceof Error?e.message:'Could not save review.')}finally{laterPending.current=false;setBusy(false)}}
 async function checkPilot(id:string,answer:number){if(busy||pilotCheckPending.current)return;pilotCheckPending.current=true;setBusy(true);setPilotError('');try{const current=latestState.current;const saved=current.writingCourseV2??emptyPilot();const record=checkGuided(saved.guided,id,answer);const next={...current,writingCourseV2:{...saved,guided:[...saved.guided,record]}};dirty.current=true;latestState.current=next;setState(next);if(!await saveNow(next))throw Error('Your answer is still here. Retry save before leaving.')}catch(e){setPilotError(e instanceof Error?e.message:'Could not save this answer.')}finally{pilotCheckPending.current=false;setBusy(false)}}
 function reflect(key:'topic'|'task'|'boundary',value:string){const current=latestState.current.writingCourseV2??emptyPilot();update({writingCourseV2:{...current,reviewDone:false,reflections:{...current.reflections,[key]:value}}})}
 async function finishReview(){const current=latestState.current;const saved=current.writingCourseV2??emptyPilot();if(!completeOwnAttempt(current)||saved.submission?.signature!==workSignature(current))return;const next={...current,writingCourseV2:{...saved,reviewDone:true}};dirty.current=true;latestState.current=next;setState(next);await saveNow(next)}
 async function submit(stage=state.stage){const labels=["analysis","brainstorm","outline","writing"];if(stage>3)return;const answer=stage===3?{writing:state.writing}:stage===0?currentAnalysis(state.analysis):state[labels[stage] as "brainstorm"|"outline"];
 if(countWords(Object.values(answer).join(" "))<4){alert("Write at least one of your own ideas before checking.");return}
 setBusy(true);try{const submittedState=latestState.current;if(!await saveNow(submittedState))throw Error("Save failed before checking.");const submittedSignature=workSignature(submittedState);const result=await evaluateWritingProcess(labels[stage] as "analysis"|"brainstorm"|"outline"|"writing",answer) as Entry;const currentState=latestState.current;if(workSignature(currentState)!==submittedSignature)throw Error("Your work changed while checking. Check the current version again.");const newEvidence=result.evidence??[];const evidence=[...new Map([...(currentState.evidence??[]),...newEvidence].map(e=>[e.id,e])).values()];const baseline=currentState.diagnosticV2?.result??currentState.diagnosticArchive?.slice().reverse().find(d=>d.result)?.result;const learnerModel=result.learnerModel??(baseline?deriveLearner(baseline,evidence,currentState.profile?.goal??initialProfile.goal):currentState.learnerModel);const learningPlan=result.learningPlan??(learnerModel?derivePlan(learnerModel):currentState.learningPlan);const next={...currentState,writingCourseV2:stage===3?{...(currentState.writingCourseV2??emptyPilot()),submission:{signature:submittedSignature,at:Date.now()},reviewDone:false}:currentState.writingCourseV2,feedbacks:{...currentState.feedbacks,[stage]:result},stage:stage===3?4:stage,completed:[...new Set([...currentState.completed,stage])],evidence,learnerModel,learningPlan};dirty.current=true;latestState.current=next;setState(next);if(!await saveNow(next))throw Error("Save failed after checking.");if(stage===3)applyRoute({view:"lesson"})}catch{alert("Your work was not submitted. It is still here for you to retry.")}finally{setBusy(false)}}
 async function saveSmallActivity(kind:"revision"|"mini"){
  const current=latestState.current;if(kind==="revision"&&!current.revision.trim()){alert("Revise one sentence first.");return}if(kind==="mini"&&!current.miniAnswer){alert("Choose an answer first.");return}
  setBusy(true);try{const data=kind==="revision"?await evaluateWritingProcess("revision",{writing:current.revision}):await saveGardenRelevantIdea(current.miniAnswer);const latest=latestState.current;const evidence=[...new Map([...(latest.evidence??[]),...(data.evidence??[])].map(e=>[e.id,e])).values()];const baseline=latest.diagnosticV2?.result??latest.diagnosticArchive?.slice().reverse().find(d=>d.result)?.result;const learnerModel=baseline?deriveLearner(baseline,evidence,latest.profile?.goal??initialProfile.goal):latest.learnerModel;const next={...latest,evidence,learnerModel,learningPlan:learnerModel?derivePlan(learnerModel):latest.learningPlan,...(kind==="revision"?{completed:[...new Set([...latest.completed,4])]}:{miniDone:true})};dirty.current=true;setState(next);await saveNow(next)}catch(e){alert(e instanceof Error?e.message:"Please retry.")}finally{setBusy(false)}
 }
 async function openCatalogLesson(id:string,skill:string,attemptId?:string){
  // A recommendation is never a route to a non-imported or mismatched lesson.
  const supported=['grammar','vocabulary','reading','listening','writing','speaking','pronunciation'];
  if(!supported.includes(skill)||!foundationCatalog?.imported||!
     (foundationCatalog.lessons.some(lesson=>lesson.id===id&&lesson.module===skill)||(skill==='pronunciation'&&!!pronunciationFormativeLesson(id,foundationCatalog.curriculum1Projection))))return false;
  // Reuse the existing guarded navigation and version-preserving lesson loader.
  if(attemptId&&!foundationCatalog.attempts.some(a=>a.id===attemptId&&a.lessonId===id))return false;
  return await navigateRoute({view:skill as View,lessonId:id,screen:attemptId?'practice':'overview',...(attemptId?{attemptId}:{})});
 }
 function saveReferenceForReview(referenceId:string){
  try{
   const store=window.localStorage;
   const current=loadStudyNotebook(store);
   const vetted=new Set(REFERENCE_ENTRIES.map(entry=>entry.id));
   const had=current.cards.some(c=>c.referenceId===referenceId);
   const next=had?removeReviewCard(current,referenceId):saveReviewedReference(current,referenceId,vetted);
   if(next===current){setStudyNotice('Already saved to Study Notebook on this browser.');return}
   persistStudyNotebook(store,next);
   setStudyNotice(had?'Removed from Study Notebook. Linked notes kept.':'Saved for review on this browser. Open Study Notebook to practise.');
  }catch(err){
   setStudyNotice('Not saved: '+(err instanceof Error?err.message:'Device storage unavailable.'));
  }
 }
 async function openReferenceLesson(id:string,skill:string){
  await openCatalogLesson(id,skill);
 }
 const current=state.week;const lessonDone=state.completed.filter(x=>x<4).length;const percent=Math.min(100,Math.round(lessonDone/4*100));
 return <div className="app-shell"><header className="topbar"><button className="mobile-menu" onClick={()=>setMenu(!menu)} aria-label="Open menu">{menu?<X/>:<Menu/>}</button><div className="brand"><img className="brand-icon" src={publicPath('/branding/english-app-icon.svg')} alt="" width={42} height={42}/><div><strong>Self-Learning English</strong><small>Learn English, step by step.</small></div></div><div className="header-right"><label className="support-toggle"><input aria-label="Vietnamese Support" type="checkbox" checked={!!state.vietnameseSupport} onChange={e=>update({vietnameseSupport:e.target.checked})}/><span className="vi-label-long">Vietnamese Support</span><span className="vi-label-short" aria-hidden="true">VI help</span></label><span className="demo-pill" title="Optional AI Writing"><Sparkles size={15} aria-hidden="true"/> AI Writing · optional</span><span className="save-status"><Save size={15}/>{saving}</span>{loaded&&(saving.includes("failed")||saving.includes("not loaded"))&&<button className="retry-save" onClick={()=>storageReady.current?void saveNow(state):window.location.reload()}>{storageReady.current?"Retry save":"Reload saved progress"}</button>}</div></header>
 <div className="layout"><aside className={'sidebar '+(menu?'open':'')}><nav aria-label="Main navigation">{navGroups.map(group=><div className="nav-group" key={group.heading}><div className="side-label">{group.heading}</div>{group.items.map(n=><button key={n.key} className={'nav-item '+((view===n.key||(n.key==="tutor"&&view==="writing-any-topic"))?'active':'')} disabled={navigating} onClick={()=>void navigate(n.key)}><n.icon size={18}/>{n.label}{(view===n.key||(n.key==="tutor"&&view==="writing-any-topic"))&&<span className="nav-active"/>}</button>)}</div>)}</nav>{navigating&&<p className="notice" role="status">Saving your draft before navigating…</p>}<div className="side-bottom"><div className="side-label">YOUR JOURNEY</div>{courseData?.activeCourse?<><strong>{courseData.activeCourse.title}</strong><div className="side-progress"><span>{courseData.activeCourse.progressLabel}</span><strong>{Math.round(courseData.activeCourse.completedRequired/courseData.activeCourse.availableRequired*100)}%</strong></div><Progress value={courseData.activeCourse.completedRequired/courseData.activeCourse.availableRequired*100} className="h-2 mt-3"/><p>Next unit to explore: {courseData.activeCourse.nextActivity}</p><p>Saved-unit count only; not a proficiency score.</p><button className="text-button" onClick={()=>void navigate("courses")}>My Courses</button></>:<><p>{courseData?'Choose a course to show your journey.':'Loading your courses…'}</p><button className="text-button" onClick={()=>void navigate("courses")}>Choose a course</button></>}</div></aside>
 <main className="main-content">{view==="debug"&&isAdmin&&<DeveloperView/>}{view==="dashboard"&&<Dashboard name={state.profile?.name} startingLevel={state.learnerModel?.displayLevel??state.learnerModel?.level} suggestedLevel={state.learnerModel?.level} catalog={foundationCatalog} catalogLoading={planFoundationLoading} catalogError={planFoundationError} course={courseData?.activeCourse} data={practiceData} error={practiceError} onNavigate={v=>void navigate(v as View)} navigating={navigating} onLesson={openCatalogLesson} onRefresh={()=>void refreshPractice()} onRetryCatalog={()=>setCatalogRetry(n=>n+1)}/>}

  {(["units","foundation","grammar","vocabulary","reading","listening","speaking","pronunciation","writing"] as View[]).includes(view)&&<FoundationDemo suggestedLevel={state.learnerModel?.level} onNavigationGuard={registerFoundationNavigationGuard} sharedCatalog={foundationCatalog} onCatalog={setFoundationCatalog} onSelectSkill={next=>navigate(next as View)} skill={view==="foundation"||view==="units"?undefined:view} entryMode={view==="units"?"units":"lessons"} browserRoute={browserRoute} onBrowserRoute={updateFoundationRoute} writingIntro={view==="writing"?<div className="learning-choices" role="group" aria-label="Writing learning paths"><button type="button" className="secondary-button" onClick={()=>void navigate("writing-any-topic")}>Writing Studio</button><button type="button" className="primary-button foundation-writing-course-cta" onClick={()=>void navigate("writing-course")}>Foundation Writing</button></div>:undefined} showVi={!!state.vietnameseSupport} onEvidence={()=>{void refreshPractice();void loadLearnerState().then(v=>{if(v.state){const current=v.state;setState(s=>({...s,evidence:current.evidence,learnerModel:current.learnerModel,learningPlan:current.learningPlan}))}}).catch(e=>setPracticeError(e instanceof Error?e.message:"Practice progress unavailable"))}}/>}
 {(view==="writing-any-topic"||view==="tutor")&&<WritingStudio showVi={!!state.vietnameseSupport}/>}
 {view==="conversation-studio"&&<ConversationStudio onBack={()=>void navigate("speaking")}/>}
 {view==="foundation-writing"&&(state.foundationWritingV1&&state.foundationWritingV1.schemaVersion!==1?
  <section className="panel" role="alert"><h2>Unknown Foundation Writing data version</h2>
   <p>Preserve your saved learner backup. No data was overwritten.</p></section>:
  <FoundationWritingU01 work={state.foundationWritingV1?.units?.['FW-U01']}
   onEdit={editFoundationU01} onSave={saveFoundationU01}
   onExit={()=>void navigate("writing-course")} showVi={!!state.vietnameseSupport}/>)}
 {(view==="foundation-writing-u02"||view==="foundation-writing-u03")&&
  (state.foundationWritingV1&&state.foundationWritingV1.schemaVersion!==1?
   <section className="panel" role="alert"><h2>Unknown Foundation Writing data version</h2>
    <p>Preserve your learner backup. No data was overwritten.</p></section>:
   <FoundationWritingNextUnit
    unitId={view==="foundation-writing-u02"?"FW-U02":"FW-U03"}
    work={nextUnitWork(state.foundationWritingV1,view==="foundation-writing-u02"?"FW-U02":"FW-U03")}
    onEdit={draft=>editFoundationNext(view==="foundation-writing-u02"?"FW-U02":"FW-U03",draft)}
    onSave={()=>saveFoundationNext(view==="foundation-writing-u02"?"FW-U02":"FW-U03")}
    onExit={()=>void navigate("writing-course")} showVi={!!state.vietnameseSupport}/>)}

 {(["foundation-writing-u04","foundation-writing-u05","foundation-writing-u06"] as View[]).includes(view)&&
   (state.foundationWritingV1&&state.foundationWritingV1.schemaVersion!==1?
    <section className="panel" role="alert"><h2>Unknown Foundation Writing data version</h2>
     <p>Preserve your learner backup. No data was overwritten.</p></section>:
    <FoundationWritingWave2 argumentRolesPilot={view==="foundation-writing-u05"}
     unitId={view==="foundation-writing-u04"?"FW-U04":view==="foundation-writing-u05"?"FW-U05":"FW-U06"}
     work={wave2Work(state.foundationWritingV1,view==="foundation-writing-u04"?"FW-U04":view==="foundation-writing-u05"?"FW-U05":"FW-U06")}
     onEdit={draft=>editFoundationWave2(view==="foundation-writing-u04"?"FW-U04":view==="foundation-writing-u05"?"FW-U05":"FW-U06",draft)}
     onSave={()=>saveFoundationWave2(view==="foundation-writing-u04"?"FW-U04":view==="foundation-writing-u05"?"FW-U05":"FW-U06")}
     onExit={()=>void navigate("writing-course")} showVi={!!state.vietnameseSupport}/>)}

 {(["foundation-writing-u07","foundation-writing-u08","foundation-writing-u09"] as View[]).includes(view)&&
  (state.foundationWritingV1&&state.foundationWritingV1.schemaVersion!==1?
   <section className="panel" role="alert"><h2>Unknown Foundation Writing schema</h2>
    <p>Your earlier learning records have been preserved.</p></section>:
   <FoundationWritingWave3
    unitId={view==="foundation-writing-u07"?"FW-U07":view==="foundation-writing-u08"?"FW-U08":"FW-U09"}
    work={wave3Work(state.foundationWritingV1,view==="foundation-writing-u07"?"FW-U07":view==="foundation-writing-u08"?"FW-U08":"FW-U09")}
    onEdit={draft=>editFoundationWave3(view==="foundation-writing-u07"?"FW-U07":view==="foundation-writing-u08"?"FW-U08":"FW-U09",draft)}
    onSave={()=>saveFoundationWave3(view==="foundation-writing-u07"?"FW-U07":view==="foundation-writing-u08"?"FW-U08":"FW-U09")}
    onExit={()=>void navigate("writing-course")} showVi={!!state.vietnameseSupport}/>)}

 {(["foundation-writing-u10","foundation-writing-u11","foundation-writing-u12"] as View[]).includes(view)&&
  (state.foundationWritingV1&&state.foundationWritingV1.schemaVersion!==1?
   <section className="panel" role="alert"><h2>Unknown Foundation Writing data version</h2>
    <p>Your saved learning history is preserved. This Unit cannot be edited.</p></section>:
   <FoundationWritingWave4
    unitId={view==="foundation-writing-u10"?"FW-U10":view==="foundation-writing-u11"?"FW-U11":"FW-U12"}
    approvedBundle={wave4ReviewedContent as unknown as Wave4Lesson[]}
    work={wave4Work((state.foundationWritingV1??emptyFoundationWritingV1()) as unknown as Wave4Scope,
      view==="foundation-writing-u10"?"FW-U10":view==="foundation-writing-u11"?"FW-U11":"FW-U12")}
    originalDraftV1={state.foundationWritingV1?.units['FW-U09']?.firstDraftV1?.text}
    onEdit={draft=>editFoundationWave4(view==="foundation-writing-u10"?"FW-U10":view==="foundation-writing-u11"?"FW-U11":"FW-U12",draft)}
    onSave={()=>saveFoundationWave4(view==="foundation-writing-u10"?"FW-U10":view==="foundation-writing-u11"?"FW-U11":"FW-U12")}
    onExit={()=>void navigate("writing-course")} showVi={!!state.vietnameseSupport}
    reviewer={foundationAIReady?async payload=>{
     // Only called by the learner's explicit click for an exact persisted artifact.
     const tutor=browserTutorService();
     if(!tutor.available)throw Error('Optional AI Tutor unavailable');
     const response=await tutor.coach('foundation-writing',payload.task,{
      unitId:payload.unitId,fixtureId:payload.fixtureId,text:payload.text
     },{responseLanguage:state.vietnameseSupport?'vi':'en'});
     if(response?.provider!=='firebase-ai-logic')throw Error('Unverified AI Tutor response');
     return response.structuredResult;
    }:undefined}/> )}

 {view==="reference"&&<ReferenceLibrary key={referenceLookup} initialSearch={referenceLookup} navigationMemory={referenceMemory}
  catalog={foundationCatalog} onCatalog={setFoundationCatalog} saveStatus={studyNotice} showVi={!!state.vietnameseSupport} onNotebook={()=>void navigate("study-notebook")}
  onSaveForReview={saveReferenceForReview} onOpenPronunciation={id=>void openCatalogLesson(id,"pronunciation")}
  onOpenLesson={(id,skill)=>void openReferenceLesson(id,skill)}/>}
 {view==="study-notebook"&&<StudyNotebook showVi={!!state.vietnameseSupport} onOpenReference={term=>{
  setReferenceLookup(term);void navigate("reference");
 }}/>}

 {view==="diagnostic"&&<DiagnosticAssessment value={state.diagnosticV2} archive={state.diagnosticArchive??[]} onChange={diagnosticV2=>update({diagnosticV2,...(state.diagnosticV2&&state.diagnosticV2.startedAt!==diagnosticV2.startedAt?{diagnosticArchive:[...(state.diagnosticArchive??[]),state.diagnosticV2]}:{})})} onFinish={finishDiagnostic} showVi={!!state.vietnameseSupport}/>}
 {view==="profile"&&<LearnerProfile profile={state.profile??initialProfile} model={state.learnerModel} onChange={updateProfile} showVi={!!state.vietnameseSupport}/>}
 {view==="courses"&&<MyCourses data={courseData} error={courseError} busy={courseBusy} onSelect={id=>void selectCourse(id)} onContinue={()=>void (async()=>{if(await selectCourse(WRITING_COURSE_ID))await navigate('writing-course')})()} onRecommendations={()=>void navigate("plan")}/>}
  {view==="writing-course"&&<FoundationWritingCourse work={state.foundationWritingV1} onUnit={id=>void navigate(id==="FW-U01"?"foundation-writing":("foundation-writing-u"+id.slice(-2)) as View)} onBack={()=>void navigate("courses")}/>}
 {view==="writing-overview"&&<CourseOverview onGo={(r,u)=>void pilotGo(r,u)} showVi={!!state.vietnameseSupport}/>}
 {view==="writing-foundations"&&<Foundations unit={foundationUnit} onUnit={setFoundationUnit} onGo={(r,u)=>void pilotGo(r,u)} onWeek={w=>void blockGo(w,"learn")} onLater={w=>void laterGo(w,"learn")}/>}
 {view==="writing-learn"&&<WeekLearn onGo={(r,u)=>void pilotGo(r,u)} showVi={!!state.vietnameseSupport}/>}
 {view==="writing-guided"&&<GuidedPractice pilot={pilot} onCheck={(id,a)=>void checkPilot(id,a)} onGo={(r,u)=>void pilotGo(r,u)} busy={busy} error={pilotError}/>}
 {view==="writing-week"&&<WritingWeekPage key={`${blockWeek}:${blockScreen}`} week={blockWeek} screen={blockScreen} work={weekWork(state.writingCourseV2B,blockWeek)} busy={busy||navigating} error={blockError} showVi={!!state.vietnameseSupport} actions={{go:s=>void blockGo(blockWeek,s),back:()=>void navigate('writing-course'),foundation:id=>void pilotGo('foundations',id),edit:(key,value)=>changeBlock(editWeek(weekWork(latestState.current.writingCourseV2B,blockWeek),key,value)),confirm:checked=>changeBlock({...weekWork(latestState.current.writingCourseV2B,blockWeek),confirmedOwnWork:checked,reviewDone:false}),check:(id,answer)=>void checkBlock(id,answer),submit:()=>void submitBlock(),reflect:(key,value)=>{const work=weekWork(latestState.current.writingCourseV2B,blockWeek);changeBlock({...work,reviewDone:false,reflections:{...work.reflections,[key]:value}})},review:()=>void finishBlock(),retrySave:()=>{void confirmWeekNavigation(()=>latestState.current,()=>dirty.current,saveNow).then(saved=>{if(saved)setBlockError('')})}}}/>}
 {view==="writing-later-week"&&<LaterWeekPage key={`${laterWeek}:${laterScreen}`} week={laterWeek} screen={laterScreen} work={laterWork(state.writingCourseV2C,laterWeek)} sources={laterWeek===9||laterWeek===10?learnerSources(state.writingCourseV2C,laterWeek):[]} busy={busy||navigating} error={laterError} showVi={!!state.vietnameseSupport} actions={{go:s=>void laterGo(laterWeek,s),back:()=>void navigate('writing-course'),foundation:id=>void pilotGo('foundations',id),edit:(key,value)=>changeLater(editLater(laterWork(latestState.current.writingCourseV2C,laterWeek),key,value)),confirm:v=>changeLater({...laterWork(latestState.current.writingCourseV2C,laterWeek),confirmed:v,reviewDone:false}),copy:chooseLaterSource,check:(id,answer)=>void checkLater(id,answer),submit:()=>void submitLaterWork(),reflect:(key,value)=>{const work=laterWork(latestState.current.writingCourseV2C,laterWeek);changeLater({...work,reviewDone:false,reflections:{...work.reflections,[key]:value}})},review:()=>void finishLater(),retrySave:()=>{void confirmWeekNavigation(()=>latestState.current,()=>dirty.current,saveNow).then(saved=>{if(saved)setLaterError('')})}}}/>}
 {view==="writing-review"&&<WeekReview key={pilot.submission?.signature??"unsubmitted"} pilot={pilot} work={state} onReflection={reflect} onDone={()=>void finishReview()} onGo={(r,u)=>void pilotGo(r,u)}/>}
 {view==="plan"&&<LearningPlan choice={state.learningChoice??"ai"} onChoice={learningChoice=>update({learningChoice})} onNavigate={v=>navigate(v as View)} onOpenLesson={(id,module)=>void openCatalogLesson(id,module)} plan={state.learningPlan} courses={courseData} foundationCatalog={foundationCatalog} foundationLoading={planFoundationLoading} foundationError={planFoundationError} model={state.learnerModel} onDiagnostic={()=>navigate("diagnostic")} onWriting={()=>navigate("writing")}/>}
 {view==="skillmap"&&<><SkillMap model={state.learnerModel} onWriting={()=>navigate("writing")}/><section className="panel"><h2>Writing task understanding · objective practice</h2><p>{guidedProgress(pilot.guided).correct}/{guidedProgress(pilot.guided).total} guided answers correct · writing.task_understanding. Guided language-preparation practice.</p></section>{LATER_WEEKS.filter(w=>w.week!==12).map(w=>{const p=laterGuidedProgress(w.week,laterWork(state.writingCourseV2C,w.week).guided);return <section className="panel" key={w.week}><h2>Week {w.week} · objective practice</h2><p>{p.correct}/{p.total} answers correct · {w.tag}. Free-form writing is saved for review.</p></section>})}{WRITING_WEEKS.map(w=>{const p=weekGuidedProgress(w.week,weekWork(state.writingCourseV2B,w.week).guided);return <section className="panel" key={w.week}><h2>Week {w.week} · objective practice</h2><p>{p.correct}/{p.total} answers correct · {w.tag}. Free-form writing is saved for review.</p></section>})}</>}
 {view==="errorbank"&&<ErrorBank evidence={state.evidence??[]} demoHistory={state.history}/>}

 {view==="specialization"&&<><div className="eyebrow">EXAM REFERENCE</div><div className="page-heading"><div><h1>IELTS / TOEFL Reference</h1><p>Study exam strategies, formats and examples in the Reference Library.</p></div></div><section className="panel"><h2>Reference guides are available</h2><p>Full exam-preparation courses are planned separately. Use the existing IELTS and TOEFL iBT topic guides to explore the exams.</p><button className="primary-button" onClick={()=>{referenceMemory.current=null;setReferenceLookup("");void navigate("reference")}}>Open Reference Library</button></section></>}
 {view==="curriculum"&&<><button className="text-button" onClick={()=>void navigate("writing-course")}>← English Writing Coach · 12 Weeks</button><h1>12-week course outline</h1><WeekCards progress={`${percent}% Main Practice steps saved`} onGo={(r,u)=>void pilotGo(r,u)} onWeek={(w)=>void blockGo(w,"learn")} block={state.writingCourseV2B} laterBlock={state.writingCourseV2C} onLater={w=>void laterGo(w,"learn")} showVi={!!state.vietnameseSupport}/></>}
 {view==="lesson"&&<><button className="text-button" onClick={()=>void navigate("writing-course")}>← English Writing Coach · 12 Weeks</button><div className="eyebrow">WEEK {String(state.week+1).padStart(2,"0")} · {weeks[state.week].focus.toUpperCase()}</div><div className="page-heading"><div><h1>{weeks[state.week].title}</h1><p>Main Practice · your own planning, writing and revision.</p><div className="learning-choices"><button onClick={()=>void pilotGo("learn")}>Week 1 · Learn</button><button onClick={()=>void pilotGo("guided")}>Guided Practice</button><button onClick={()=>void pilotGo("review")}>Final Review</button></div>{state.vietnameseSupport&&<p className="vi-help">{weeks[state.week].vi}</p>}</div>{state.week!==0&&<button className="secondary-button" onClick={()=>update({week:0,stage:0})}>Return to full practice</button>}</div>{state.week!==0?<section className="panel future-lesson"><span className="eyebrow">WEEK {state.week+1} · MINI LESSONS</span><h2>Learn in small steps</h2>{weeks[state.week].lessons.map((l,i)=><div className="future-row" key={l}><span>{i+1}</span><div><strong>{l}</strong><p>{i===0?`Focus on ${weeks[state.week].focus.toLowerCase()}. Start by writing one clear sentence.`:i===1?"Check whether the next sentence supports your first idea.":"Try the task independently, then use your checklist to revise."}</p></div></div>)}<div className="notice">Week 1 has a complete practice flow. Weeks 2–12 show a course outline.</div></section>:<><div className="stage-nav" aria-label="Writing steps">{stages.map((s,i)=><button key={s} className={state.stage===i?'on':state.completed.includes(i)?'done':''} onClick={()=>update({stage:i})}><span>{state.completed.includes(i)?<CheckCircle2 size={16}/>:i+1}</span>{s}</button>)}</div><div className="lesson-grid"><div className="lesson-main">{state.stage===0&&<><LessonIntro showVi={!!state.vietnameseSupport}/><div className="panel form-panel"><StepTitle number="01" title="Question analysis" subtitle="Read carefully. Your first job is to understand what the question asks."/><blockquote>{task}</blockquote><p>Use short phrases or full sentences. Must Include lists the required reasons and example; Boundary names the school-garden context.</p><button className="text-button" onClick={()=>void pilotGo("foundations","task")}>Understand the Task</button><QuestionAnalysisFields values={state.analysis} onChange={(key,value)=>patch("analysis",key,value)}/><StepActions busy={busy} onSubmit={()=>submit(0)} label={state.feedbacks[0]?"Check again":"Check my work"}/>{state.feedbacks[0]&&<StepByStepHelper items={analysisHelper(state.analysis)}/>}
{state.feedbacks[0]&&<CheckedStepFeedback entry={state.feedbacks[0]} nextLabel="Continue to Brainstorm" onContinue={()=>update({stage:1})}/>}</div></>}{state.stage===1&&<div className="panel form-panel"><StepTitle number="02" title="Brainstorm your ideas" subtitle="Think of your own ideas before asking for a hint."/><blockquote>{task}</blockquote><FieldGroup group="brainstorm" labels={brainLabels} values={state.brainstorm} onChange={patch}/><button className="hint-button" onClick={()=>setHint(!hint)}><Lightbulb size={16}/>{hint?"Hide hint":"I'm stuck — show one hint"}</button>{hint&&<p className="hint-box">Think about what students might learn by taking care of plants. Write another reason or a classroom example yourself.</p>}<StepActions busy={busy} onSubmit={()=>submit(1)} label={state.feedbacks[1]?"Check again":"Check my work"}/>{state.feedbacks[1]&&<CheckedStepFeedback entry={state.feedbacks[1]} nextLabel="Continue to Outline" onContinue={()=>update({stage:2})}/>}</div>}{state.stage===2&&<div className="panel form-panel"><StepTitle number="03" title="Make an outline" subtitle="Put your opinion, reason and example in a clear order."/><div className="outline-tip">Opinion → Reason → Detail → Example → Ending</div><FieldGroup group="outline" labels={outlineLabels} values={state.outline} onChange={patch}/><StepActions busy={busy} onSubmit={()=>submit(2)} label={state.feedbacks[2]?"Check again":"Check my work"}/>{state.feedbacks[2]&&<CheckedStepFeedback entry={state.feedbacks[2]} nextLabel="Continue to Writing" onContinue={()=>update({stage:3})}/>}</div>}{state.stage===3&&<div className="panel form-panel"><StepTitle number="04" title="Writing workspace" subtitle="Write your own paragraph. Your draft saves automatically."/><blockquote>{task}</blockquote><label className="field-label" htmlFor="writing">Your writing</label><textarea id="writing" className="writing-area" value={state.writing} onChange={e=>update({writing:e.target.value})} placeholder="I agree that schools should have a small garden because..."/><div className="editor-foot"><span>{countWords(state.writing)} words</span><span>Try 50–90 words · no strict limit</span></div><StepActions busy={busy} onSubmit={()=>submit(3)} label="Submit writing"/></div>}{state.stage===4&&<div className="panel form-panel"><StepTitle number="05" title="Feedback & self-revision" subtitle="Read the advice, then improve your own words."/>{state.feedbacks[3]?.submissionId?<p>Your saved feedback and current review status appear below.</p>:state.feedbacks[3]?<FeedbackPanel entry={state.feedbacks[3]}/>:<div className="notice">Write and submit your draft in step 4 to receive feedback.</div>}{browserMode?<section className="panel progress-bottom"><h2>Saved on this device</h2><p>Your original draft is stored locally. Automatic AI Writing history is not connected in GitHub-only mode yet, so language quality remains unassessed until AI or adult review is available.</p><label className="field">Your revision<textarea rows={5} value={state.revision} onChange={e=>update({revision:e.target.value})} placeholder="Improve one sentence or revise your paragraph in your own words..."/></label><button className="primary-button" disabled={busy||!state.revision.trim()} onClick={()=>void saveSmallActivity("revision")}>{busy?"Saving…":"Save revision"}</button></section>:<SavedWriting activeWork revision={state.revision} onRevision={revision=>update({revision})} onResult={receiveWriting} refreshKey={state.feedbacks[3]?.submissionId??"legacy"}/>} </div>}</div><aside className="lesson-aside"><div className="panel compact"><span className="eyebrow">YOUR CHECKLIST</span><h3>Before you move on</h3><ul><li>Did I answer the exact question?</li><li>Is my main idea clear?</li><li>Did I explain it with a real example?</li><li>Can I fix one sentence myself?</li></ul></div>{state.stage<4&&state.feedbacks[state.stage-1]&&<div className="panel compact"><span className="eyebrow">LAST STEP FEEDBACK</span><FeedbackPanel entry={state.feedbacks[state.stage-1]}/></div>}<div className="panel compact mini"><span className="eyebrow">MINI PRACTICE</span><h3>Choose the relevant idea</h3><p>Which idea answers the garden question?</p><label><input type="radio" name="mini" value="a" checked={state.miniAnswer==="a"} onChange={()=>update({miniAnswer:"a"})}/> My favorite food is pizza.</label><label><input type="radio" name="mini" value="b" checked={state.miniAnswer==="b"} onChange={()=>update({miniAnswer:"b"})}/> Students can learn how plants grow.</label><button disabled={busy} onClick={()=>void saveSmallActivity("mini")}>Check answer</button>{state.miniDone&&<div className={'mini-result '+(state.miniAnswer==="b"?'good':'')}>{state.miniAnswer==="b"?"Correct! This idea is about the school garden.":"Try again. Look for an idea about learning in the garden."}</div>}</div></aside></div><div className="bottom-nav"><button onClick={()=>update({stage:Math.max(0,state.stage-1)})} disabled={state.stage===0}><ArrowLeft size={16}/> Previous</button><button onClick={()=>update({stage:Math.min(4,state.stage+1)})} disabled={state.stage===4}>Next step <ArrowRight size={16}/></button></div></>}</>}
 {view==="progress"&&<><div className="page-heading"><div><h1>Progress</h1><p>Saved practice and assessment results</p></div></div><PracticeSummary data={practiceData} error={practiceError} onRefresh={()=>void refreshPractice()} onSkill={skill=>void navigate(skill.toLowerCase() as View)} lessonTitle={(id,skill)=>foundationCatalog?.lessons.find(l=>l.id===id&&l.module===skill.toLowerCase())?.title} canReview={row=>!!foundationCatalog?.imported&&foundationCatalog.lessons.some(l=>l.id===row.lessonId&&l.module===row.skill.toLowerCase())&&foundationCatalog.attempts.some(a=>a.id===row.attemptId&&a.lessonId===row.lessonId&&a.version===row.version&&a.status!=='started')} onLesson={(id,skill,attemptId)=>void openCatalogLesson(id,skill.toLowerCase(),attemptId)}/><div className="two-col"><section className="panel"><h2>Diagnostic and provisional estimates</h2>{state.learnerModel?(Object.entries(state.learnerModel.estimates) as [string,{level:string;percent:number;evidenceCount:number}][]).map(([skill,e])=><div className="skill-row" key={skill}><div><strong>{skill} · {e.level}</strong><span>{e.level==="Not assessed"?"Language review needed":`${e.evidenceCount} evidence item(s)`}</span></div><b>{e.level==="Not assessed"?"—":`${e.percent}% assessment index`}</b><Progress value={e.percent} className="h-2"/></div>):<p>Complete the Diagnostic Assessment to begin tracking measured progress.</p>}</section><section className="panel"><h2>Writing activity</h2><p>{(state.evidence??[]).filter(e=>e.source==="writing").length} submitted evidence item(s).</p>{(state.evidence??[]).filter(e=>e.source==="writing").slice(-5).reverse().map(e=><div className="skill-row" key={e.id}><div><strong>{e.tag}</strong><span>{new Date(e.at).toLocaleDateString("en-GB")} · {e.reviewSource==="assisted-ai"?"adult-approved assisted review":e.mode==="rubric"?"rule-based rubric":"AI feedback"}</span></div><b>{e.provisional?"Review pending":`${e.score}/${e.max}`}</b><Progress value={e.score/e.max*100} className="h-2"/></div>)}</section></div><section className="panel progress-bottom"><h2>Original demo tracking</h2><p className="muted">Preserved for testing. These numbers do not affect your profile or learning plan.</p>{state.history.map((x,i)=><div className="skill-row" key={i}><div><strong>{x.tag}</strong><span>{x.correct}/{x.total} correct</span></div><b>{Math.round(x.correct/x.total*100)}%</b><Progress value={x.correct/x.total*100} className="h-2"/></div>)}</section></>}
 {view==="parent"&&<><div className="eyebrow">PARENT VIEW</div><div className="page-heading"><div><h1>Learning overview</h1><p>A short view of the learner's real work.</p></div></div><div className="parent-grid"><div className="panel"><span className="eyebrow">THIS WEEK · WRITING</span><h2>{weeks[state.week].title}</h2>{state.vietnameseSupport&&<p className="vi-help">{weeks[state.week].vi}</p>}<p>Question analysis, ideas, outline, writing, and revision.</p><div className="parent-stat"><strong>{lessonDone}/4</strong><span>Writing steps submitted</span></div></div><div className="panel"><span className="eyebrow">STRENGTHS</span><h2>{state.learnerModel?.strengths.join(", ")||"Not measured yet"}</h2><p>{state.diagnosticV2?.result?"From assessment evidence and completed Writing work.":"Complete the diagnostic before interpreting strengths."}</p></div><div className="panel"><span className="eyebrow">NEXT FOCUS</span><h2>{state.learningPlan?.items[0]?.skill||"Start with a baseline"}</h2><p>{state.learningPlan?.items[0]?.reason||"The diagnostic will show which skill needs the first short practice."}</p></div></div><div className="notice parent-note">CEFR estimates are provisional. Optional Listening gives limited comprehension evidence; Speaking is not yet assessed. Original demo tracking is excluded from the learner profile. Review automated Writing advice together.</div><LocalBackupPanel/>{isAdmin&&<ContentImporter onImported={()=>setFoundationCatalog(null)}/>}{isAdmin&&<FoundationReviews onApproved={()=>{void fetch("/api/state").then(r=>r.json()).then((v:any)=>{if(v.state)setState(s=>({...s,evidence:v.state.evidence,learnerModel:v.state.learnerModel,learningPlan:v.state.learningPlan}))})}}/>}{isAdmin&&<AssistedReviewPanel onApproved={async()=>{const r=await fetch("/api/state");if(r.ok){const value=await r.json() as {state:State};setState(s=>({...s,evidence:value.state.evidence,learnerModel:value.state.learnerModel,learningPlan:value.state.learningPlan}))}}}/>}{isAdmin&&<details className="panel progress-bottom"><summary>Administrator / developer tools</summary><p>Inspect how answers contribute to the model and why estimates changed.</p><button className="secondary-button" onClick={()=>navigate("debug")}>Open Assessment Inspector</button><p><a className="text-button" href="/api/admin/export">Export learner data (JSON)</a></p><p><a className="text-button" href="/api/admin/content-export">Export learning content (JSON)</a></p></details>}</>}
 {(["writing-overview","writing-foundations","writing-learn","curriculum"] as View[]).includes(view)&&<EnglishLessonTutor lesson={view==="writing-learn"?"Writing lesson":view==="writing-foundations"?"Writing Foundations":view==="curriculum"?"Writing Course Curriculum":"English Writing Coach"} focus="Explain English writing concepts, examples, planning, organizing ideas and revision. Do not answer any diagnostic or assessment question."/>}
 {view==="writing-week"&&blockScreen==="learn"&&<EnglishLessonTutor key={'week-'+blockWeek} lesson={'Writing Week '+blockWeek+' · Learn'} focus="Explain the lesson's Writing skill with clear examples, without supplying an answer to an assessment."/>}
 {view==="writing-later-week"&&laterScreen==="learn"&&<EnglishLessonTutor key={'week-'+laterWeek} lesson={'Writing Week '+laterWeek+' · Learn'} focus="Explain the lesson's Writing skill with clear examples, without supplying an answer to an assessment."/>}
 <footer className="g-learning-credit" aria-label="Project identity"><img src={publicPath('/branding/g-learning-mark.svg')} alt="" width={32} height={29}/><span>by <strong>G Learning</strong><span aria-hidden="true"> · </span>Learn · Grow · Go</span></footer>
 </main></div></div>
}
function LessonIntro({showVi}:{showVi:boolean}){return <div className="panel lesson-intro"><h2>Understand the task before writing</h2><p>Identify Topic, Task / Action, Must Include and Boundary / Stay on Target.</p>{showVi&&<p className="vi-help">Tách chủ đề, yêu cầu, phần bắt buộc và bối cảnh cần bám sát.</p>}</div>}
function StepTitle({number,title,subtitle}:{number:string;title:string;subtitle:string}){return <div className="step-title"><span>{number}</span><div><h2>{title}</h2><p>{subtitle}</p></div></div>}
function FieldGroup({group,labels,values,onChange}:{group:"brainstorm"|"outline";labels:readonly string[];values:Record<string,string>;onChange:(group:"brainstorm"|"outline",key:string,value:string)=>void}){return <div className="fields">{fieldNames[group].map((key,i)=><label key={key} className="field"><span>{labels[i]}</span><textarea rows={group==="brainstorm"&&i===0?3:2} value={values[key]} onChange={e=>onChange(group,key,e.target.value)} placeholder="Write your own idea..."/></label>)}</div>}
function StepActions({busy,onSubmit,label="Check my work"}:{busy:boolean;onSubmit:()=>void;label?:string}){return <div className="step-actions"><span>Try it yourself before checking.</span><button className="primary-button" disabled={busy} onClick={onSubmit}>{busy?"Checking...":label}<ArrowRight size={17}/></button></div>}
function CheckedStepFeedback({entry,nextLabel,onContinue}:{entry:Entry;nextLabel:string;onContinue:()=>void}){return <section className="panel progress-bottom" aria-live="polite"><div className="eyebrow">CHECKED · REVIEW BEFORE CONTINUING</div><FeedbackPanel entry={entry}/><div className="learning-choices"><button className="primary-button" onClick={onContinue}>{nextLabel}<ArrowRight size={16}/></button></div></section>}
function FeedbackPanel({entry}:{entry:Entry}){
 if(entry.evaluationStatus==="validated"&&entry.rating)return <TeachingFeedback activeWork rating={entry.rating as TeachingRating}/>;
 const verified=entry.mode==="ai"&&entry.evaluation?.provider==="firebase-ai-logic"&&!!entry.evaluation.model;
 // Older saved records may say mode=ai without provenance. Never label those as a
 // verified Gemini response. Do not overwrite valid feedback with canned copy.
 const f:Feedback=verified?{...entry.feedback,scores:null,corrections:[]}:
  entry.mode==="guided"?entry.feedback:{
    summary:"An older feedback record does not contain verified AI provenance.",
    strengths:[],improvements:["Review your work against the prompt and try checking this step again."],
    exercise:"Choose one idea that supports your answer and explain why.",scores:null,corrections:[],tags:[],
  };
 return <div className="feedback">
  <div className="feedback-mode">{verified?`Gemini AI guidance · ${entry.evaluation?.model}`:"Guided Check (Basic Structure)"}</div>
  {verified?
    <p className="mode-note">AI reviewed this planning step. Use the suggestions to revise your work.</p>:
    <p className="mode-note">Basic checks are available. Writing feedback requires a trusted review.</p>}
  <p>{f.summary}</p>
  {f.strengths?.length>0&&<div className="feedback-block"><strong>What worked well</strong><ul>{f.strengths.slice(0,3).map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
  {f.improvements?.length>0&&<div className="feedback-block"><strong>What to improve</strong><ul>{f.improvements.slice(0,3).map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
  <div className="exercise"><strong>Next practice</strong><p>{f.exercise}</p></div>
  {!verified&&entry.aiFailureReason&&<small role="status" className="mode-note">AI connection status: {entry.aiFailureReason}</small>}
 </div>;
}
