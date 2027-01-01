import React from 'react';
import {createRoot} from 'react-dom/client';
import {ReferenceLibrary} from '../app/reference-library';
import {StudyNotebook} from '../app/study-notebook';
import {loadStudyNotebook,persistStudyNotebook,STUDY_NOTEBOOK_KEY} from '../infrastructure/browser/study-notebook-storage';
import {saveReviewedReference,markReview} from '../domain/study-notebook';
import {REFERENCE_ENTRIES} from '../app/reference-library';
import type {Catalog} from '../app/foundation';
const result=document.getElementById('sle-test-result')!;
const root=createRoot(document.getElementById('app')!);
const fail=(message:string)=>{throw Error('STUDY_NOTEBOOK_BROWSER '+message)};
const assert=(value:unknown,message:string)=>{if(!value)fail(message)};
const wait=async(fn:()=>boolean,message:string)=>{
 for(let i=0;i<360;i++){if(fn())return;await new Promise(resolve=>setTimeout(resolve,25))}
 fail('Timeout: '+message+' '+document.getElementById('app')?.textContent?.slice(0,400));
};
const find=(selector:string)=>document.querySelector(selector) as HTMLElement|null;
const clickText=(text:string)=>{
 const b=[...document.querySelectorAll('button')].find(x=>x.textContent?.trim()===text) as HTMLButtonElement|undefined;
 assert(b,'Missing button '+text);b!.click();
};
const setInput=(selector:string,value:string)=>{
 const e=document.querySelector(selector) as HTMLInputElement|HTMLTextAreaElement|null;
 assert(e,'Missing input '+selector);
 const proto=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
 Object.getOwnPropertyDescriptor(proto,'value')!.set!.call(e,value);
 e!.dispatchEvent(new Event('input',{bubbles:true}));
};
const approved=new Set(REFERENCE_ENTRIES.map(x=>x.id));
const catalog={
 version:'TEST',imported:true,lessons:[],attempts:[],
 journey:{steps:[],title:'Test'},course:{sequence:[]}
} as unknown as Catalog;
(async()=>{
 document.documentElement.style.width='320px';
 document.body.style.width='320px';document.body.style.margin='0';
 const app=document.getElementById('app')!;app.style.width='320px';
 const old='g-learning:english:v1:academic:packages';
 window.localStorage.setItem(old,'{"immutable":"yes"}');
 const saver=(id:string)=>{
  const current=loadStudyNotebook(window.localStorage);
  const next=saveReviewedReference(current,id,approved);
  if(next!==current)persistStudyNotebook(window.localStorage,next);
 };
 root.render(<ReferenceLibrary catalog={catalog} onCatalog={()=>fail('No catalog fetch')}
  onOpenLesson={()=>fail('No unverified lesson opening')}
  onSaveForReview={saver}/>);
 await wait(()=>!!find('input[aria-label="Search references"]'),'Library mounted');
 setInput('input[aria-label="Search references"]','very vs too');
 await wait(()=>!!find('button[aria-label="Save very vs too to review"]'),'Wave4 card save');
 find('button[aria-label="Save very vs too to review"]')!.click();
 await wait(()=>loadStudyNotebook(window.localStorage).cards.length===1,'Save action persistent on device');
 setInput('input[aria-label="Search references"]','look up');
 await wait(()=>!!find('button[aria-label="Save look up to review"]'),'Legacy card save');
 find('button[aria-label="Save look up to review"]')!.click();
 await wait(()=>loadStudyNotebook(window.localStorage).cards.length===2,'Different reviewed card persisted');
 assert(window.localStorage.getItem(old)==='{"immutable":"yes"}','Historic learner package key unchanged');
 // Switch to the actual Study Notebook page; it loads persisted independent data.
 root.render(<StudyNotebook key="round1"/>);
 await wait(()=>!!find('[role="tablist"]'),'Notebook mounted');clickText('Flashcards (2)');
 await wait(()=>!!find('[aria-label="Unscored flashcard review"]')?.textContent?.includes('2 saved'),
  'Study Notebook loads exact saved IDs');
 assert(!!find('[aria-label="Selected flashcard"]'),'Flashcard is visible');
 clickText('Reveal explanation');
 await wait(()=>!!find('.study-flashcard-back')?.textContent?.includes('Reviewed example:'),
  'Reveal uses reviewed content rather than invented answers');
 clickText('Again');
 await wait(()=>loadStudyNotebook(window.localStorage).cards[0]?.reviews===1,
  'Again marks review count without academic evidence');
 clickText('My Notes (0)');
 await wait(()=>!!find('textarea[aria-label="Your study note"]'),'Learner note editor');
 setInput('textarea[aria-label="Your study note"]','My own safe example <script>window.injected=true</script>');
 await wait(()=>!![...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='Save note'&&!b.disabled),
  'Note editor must enable save after text edit');
 clickText('Save note');
 await wait(()=>loadStudyNotebook(window.localStorage).notes.length===1,
  'Learner note actually saved on browser');
 assert(!document.querySelector('.study-note-body script')&&!('injected' in window),
  'React must render user text, never execute it');
 root.render(<StudyNotebook key="round2"/>);
 await wait(()=>!!find('[aria-label="Learner-created study notes"]')===false &&
  [...document.querySelectorAll('button')].some(b=>b.textContent?.trim()==='My Notes (1)'),
  'Reloaded Study Notebook must retain one saved note');
 clickText('My Notes (1)');
 await wait(()=>!!find('.study-note-body')?.textContent?.includes('My own safe example'),
  'Browser reload/remount preserves note text');
 assert(!!find('.study-notebook-info')?.textContent?.includes('not synced between your iPad and desktop'),
  'Cross-device sync must never be promised');
 assert(!!window.localStorage.getItem(STUDY_NOTEBOOK_KEY),'Study Notebook stored in independent key');
 assert(window.localStorage.getItem(old)==='{"immutable":"yes"}','Historical academic data remains unchanged');
 // Regression: removing a saved flashcard must not silently change the linked reference in an existing note.
 clickText('Flashcards (2)');
 await wait(()=>!!find('[aria-label="Selected flashcard"]'),'Return to saved flashcards');
 clickText('Write a note');
 await wait(()=>!!find('textarea[aria-label="Your study note"]'),'Linked note editor');
 const originalLink=document.querySelector('select[aria-label="Note linked reference"]') as unknown as HTMLSelectElement;
 assert(originalLink.value==='REF4-DEG-001','New note should inherit selected vetted reference');
 setInput('textarea[aria-label="Your study note"]','Linked note survives card removal');
 clickText('Save note');
 await wait(()=>loadStudyNotebook(window.localStorage).notes.some(n=>n.text==='Linked note survives card removal'&&n.referenceId==='REF4-DEG-001'),
  'New note linked to saved reference');
 clickText('Flashcards (2)');
 await wait(()=>!!find('[aria-label="Selected flashcard"]'),'Reopen the linked flashcard');
 const originalConfirm=window.confirm;
 window.confirm=()=>true;
 try{clickText('Remove from review')}finally{window.confirm=originalConfirm}
 await wait(()=>loadStudyNotebook(window.localStorage).cards.length===1,
  'Remove flashcard while preserving linked note');
 clickText('My Notes (2)');
 await wait(()=>!![...document.querySelectorAll('.study-note')].find(n=>n.textContent?.includes('Linked note survives card removal')),
  'Linked note survives flashcard removal');
 const linkedRow=[...document.querySelectorAll('.study-note')].find(n=>n.textContent?.includes('Linked note survives card removal'));
 const editButton=[...(linkedRow?.querySelectorAll('button')??[])].find(b=>b.textContent?.trim()==='Edit') as HTMLButtonElement|undefined;
 assert(!!editButton,'Linked note edit action exists');
 editButton!.click();
 const orphanLink=document.querySelector('select[aria-label="Note linked reference"]') as unknown as HTMLSelectElement;
 await wait(()=>orphanLink.value==='REF4-DEG-001'&&
  [...orphanLink.options].some(o=>o.value==='REF4-DEG-001'&&o.textContent?.includes('flashcard removed')),
  'Editor must display the preserved reference after flashcard removal');
 setInput('textarea[aria-label="Your study note"]','Linked note edited after card removal');
 clickText('Save changes');
 await wait(()=>loadStudyNotebook(window.localStorage).notes.some(n=>n.text==='Linked note edited after card removal'&&n.referenceId==='REF4-DEG-001'),
  'Editing the note does not silently unlink its original vetted reference');
 // Import the existing export format through its real file input and confirmation.
 const beforeImport=loadStudyNotebook(window.localStorage);
 const importedNote={id:'fixture-imported-note',referenceId:'REF2-IRR-013',text:'Imported example',updatedAt:'2026-12-24T09:00:00.000Z'};
 const incoming={...beforeImport,notes:[...beforeImport.notes,importedNote]};
 const transfer=new DataTransfer();transfer.items.add(new File([JSON.stringify(incoming)],'notebook.json',{type:'application/json'}));
 const fileInput=document.querySelector('input[aria-label="Import Study Notebook JSON"]') as HTMLInputElement;
 assert(fileInput,'Compatible Notebook import input');fileInput.files=transfer.files;fileInput.dispatchEvent(new Event('change',{bubbles:true}));
 await wait(()=>!!find('[aria-label="Study Notebook import preview"]'),'Read-only import preview');
 assert(loadStudyNotebook(window.localStorage).notes.length===beforeImport.notes.length,'Preview does not write');
 clickText('Confirm import');
 await wait(()=>loadStudyNotebook(window.localStorage).notes.some(n=>n.id===importedNote.id),'Import adds exact stable note');
 assert(loadStudyNotebook(window.localStorage).cards.length===beforeImport.cards.length,'Import deduplicates saved cards');
 assert(window.localStorage.getItem(old)==='{"immutable":"yes"}','Import does not touch academic storage');
 // Both narrow-mobile and tablet layouts: no horizontal overflow of new note editor/actions.
 for(const width of [320,768]){
  document.documentElement.style.width=width+'px';document.body.style.width=width+'px';app.style.width=width+'px';
  await new Promise(r=>setTimeout(r,50));
  for(const selector of ['textarea[aria-label="Your study note"]','.study-note','.notebook-tabs','input[aria-label="Import Study Notebook JSON"]']){
   const el=find(selector);assert(el,'Missing '+selector);
   const rect=el!.getBoundingClientRect();
   assert(rect.left>=-2&&rect.right<=width+3,selector+' overflows '+width+'px');
  }
 }
 // Quick round: use existing synthetic profile; old notes and academic keys must not change.
 const beforeQuick=loadStudyNotebook(window.localStorage);
 const extra=REFERENCE_ENTRIES.filter(e=>!beforeQuick.cards.some(c=>c.referenceId===e.id)).slice(0,10);
 for(const e of extra)saver(e.id);
 let current=loadStudyNotebook(window.localStorage);
 current=persistStudyNotebook(window.localStorage,markReview(current,extra[1].id,'again',new Date().toISOString()));
 current=persistStudyNotebook(window.localStorage,markReview(current,extra[2].id,'practised',new Date(Date.now()-4*86400000).toISOString()));
 current=persistStudyNotebook(window.localStorage,markReview(current,extra[3].id,'practised',new Date().toISOString()));
 root.render(<StudyNotebook key="quick"/>);
 await wait(()=>!!find('input[aria-label="Find saved references"]'),'Saved search');
 setInput('input[aria-label="Find saved references"]',extra[1].term);
 await wait(()=>!![...document.querySelectorAll('.entry-group')].find(n=>n.textContent?.includes(extra[1].term)&&n.textContent?.includes('Review again')),'Saved search and Again status');
 setInput('input[aria-label="Find saved references"]','');
 const beforeStart=window.localStorage.getItem(STUDY_NOTEBOOK_KEY);
 clickText('Start quick review · 8 cards');
 await wait(()=>find('#notebook-card-heading')?.textContent===extra[1].term,'Again first');
 assert(window.localStorage.getItem(STUDY_NOTEBOOK_KEY)===beforeStart,'Starting a round makes no writes');
 const idsSeen=new Set<string>();
 for(let i=0;i<8;i++){
  const heading=find('#notebook-card-heading')!.textContent!;
  assert(!idsSeen.has(heading),'No immediate repeat in a bounded round');
  idsSeen.add(heading);
  clickText('Reveal explanation');await wait(()=>!!find('.study-flashcard-back'),'Reveal');
  const prior=loadStudyNotebook(window.localStorage).revision;
  clickText(i===0?'Again':'Practised');
  await wait(()=>loadStudyNotebook(window.localStorage).revision===prior+1&&Number((find('progress[aria-label="Quick review progress"]') as HTMLProgressElement)?.value)===i+1,'One persisted choice and progress');
  if(i===0)assert(find('#notebook-card-heading')?.textContent===extra[2].term,'Due before new');
 }
 await wait(()=>!!find('#notebook-round-end'),'Finite round completion');
 assert(find('.notebook-round-complete')?.textContent?.includes('8 cards reviewed · 1 to revisit · 7 practised'),'Exact self-review summary');
 assert(loadStudyNotebook(window.localStorage).cards.find(c=>c.referenceId===extra[3].id)?.reviews===1,'Recently practised card not selected');
 assert(JSON.stringify(loadStudyNotebook(window.localStorage).notes)===JSON.stringify(beforeQuick.notes),'Notes preserved');
 assert(window.localStorage.getItem(old)==='{"immutable":"yes"}','Quick review has no academic writes');
 clickText('Start another round');await wait(()=>find('#notebook-card-heading')?.textContent===extra[1].term,'Again available in a new round');
 const beforeEnd=window.localStorage.getItem(STUDY_NOTEBOOK_KEY);
 clickText('End round');await wait(()=>!!find('select[aria-label="Choose flashcard"]'),'End returns to manual flashcards');
 assert(window.localStorage.getItem(STUDY_NOTEBOOK_KEY)===beforeEnd,'Ending a round does not mark a card');
 result.textContent='PASS_STUDY_NOTEBOOK_LOCAL_UI';
})().catch(error=>{result.textContent='FAIL '+String(error)+' '+String((error as Error).stack).slice(0,950)});
