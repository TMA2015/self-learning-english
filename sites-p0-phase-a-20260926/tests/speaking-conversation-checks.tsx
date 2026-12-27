import React from 'react';
import {createRoot} from 'react-dom/client';
import {SpeakingConversationPilot} from '../app/speaking-conversation-pilot';
import {conversationScenarios,conversationsFor,buildPilotRequest,createPilotProvider,validatePilotReply,type PilotRequest,type PilotReply} from '../domain/speaking-conversation-pilot';
import {browserContinuousSpeakingCapture,type Capture} from '../domain/speaking-recognition-pilot';
import {createBrowserVoiceSession} from '../domain/browser-voice-session';
import {selectVoice,defaultVoicePreference} from '../domain/speaking-practice-voice';
const check=(ok:unknown,label:string)=>{if(!ok)throw Error('AI Conversation: '+label)};
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(f:()=>unknown,label:string){for(let i=0;i<200;i++){if(f())return;await pause(10)}throw Error('AI Conversation: '+label)}
function response(r:PilotRequest):PilotReply{
 const final=r.kind==='review'||r.history.length===5;
 const learner=r.learner||r.history[0]?.learner||'';
 return {reply:r.kind==='review'?'':'Thanks. That sounds good.',naturalEnd:final,feedback:final?{summary:'You communicated a useful detail. Try one more relevant question.',criteria:[{criterion:1,status:'observed',evidence:learner,tip:'You gave a useful detail.'},{criterion:2,status:'not-yet',evidence:'',tip:'Add another clear detail.'},{criterion:3,status:'not-observable',evidence:'',tip:'There was no opportunity to show this.'},{criterion:4,status:'not-observable',evidence:'',tip:'There was no opportunity to show this.'}],corrections:[]}:null};
}
export async function checkConversationContracts(){
 const ids=[...new Set(conversationScenarios.map(s=>s.lessonId))];
 check(ids.length===6&&conversationScenarios.length===24&&new Set(conversationScenarios.map(s=>s.id)).size===24,'canonical scenario count');
 for(const id of ids){check(conversationsFor(id,'1.42.0').length===4&&!conversationsFor(id,'1.40.1').length,'exact projection '+id)}
 for(const scenario of conversationScenarios)for(const role of scenario.roles){
  const partner=scenario.roles.find(r=>r.id!==role.id)!;
  const req:PilotRequest={scenarioId:scenario.id,roleId:role.id,history:[],kind:'exchange',learner:'Hello. I can help.'};
  const input=buildPilotRequest(req)!;
  check(role.criteria.length===4&&partner.opening&&input.systemInstruction.includes(partner.card)&&input.systemInstruction.includes(partner.opening)&&!input.systemInstruction.includes(role.card),'two-role isolation '+scenario.id+' '+role.id);
  check(validatePilotReply(response(req),req),'ordinary exchange');
  check(!buildPilotRequest({...req,roleId:'unknown'})&&!buildPilotRequest({...req,learner:'Email me at test@example.com'}),'invalid route or contact text rejected');
  const final:PilotRequest={...req,history:Array.from({length:5},()=>({learner:'Hello.',partner:'Hello!'}))};
  check(validatePilotReply(response(final),final)&&!validatePilotReply({...response(final),feedback:{...response(final).feedback!,score:4}},final),'final contract and no score');
  const review:PilotRequest={...req,kind:'review',learner:'',history:[{learner:'Hello.',partner:'Hello!'}]};
  check(validatePilotReply(response(review),review)&&!buildPilotRequest({...review,history:[]})&&!buildPilotRequest({...req,history:Array.from({length:6},()=>({learner:'Hello.',partner:'Hello!'}))}),'early review and max turns');
  const bad=response(review);bad.feedback!.criteria[0].evidence='invented';check(!validatePilotReply(bad,review),'hallucinated quote rejected');
 }
 // Exercise the actual injected transport boundary, with no real vendor request.
 let network=0;const provider=createPilotProvider({available:true,model:'synthetic',async generateJSON(input){network++;check(input.userPayload.schema==='SLE_SPE_CONVERSATION_R1','adapter schema');return {reply:'Hello!',naturalEnd:false,feedback:null}}});
 const scenario=conversationScenarios[0];check(await provider({scenarioId:scenario.id,roleId:scenario.roles[0].id,kind:'exchange',history:[],learner:'Hello.'})&&network===1,'transport adapter');
}
export async function checkSpeakingConversation(mount:HTMLElement){
 await checkConversationContracts();
 const scenario=conversationScenarios[0];
 // Recognition adapter: native interface injected, actual capture state machine.
 let rec:any;const old=Object.getOwnPropertyDescriptor(window,'SpeechRecognition');
 class MockRecognition{onresult:any;onerror:any;onend:any;start(){rec=this}stop(){this.onend?.()}abort(){}}
 Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:MockRecognition});
 // Exercise the real selector and playback boundary without invoking a speech service.
 const oldSynth=Object.getOwnPropertyDescriptor(window,'speechSynthesis'),oldUtterance=Object.getOwnPropertyDescriptor(window,'SpeechSynthesisUtterance');
 const voicePool=[{name:'Compact',voiceURI:'compact',lang:'en-GB',localService:true},{name:'Samantha Enhanced',voiceURI:'enhanced',lang:'en-US',localService:true},{name:'Natural online',voiceURI:'online',lang:'en-GB',localService:false}];
 class MockUtterance {voice:unknown;lang='';rate=1;onend:(()=>void)|null=null;onerror:(()=>void)|null=null;constructor(public text:string){}}
 const spoken:MockUtterance[]=[];
 const synth=new EventTarget() as EventTarget&{getVoices:()=>typeof voicePool;cancel:()=>void;speak:(u:MockUtterance)=>void};
 synth.getVoices=()=>voicePool;synth.cancel=()=>{};synth.speak=u=>{spoken.push(u);queueMicrotask(()=>u.onend?.())};
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:synth});
 Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:MockUtterance});
 const storageBefore=JSON.stringify(Object.entries(localStorage).sort());
 const root=createRoot(mount);let calls:PilotRequest[]=[],resolver:((r:PilotReply|null)=>void)|null=null,hold=false,fail=false;
 const fetchReply=async(r:PilotRequest)=>{calls.push(r);if(hold)return new Promise<PilotReply|null>(resolve=>{resolver=resolve});if(fail)return null;return response(r)};
 const action=(label:string)=>[...mount.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.trim()===label||b.getAttribute('aria-label')===label);
 const click=async(label:string)=>{await until(()=>action(label)&&!action(label)!.disabled,label);action(label)!.click()};
 const composer=()=>mount.querySelector<HTMLInputElement>('[aria-label="Review or type your reply"]');
 const input=(value:string)=>{const el=composer()!;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}))};
 const selectRole=async(index:number)=>{await until(()=>mount.querySelectorAll('[aria-label="Role"] button').length===2,'role selection');(mount.querySelectorAll<HTMLButtonElement>('[aria-label="Role"] button')[index]).click();await until(()=>!!mount.querySelector('.rd-card.mine'),'selected facts');mount.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();await click('Start conversation');await until(()=>!!composer(),'conversation started')};

 try{
  root.render(<div className="sle-r31"><SpeakingConversationPilot scenarios={conversationScenarios} provider={fetchReply} available capture={browserContinuousSpeakingCapture() as Capture}/></div>);
  await selectRole(1);
  check(mount.textContent?.includes(scenario.roles[0].opening)&&!mount.textContent?.includes(scenario.roles[0].card)&&calls.length===0,'opposite opening and no private card/no request before Send');
  check(!(mount.querySelector('details') as HTMLDetailsElement).open,'selected card collapsed during conversation');
  // Same fixed Role-play selection, not the previous forced first local voice.
  await click('Listen to reply 1');await until(()=>spoken.length===1,'fixed opening spoken');
  const pref=JSON.parse(localStorage.getItem('sle.tts.pref.v1')||'null')??defaultVoicePreference;
  const isIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const expected=selectVoice(voicePool as SpeechSynthesisVoice[],pref,isIOS);
  check(spoken[0].voice===expected.voice&&spoken[0].rate===0.92&&spoken[0].lang===expected.lang,'same voice selection and rate as scripted Role-play');
  await click('Voice');await click('Test voice');await until(()=>spoken.length===2,'test voice');
  check(spoken[1].voice===expected.voice&&spoken[1].text==='Hello! Let’s practise speaking English.','same test voice');
  await click('Voice');
  mount.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();await click('Speak');
  rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'Hi, I am Sam.'}}]});await click('Stop listening');
  await until(()=>composer()?.value==='Hi, I am Sam.'&&!composer()?.disabled,'recognition editable');check(calls.length===0,'recognition never auto-sends');
  input('Hi, I’m Sam.');await until(()=>action('Send')&&!action('Send')!.disabled,'editable confirmed text');
  fail=true;await click('Send');await until(()=>!!mount.querySelector('[role=alert]'),'provider fail');check(composer()?.value==='Hi, I’m Sam.'&&calls.length===1,'failure keeps text');
  fail=false;await click('Auto-play: Off');const beforeAuto=spoken.length;await click('Send');await until(()=>mount.textContent?.includes('1 of 6 replies'),'send');await pause(30);check(spoken.length===beforeAuto+(expected.voice?.localService?1:0),'autoplay respects unconfirmed voice boundary');check(calls.at(-1)?.learner==='Hi, I’m Sam.','edited text sent');check(mount.querySelectorAll('button[aria-label^="Listen to reply"]').length===2,'individual replay for each partner reply');
  // A dynamic reply with an unconfirmed/non-local voice stays silent until explicit permission.
  const before=spoken.length;await click('Listen to reply 2');await pause(50);
  if(expected.voice?.localService){check(spoken.length===before+1,'confirmed local dynamic reply')}
  else{check(spoken.length===before&&mount.textContent?.includes('Enable browser voice for AI replies'),'no silent fallback or remote speech without consent')}
  await click('Voice');const permission=[...mount.querySelectorAll('label')].find(l=>l.textContent?.includes('Allow browser voice for AI replies'))!.querySelector('input')!;
  check(!permission.checked,'speech permission not preselected');permission.click();await until(()=>permission.checked,'explicit speech consent');
  const after=spoken.length;await click('Listen to reply 2');await until(()=>spoken.length===after+1,'dynamic voice with permission');
  check(spoken.at(-1)?.voice===expected.voice&&spoken.at(-1)?.text==='Thanks. That sounds good.','dynamic reply uses identical selector');
  const beforeAllowedAuto=spoken.length;input('Would Saturday work?');await click('Send');await until(()=>mount.textContent?.includes('2 of 6 replies'),'second reply');await until(()=>spoken.length===beforeAllowedAuto+1,'permitted autoplay');check(spoken.at(-1)?.voice===expected.voice,'autoplay uses same selection');
  permission.click();await until(()=>!permission.checked,'permission revoked');await click('Auto-play: On');await click('Voice');
  // Specific selection branches independently exercise the real speech boundary.
  const reports:string[]=[];let current=defaultVoicePreference;let apple=false;
  const session=createBrowserVoiceSession(s=>reports.push(s.status),false,pool=>selectVoice(pool,current,apple));
  current={...defaultVoicePreference,mode:'manual',voiceURI:'online'};let n=spoken.length;
  session.speak('Fictional test',true);check(spoken.length===n&&reports.at(-1)==='unavailable','online selected but not allowed');
  session.speak('Fictional test');check(spoken.length===n+1&&spoken.at(-1)?.voice===voicePool[2],'explicit online permission preserves selected voice');
  session.stop();current=defaultVoicePreference;apple=true;n=spoken.length;
  session.speak('Fictional test',true);check(spoken.length===n+1&&spoken.at(-1)?.voice===voicePool[1],'iOS Enhanced selected locally without additional consent');session.stop();

  await click('Finish & review');await until(()=>!!mount.querySelector('[aria-label="Conversation feedback"]'),'early review');check(mount.textContent?.includes('Not observable')&&calls.at(-1)?.kind==='review','three evidence states');
  await click('Redo');await until(()=>!!composer()&&!mount.querySelector('[aria-label="Conversation feedback"]'),'redo clears feedback');
  hold=true;input('Hello again.');await click('Send');await until(()=>!!resolver,'pending');await click('Redo');await until(()=>mount.textContent?.includes('0 of 6 replies'),'reset while pending');const late=resolver as unknown as (r:PilotReply)=>void;late(response(calls.at(-1)!));await pause(30);check(mount.textContent?.includes('0 of 6 replies')&&!mount.textContent?.includes('Thanks. That sounds good.'),'stale response discarded');
  hold=false;for(let i=0;i<6;i++){input('This is reply '+(i+1)+'.');await click('Send');await until(()=>mount.textContent?.includes((i+1)+' of 6 replies'),'reply '+i)}
  await until(()=>!!mount.querySelector('[aria-label="Conversation feedback"]'),'sixth reply reviews');check(!composer()&&!action('Send'),'hard max');
  await click('End conversation / change role');await selectRole(0);check(mount.textContent?.includes(scenario.roles[1].opening)&&!mount.textContent?.includes(scenario.roles[1].card),'reverse role');
  check(JSON.stringify(Object.entries(localStorage).sort())===storageBefore,'no conversation persistence');
 }finally{root.unmount();if(oldSynth)Object.defineProperty(window,'speechSynthesis',oldSynth);else Reflect.deleteProperty(window,'speechSynthesis');if(oldUtterance)Object.defineProperty(window,'SpeechSynthesisUtterance',oldUtterance);else Reflect.deleteProperty(window,'SpeechSynthesisUtterance');if(old)Object.defineProperty(window,'SpeechRecognition',old);else Reflect.deleteProperty(window,'SpeechRecognition')}
}
