import React from 'react';
import {createRoot} from 'react-dom/client';
import {ReferenceLibrary,REFERENCE_ENTRIES,REFERENCE_GROUPS} from '../app/reference-library';
import {referenceRank,availableRelatedLessons} from '../domain/reference-library';
import type {Catalog} from '../app/foundation';
const phase=new URL(location.href).searchParams.get('phase');
const out=document.getElementById('sle-test-result')!;
const assert=(x:unknown,m:string)=>{if(!x)throw Error(m)};
const wait=async(fn:()=>boolean,label:string)=>{for(let i=0;i<400;i++){if(fn())return;await new Promise(r=>setTimeout(r,25))}throw Error('Timeout '+label)};
const input=()=>document.querySelector<HTMLInputElement>('input[aria-label="Search references"]')!;
const search=async(v:string)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input(),v);input().dispatchEvent(new Event('input',{bubbles:true}));await wait(()=>!!document.querySelector('.result-summary'),'search renders')};
const select=async(label:string,v:string)=>{const e=document.querySelector('select[aria-label="'+label+'"]') as unknown as HTMLSelectElement;assert(e,label);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,75))};
const open=async(id:string)=>{const b=document.getElementById('reference-open-'+id);assert(b,'Expected result '+id);b!.click();await wait(()=>!!document.querySelector('.ref2 .detail'),'detail')};
const back=async()=>{[...document.querySelectorAll('button')].find(b=>b.textContent?.includes('Back to results'))!.click();await wait(()=>!!document.querySelector('.result-summary'),'return')};
const first=()=>document.querySelector('.ref2-open')?.textContent;
const count=(kind:string)=>REFERENCE_ENTRIES.filter(e=>e.kind===kind).length;
const catalog={version:'TEST',imported:phase!=='missing',lessons:[{id:'GRA-B1-01',title:'Past simple and present perfect',module:'grammar',cefr:'B1'},{id:'GRA-A1-01',title:'Unrelated grammar',module:'grammar',cefr:'A1'}],attempts:[],journey:{steps:[],title:'Test'}} as unknown as Catalog;
let selection='';
(async()=>{
 createRoot(document.getElementById('app')!).render(<ReferenceLibrary catalog={catalog} onCatalog={()=>{throw Error('Unexpected catalog fetch')}} onOpenLesson={(id,skill)=>{selection=id+' '+skill}}/>);
 await wait(()=>!!input(),'mounted');
 assert(REFERENCE_ENTRIES.length===772&&new Set(REFERENCE_ENTRIES.map(e=>e.id)).size===772,'Canonical unique 364 + 408');
 assert(REFERENCE_GROUPS.length===36&&REFERENCE_GROUPS.flatMap(g=>g.entries).length===454,'All 36 groups, 454 placements');
 assert(REFERENCE_GROUPS.flatMap(g=>g.entries).filter(e=>e.decision==='REUSE').length===46,'46 canonical reuse placements');
 assert(!document.querySelector('.ref2 .result'),'No eager full corpus');
 if(phase==='search'){
  await search('too');await wait(()=>!!first(),'search result');assert(first()!=='take','Exact word before incidental substring');
  await search('eaten');await select('CEFR level','A1');assert(first()==='eat','Exact untagged inflection pinned');
  assert(document.querySelector('.result-group')?.textContent?.includes('without a CEFR tag'),'honest CEFR group');
  await open('REF2-IRR-013');await back();assert(input().value==='eaten'&&(document.querySelector('[aria-label="CEFR level"]') as unknown as HTMLSelectElement)?.value==='A1','Back preserves state');
  await select('CEFR level','all');await search('DECLINE');await wait(()=>first()==='turn down','synonym');
  await select('Reference type','idioms');assert(document.querySelector('.result-summary')?.textContent?.startsWith('0 '),'Filter constrains alias');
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
  assert(document.querySelectorAll('.result').length===12,'Bounded initial page');await select('Filter irregular verbs by initial letter','W');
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
 }else if(phase==='catalog'||phase==='missing'){
  await search('Past simple vs present perfect');await open('REF2-GRM-002');
  const b=[...document.querySelectorAll('.detail button')].find(x=>x.textContent==='Past simple and present perfect');
  if(phase==='catalog'){assert(b,'Exact catalog link');(b as unknown as HTMLButtonElement).click();assert(selection==='GRA-B1-01 grammar','Canonical callback');out.textContent='PASS_CATALOG_LINK'}
  else{assert(!b,'No fabricated links');out.textContent='PASS_MISSING_CATALOG'}
 }else throw Error('Unknown phase');
})().catch(e=>out.textContent='FAIL '+String(e));
