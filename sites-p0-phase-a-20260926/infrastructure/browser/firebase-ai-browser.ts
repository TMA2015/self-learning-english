import {createPilotProvider,type PilotRequest,type PilotReply} from '../../domain/speaking-conversation-pilot';
import {getApps,initializeApp} from 'firebase/app';
import {FirebaseRequestLifecycle} from '../ai/firebase-request-lifecycle';
import {detectTutorQuestionLanguage} from '../../domain/tutor-question-language';
import {normalizeLessonCEFR,lessonTutorSystemInstruction,lessonTutorOutputTokenLimit,type TutorResponseDetail} from '../../domain/lesson-tutor-guidance';
import {SafeProviderError,type ProviderDiagnostic} from '../../ai/provider-diagnostics';
import {getToken,initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check';
import {getAI,getGenerativeModel,GoogleAIBackend,Schema} from 'firebase/ai';
import {createTutorService} from '../../ai/service';
import {normalizeAdaptivePlanInput,buildAdaptivePlanPrompt,serializeAdaptivePlanResponse,type AdaptivePlanResult} from '../../domain/writing-studio-adaptive';
import {CEFR_WRITING_CRITERIA} from '../../domain/writing-studio-reference';
import {reviewWeek2SavedPlan,type Week2AIAdvice} from '../../application/writing-week2-ai-feedback';
import type {AITutor} from '../../ai/contracts';
import {
  FirebaseAILogicProvider,
  type FirebaseAILogicGenerateInput,
  type FirebaseAILogicTransport,
} from '../ai/firebase-ai-logic-provider';
import {
  firebaseAppCheckDebugEnabled,
  readFirebasePublicAIConfig,
  type FirebasePublicAIConfig,
} from './firebase-public-config';

const APP_NAME='self-learning-english-ai';
let lastAIFailure:ProviderDiagnostic['classification']|null=null;
function safeDiagnostic(event:ProviderDiagnostic){
  // Never retain the student's answer, provider exception, or any token.
  if(event.phase==='fallback')lastAIFailure=event.classification;
  console.info('[English AI]',event);
}
export function resetAIFailure(){lastAIFailure=null}
export function readAIFailure(){return lastAIFailure}

let aiInstance:ReturnType<typeof getAI>|null=null;
let appCheckReady=false;
let appCheckInstance:ReturnType<typeof initializeAppCheck>|null=null;
let cachedTutor:AITutor|null=null;
const lessonLifecycle=new FirebaseRequestLifecycle();
function writingStudioOutputSchema(){return Schema.object({properties:{
 summary:Schema.string(),
 strengths:Schema.array({items:Schema.string()}),
 improvements:Schema.array({items:Schema.string()}),
 exercise:Schema.string(),
 tags:Schema.array({items:Schema.string()}),
 corrections:Schema.array({items:Schema.object({properties:{
   original:Schema.string(),why:Schema.string(),hint:Schema.string(),
 }})}),
 criteria:Schema.array({items:Schema.object({properties:{
   criterion:Schema.enumString({enum:CEFR_WRITING_CRITERIA.map(x=>x.id)}),
   score:Schema.number(),observation:Schema.string(),
   evidence:Schema.string(),nextStep:Schema.string(),
 }})}),
}});}


function localDebugAllowed(){
  if(typeof location==='undefined')return false;
  return ['localhost','127.0.0.1','::1'].includes(location.hostname);
}

function ensureAI(config:FirebasePublicAIConfig){
  if(typeof window==='undefined')throw new Error('Firebase AI Logic is browser-only.');
  const app=getApps().find(candidate=>candidate.name===APP_NAME)??initializeApp({
    apiKey:config.apiKey,
    authDomain:config.authDomain,
    projectId:config.projectId,
    appId:config.appId,
  },APP_NAME);

  if(!appCheckReady){
    if(firebaseAppCheckDebugEnabled()&&localDebugAllowed()){
      (globalThis as typeof globalThis&{FIREBASE_APPCHECK_DEBUG_TOKEN?:boolean|string}).FIREBASE_APPCHECK_DEBUG_TOKEN=true;
    }
    appCheckInstance=initializeAppCheck(app,{
      provider:new ReCaptchaEnterpriseProvider(config.appCheckSiteKey),
      isTokenAutoRefreshEnabled:true,
    });
    appCheckReady=true;
  }

  aiInstance??=getAI(app,{backend:new GoogleAIBackend()});
  return aiInstance;
}

class FirebaseBrowserAILogicTransport implements FirebaseAILogicTransport{
  readonly available=true;
  // Keep the SDK request locked until it settles; CEFR scoring may need more than the former 60s UI deadline.
  private readonly lifecycle=new FirebaseRequestLifecycle(safeDiagnostic,undefined,90_000);
  private selectedModel:string;
  get model(){return this.selectedModel}

  constructor(private readonly config:FirebasePublicAIConfig){
    this.selectedModel=config.geminiModel;
  }

  async generateJSON(input:FirebaseAILogicGenerateInput):Promise<unknown>{
    return this.lifecycle.run(async()=>{
      const ai=ensureAI(this.config);
      // Math has a verified real-world pattern: obtain Firebase App Check
      // attestation BEFORE asking Gemini. An initialized SDK is not proof
      // that the English Web App is registered/allowed by reCAPTCHA.
      if(!appCheckInstance)throw new SafeProviderError('app-check-permission');
      try{
        const verified=await getToken(appCheckInstance);
        if(!verified.token)throw new Error('app-check-empty');
      }catch{
        throw new SafeProviderError('app-check-permission');
      }
      this.selectedModel=this.config.geminiModel;
      const model=getGenerativeModel(ai,{
        model:this.model,
        systemInstruction:input.systemInstruction,
        generationConfig:{
          responseMimeType:input.responseMimeType,
          // Structured Writing ratings need more than 1,200 tokens when
          // including six rubric criteria and concise correction hints.
          maxOutputTokens:input.writingStudioAdaptive?8192:input.writingFormative?4096:input.writingStudioStructured?3200:2400,
           ...(input.writingFormative?{temperature:input.temperature}:{}),
          ...(input.writingStudioStructured?{responseSchema:writingStudioOutputSchema()}:{}) ,
        },
      });
      const generated=await model.generateContent(JSON.stringify(input.userPayload));
      try{return JSON.parse(generated.response.text())}catch{throw new SafeProviderError('invalid-response')}
    });
  }
}

// Adaptive planning and the existing writing tutor share one transport lock.
let studioTransport:FirebaseBrowserAILogicTransport|null=null;
function sharedStudioTransport(config:FirebasePublicAIConfig){
 return studioTransport??=new FirebaseBrowserAILogicTransport(config);
}

/** Optional fictional roleplay; no grades or saved learner record. Uses the same
 * configured model, App Check and shared lifecycle as the existing tutor. */
export async function requestSpeakingConversation(request:PilotRequest):Promise<PilotReply|null>{
 const config=readFirebasePublicAIConfig();
 if(!config||typeof window==='undefined')return null;
 return createPilotProvider(sharedStudioTransport(config))(request);
}

/** Called only on an explicit Studio planning request. No saved notes or drafts. */
export async function generateWritingStudioAdaptivePlan(value:unknown):Promise<AdaptivePlanResult>{
 const input=normalizeAdaptivePlanInput(value);
 if(!input)return {status:'unavailable',reason:'Check the writing task and settings. Direct AI planning supports tasks up to 8,000 characters.'};
 const config=readFirebasePublicAIConfig();
 if(!config||typeof window==='undefined')return {status:'unavailable',reason:'Gemini is not configured for this browser.'};
 const systemInstruction=buildAdaptivePlanPrompt(input);
 if(systemInstruction.length>16000)return {status:'unavailable',reason:'The task is too long for direct planning. Use a standard or custom plan.'};
 try{
  const output=await sharedStudioTransport(config).generateJSON({systemInstruction,userPayload:{schema:'SLE_ADAPTIVE_PLAN_1'},temperature:0.2,responseMimeType:'application/json',writingStudioAdaptive:true});
  const raw=serializeAdaptivePlanResponse(output,input);
  return raw?{status:'received',raw}:{status:'unavailable',reason:'Gemini returned an incomplete or mismatched plan. Your project is unchanged.'};
 }catch(error){
  const kind=error instanceof SafeProviderError?error.classification:'unavailable';
  return {status:'unavailable',reason:kind==='request-pending'||kind==='cooldown'?'Another AI request is still pending or has just finished. Try again later.':kind==='client-timeout'?'Gemini did not respond within 90 seconds. The request may still be finishing.':kind==='app-check-permission'?'Firebase App Check could not authorize this AI request.':'Gemini did not return a usable plan. Your project is unchanged.'};
 }
}

/** Same configured transport and request lifecycle as the existing Writing Studio. */
export function browserFormativeWritingProvider(){
 // Configuration alone is not evidence of eligible traffic, privacy or actual
 // rubric calibration. Keep this new task-bound route closed until the approved
 // provider policy and real synthetic evaluation are verified.
 return new FirebaseAILogicProvider({available:false,model:'curriculum-review-pending-provider-validation',async generateJSON(){return null}});
}

export function browserTutorConfigured(){
  return readFirebasePublicAIConfig()!==null;
}

export function browserTutorService():AITutor{
  if(cachedTutor)return cachedTutor;
  const config=readFirebasePublicAIConfig();
  if(!config){
    cachedTutor=createTutorService(new FirebaseAILogicProvider({
      available:false,
      model:'unconfigured',
      async generateJSON(){return null},
    }));
    return cachedTutor;
  }
  cachedTutor=createTutorService(
    new FirebaseAILogicProvider(sharedStudioTransport(config),safeDiagnostic),
  );
  return cachedTutor;
}


/** Week 2 saved-plan coaching through the existing Firebase AI Logic SDK.
 * Reuses App Check, Gemini model and the academically approved Option A prompt.
 * No remote persistence, score write or automatic provider request.
 */
export async function reviewWeek2PlanWithGemini(input:unknown):Promise<Week2AIAdvice|null>{
 const config=readFirebasePublicAIConfig();
 if(!config||typeof window==='undefined')return null;
 const provider=new FirebaseAILogicProvider(new FirebaseBrowserAILogicTransport(config),safeDiagnostic);
 return reviewWeek2SavedPlan(provider,input);
}


/**
 * Explain authored learning material, following the Math site tutor pattern.
 * Only called from safe reading/knowledge views; no quiz answers or history.
 * This does NOT certify completion, grade, or learner proficiency.
 */
export async function explainEnglishLessonAI(input:{
  lesson:string;focus:string;question:string;cefrTarget?:string;responseDetail?:TutorResponseDetail;
}):Promise<{status:'answered';text:string;model:string}|{status:'unavailable';reason:string}>{
 const config=readFirebasePublicAIConfig();
 if(!config||typeof window==='undefined')return {status:'unavailable',reason:'Firebase AI is not configured.'};
 const lesson=input.lesson.trim().slice(0,120);
 const focus=input.focus.trim().slice(0,1800);
 const question=input.question.trim().slice(0,300);
 if(!question)return {status:'unavailable',reason:'Enter a question first.'};
 const responseLanguage=detectTutorQuestionLanguage(question);
 const targetCEFR=normalizeLessonCEFR(input.cefrTarget);
 const responseDetail: TutorResponseDetail=input.responseDetail==='detailed'?'detailed':'concise';
 try{
   const ai=ensureAI(config);
   if(!appCheckInstance)throw new SafeProviderError('app-check-permission');
   const proof=await getToken(appCheckInstance);
   if(!proof.token)throw new SafeProviderError('app-check-permission');
   const model=getGenerativeModel(ai,{
     model:config.geminiModel,
     systemInstruction:lessonTutorSystemInstruction(targetCEFR,responseDetail),
     generationConfig:{maxOutputTokens:lessonTutorOutputTokenLimit(responseDetail)},
   });
   const response=await lessonLifecycle.run(()=>model.generateContent(JSON.stringify({lesson,focus,question,responseLanguage,...(targetCEFR?{targetCEFR}:{})})));
   const answer=response.response.text().trim().slice(0,5500);
   if(!answer)throw new SafeProviderError('invalid-response');
   return {status:'answered',text:answer,model:config.geminiModel};
 }catch(error){
   const classification=error instanceof SafeProviderError?error.classification:
     /app.?check|permission|unauthenticated|403/i.test(String((error as {code?:string;message?:string})?.code??'')+' '+String((error as {message?:string})?.message??''))?
       'app-check-permission':error instanceof SafeProviderError&&error.classification==='client-timeout'?'client-timeout':'unavailable';
   // No raw provider exception or learner prompt appears in this response.
   return {status:'unavailable',reason:classification==='app-check-permission'?
     'English Firebase App Check could not authorize Gemini. Please verify the English Web App registration, reCAPTCHA site key and this Hosting domain.':
     classification==='client-timeout'?'Gemini did not respond within 60 seconds. Avoid repeated requests while the previous one may still be finishing.':
     'Gemini has not returned a verified answer. Please try again later.'};
 }
}
