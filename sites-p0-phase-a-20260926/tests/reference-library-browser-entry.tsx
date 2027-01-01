import React from 'react';
import {createRoot} from 'react-dom/client';
import {ReferenceLibrary,REFERENCE_ENTRIES,REFERENCE_GROUPS} from '../app/reference-library';
import {r3CardEntries,r3Topics,r3CommunicationCollections,r3GrammarIndex,r3LinkSupplement,r3CardLinks,referenceHasKind} from '../domain/reference-library-r3';
import {referenceRank,availableRelatedLessons} from '../domain/reference-library';
import {saveReviewedReference,removeReviewCard} from '../domain/study-notebook';
import {loadStudyNotebook,persistStudyNotebook} from '../infrastructure/browser/study-notebook-storage';
import type {Catalog} from '../app/foundation';
import curriculum from '../content/active-curriculum.json';
const phase=new URL(location.href).searchParams.get('phase');
const out=document.getElementById('sle-test-result')!;
const assert=(x:unknown,m:string)=>{if(!x)throw Error(m)};
const wait=async(fn:()=>boolean,label:string)=>{for(let i=0;i<400;i++){if(fn())return;await new Promise(r=>setTimeout(r,25))}throw Error('Timeout '+label)};
const input=()=>document.querySelector<HTMLInputElement>('input[aria-label="Search references"]')!;
const search=async(v:string)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input(),v);input().dispatchEvent(new Event('input',{bubbles:true}));await wait(()=>!!document.querySelector('.result-summary'),'search renders')};
const select=async(label:string,v:string)=>{const e=document.querySelector('select[aria-label="'+label+'"]') as unknown as HTMLSelectElement;assert(e,label);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,75))};
const open=async(id:string)=>{const b=document.getElementById('reference-open-'+id);assert(b,'Expected result '+id);b!.click();await wait(()=>!!document.querySelector('.ref2 .detail'),'detail')};
const back=async()=>{(document.querySelector('button[aria-label="Back to results"]') as HTMLButtonElement).click();await wait(()=>!document.querySelector('dialog[open]'),'return')};
const first=()=>document.querySelector('.ref2-open')?.textContent;
const count=(kind:string)=>REFERENCE_ENTRIES.filter(e=>!e.id.startsWith('REF-R3B')&&e.kind===kind).length;
const catalog={version:'TEST',imported:phase!=='missing',lessons:[{id:'GRA-B1-01',title:'Past simple and present perfect',module:'grammar',cefr:'B1'},{id:'GRA-A1-01',title:'Unrelated grammar',module:'grammar',cefr:'A1'}],attempts:[],journey:{steps:[],title:'Test'}} as unknown as Catalog;
if(phase==='r3')catalog.lessons=curriculum.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target})) as unknown as Catalog['lessons'];
let selection='';
(async()=>{
 createRoot(document.getElementById('app')!).render(<ReferenceLibrary catalog={catalog} onCatalog={()=>{throw Error('Unexpected catalog fetch')}} onOpenLesson={(id,skill)=>{selection=id+' '+skill}} onSaveForReview={id=>{const current=loadStudyNotebook(localStorage);persistStudyNotebook(localStorage,current.cards.some(c=>c.referenceId===id)?removeReviewCard(current,id):saveReviewedReference(current,id,new Set(REFERENCE_ENTRIES.map(e=>e.id))))}}/>);
 await wait(()=>!!input(),'mounted');
 assert(REFERENCE_ENTRIES.length===863&&new Set(REFERENCE_ENTRIES.map(e=>e.id)).size===863&&REFERENCE_ENTRIES.filter(e=>!e.id.startsWith('REF-R3B')).length===772,'772 immutable baseline plus 91 reviewed ADD');
 assert(REFERENCE_GROUPS.length===36&&REFERENCE_GROUPS.flatMap(g=>g.entries).length===454,'All 36 groups, 454 placements');
 assert(REFERENCE_GROUPS.flatMap(g=>g.entries).filter(e=>e.decision==='REUSE').length===46,'46 canonical reuse placements');
 assert(!document.querySelector('.ref2 .result'),'No eager full corpus');
 if(phase==='search'){
  await search('too');await wait(()=>!!first(),'search result');assert(first()!=='take','Exact word before incidental substring');
  await search('eaten');await select('CEFR level','A1');assert(first()==='eat','Exact untagged inflection pinned');
  assert(document.querySelector('.result-group')?.textContent?.includes('without a CEFR tag'),'honest CEFR group');
  await open('REF2-IRR-013');await back();assert(input().value==='eaten'&&(document.querySelector('[aria-label="CEFR level"]') as unknown as HTMLSelectElement)?.value==='A1','Back preserves state');
  await select('CEFR level','all');await search('DECLINE');await wait(()=>first()==='turn down','synonym');
  await select('Reference type','idioms');assert(first()!=='turn down'&&[...document.querySelectorAll('.result .ref2-open')].every(b=>[...REFERENCE_ENTRIES,...r3CardEntries].some(e=>e.id===b.id.replace('reference-open-','')&&referenceHasKind(e,'idioms'))),'Filter constrains alias; new reviewed idioms may match');
  await search('this-never-matches-any-entry');assert(document.querySelector('.ref2')?.textContent?.includes('No matching references'),'empty state');
  await select('Reference type','all');await search('swum');
  await wait(()=>first()==='swim','Inflection isolated');
  assert(document.querySelector('.result-summary')?.textContent?.trim()==='1 matching reference','Singular result count');
  [...document.querySelectorAll('button')].find(b=>b.textContent?.includes('‹ Reference Library'))!.click();
  await wait(()=>!![...document.querySelectorAll('.entry-group')].find(b=>b.textContent?.startsWith('IELTS')),'Exam topics home');
  ([...document.querySelectorAll('.entry-group')].find(b=>b.textContent?.startsWith('IELTS')) as HTMLButtonElement).click();
  await wait(()=>input().placeholder.includes('Task 1'),'IELTS search cue');
  [...document.querySelectorAll('button')].find(b=>b.textContent?.includes('‹ Reference Library'))!.click();
  await wait(()=>!![...document.querySelectorAll('.entry-group')].find(b=>b.textContent?.startsWith('TOEFL iBT')),'Exam topics home');
  ([...document.querySelectorAll('.entry-group')].find(b=>b.textContent?.startsWith('TOEFL iBT')) as HTMLButtonElement).click();
  await wait(()=>input().placeholder.includes('email'),'TOEFL search cue');
  out.textContent='PASS_SEARCH_FILTERS';
 }else if(phase==='v2'){
  assert(count('irregular_verbs')===191&&count('writing_connectors')===42&&count('frequency_expressions')===11,'Preserve corpus');
  await search('did');await wait(()=>first()==='do','V2');
  await search('abode');await wait(()=>first()==='abide','V3');await open('REF2-IRR-016');
  assert(document.querySelector('.detail')?.textContent?.includes('obey or follow')&&document.querySelector('.detail')?.textContent?.includes('They abided by the agreement.'),'Targeted meaning delta and example');await back();
  await search('gotten');await wait(()=>first()==='get','variant');await search('learnt');await wait(()=>first()==='learn','variant');await search('');await select('Reference type','irregular_verbs');
  assert(document.querySelectorAll('.result').length===25,'Bounded initial page');await select('Filter irregular verbs by initial letter','W');
  assert([...document.querySelectorAll('.ref2-open')].every(e=>e.textContent?.toLowerCase().startsWith('w')),'Initial filter');
  out.textContent='PASS_V2_REVIEWED_REFERENCE_191';
 }else if(phase==='wave2'){
  assert(count('grammar_comparisons')===20&&count('writing_toolkit')===10,'Preserve 30');
  await search('has been reading');await select('Reference type','grammar_comparisons');await open('REF2-GRM-004');assert(document.querySelector('.detail')?.textContent?.includes('Watch out'),'caution');await back();await select('Reference type','writing_toolkit');await search('paraphrase');await open('REF2-WTK-009');assert(document.querySelector('.detail')?.textContent?.includes('Self-check'),'self check');
  out.textContent='PASS_W2_GRAMMAR_WRITING_30';
 }else if(phase==='wave3'){
  assert(count('phrasal_verbs')===9&&count('collocations')===10&&count('word_families')===5,'Preserve specialist counts');
  await search('put it off');await select('Reference type','phrasal_verbs');await open('REF3-PHR-002');assert(document.querySelector('.detail')?.textContent?.includes('Self-check'),'source self check');await back();
  await select('Reference type','all');await search('explain me the rule');await select('Reference type','word_families');assert(!!first(),'usage warning searchable');
  out.textContent='PASS_W3_CROSS_SKILL_35';
 }else if(phase==='wave4'){
  assert(count('degree_expressions')===10&&count('preposition_patterns')===10&&count('writing_functions')===5&&count('reading_strategies')===10&&count('listening_strategies')===10,'Preserve specialist counts');
  await search('very vs too');await open('REF4-DEG-001');assert(document.querySelector('.detail')?.textContent?.includes('Compare')&&document.querySelector('.detail')?.textContent?.includes('Self-check'),'Compare and check remain');
  out.textContent='PASS_W4_DEGREE_USAGE_35';
 }else if(phase==='r3'){
  assert(r3CardEntries.length===347&&r3Topics.length===14&&Object.keys(r3GrammarIndex).length===76&&r3CardLinks.length===27,'Source projection counts');
  assert(!REFERENCE_ENTRIES.some(e=>e.id===r3LinkSupplement.id||e.id==='REF-R3B02-CON-02'),'No fake Notebook ID for linked card');
  const button=(prefix:string)=>[...document.querySelectorAll('button')].find(b=>b.textContent?.trim().startsWith(prefix)) as HTMLButtonElement|undefined;
  const click=async(prefix:string)=>{const b=button(prefix);assert(b,'Missing '+prefix);b!.click();await new Promise(r=>setTimeout(r,75))};
  await click('Grammar & Usage');await click('Frequency expressions');
  assert([...document.querySelectorAll('.ref2-open')].slice(0,8).map(b=>b.textContent).join('|')==='always|usually|often|sometimes|occasionally|rarely|hardly ever|never','Qualitative order');
  await open('REF2-FRQ-001');assert(!!document.querySelector('dialog[open]'),'Native modal open');
  await click('Next');assert(document.querySelector('#reference-dialog-title')?.textContent==='usually','Next result');
  await back();
  await click('‹ Reference Library');await click('Grammar & Usage');await click('Grammar index');
  assert(document.querySelectorAll('.ref3-index tbody tr').length===76,'76 current Grammar rows');
  await click('have vs have got');assert(document.querySelector('#reference-dialog-title')?.textContent==='have vs have got','Approved crosslink');await back();
  await click('‹ Reference Library');await click('Words & Phrases');await click('Lesson vocabulary');
  await click('Travel & directions');assert(document.querySelector('.result-summary')?.textContent?.startsWith('23 matching lesson cards'),'Source topic count');
  await search('excuse me');await open('VOC-A1-03-CARD-12');
  assert(document.querySelector('.detail')?.textContent?.includes('Excuse me often gets attention politely'),'LINK supplement displayed in source card');
  assert(!document.querySelector('dialog button[aria-label^="Save "]'),'Source card cannot acquire faux REF save');
  await back();
  await click('‹ Reference Library');await click('IELTS');await click('Vocabulary & language');await click('Browse all');
  await search('fluctuate');await open('REF-R3B01-EXL-03');assert(document.querySelector('dialog[open]'),'IELTS Task 1 language lookup');
  const saveButton=document.querySelector<HTMLButtonElement>('dialog button[aria-label^="Save "]')!;
  saveButton.click();await wait(()=>loadStudyNotebook(localStorage).cards.some(c=>c.referenceId==='REF-R3B01-EXL-03'),'persist new canonical ID');
  await wait(()=>!!document.querySelector('dialog button[aria-pressed=true]'),'Save state synchronized');
  document.querySelector<HTMLButtonElement>('dialog button[aria-label^="Remove "]')!.click();await wait(()=>!loadStudyNotebook(localStorage).cards.some(c=>c.referenceId==='REF-R3B01-EXL-03'),'remove new canonical ID');await back();
  await click('‹ Reference Library');
  await click('Communication');
  for(const collection of r3CommunicationCollections){
   await click(collection.title);
   const rendered=[...document.querySelectorAll('.result .ref2-open')].map(b=>b.id.replace('reference-open-',''));
   assert(rendered.length===collection.entryIds.length&&collection.entryIds.every(id=>rendered.includes(id)),'Exact collection pointers '+collection.title);
   await click('Communication');
  }
  await click('Suggest, arrange and negotiate');
  await open('REF-R3B03-WFN-01');
  document.querySelector<HTMLButtonElement>('dialog button[aria-label^="Save "]')!.click();
  await wait(()=>loadStudyNotebook(localStorage).cards.some(c=>c.referenceId==='REF-R3B03-WFN-01'),'B03 stored');
  await back();await open('VOC-A2-06-CARD-05');
  assert(!document.querySelector('dialog button[aria-label^="Save "]'),'Communication source card read-only');
  await back();await click('‹ Reference Library');await click('Grammar & Usage');await click('Grammar index');
  assert(!document.querySelector('.ref3-index tbody')?.textContent?.includes('Lesson only')&&Object.values(r3GrammarIndex).every(ids=>ids.length),'All 76 Grammar rows linked');
  out.textContent='PASS_R3_REVIEWED_CUMULATIVE';
 }else if(phase==='catalog'||phase==='missing'){
  await search('Past simple vs present perfect');await open('REF2-GRM-002');
  const b=[...document.querySelectorAll('.detail button')].find(x=>x.textContent==='Past simple and present perfect');
  if(phase==='catalog'){assert(b,'Exact catalog link');(b as unknown as HTMLButtonElement).click();assert(selection==='GRA-B1-01 grammar','Canonical callback');out.textContent='PASS_CATALOG_LINK'}
  else{assert(!b,'No fabricated links');out.textContent='PASS_MISSING_CATALOG'}
 }else if(phase==='visual'){out.textContent='PASS_VISUAL_READY'}else throw Error('Unknown phase');
})().catch(e=>out.textContent='FAIL '+String(e));
