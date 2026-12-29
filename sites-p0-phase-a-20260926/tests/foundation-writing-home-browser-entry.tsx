import React from 'react';
import {createRoot} from 'react-dom/client';
import Home from '../app/home-client';
import active from '../content/active-curriculum.json';
import {formativeCatalog} from '../domain/speaking-formative-r31';
import {formativePracticeCatalog} from '../domain/formative-practice-catalog';
const __FW_BROWS_ERRORS:string[]=[];
window.addEventListener('error',e=>__FW_BROWS_ERRORS.push(String(e.error?.stack??e.message).slice(0,900)));
window.addEventListener('unhandledrejection',e=>__FW_BROWS_ERRORS.push(String(e.reason?.stack??e.reason).slice(0,900)));
createRoot(document.getElementById('app')!).render(<Home/>);
const pause=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
const text=(e:Element|null)=>e?.textContent?.trim().replace(/\s+/g,' ')??'';
const wait=async(p:()=>boolean,why:string,limit=25000)=>{
 for(let i=0;i<limit/60;i++){if(p())return;await pause(60)}
 throw Error('Timeout: '+why+' current='+text(document.querySelector('main')).slice(0,220)+' route='+location.hash+' alerts='+[...document.querySelectorAll('[role=alert]')].map(text).join(' | ').slice(0,350)+' browserErrors='+__FW_BROWS_ERRORS.slice(-2).join(' | ').slice(0,400));
};
const button=(s:string,selector='button')=>[...document.querySelectorAll<HTMLButtonElement>(selector)].find(e=>text(e)===s||e.getAttribute('aria-label')===s);
const click=async(s:string,selector='button')=>{
 await wait(()=>!!button(s,selector)&&!button(s,selector)!.disabled,s);
 button(s,selector)!.click();await pause(130);
};
/** Shared integrated navigation: the legacy 12-week Home entry has been retired. */
const navTo=async(label:string)=>{
 if(innerWidth<=750){
  const menu=document.querySelector<HTMLButtonElement>('.mobile-menu');
  if(!menu)throw Error('Mobile menu missing');
  if(!document.querySelector('aside.sidebar.open'))menu.click();
  await wait(()=>!!document.querySelector('aside.sidebar.open'),'mobile menu opens');
 }
 await click(label,'nav[aria-label="Main navigation"] button.nav-item');
 if(innerWidth<=750)await wait(()=>!document.querySelector('aside.sidebar.open'),'mobile menu closes');
};
const atCourse=()=>text(document.querySelector('main .page-heading h1'))==='Foundation Writing'&&
 document.querySelectorAll('[aria-label="Foundation Writing course units"] .week-card').length===12;
