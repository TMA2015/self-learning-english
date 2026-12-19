import React from 'react';
import {runCurriculumFixture} from './writing-curriculum-fixture.jsx';
import {createRoot} from 'react-dom/client';
import {WritingStudio} from '../app/writing-studio';
import {STUDIO_WORKSPACE_KEY} from '../app/writing-studio-document';
import {readStudioReviewHistory} from '../app/writing-studio-history';

type QAGlobal=Window&{sleQARequests?:unknown[];sleQAUnavailable?:boolean};
const qa=window as QAGlobal;
const result=document.getElementById('sle-test-result')!;
const phase=new URL(location.href).searchParams.get('phase');
const assert=(ok:unknown,message:string)=>{if(!ok)throw Error(message)};
const wait=async<T,>(get:()=>T|undefined|null|false,message:string):Promise<T>=>{
 for(let i=0;i<350;i++){const value=get();if(value)return value;await new Promise(r=>setTimeout(r,40));}
 throw Error('Timeout: '+message);
};
const button=(doc:Document|ShadowRoot,label:string)=>Array.from(doc.querySelectorAll('button')).find(b=>!b.disabled&&b.textContent?.trim().includes(label));
const click=(doc:Document|ShadowRoot,label:string)=>{const b=button(doc,label);if(!b)throw Error('Missing button '+label);b.click()};
function selectFeedbackVersion(doc:Document|ShadowRoot,version:number){
 const select=doc.getElementById('feedbackVersion');
 if(!select||select.tagName!=='SELECT'||!('value' in select)||typeof select.value!=='string')throw Error('Missing or invalid submitted-version selector');
 select.value=String(version);
 assert(select.value===String(version),'Submitted version '+version+' is not selectable');
}
const read=()=>localStorage.getItem(STUDIO_WORKSPACE_KEY);
const project=()=>JSON.parse(read()||'{}');
const text1='I like the school reading club. We read stories together.';
const text2='I like the school reading club because we share stories and discuss new words.';
async function run(){
 if(phase==='curriculum-save'||phase==='curriculum-restore'||phase==='foundation-route')return runCurriculumFixture(phase,result);
 if(phase==='save')localStorage.removeItem(STUDIO_WORKSPACE_KEY);
 qa.sleQARequests=[];
 const reactRoot=createRoot(document.getElementById('app')!);reactRoot.render(<WritingStudio/>);
 await wait(()=>button(document,'Open Mind Map'),'independent map entry');
 assert(!!button(document,'Open AI Writing Assessment'),'independent assessment entry');
 click(document,'Open Mind Map');
 const host=await wait(()=>document.querySelector<HTMLElement>('[data-writing-studio-native]'),'native workspace');
 const map=await wait(()=>{if(document.body.textContent?.includes('Could not open the writing workspace'))throw Error('Native engine initialization failed; see browser diagnostic');return host.shadowRoot?.getElementById('mindWorkspace')?.hidden===false&&host.shadowRoot},'independent map');
 assert(!document.querySelector('iframe'),'No embedded document');
 assert(!map.querySelector('header,main')&&!map.textContent?.includes('Unified V1.4 preview'),'No prototype chrome');
 assert(!map.getElementById('vi')?.getBoundingClientRect().width,'No duplicate language control');
 assert(map.getElementById('mapViewport')?.getBoundingClientRect().height,'Mind map visible on direct entry');
 if(phase==='save'){
  const note=map.getElementById('topicEdit') as HTMLInputElement;
  note.value='School reading club';note.dispatchEvent(new Event('change',{bubbles:true}));
  await wait(()=>project().studio?.topic==='School reading club','Map topic saved');
 }
 reactRoot.render(<WritingStudio showVi/>);
 await wait(()=>project().vi===true,'Global Vietnamese support propagates');
 reactRoot.render(<WritingStudio showVi={false}/>);
 await wait(()=>project().vi===false,'Global Vietnamese support turns off');
 click(document,'Guided Writing');
 const doc=await wait(()=>{const d=host.shadowRoot;return d?.getElementById('nativeStudioReview')&&!d.getElementById('guidedWorkspace')?.hidden?d:null},'guided entry');
 if(phase==='save'){
  assert(project().studio?.topic==='School reading club','Map topic survives switching to Guided Writing');
  const write=(value:string)=>{
   const tab=doc.querySelector<HTMLButtonElement>('[data-tab="write"]')!;
   tab.click();
   const draft=doc.getElementById('draft') as HTMLTextAreaElement;
   draft.value=value;
   draft.dispatchEvent(new Event('input',{bubbles:true}));
   doc.querySelector<HTMLButtonElement>('[data-tab="review"]')!.click();
   (doc.getElementById('submit') as HTMLButtonElement).click();
  };
  write(text1);
  await wait(()=>project().versions?.length===1,'V1 save');
  assert(qa.sleQARequests!.length===0,'No AI request from submit');
  (doc.getElementById('nativeStudioReview') as HTMLButtonElement).click();
  await wait(()=>button(document,'Get AI feedback'),'V1 AI entry');
  click(document,'Get AI feedback');
  await wait(()=>readStudioReviewHistory(read(),1).length===1,'V1 native review persisted');
  assert(readStudioReviewHistory(read(),1)[0].feedback.totalScore===18,'V1 score');
  click(document,'Return to writing');
  write(text2);
  await wait(()=>project().versions?.length===2,'V2 save');
  selectFeedbackVersion(doc,2);
  (doc.getElementById('nativeStudioReview') as HTMLButtonElement).click();
  await wait(()=>button(document,'Get AI feedback'),'V2 AI entry');
  click(document,'Get AI feedback');
  await wait(()=>readStudioReviewHistory(read(),2).length===1,'V2 native review persisted');
  assert(readStudioReviewHistory(read(),2)[0].feedback.totalScore===24,'V2 score');
  await wait(()=>document.querySelector('[aria-label="Formative revision comparison"]')?.textContent?.includes('18/30 → 24/30'),'revision comparison');
  assert(qa.sleQARequests!.length===2,'Exactly two explicit mock requests');
  assert(JSON.stringify(qa.sleQARequests).includes(text2),'exact draft reached mock');
  qa.sleQAUnavailable=true;
  click(document,'Request updated AI feedback');
  await wait(()=>document.body.textContent?.includes('Synthetic provider unavailable'),'service failure');
  assert(readStudioReviewHistory(read(),2).length===1,'Prior saved score retained');
  result.textContent='PASS_SAVE_REASSESS';
 }else if(phase==='restore'){
  assert(project().versions?.length===2,'Restore two submitted versions');
  assert(readStudioReviewHistory(read(),1)[0]?.feedback.totalScore===18,'Restore V1');
  assert(readStudioReviewHistory(read(),2)[0]?.feedback.totalScore===24,'Restore V2');
  doc.querySelector<HTMLButtonElement>('[data-tab="review"]')!.click();
  selectFeedbackVersion(doc,2);
  (doc.getElementById('nativeStudioReview') as HTMLButtonElement).click();
  await wait(()=>document.body.textContent?.includes('Writing score: 24/30'),'restore actual React reviewer');
  const feedback=[...document.querySelectorAll('.criterion-feedback')];
  assert(feedback.length===6,'All six saved criteria remain visible');
  assert(feedback.filter(c=>c.textContent?.includes('From your writing:')).length===5,'Only five grounded quotations are shown');
  assert(feedback[0].textContent?.includes(text2),'Stored quotation matches submitted V2 text');
  assert(document.body.textContent?.includes('Only excerpts verified against your original text are shown.'),'Missing quotation is explained');
  assert(qa.sleQARequests!.length===0,'Restore without provider request');
  result.textContent='PASS_RESTORE';
 }else throw Error('Unknown phase');
}
run().catch(e=>{result.textContent='FAIL '+String(e)+' '+String((e as Error).stack).slice(0,1200)});
