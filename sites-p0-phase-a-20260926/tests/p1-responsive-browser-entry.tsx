import React from 'react';
import {createRoot} from 'react-dom/client';
import {ReferenceLibrary} from '../app/reference-library';
import {AnyTopicWritingReview} from '../app/any-topic-writing-review';
import type {Catalog} from '../app/foundation';
const params=new URL(location.href).searchParams;
const width=Number(params.get('width')??320);
const mode=params.get('mode');
const status=document.getElementById('sle-test-result')!;
const fail=(s:string):never=>{throw Error('P1_RESPONSIVE '+s)};
const check=(yes:unknown,s:string)=>{if(!yes)fail(s)};
const wait=async(fn:()=>boolean,s:string)=>{
 for(let i=0;i<240;i++){if(fn())return;await new Promise(r=>setTimeout(r,35))}
 fail('timeout '+s);
};
const cssBox=(e:Element)=>e.getBoundingClientRect();
(async()=>{
 check([320,768].includes(width),'unexpected width');
 document.documentElement.style.width=width+'px';
 document.body.style.width=width+'px';
 document.body.style.margin='0';
 const app=document.getElementById('app')!;
 app.style.width=width+'px';
 const catalog={version:'TEST',imported:true,
 lessons:[{id:'GRA-A1-01',title:'Grammar practice',module:'grammar',cefr:'A1',minutes:10}],
 attempts:[],journey:{steps:[],title:'Test'},course:{sequence:[]}} as unknown as Catalog;
 if(mode==='reference'){
  createRoot(app).render(<ReferenceLibrary catalog={catalog}
   onCatalog={()=>fail('unexpected API request')}
   onOpenLesson={()=>{}}/>);
  await wait(()=>!!document.querySelector('.ref2 .entry-group'),'Reference mounted');
  const root=document.querySelector('.ref2')!,categories=[...root.querySelectorAll('.entry-group')];
  check(categories.length===7,'Five General English and two exam categories');
  for(const category of categories){const rect=cssBox(category);check(rect.height>=40&&rect.right<=width+2&&!!category.textContent?.trim(),'Readable category button')}
  const filter=document.querySelector<HTMLInputElement>('input[type="search"]')!;
  check(!!filter&&cssBox(filter).right<=width+2,'Search field fits');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(filter,'eaten');filter.dispatchEvent(new Event('input',{bubbles:true}));
  await wait(()=>!!root.querySelector('.ref3-verbs'),'Verb forms visible in table');
  const grid=root.querySelector('.ref3-verbs')!;
  check(grid.querySelectorAll('tbody tr:first-child td').length===5&&[...grid.querySelectorAll('tbody tr:first-child td')].slice(0,3).every(td=>!!td.textContent?.trim())&&cssBox(grid).right<=width+2&&grid.scrollWidth<=grid.clientWidth+2,'All three forms fit without horizontal scroll');
  const cards=[...root.querySelectorAll('.result')];for(const card of cards)check(cssBox(card).right<=width+2,'Result card fits');
  const result={type:'reference',layoutWidth:width,actualViewport:window.innerWidth,categories:categories.length,visibleCards:cards.length,threeFormsFit:true};
  status.textContent='PASS_RESPONSIVE '+JSON.stringify(result);
 }else if(mode==='writing'){
  createRoot(app).render(<AnyTopicWritingReview/>);
  await wait(()=>!!document.querySelector('textarea[name="student-written-content"]'),
    'Writing shell mounted');
  const panel=document.querySelector('.any-topic-writing-review')!;
  check(cssBox(panel).right<=width+2,'Writing panel overflows '+width+'px layout');
  for(const field of document.querySelectorAll('.any-topic-writing-review textarea')){
   check(cssBox(field).right<=width+2,'Writing textarea overflows '+width+'px layout');
   check(cssBox(field).width>width*.6,'Writing textarea too narrow for use');
  }
  const buttons=[...document.querySelectorAll('.any-topic-writing-review button')] as HTMLButtonElement[];
  check(buttons.length>=3,'Save, clear and review actions should be available');
  for(const button of buttons)check(cssBox(button).right<=width+2,
   'Writing action extends beyond '+width+'px layout: '+button.textContent);
  check(!!panel.textContent?.includes('shared computer'),'Shared-browser warning must remain visible');
  status.textContent='PASS_RESPONSIVE '+JSON.stringify({
   type:'writing',layoutWidth:width,actualViewport:window.innerWidth,
   formsReadable:true,sharedDeviceNotice:true,realIPadSafari:'NOT_TESTED'});
 }else fail('unknown mode '+mode);
})().catch(e=>{status.textContent='FAIL '+String(e)+' '+String((e as Error).stack).slice(0,1100)});