const assertLearningSteps=()=>{
 const steps=[...document.querySelectorAll<HTMLButtonElement>('.fw-steps button')];
 const labels=steps.map(b=>b.getAttribute('aria-label'));
 if(JSON.stringify(labels)!==JSON.stringify(['Learn','Knowledge Check','Practice A','Practice B','Transfer']))throw Error('Incorrect learner step sequence '+JSON.stringify(labels));
 const knowledge=steps[1];
 if(!knowledge||text(knowledge.querySelector('span:last-child'))!=='Knowledge Check'||knowledge.querySelector('small'))throw Error('Knowledge Check tab must have no subtitle');
};
// Actual rendered layout contract derived from the owner-approved HTML v2.
const assertPreviewLearn=()=>{
 const panel=document.querySelector<HTMLElement>('.fw-unit');
 if(!panel)throw Error('Foundation Writing preview panel missing');
 const headings=[...panel.querySelectorAll('.fw-section-heading h2')].map(text);
 if(JSON.stringify(headings)!==JSON.stringify(['Learning goal','Understand the concept','See how it works','Apply what you learned']))throw Error('Approved Learn section hierarchy '+JSON.stringify(headings));
 const nav=panel.querySelector('.fw-steps'),goal=panel.querySelector('.fw-learn-goal');
 if(!nav||!goal||!(nav.compareDocumentPosition(goal)&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('Goal must follow navigation');
 if(!panel.querySelector('.fw-meta .fw-level')||!panel.querySelector('.foundation-unit-top-nav .fw-top-actions button')||!panel.querySelector('.fw-model h3'))throw Error('Preview metadata, top save/exit or model missing');
 const title=panel.querySelector('h1')!;
 if(parseFloat(getComputedStyle(title).fontSize)<24||Number(getComputedStyle(title).fontWeight)<600)throw Error('Approved title hierarchy missing');
};
const assertPreviewPractice=()=>{
 const panel=document.querySelector<HTMLElement>('.fw-unit');
 if(!panel||!panel.querySelector('.fw-task h3')||!panel.querySelector('.fw-practice-card')||![...panel.querySelectorAll('.fw-section-heading h2')].map(text).includes('Your practice'))throw Error('Approved task/practice hierarchy missing');
};
const goCourse=async()=>{
 await wait(()=>text(document.querySelector('.save-status')).includes('Saved on this device'),'local runtime');
 await navTo('My Courses');
 await wait(()=>!!document.querySelector('section[aria-label="Foundation Writing course"]'),'dedicated Foundation Writing course card');
 await click('Continue','section[aria-label="Foundation Writing course"] button');
 await wait(atCourse,'Foundation Writing 12-unit course overview');
};
const write=async(e:HTMLTextAreaElement,value:string)=>{
 Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')?.set?.call(e,value);
 e.dispatchEvent(new Event('input',{bubbles:true}));await pause(180);
};
const full=async()=>{
 await wait(()=>text(document.querySelector('.save-status')).includes('Saved on this device'),'browser storage');
 await navTo('Writing');
 await wait(()=>text(document.querySelector('.page-heading h1'))==='Writing','Writing overview preserved');
 const buttons=[...document.querySelectorAll<HTMLButtonElement>('.foundation-writing-action button')].map(text);
 if(!buttons.includes('Writing Studio')||!buttons.includes('Foundation Writing'))
  throw Error('Writing overview does not retain both owner-approved CTAs');
 if(!text(document.querySelector('.foundation-today')).includes('What should I study today?'))
  throw Error('Existing Writing recommendations missing');
 await click('Foundation Writing','.foundation-writing-action button');
 await wait(atCourse,'Writing path opens Foundation course overview');
 await click('Open Unit 01','main button');
 await wait(()=>!!document.querySelector('section[aria-label="Foundation Writing Unit 01"]'),'real U01 opens');
 assertLearningSteps();assertPreviewLearn();
 await click('Practice A','main button');assertPreviewPractice();
 if(document.querySelectorAll('.fw-classify-row').length!==6)throw Error('U01 six classification rows missing');
 await click('Practice B','main button');assertPreviewPractice();
 if(![...document.querySelectorAll('.fw-unit summary')].some(el=>text(el).includes('Language help')))throw Error('U01 language help missing');
 await click('Knowledge Check','main button');
 await wait(()=>text(document.querySelector('main .fw-unit h2'))==='Knowledge Check','real Knowledge Check opens');
 await click('Back to Foundation Writing','main button');
 await wait(atCourse,'return to same course overview from U01');
 await goCourse();
 if(!text(document.querySelector('main')).includes('0/12 units with saved work'))
  throw Error('Foundation course must not infer progress from old Week 1 flags');
 return {phase:'full',viewport:innerWidth,checks:['Writing page intact','two Writing CTAs',
  'Writing → Foundation overview','real U01','unit back to overview','My Courses → same overview',
  'legacy flags excluded'],overflow:document.documentElement.scrollWidth-innerWidth};
};
const restore=async()=>{
 await goCourse();
 if(!document.querySelector('section[aria-label="Foundation Writing course progress"]'))
  throw Error('Course progress panel missing after reload');
 await click('Open Unit 02','main button');
 await wait(()=>!!document.querySelector('section[aria-label="Foundation Writing FW-U02"]'),'U02 opens after reload');
 assertLearningSteps();
 await click('Back to Foundation Writing','main button');
 await wait(atCourse,'course overview restored after navigating U02');
 return {phase:'restore',viewport:innerWidth,checks:['My Courses selection after reload',
  '12-unit overview','real U02','unit back to overview']};
};
const responsive=async()=>{
 await goCourse();
 const overflow=document.documentElement.scrollWidth-innerWidth;
 if(overflow>3)throw Error('course overview horizontal overflow '+overflow+' at '+innerWidth);
 for(const el of document.querySelectorAll<HTMLElement>('[aria-label="Foundation Writing course units"] button')){
  const r=el.getBoundingClientRect();
  if(r.width&&r.height&&(r.right>innerWidth+3||r.left<0))
   throw Error('offscreen Foundation Unit control '+text(el)+' at '+innerWidth);
 }
 return {phase:'responsive',viewport:innerWidth,checks:['12-unit course on real Home viewport',
  'no offscreen buttons'],overflow};
};

/** Real integrated HomeClient navigation QA for PR #168. Browser-local/synthetic only. */
const skillOverview=async()=>{
 await wait(()=>text(document.querySelector('.save-status')).includes('Saved on this device'),'browser-local learner runtime');
 const isMobile=innerWidth<=750;
 const nav=async(label:string)=>{
  if(isMobile){
   const menu=document.querySelector<HTMLButtonElement>('.mobile-menu');
   if(!menu)throw Error('Mobile navigation toggle missing');
   menu.click();
   await wait(()=>!!document.querySelector('aside.sidebar.open'),'mobile sidebar opens');
  }
  await click(label,'nav[aria-label="Main navigation"] button.nav-item');
  if(isMobile)await wait(()=>!document.querySelector('aside.sidebar.open'),'mobile sidebar closes');
 };
 const expected:[string,number][]=['Grammar','Vocabulary','Reading','Writing','Listening','Speaking','Pronunciation'].map(skill=>[skill,active.lessons.filter(lesson=>lesson.module===skill.toLowerCase()).length+formativePracticeCatalog(active.schema_version).filter(lesson=>lesson.module===skill.toLowerCase()).length]);
 const assertOverview=async(label:string,count:number)=>{
  await wait(()=>text(document.querySelector('.page-heading h1'))===label,label+' skill title');
  await wait(()=>text(document.querySelector('.page-heading p'))===count+' lessons available',label+' skill count');
  await wait(()=>!!document.querySelector('.foundation-path'),label+' skill navigation');
  const tabs=document.querySelector<HTMLElement>('.foundation-path')!;
  const heading=document.querySelector<HTMLElement>('.page-heading')!;
  if(!(tabs.compareDocumentPosition(heading)&Node.DOCUMENT_POSITION_FOLLOWING))
   throw Error(label+' tabs are not above heading');
  const buttons=[...tabs.querySelectorAll<HTMLButtonElement>('button')];
  if(buttons.length!==7)throw Error('Expected exactly 7 skill tabs; found '+buttons.length);
  for(const [skill] of expected){
   if(!buttons.some(button=>text(button).toLowerCase().includes(skill.toLowerCase())))
    throw Error('Missing '+skill+' skill tab');
  }
  if(!text(document.querySelector('.foundation-today')).includes('What should I study today?'))
   throw Error(label+' learning suggestion disappeared');
  if(![...document.querySelectorAll('.foundation-today button')].some(b=>text(b)==='Browse Units'))
   throw Error(label+' needs the existing Unit-browser action');
  if(document.documentElement.scrollWidth>innerWidth+3)
   throw Error(label+' horizontal overflow '+(document.documentElement.scrollWidth-innerWidth)+'px at '+innerWidth);
  for(const button of buttons){
   const r=button.getBoundingClientRect();
   if(r.width&&r.height&&(r.left<0||r.right>innerWidth+3))
    throw Error(label+' offscreen skill tab '+text(button)+' at '+innerWidth);
  }
 };
 const selectTab=async(label:string)=>{
  const tab=[...document.querySelectorAll<HTMLButtonElement>('.foundation-path button')]
   .find(button=>text(button).toLowerCase().includes(label.toLowerCase()));
  if(!tab)throw Error('Cannot switch to '+label);
  tab.click();await pause(150);
 };
 await nav('Grammar');
 await assertOverview(...expected[0]);
 for(const [skill,count] of expected.slice(1)){
  await selectTab(skill);await assertOverview(skill,count);
  if(skill==='Speaking'){
   const first=formativeCatalog(active.schema_version)[0];
   if(first){
    const state=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>/academic-attempts|mastery|evidence|learning-state/i.test(k)).sort());
    const before=state();
    const card=[...document.querySelectorAll<HTMLButtonElement>('.foundation-catalog button')].find(b=>text(b.querySelector('.foundation-lesson-id'))===first.id);
    if(!card)throw Error('Formative Speaking missing from actual catalog');
    card.click();await wait(()=>!!document.querySelector('.sle-r31 .stepper'),'new Speaking Golden view');
    (document.querySelectorAll<HTMLButtonElement>('.sle-r31 .stepper button')[1]).click();
    await wait(()=>!!document.querySelector('[aria-label="Formative speaking check"] input[type=radio]'),'unscored inline Check');
    (document.querySelector<HTMLInputElement>('[aria-label="Formative speaking check"] input[type=radio]')!).click();
    await wait(()=>!!document.querySelector('.sle-r31 .q-feedback'),'formative feedback after choice');
    if(button('Submit my work')||state()!==before)throw Error('Formative Speaking must not save objective attempts or scores');
    await click('← Back to lessons','.sle-r31 .foundation-player-nav button.secondary-button');
    await assertOverview(skill,count);
   }
  }

 }
 await selectTab('Writing');
 await assertOverview(...expected.find(([skill])=>skill==='Writing')!);
 const direct=document.querySelector<HTMLButtonElement>('.foundation-writing-action button');
 if(!direct||text(direct)!=='Writing Studio')
  throw Error('Writing independent feedback entry missing');
 direct.click();
 await wait(()=>text(document.querySelector('.page-heading h1'))==='Writing Studio','Writing skill opens Studio hub');
 await click('Open AI Writing Assessment','main button');
 await wait(()=>!!document.querySelector('textarea[name="student-written-content"]'),'Writing Any Topic opened');
 await nav('Writing Studio');
 await wait(()=>text(document.querySelector('.page-heading h1'))==='Writing Studio','Writing Studio main navigation');
 if(!button('Open AI Writing Assessment','main button'))await click('Writing Studio home','main button');
 await click('Open AI Writing Assessment','main button');
 await wait(()=>!!document.querySelector('textarea[name="student-written-content"]'),'Writing Studio links to Any Topic');
 await nav('My Courses');
 await wait(()=>!!document.querySelector('section[aria-label="Foundation Writing course"]'),
  'Foundation Writing replaces old My Courses course');
 return {phase:'skillOverview',viewport:innerWidth,skillCounts:expected,
  sevenTabsAboveTitle:true,browseUnitsPreserved:true,
  writingAnyTopic:true,studioAnyTopic:true,foundationWritingCourse:true,
  mobileMenuCovered:isMobile,overflow:document.documentElement.scrollWidth-innerWidth};
};


