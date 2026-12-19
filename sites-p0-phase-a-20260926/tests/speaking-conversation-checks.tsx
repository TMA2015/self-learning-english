import React from 'react';
import {createRoot} from 'react-dom/client';
import {SpeakingConversationPilot} from '../app/speaking-conversation-pilot';
import {conversationScenarios,conversationsFor,buildPilotRequest,createPilotProvider,validatePilotReply,type PilotRequest,type PilotReply} from '../domain/speaking-conversation-pilot';
import {browserSpeakingCapture,type Capture} from '../domain/speaking-recognition-pilot';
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
 const storageBefore=JSON.stringify(Object.entries(localStorage).sort());
 const root=createRoot(mount);let calls:PilotRequest[]=[],resolver:((r:PilotReply|null)=>void)|null=null,hold=false,fail=false;
 const fetchReply=async(r:PilotRequest)=>{calls.push(r);if(hold)return new Promise<PilotReply|null>(resolve=>{resolver=resolve});if(fail)return null;return response(r)};
 const action=(label:string)=>[...mount.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.trim()===label);
 const click=async(label:string)=>{await until(()=>action(label)&&!action(label)!.disabled,label);action(label)!.click()};
 const input=(value:string)=>{const el=mount.querySelector('textarea')!;Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}))};
 const selectRole=async(index:number)=>{await until(()=>mount.querySelectorAll('input[type=radio]').length===2,'role selection');(mount.querySelectorAll<HTMLInputElement>('input[type=radio]')[index]).click();await until(()=>!!mount.querySelector('.sle-conversation-card'),'selected facts');mount.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();await click('Start conversation');await until(()=>!!mount.querySelector('textarea'),'conversation started')};
 try{
  root.render(<SpeakingConversationPilot scenarios={conversationsFor(scenario.lessonId,'1.42.0')} provider={fetchReply} available capture={browserSpeakingCapture() as Capture}/>);
  await selectRole(1);
  check(mount.textContent?.includes(scenario.roles[0].opening)&&!mount.textContent?.includes(scenario.roles[0].card)&&calls.length===0,'opposite opening and no private card/no request before Send');
  check(!(mount.querySelector('details') as HTMLDetailsElement).open,'selected card collapsed during conversation');
  mount.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();await click('Speak');
  rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'Hi, I am Sam.'}}]});rec.onend();
  await until(()=>mount.querySelector('textarea')?.value==='Hi, I am Sam.'&&!mount.querySelector('textarea')?.disabled,'recognition editable');check(calls.length===0,'recognition never auto-sends');
  input('Hi, I’m Sam.');await until(()=>action('Send')&&!action('Send')!.disabled,'editable confirmed text');
  fail=true;await click('Send');await until(()=>!!mount.querySelector('[role=alert]'),'provider fail');check(mount.querySelector('textarea')?.value==='Hi, I’m Sam.'&&calls.length===1,'failure keeps text');
  fail=false;await click('Send');await until(()=>mount.textContent?.includes('1 of 6 replies'),'send');check(calls.at(-1)?.learner==='Hi, I’m Sam.','edited text sent');
  await click('Finish & review');await until(()=>!!mount.querySelector('[aria-label="Conversation feedback"]'),'early review');check(mount.textContent?.includes('Not observable')&&calls.at(-1)?.kind==='review','three evidence states');
  await click('Redo');await until(()=>!!mount.querySelector('textarea')&&!mount.querySelector('[aria-label="Conversation feedback"]'),'redo clears feedback');
  hold=true;input('Hello again.');await click('Send');await until(()=>!!resolver,'pending');await click('Redo');await until(()=>mount.textContent?.includes('0 of 6 replies'),'reset while pending');const late=resolver as unknown as (r:PilotReply)=>void;late(response(calls.at(-1)!));await pause(30);check(mount.textContent?.includes('0 of 6 replies')&&!mount.textContent?.includes('Thanks. That sounds good.'),'stale response discarded');
  hold=false;for(let i=0;i<6;i++){input('This is reply '+(i+1)+'.');await click('Send');await until(()=>mount.textContent?.includes((i+1)+' of 6 replies'),'reply '+i)}
  await until(()=>!!mount.querySelector('[aria-label="Conversation feedback"]'),'sixth reply reviews');check(!mount.querySelector('textarea')&&!action('Send'),'hard max');
  await click('End conversation / change role');await selectRole(0);check(mount.textContent?.includes(scenario.roles[1].opening)&&!mount.textContent?.includes(scenario.roles[1].card),'reverse role');
  check(JSON.stringify(Object.entries(localStorage).sort())===storageBefore,'no conversation persistence');
 }finally{root.unmount();if(old)Object.defineProperty(window,'SpeechRecognition',old);else Reflect.deleteProperty(window,'SpeechRecognition')}
}
