'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const out=path.join(root,'.sites-runtime/g3e');
fs.rmSync(out,{recursive:true,force:true});
execFileSync(process.execPath,[path.join(root,'node_modules/typescript/bin/tsc'),
 'infrastructure/ai/firebase-request-lifecycle.ts','infrastructure/ai/firebase-ai-logic-provider.ts',
 'infrastructure/browser/firebase-ai-browser.ts','ai/service.ts',
 '--outDir',out,'--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck'],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(out,'package.json'),'{"type":"commonjs"}');
const {FirebaseRequestLifecycle}=require(path.join(out,'infrastructure/ai/firebase-request-lifecycle.js'));
const {FirebaseAILogicProvider}=require(path.join(out,'infrastructure/ai/firebase-ai-logic-provider.js'));
const {classifyProviderFailure,SafeProviderError}=require(path.join(out,'ai/provider-diagnostics.js'));
const {createTutorService}=require(path.join(out,'ai/service.js'));
let tests=0;
async function test(name,run){await run();tests++;console.log('PASS '+name)}
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
function fakeClock(){let time=0,cb=null;return {now:()=>time,set:(f,ms)=>{assert.equal(ms,60000);cb=f;return 1},clear:()=>{cb=null},timeout:()=>{time+=60000;cb?.()},advance:()=>{time+=2000}}}
const request={schemaVersion:1,purpose:'feedback',promptVersion:'1',instructions:'test',input:{studentAnswer:'private learner writing'},temperature:0};
const valid={summary:'Clear idea',strengths:['Relevant'],improvements:['Add an example'],exercise:'Add an example.',tags:[]};
(async()=>{
 await test('successful structured provider response',async()=>{
  const events=[];const tutor=createTutorService(new FirebaseAILogicProvider({available:true,model:'mock',generateJSON:async()=>valid},e=>events.push(e)));
  assert(await tutor.coach('analysis','task',{}));assert.deepEqual(events,[]);
 });
 await test('INTERNAL gives safe fallback classification',async()=>{
  const events=[];const tutor=createTutorService(new FirebaseAILogicProvider({available:true,model:'mock',generateJSON:async()=>{throw {code:'INTERNAL',message:'Overloaded private learner writing token=SECRET key=PRIVATE'}}},e=>events.push(e)));
  assert.equal(await tutor.coach('analysis','task',{}),null);
  assert.deepEqual(events,[{provider:'firebase-ai-logic',classification:'backend-overload',phase:'fallback'}]);
  assert(!/SECRET|PRIVATE|writing|token=|key=/.test(JSON.stringify(events)));
 });
 for(const settles of ['resolve','reject'])await test('60s fallback holds lock until late '+settles,async()=>{
  const timer=fakeClock(),events=[],d=deferred();let calls=0;
  const lifecycle=new FirebaseRequestLifecycle(e=>events.push(e),timer);
  const provider=new FirebaseAILogicProvider({available:true,model:'mock',generateJSON:()=>lifecycle.run(()=>{calls++;return d.promise})},e=>events.push(e));
  const tutor=createTutorService(provider);
  const first=tutor.coach('analysis','task',{});await flush();timer.timeout();
  assert.equal(await first,null);assert.equal(lifecycle.inFlight,true);
  assert.equal(await tutor.coach('analysis','task',{}),null);assert.equal(calls,1);
  assert.equal(events[0].classification,'client-timeout');assert.equal(events[1].classification,'request-pending');
  if(settles==='resolve')d.resolve(valid);else d.reject({code:'DEADLINE_EXCEEDED',message:'private payload SECRET'});
  await flush();assert.equal(lifecycle.inFlight,false);
  if(settles==='reject')assert.deepEqual(events[2],{provider:'firebase-ai-logic',classification:'deadline-exceeded',phase:'settled-after-timeout'});
  assert.equal((await tutor.coach('analysis','task',{}))!==null,settles==='resolve');assert.equal(calls,2);
 });
 await test('synchronous initialization failure clears lock',async()=>{
  const timer=fakeClock();const life=new FirebaseRequestLifecycle(undefined,timer);
  await assert.rejects(life.run(()=>{throw new Error('init')}));assert.equal(life.inFlight,false);
 });
 await test('malformed JSON and malformed schema classify invalid response',async()=>{
  for(const generateJSON of [async()=>{throw new SafeProviderError('invalid-response')},async()=>({summary:1}),async()=>null]){
   const events=[];const tutor=createTutorService(new FirebaseAILogicProvider({available:true,model:'mock',generateJSON},e=>events.push(e)));
   assert.equal(await tutor.coach('analysis','task',{}),null);assert.equal(events.at(-1).classification,'invalid-response');
   assert.equal(await tutor.teachWriting('text','task',{}),null);assert.equal(events.at(-1).classification,'invalid-response');
  }
 });
 await test('all requested error classifications',async()=>{
  for(const [code,expected] of [['INTERNAL','backend-overload'],['DEADLINE_EXCEEDED','deadline-exceeded'],['RESOURCE_EXHAUSTED','quota-rate-limit'],['429','quota-rate-limit'],['PERMISSION_DENIED','app-check-permission'],['appCheck/token-error','app-check-permission'],['404','unknown-provider-error']])assert.equal(classifyProviderFailure({code}),expected);
 });
 await test('browser bridge uses English App, protected SDK, selected model without Remote Config or model change',async()=>{
  const Module=require('node:module'),original=Module._load;
  const calls={init:[],appCheck:[],models:[],generationConfigs:[],prompts:[],payloads:[],remote:0,ai:0};
  let failAttestation=false,formativeFailure=null;
  const week2Advice={strength:'The idea fits the task.',suggestions:['Explain why the activity helps.'],nextAction:'Add a specific reason.'};
  const app={name:'self-learning-english-ai'};
  const remote={settings:{},defaultConfig:{}};
  const priorWindow=global.window,priorLocation=global.location;
  global.window={};global.location={hostname:'g-learning-english.web.app'};
  const mocks={
   'firebase/app':{getApps:()=>[],initializeApp:(config,name)=>{calls.init.push({config,name});return app}},
   'firebase/app-check':{ReCaptchaEnterpriseProvider:class {constructor(key){this.key=key}},initializeAppCheck:(a,config)=>{assert.equal(a,app);calls.appCheck.push(config);return {valid:true}},getToken:async check=>{assert(check.valid);calls.appCheckTokens=(calls.appCheckTokens||0)+1;if(failAttestation)throw Error('mock attestation denied');return {token:'fake-firebase-app-check-token'}}},
   'firebase/ai':{GoogleAIBackend:class {},getAI:a=>{assert.equal(a,app);return {}},getGenerativeModel:(ai,config)=>{calls.models.push(config.model);calls.generationConfigs.push(config.generationConfig);calls.prompts.push(config.systemInstruction);return {generateContent:async(raw)=>{calls.ai++;const payload=JSON.parse(raw);calls.payloads.push(payload);
    if(payload.provenance?.rubricVersion==='SLE-WRI-R1'){
     const result={provenance:payload.provenance,criteria:payload.active.map(id=>({id,band:0,kind:'improvement',evidence:id==='V'&&payload.revisionMode==='pair'?{before:{field:'previousText',quote:payload.previousText.slice(0,25)},after:{field:'draft',quote:payload.draft.slice(0,25)}}:{field:'draft',quote:payload.draft.slice(0,25)},reason:'Synthetic SDK plumbing only.',repair:'Synthetic next action.'}))};
     if(formativeFailure==='quote')result.criteria[0].evidence.quote='invented quote';
     return {response:{text:()=>formativeFailure==='json'?'invalid JSON':JSON.stringify(result)}};
    }
    return {response:{text:()=>config.generationConfig?.responseMimeType==='application/json'?JSON.stringify(config.systemInstruction?.includes('saved short planning notes')?week2Advice:valid):'A precise example of register and nuance.'}}}}}},
   'firebase/remote-config':{isSupported:async()=>true,getRemoteConfig:a=>{assert.equal(a,app);return remote},fetchAndActivate:async()=>{calls.remote++},getString:()=> 'gemini-3.5-flash-lite'},
  };
  Module._load=function(name,...args){return mocks[name]??original.call(this,name,...args)};
  try{
   const bridge=require(path.join(out,'infrastructure/browser/firebase-ai-browser.js'));
   const tutor=bridge.browserTutorService();assert(await tutor.coach('analysis','task',{}));await flush();
   assert.equal(calls.init[0].config.appId,'1:789845564404:web:26cfae781851ee7758b7a1');
   assert.equal(calls.init[0].config.projectId,'roadmap-toan-ai');
   assert.equal(calls.models[0],'gemini-3.5-flash-lite');assert.equal(calls.remote,0);assert.equal(calls.ai,1);
   assert.deepEqual(remote.settings,{});
   assert.equal(calls.appCheck[0].isTokenAutoRefreshEnabled,true);
   assert.equal(calls.appCheckTokens,1,'AI must await App Check attestation');
   const d=require(path.join(out,'domain/writing-course-v2-b.js'));
   const work=d.submitWeek(2,{...d.emptyWeekWork(),confirmedOwnWork:true,
    fields:{ideas:'Drawing club\\nScience club',reject:'',best:'Drawing club',fit:'We can share pencils.'}},100);
   const result=await bridge.reviewWeek2PlanWithGemini({
    version:1,signature:work.submission.signature,fields:work.submission.fields});
   assert(result,'Saved Week 2 input must receive mocked Gemini advice');
   assert.equal(result.provider,'firebase-ai-logic');
   assert.equal(result.evidence_weight,0);
   assert.equal(result.strength,week2Advice.strength);
   assert.equal(calls.ai,2,'Generic Writing and Week 2 Gemini requests use existing SDK');
   assert.equal(calls.appCheckTokens,2,'Week 2 must also verify App Check');
   const advanced=await bridge.explainEnglishLessonAI({
    lesson:'Advanced register',focus:'Formal and informal expressions in academic writing.',
    question:'Why does this wording change the register?',cefrTarget:'C2'});
   assert.equal(advanced.status,'answered','Advanced Gemini question must remain available');
   assert(calls.prompts.at(-1).includes('C2 teaching target'));
   assert(calls.prompts.at(-1).includes('pragmatic implications'));
   assert.equal(calls.payloads.at(-1).targetCEFR,'C2','The level is a lesson teaching target');
   assert.equal(calls.appCheckTokens,3,'Advanced tutor still requires App Check');
   assert.equal(calls.ai,3,'Existing Gemini SDK handles the advanced teaching request');
   // The pre-existing FirebaseRequestLifecycle enforces a 1.2 s gap between distinct requests.
   // Let that interval pass before testing the independent no-CEFR fallback.
   await new Promise(resolve=>setTimeout(resolve,1300));
   const unspecified=await bridge.explainEnglishLessonAI({
    lesson:'Writing course',focus:'Planning a clear paragraph.',
    question:'Can you explain the difference?',cefrTarget:'unknown'});
   assert.equal(unspecified.status,'answered');
   assert(calls.prompts.at(-1).includes('No declared CEFR target'));
   assert.equal(Object.hasOwn(calls.payloads.at(-1),'targetCEFR'),false,
    'Invalid level must not become an invented teaching target');
   assert.equal(calls.appCheckTokens,4);
   // Existing tutor/Week 2/knowledge modes retain their exact SDK temperature behavior.
   assert(calls.generationConfigs.every(config=>!Object.hasOwn(config,'temperature')));
   const formative=bridge.browserFormativeWritingProvider();
   // Current release deliberately holds actual task-bound formative review
   // until provider eligibility and real calibration are verified. The
   // transport request mapping remains tested in g3-firebase-ai-provider-contract.cjs;
   // saved-review behavior is covered by the isolated synthetic review tests.
   assert.equal(formative.available,false,'Unvalidated task-bound provider must remain closed');
   assert.equal(calls.ai,4,'Constructing the formative adapter sends nothing');
   const payload={draft:'Synthetic saved text',provenance:{draftId:'fixture-v1'},active:['T','O','L']};
   const scored=await formative.generate({schemaVersion:1,purpose:'writing-formative-review',promptVersion:'SLE-WRI-R1',instructions:'Synthetic formative contract',input:payload,temperature:0});
   assert.equal(scored,null,'No unvalidated formative score');
   assert.equal(calls.ai,4,'Held route must never send the draft');
   assert.equal(calls.appCheckTokens,4,'Held route must not initiate App Check');
   assert.equal(global.FIREBASE_APPCHECK_DEBUG_TOKEN,undefined);
   // Execute the dormant integration branch only in the compiled isolated test
   // copy with all Firebase SDK modules mocked. Production source stays closed.
   const compiled=path.join(out,'infrastructure/browser/firebase-ai-browser.js');
   const bytes=fs.readFileSync(compiled,'utf8'),marker='const FORMATIVE_REVIEW_RELEASE_AUTHORIZED = false;';
   assert.equal(bytes.split(marker).length,2,'Exact closed gate in compiled artifact');
   const copy=path.join(path.dirname(compiled),'firebase-ai-browser-calibration-fixture.js');
   fs.writeFileSync(copy,bytes.replace(marker,'const FORMATIVE_REVIEW_RELEASE_AUTHORIZED = true;'));
   const originalNow=Date.now;let time=originalNow();
   try{
    const candidate=require(copy);
    const {prepareCalibrationCases,evaluateCalibrationResponse}=await import('./writing-formative-calibration.mjs');
    const fixture=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/writing-formative-calibration.json'),'utf8'));
    const source=JSON.parse(fs.readFileSync(path.join(root,'content/curriculum-1.34.0-candidate.json'),'utf8'));
    const entries=prepareCalibrationCases(fixture,source),provider=candidate.browserFormativeWritingProvider();
    assert.equal(provider.available,true);assert.equal(calls.ai,4,'No automatic request');
    Date.now=()=>time;
    for(const entry of entries.values()){
     time+=2000;
     const n=calls.ai,attest=calls.appCheckTokens,request=entry.prepared.request;
     const observed=await provider.generate(request);
     assert.equal(calls.ai,n+1);assert.equal(calls.appCheckTokens,attest+1);
     assert.equal(observed.model,'gemini-3.5-flash-lite');
     assert.deepEqual(calls.payloads.at(-1),request.input);
     assert.equal(calls.prompts.at(-1),request.instructions);
     assert.deepEqual(calls.generationConfigs.at(-1),{responseMimeType:'application/json',maxOutputTokens:4096,temperature:0});
     assert.equal(evaluateCalibrationResponse(entry,observed).status,'BANDS_OUTSIDE_REFERENCE','Deliberately poor fake bands must not be treated as calibration PASS');
    }
    const entry=entries.get('a1-complete'),request=entry.prepared.request,n=calls.ai;
    time+=2000;failAttestation=true;assert.equal(await provider.generate(request),null);assert.equal(calls.ai,n,'Attestation failure blocks SDK send');failAttestation=false;
    time+=2000;formativeFailure='json';assert.equal(await provider.generate(request),null);
    time+=2000;formativeFailure='quote';assert.equal(evaluateCalibrationResponse(entry,await provider.generate(request)).status,'REJECTED');
    formativeFailure=null;
    assert.equal(bridge.browserFormativeWritingProvider().available,false,'Real compiled module remains closed');
    console.log(JSON.stringify({gate:'FORMATIVE_R1_EXISTING_SDK_BRIDGE',result:'PASS',approvedInputs:entries.size,liveProviderCalls:0,quality:'NOT_TESTED',releaseGate:'CLOSED'}));
   }finally{Date.now=originalNow;fs.rmSync(copy,{force:true})}
  }finally{Module._load=original;global.window=priorWindow;global.location=priorLocation}
 });
 await test('save-before-AI, unchanged App Check guard, unchanged model configuration',async()=>{
  const read=p=>fs.readFileSync(path.join(root,p),'utf8');
  const client=read('infrastructure/browser/client-services.ts');assert(client.indexOf('await service.recordEvidence(provisionalEvidence)')<client.indexOf('const tutor=browserTutorService()'));
  const bridge=read('infrastructure/browser/firebase-ai-browser.ts');
  assert(bridge.includes('firebaseAppCheckDebugEnabled()&&localDebugAllowed()'));
  assert(bridge.includes('new ReCaptchaEnterpriseProvider(config.appCheckSiteKey)'));
  assert(bridge.includes('isTokenAutoRefreshEnabled:true'));
  assert(!bridge.includes('modelSelection.refreshOnce'));
  assert(!bridge.includes("from 'firebase/remote-config'"));
  assert(read('infrastructure/browser/firebase-public-config.ts').includes("geminiModel:'gemini-3.5-flash-lite'"));
  assert(!bridge.includes('console.error'));assert(!bridge.includes('console.log(input'));
 });
 console.log(JSON.stringify({result:'PASS',tests,liveAICalls:0,realRemoteConfigCalls:0}));
})().catch(e=>{console.error(e);process.exit(1)});