/** Real integrated HomeClient Foundation Writing 12-Unit source, save, revision, reload regression. */
const foundationTwelve=async()=>{
 await goCourse();
 const navigateUnit=async(id:'10'|'11'|'12')=>{
  if(!atCourse()){
   await click('Back to Foundation Writing','main button');
   await wait(atCourse,'previous unit returns to course overview');
  }
  await click('Open Unit '+id,'main button');
  try{
   await wait(()=>!!document.querySelector('section[aria-label="Foundation Writing FW-U'+id+'"]'),'U'+id+' source-backed screen');
  }catch(error){
   throw Error(String(error)+'; React errors: '+JSON.stringify(__FW_BROWS_ERRORS.slice(-5))+
    '; DOM: '+String(document.body?.textContent).slice(0,800));
  }
 };
 const editor=(unit:string,stage:string,key:string)=>document.querySelector<HTMLTextAreaElement>(
  'textarea[name="'+unit+'-'+stage+'-'+key+'"]');
 const saveVersion=async(num:number)=>{
  await click('Save work','main button');
  await wait(()=>text(document.querySelector('main')).includes('Saved version '+num+'.'),'durable saved version '+num);
  if(text(document.querySelector('main')).includes('Save failed'))throw Error('Unexpected storage failure');
 };
 const original=(id:string)=>'FW-U'+id+' I wrote my original independent short account about a possible event. '+
  'I explained what happened, why the action matters, and what a reader could do next. This is a synthetic learner-authored QA text.';
 const revised=(id:string)=>original(id)+' I clarified the purpose and kept the unapproved suggestion conditional.';
 for(const id of ['10','11','12'] as const){
  const unit='FW-U'+id;
  await navigateUnit(id);
  assertLearningSteps();assertPreviewLearn();
  if(!text(document.querySelector('main')).includes('Micro-lesson 1'))throw Error('Reviewed teaching missing '+unit);
  if(!text(document.querySelector('main')).includes('Micro-lesson 2'))throw Error('Second micro-lesson missing '+unit);
  await click('Practice A','main button');assertPreviewPractice();
  await wait(()=>!!document.querySelector('input[name="'+unit+'-'+(id==='10'?'A-TENSE':id==='11'?'A-PRIORITY':'A-COVER')+'"]'),unit+' actual source Cycle A');
  const firstId=unit+'-'+(id==='10'?'A-TENSE':id==='11'?'A-PRIORITY':'A-COVER');
  const choices=[...document.querySelectorAll<HTMLInputElement>('input[name="'+firstId+'"]')];
  if(choices.length!==4)throw Error('Original four options missing '+firstId);
  if(!text(document.querySelector('main')).includes(id==='10'?'Last Friday':id==='11'?'revision':'pool'))
   throw Error('Real source question context missing '+unit);
  await click('Practice B','main button');assertPreviewPractice();
  await wait(()=>!!editor(unit,'cycleB','draftV1'),'Original V1 editor '+unit);
  await write(editor(unit,'cycleB','draftV1')!,original(id));
  await saveVersion(1);
  const savedEditor=editor(unit,'cycleB','draftV1');
  if(!savedEditor?.readOnly||savedEditor.value!==original(id))throw Error(unit+' immutable V1 not protected');
  const v2Key=id==='10'?'editedV2':'revisedV2';
  if(id==='11'){
   const keep=document.querySelector<HTMLInputElement>('input[name="'+unit+'-revision"][value="KEEP_V1_WITH_REASON"]');
   if(!keep)throw Error('Justified retain control missing');keep.click();
   await wait(()=>!!editor(unit,'revision','reason'),'keep note input');
   await write(editor(unit,'revision','reason')!,'The initial proposal already states a realistic method and suitable reader action.');
  }else{
   await wait(()=>!!editor(unit,'cycleB',v2Key),'V2 editor');
   await write(editor(unit,'cycleB',v2Key)!,revised(id));
   const choice=document.querySelector<HTMLInputElement>('input[name="'+unit+'-revision"][value="REVISION_SAVED"]');
   if(!choice)throw Error('Revision decision missing');choice.click();
   await write(editor(unit,'revision','reason')!,'Added a specific reader action while preserving the original facts and conditional status.');
  }
  await saveVersion(2);
  if(!editor(unit,'cycleB','draftV1')?.readOnly)throw Error('V1 was unlocked after revision '+unit);
  await wait(()=>!!document.querySelector('section[aria-label="AI Tutor Writing Review"]'),'Inline review in current editor');
  const review=[...document.querySelectorAll<HTMLButtonElement>('main button')].find(b=>text(b)==='Save & Ask AI Tutor');
  if(!review)throw Error('Saved-only optional AI Tutor control missing '+unit);
  // Browser QA never clicks the provider button; availability depends on the
  // real public Firebase config, not on an assumed unconfigured environment.
  if((window as any).__OUTSIDE_REQUESTS)throw Error('Unexpected external request before explicit AI opt-in '+unit);
 }
 await click('Back to Foundation Writing','main button');
 await wait(atCourse,'all three Wave4 units return to same course overview');
 await wait(()=>text(document.querySelector('section[aria-label="Foundation Writing course progress"]')).includes('3/12 units with saved work'),
  'real saved Wave4 versions projected into Foundation course progress');
 const preserved=await (await import('../infrastructure/browser/client-services')).loadLearnerState();
 const st=(preserved.state as any)?.foundationWritingV1?.units;
 if(!st)throw Error('Foundation Writing real state not stored');
 for(const id of ['10','11','12']){
  const w=st['FW-U'+id];
  if(w?.versions?.length!==2||w.versions[0].draft.cycleB.draftV1!==original(id))
   throw Error('Real saved V1/V2 history missing FW-U'+id);
 }
 return {phase:'foundationTwelve',actualHomeClient:true,reviewedUnits:['FW-U10','FW-U11','FW-U12'],
  exactSourceOptions:true,versions:[2,2,2],originalV1Immutable:true,
  justifiedKeepCase:true,realSleStorage:true,providerCalls:0};
};
const foundationRestore=async()=>{
 await wait(()=>text(document.querySelector('.save-status')).includes('Saved on this device'),'restored SLE local state');
 const service=await import('../infrastructure/browser/client-services');
 const data=(await service.loadLearnerState()).state as any;
 const units=data?.foundationWritingV1?.units;
 if(!units)throw Error('Wave4 store absent after actual browser reload');
 for(const id of ['10','11','12']){
  const w=units['FW-U'+id];
  if(w?.versions?.length!==2)throw Error('Reload failed '+id);
  if(!w?.versions[0]?.draft?.cycleB?.draftV1?.includes('I wrote my original independent'))
   throw Error('Original V1 text changed '+id);
 }
 await goCourse();
 await click('Open Unit 12','main button');
 await wait(()=>!!document.querySelector('section[aria-label="Foundation Writing FW-U12"]'),'restored U12 UI');
 await click('Practice B','main button');
 await wait(()=>!!document.querySelector('textarea[name="FW-U12-cycleB-draftV1"]'),'U12 restored V1');
 const field=document.querySelector<HTMLTextAreaElement>('textarea[name="FW-U12-cycleB-draftV1"]');
 if(!field?.readOnly||!field.value.includes('I wrote my original independent'))throw Error('Restored V1 is not immutable');
 const overflow=document.documentElement.scrollWidth-innerWidth;
 if(overflow>3)throw Error('Wave4 horizontal overflow '+overflow+'px at '+innerWidth);
 return {phase:'foundationRestore',browserReload:true,actualHomeClient:true,learnerHistoryUnchanged:true,
  savedVersionsRetained:true,originalV1ReadOnly:true,viewport:innerWidth,overflow};
};


/** Targeted integration of the three Studio tools in the actual HomeClient.
 * Real DOM, storage and component code; no provider call or learner records. */
const STUDIO_KEY='g-learning:english:writing-studio:workspace:v1';
const studioRoot=()=>document.querySelector<HTMLElement>('[data-writing-studio-native]')?.shadowRoot;
const studioSaved=()=>JSON.parse(localStorage.getItem(STUDIO_KEY)||'null');
const studioEl=<T extends HTMLElement=HTMLElement>(id:string)=>{const el=studioRoot()?.getElementById(id);if(!el)throw Error('Missing Studio element '+id);return el as T};
const studioClick=(id:string)=>studioEl<HTMLButtonElement>(id).click();
const studioInput=(id:string,value:string,kind='input')=>{const e=studioEl<HTMLInputElement>(id);e.value=value;e.dispatchEvent(new Event(kind,{bubbles:true}))};
const studioVisible=(el:Element|null|undefined)=>!!el?.getBoundingClientRect().width&&!!el?.getBoundingClientRect().height;
const studioFields=()=>studioSaved().groups.flatMap((g:any)=>g.fields);
const studioCheck=(condition:unknown,reason:string)=>{if(!condition)throw Error(reason)};
const studio=async()=>{
 await wait(()=>text(document.querySelector('.save-status')).includes('Saved on this device'),'local runtime');
 await navTo('Writing Studio');
 await wait(()=>!!button('Open Mind Map','main button'),'Writing Studio hub');
 studioCheck(!button('AI Tutor','nav[aria-label="Main navigation"] button'),'Obsolete AI Tutor menu remains');
 for(const label of ['Open AI Writing Assessment','Open Guided Writing','Open Mind Map'])studioCheck(button(label,'main button'),'Missing '+label);
 studioCheck(document.querySelectorAll('.topbar').length===1,'Duplicate top-level header');
 await click('Open AI Writing Assessment','main button');
 await wait(()=>!!document.querySelector('textarea[name="student-written-content"]'),'Any Topic tool');
 await click('Writing Studio home','main button');
 await click('Open Guided Writing','main button');
 await wait(()=>!!studioRoot()?.getElementById('guidedWorkspace'),'Guided tool');
 studioCheck(studioVisible(studioEl('guidedWorkspace')),'Guided workspace not visible');
 studioCheck(!document.querySelector('main iframe')&&!studioRoot()!.querySelector('header,main'),'Prototype embedded document');
 studioCheck(!studioRoot()!.textContent?.includes('Unified V1.4 preview'),'Prototype title remains');
 const support=document.querySelector<HTMLInputElement>('.support-toggle input')!;
 if(!support.checked)support.click();
 await wait(()=>studioSaved()?.vi===true,'Shared Vietnamese Support on');
 studioCheck(!studioVisible(studioEl('vi')),'Duplicate language control');
 support.click();
 await wait(()=>studioSaved()?.vi===false,'Shared Vietnamese Support off');
 await click('Mind Map','nav[aria-label="Writing Studio tools"] button');
 await wait(()=>studioVisible(studioEl('mindWorkspace')),'Independent Mind Map canvas');
 studioCheck(!studioVisible(studioEl('setupCard'))&&!studioVisible(studioEl('taskAnalysis')),'Independent map shows Guided Writing settings');
 studioCheck(!studioVisible(studioRoot()!.querySelector('[aria-label="Writing stages"]')),'Independent map shows writing stages');
 const originalConfirm=window.confirm;window.confirm=()=>true;
 try{
  studioInput('newMapTopic','School reading club');studioClick('newMap');
  const d=studioEl<HTMLDialogElement>('newDialog');if(d.open)studioClick('discardNew');
  await wait(()=>studioSaved()?.studio.topic==='School reading club','Blank map topic');
  studioCheck(studioFields().every((f:any)=>!f.note),'New map has inherited old notes');
  // Import through production file input; no HTML is executed.
  const file=new DataTransfer();file.items.add(new File(['School reading club\n  Choose a book\n    Discuss characters\n  Share reviews'],'outline.txt',{type:'text/plain'}));
  const input=studioEl<HTMLInputElement>('outlineDocFile');input.files=file.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  await wait(()=>studioFields().some((f:any)=>f.note==='Discuss characters'),'TXT outline import');
  const fields=studioFields(),parent=fields.find((f:any)=>f.note==='Choose a book'),child=fields.find((f:any)=>f.note==='Discuss characters');
  studioCheck(child.parentId===parent.id,'Imported child hierarchy');
  studioClick('mapUndo');await wait(()=>!studioFields().some((f:any)=>f.note==='Discuss characters'),'Undo import');
  studioClick('mapRedo');await wait(()=>studioFields().some((f:any)=>f.note==='Discuss characters'),'Redo import');
  // Capture actual Blob output at download boundary, then open exported Word via real import handler.
  const exports:{name:string;blob:Blob}[]=[];const urls=new Map<string,Blob>();
  const origURL=URL.createObjectURL,origClick=HTMLAnchorElement.prototype.click,origPrint=window.print;
  URL.createObjectURL=(blob:Blob|MediaSource)=>{const u=origURL.call(URL,blob);if(blob instanceof Blob)urls.set(u,blob);return u};
  HTMLAnchorElement.prototype.click=function(){const blob=urls.get(this.href);if(blob&&this.download)exports.push({name:this.download,blob});else origClick.call(this)};
  let printed=false;window.print=()=>{const sheet=document.getElementById('sle-studio-print-output');printed=!!sheet?.querySelector('svg')&&!!sheet.textContent?.includes('School reading club')};
  try{
   studioClick('mapTXT');studioClick('mapWord');studioClick('save');studioClick('mapPrint');
   const txt=exports.find(x=>x.name.endsWith('.txt')),word=exports.find(x=>x.name.endsWith('.docx')),json=exports.find(x=>x.name.endsWith('.json'));
   studioCheck(txt&&word&&json,'TXT, Word or project export missing');
   studioCheck((await txt!.blob.text()).includes('Discuss characters'),'Exported TXT lost idea');
   studioCheck(JSON.parse(await json!.blob.text()).studio.topic==='School reading club','Project export incorrect');
   studioCheck(printed&&!document.getElementById('sle-studio-print-output'),'Print map output or cleanup failed');
   const docs=new DataTransfer();docs.items.add(new File([word!.blob],'outline.docx',{type:word!.blob.type}));
   studioEl('status').textContent='';
   input.files=docs.files;input.dispatchEvent(new Event('change',{bubbles:true}));
   await wait(()=>studioFields().some((f:any)=>f.note==='Discuss characters')&&text(studioEl('status')).includes('Outline imported'),'Word outline reimport');
   const p2=studioFields().find((f:any)=>f.note==='Choose a book'),c2=studioFields().find((f:any)=>f.note==='Discuss characters');
   studioCheck(c2.parentId===p2.id,'Word import hierarchy');
   const jfiles=new DataTransfer();jfiles.items.add(new File([json!.blob],'project.json',{type:'application/json'}));
   const open=studioEl<HTMLInputElement>('file');open.files=jfiles.files;open.dispatchEvent(new Event('change',{bubbles:true}));
   await wait(()=>text(studioEl('status')).includes('Project opened'),'Project JSON reimport');
  }finally{URL.createObjectURL=origURL;HTMLAnchorElement.prototype.click=origClick;window.print=origPrint}
 }finally{window.confirm=originalConfirm}
 studioCheck(document.documentElement.scrollWidth<=innerWidth+3,'Studio page overflow '+(document.documentElement.scrollWidth-innerWidth)+'px');
 await click('Guided Writing','nav[aria-label="Writing Studio tools"] button');
 await wait(()=>studioVisible(studioEl('guidedWorkspace')),'Guided Writing after map');
 studioCheck(studioFields().some((f:any)=>f.note==='Discuss characters'),'Map ideas lost in Guided Writing');
 await click('Mind Map','nav[aria-label="Writing Studio tools"] button');
 await wait(()=>studioVisible(studioEl('mindWorkspace')),'Map ready for pointer check');
 studioClick('mapFit');
 studioEl('mapViewport').scrollIntoView({block:'center'});
 await pause(150);
 return {phase:'studio',viewport:innerWidth,threeEntries:true,realHomeClient:true,globalVietnamese:true,blankMap:true,txtWordRoundTrip:true,jsonRoundTrip:true,printOutput:true,undoRedo:true,sharedPlan:true,overflow:document.documentElement.scrollWidth-innerWidth};
};
const pointerTrace:unknown[]=[];
const studioPointerTarget=async()=>{
 const root=studioRoot()!,node=[...root.querySelectorAll<HTMLElement>('[data-id].node')].find(el=>el.getAttribute('aria-label')==='Choose a book');
 if(!node)throw Error('Pointer target missing');
 // The real app applies html{scroll-behavior:smooth}; do not capture a
 // coordinate in the middle of an animated scroll.
 studioEl('mapViewport').scrollIntoView({block:'center',behavior:'instant'});
 await pause(100);
 const id=node.dataset.id!,r=node.getBoundingClientRect(),f=studioFields().find((x:any)=>x.id===id);
 const x=r.left+r.width/2,y=r.top+r.height/2,hit=root.elementFromPoint(x,y);
 studioCheck(hit?.closest('.node')===node&&!hit.closest('button,textarea'),'Map hit-test mismatch '+JSON.stringify({x,y,hit:hit?.outerHTML.slice(0,180),viewport:[innerWidth,innerHeight],scrollY}));
 pointerTrace.length=0;
 for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
  root.addEventListener(kind,event=>{const ev=event as PointerEvent;if(pointerTrace.length<20)pointerTrace.push({kind,id:ev.pointerId,x:ev.clientX,y:ev.clientY,target:(ev.target as Element)?.closest('.node')?.getAttribute('aria-label'),tag:(ev.target as Element)?.tagName,buttons:ev.buttons})},{capture:true});
 }
 return {id,x,y,before:f.mapPos,hit:hit?.tagName};
};
const studioPointerVerify=(target:any)=>{
 const f=studioFields().find((x:any)=>x.id===target.id);
 studioCheck(f?.mapPos&&Math.abs(f.mapPos.x-target.before.x)>5,'Real pointer drag did not persist geometry '+JSON.stringify({target,after:f?.mapPos,trace:pointerTrace,mapStatus:studioEl('mmStatus').textContent}));
 return {pointerDrag:true,geometrySaved:true,before:target.before,after:f.mapPos,trace:pointerTrace};
};

/** Actual shared lesson player and source bundle, in the existing isolated Home runner. */
const simplifiedLesson=async()=>{
 const ensure=(ok:unknown,message:string)=>{if(!ok)throw Error('UI simplification: '+message+' at '+innerWidth+'px')};
 const lessonId='GRA-A1-04';
 const openLesson=async(skill:string,id:string)=>{
  await navTo(skill);
  const card=()=>[...document.querySelectorAll<HTMLButtonElement>('.foundation-catalog button')].find(b=>text(b.querySelector('.foundation-lesson-id'))===id&&!b.disabled);
  await wait(()=>!!card(),id+' catalog card');
  card()!.click();
  await wait(()=>!!document.querySelector('[data-lesson-id="'+id+'"] [aria-label="Practice shortcut"] button'),id+' overview and top practice action');
 };
 const visible=()=>document.querySelector<HTMLElement>('.foundation-focus')!;
 const fit=()=>ensure(document.documentElement.scrollWidth<=innerWidth+3,'horizontal overflow');
 await wait(()=>text(document.querySelector('.save-status')).includes('Saved on this device'),'local browser runtime');
 await wait(()=>document.querySelectorAll('.sle-dashboard-skill').length===7,'Dashboard has seven real skill summaries');
 fit();
 await openLesson('Grammar',lessonId);
 const shortcut=visible().querySelector<HTMLButtonElement>('[aria-label="Practice shortcut"] button')!;
 const notes=visible().querySelector('.sle-lesson-header')!;
 ensure(!!(notes.compareDocumentPosition(shortcut)&Node.DOCUMENT_POSITION_FOLLOWING),'practice shortcut follows lesson header');
 ensure(!text(notes.querySelector('.sle-lesson-kicker')).includes('A1'),'duplicated CEFR level');
 fit();
 shortcut.click();
 await wait(()=>!!button('Submit my work','main button')||!!button('Retake lesson','main button'),'practice or saved result');
 if(button('Retake lesson','main button'))await click('Retake lesson','main button');
 await wait(()=>!!button('Submit my work','main button'),'editable practice');
 ensure(!visible().innerText.includes('New attempt saved')&&!visible().innerText.includes('Saved draft restored'),'redundant draft toast');
 const source=active.lessons.find(l=>l.id===lessonId)!;
 const questions=source.activities as unknown as {id:string;type:string;answer:{correct_option_id?:string;accepted_answers?:string[]}}[];
 const fields=[...visible().querySelectorAll<HTMLFieldSetElement>('fieldset.foundation-question')];
 ensure(fields.length===questions.length,'all authored questions visible before submit');
 for(let i=0;i<questions.length;i++){
  const q=questions[i],field=fields[i];
  if(q.type==='single_choice'){
   const choices=[...field.querySelectorAll<HTMLInputElement>('input[type=radio]')];
   const choice=choices.find(input=>i===2?input.value!==q.answer.correct_option_id:input.value===q.answer.correct_option_id);
   ensure(!!choice,'attempt-bound option '+q.id);choice!.click();
  }else{
   const input=field.querySelector<HTMLInputElement|HTMLTextAreaElement>('input:not([type=radio]),textarea');
   ensure(input&&q.answer.accepted_answers?.[0],'short answer '+q.id);
   const proto=input instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
   Object.getOwnPropertyDescriptor(proto,'value')?.set?.call(input,q.answer.accepted_answers![0]);
   input!.dispatchEvent(new Event('input',{bubbles:true}));
  }
  await pause(60);
 }
 await click('Save draft','main button');
 await wait(()=>text(visible().querySelector('.foundation-draft-feedback')).includes('All changes saved'),'confirmed draft save');
 const exact=history.state?.__sleAttemptId,practiceHash=location.hash;
 ensure(typeof exact==='string'&&practiceHash.endsWith('/practice'),'practice route pins exact attempt');
 history.back();
 await wait(()=>history.state?.__sleAttemptId!==exact||location.hash!==practiceHash,'history moves to preceding entry');
 await wait(()=>!button('Submit my work','main button'),'preceding lesson overview or result restored');
 history.forward();
 await wait(()=>history.state?.__sleAttemptId===exact&&location.hash===practiceHash&&!!button('Submit my work','main button')&&!button('Submit my work','main button')!.disabled,'Forward restores exact saved draft');
 await click('Submit my work','main button');
 await wait(()=>!!visible().querySelector('.foundation-result-summary'),'result summary');
 ensure(text(visible().querySelector('.foundation-result-summary')).includes('9/10'),'same grading result for one wrong answer');
 const review=[...visible().querySelectorAll('fieldset.foundation-question')];
 ensure(review.length===questions.length&&text(review[0]?.querySelector('legend')??null).startsWith('3.'),'wrong answer first, all questions and original numbering retained');
 ensure(text(review[0]).includes('Incorrect · Review explanation'),'incorrect answer feedback preserved');
 const guided=visible().querySelector('[aria-label="Guided interactive repair"]');
 ensure(guided&&!!(guided.compareDocumentPosition(review[0])&Node.DOCUMENT_POSITION_FOLLOWING),'guided practice before long review');
 await click('Open guided practice','main button');
 await wait(()=>!!visible().querySelector('[aria-label="Place the cards"]'),'a/an guided activity available after submit');
 fit();
 await openLesson('Writing','WRI-A2-07');
 visible().querySelector<HTMLButtonElement>('[aria-label="Practice shortcut"] button')!.click();
 await wait(()=>!!visible().querySelector('.writing-source-bundle [data-source-lesson-id="REA-A2-08"]'),'original Writing reading source');
 const bundle=visible().querySelector('.writing-source-bundle')!;
 ensure(!text(bundle.querySelector('h3')).includes('A2-U10')&&!text(bundle.querySelector('h5')).includes('REA-A2-08'),'technical IDs hidden from titles');
 ensure(bundle.querySelectorAll('.writing-source-step h4').length===3,'read-listen-write steps intact');
 await wait(()=>!!bundle.querySelector('audio[src*="LIS-A2-07"]'),'canonical listening reference available');
 ensure(text(bundle).includes('does not complete or grade'),'reference audio never credits Listening');
 fit();
 await navTo('Dashboard');
 const recent=()=>[...document.querySelectorAll<HTMLButtonElement>('.sle-dashboard-recent')].find(b=>b.dataset.lessonId===lessonId&&b.dataset.attemptId===exact&&text(b.querySelector('strong'))===source.title&&!b.disabled);
 await wait(()=>!!recent(),'Dashboard contains exact recently submitted attempt with settled catalog and navigation');
 recent()!.click();
 await wait(()=>location.hash===practiceHash&&history.state?.__sleAttemptId===exact,'Dashboard navigation commit to exact attempt');
 await wait(()=>history.state?.__sleAttemptId===exact&&text(visible()?.querySelector('.foundation-result-summary')??null).includes('9/10'),'Dashboard opens exact saved result');
 return {phase:'simplifiedLesson',attemptId:exact,historyRestored:true,viewport:innerWidth,score:'9/10',errorFirst:true,allExplanations:true,guidedBeforeReview:true,sourceIdentity:true,saveConfirmed:true,overflow:document.documentElement.scrollWidth-innerWidth};
};
const routeReload=async(expected:string)=>{
 await wait(()=>history.state?.__sleAttemptId===expected&&text(document.querySelector('.foundation-result-summary')).includes('9/10'),'Reload restores the exact submitted attempt');
 if(!location.hash.endsWith('/practice'))throw Error('Reload lost practice route');
 return {phase:'routeReload',sameAttempt:true,score:'9/10'};
};
(window as any).__SLE_FOUNDATION_HOME_QA={full,restore,responsive,skillOverview,foundationTwelve,foundationRestore,studio,studioPointerTarget,studioPointerVerify,simplifiedLesson,routeReload};
