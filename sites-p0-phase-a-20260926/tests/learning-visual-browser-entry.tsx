import React from 'react';
import {createRoot} from 'react-dom/client';
import {LearningVisual} from '../app/learning-visual';
import {GrammarKnowledgeV23} from '../app/grammar-knowledge-v23';
import {ReadingKnowledgeV23} from '../app/reading-knowledge-v23';
import readingSource from '../content/reading-knowledge-v23.json';
import wave3b from '../content/grammar-knowledge-v23-wave3b-a2.json';
import wave1 from '../content/grammar-knowledge-v23-wave1.json';
import wave2 from '../content/grammar-knowledge-v23-wave2-a1.json';
import wave3a from '../content/grammar-knowledge-v23-wave3a-a2.json';
import wave4a from '../content/grammar-knowledge-v23-wave4a-b1.json';
import wave4b from '../content/grammar-knowledge-v23-wave4b-b1-b2.json';
import type {SeedLesson} from '../domain/academic';
import {RouteMap} from '../app/curriculum1-route-transfer';

// Synthetic specimens only, never added to lesson content or learner data.
const values=[{label:'Mon',value:40},{label:'Tue',value:64},{label:'Wed',value:50},{label:'Thu',value:82}];
function Specimens(){
 return <>
  <LearningVisual kind="knowledge" caption="Sentence structure · synthetic example">
   <div className="sle-v-grid">{[['Subject','She'],['Verb','reads'],['Object','books.']].map(([role,word])=><div key={role} className="sle-v-node sle-v-label"><span>{role}</span><strong>{word}</strong></div>)}</div>
  </LearningVisual>
  <RouteMap/>
  <LearningVisual kind="illustration" size="small" caption="Single object · synthetic example">
   <svg viewBox="0 0 96 96" className="sle-v-pictogram" role="img" aria-label="An open book">
    <path d="M12 24 Q30 18 48 28 Q66 18 84 24 L84 75 Q66 69 48 79 Q30 69 12 75 Z" fill="var(--sle-v-fill)" className="sle-v-stroke" style={{fill:'var(--sle-v-fill)'}}/>
    <path d="M48 28 V79" className="sle-v-stroke"/>
   </svg>
   <div className="sle-v-label" style={{textAlign:'center'}}>book</div>
  </LearningVisual>
  <LearningVisual kind="illustration" size="medium" caption="A small context scene · synthetic example">
   <svg viewBox="0 0 240 150" className="sle-v-graphic" role="img" aria-label="A cat sits under a table">
    <path d="M38 48 H202 V61 H38 Z M49 61 V129 H61 V61 M179 61 V129 H191 V61" className="sle-v-stroke" style={{fill:'var(--sle-v-fill)'}}/>
    <path d="M101 98 Q94 111 102 125 H139 Q148 111 135 98 M136 115 Q163 116 152 99" className="sle-v-stroke" style={{fill:'var(--sle-v-paper)'}}/>
    <path d="M101 96 V78 L113 86 Q120 83 127 86 L139 78 V96 Q137 111 120 111 Q103 111 101 96Z" className="sle-v-stroke" style={{fill:'var(--sle-v-fill)'}}/>
    <circle cx="113" cy="95" r="1.8" fill="var(--sle-v-ink)"/><circle cx="127" cy="95" r="1.8" fill="var(--sle-v-ink)"/><path d="M118 101 L120 103 L122 101" className="sle-v-stroke"/>
   </svg>
   <div className="sle-v-label" style={{textAlign:'center'}}>The cat is under the table.</div>
  </LearningVisual>
  <LearningVisual kind="data" size="wide" caption="Minutes of practice · synthetic data">
   <div className="sle-v-bars" role="group" aria-label="Minutes of practice, Monday to Thursday">{values.map(row=><div key={row.label} className="sle-v-bar-row"><span className="sle-v-label">{row.label}</span><span className="sle-v-bar-track" aria-hidden="true"><span className="sle-v-bar-fill" style={{width:row.value+'%'}}/></span><span className="sle-v-label">{row.value}</span></div>)}</div>
  </LearningVisual>
 </>;
}
const shell=document.getElementById('app')!,out=document.getElementById('sle-test-result')!;
const readingVisuals=[
 {id:'REA-A1-09',labels:['N ↑ · E →','Fountain','Station','Post office','Flower shop']},
 {id:'REA-A2-11',labels:['13:10 enter','13:25 ring during reading','13:40 introduction','14:05 interview','14:20 save']}
] as const;
function ReviewedReadingSpecimens(){
 return <>{readingVisuals.map(({id})=><div key={id} data-reading-lesson={id}><ReadingKnowledgeV23 lesson={{id,module:'reading',title:readingSource.lessons[id].title} as SeedLesson} version={readingSource.version} showVi={true}/></div>)}</>;
}
const approvedFlows=[
 {id:'GRA-A2-14',labels:['Condition','Result','If-clause → result clause']},
 {id:'GRA-A2-16',labels:['Noun','Identifying clause','Person or thing → who / which / that + verb']}
] as const;
const reviewedTimelines=[
 {id:'GRA-A2-08',variants:[{name:'interrupt',labels:['was watering','rang','PAST','NOW']},{name:'overlap',labels:['was knitting','was humming','PAST','NOW']}]},
 {id:'GRA-B1-01',variants:[{name:'past',labels:['bought','last autumn','PAST','NOW']},{name:'perfect',labels:['Result matters now','PAST','NOW']}]}
] as const;
const adaptiveFixtures=[
 {id:"GRA-A1-06",variant:"spatial-depth",description:"Yellow target in front of blue reference object",labels:["front","box"]},
 {id:"GRA-A1-06",variant:"spatial-depth",description:"Yellow target behind blue reference object",labels:["front","box"]},
 {id:"GRA-A1-12",variant:"memory-tiers",description:"Memory pyramid: AT clock times; ON days and dates; IN months and years, with conventional expressions",labels:["AT","clock times","ON","days & dates","IN","months, years, parts of day"]},
 {id:"GRA-A1-03",variant:"routine",description:"Repeated routine shown as events across Monday, Tuesday, Wednesday and Thursday, not a single event now",labels:["Mon","Tue","Wed","Thu","A repeated habit"]},
 {id:"GRA-A1-09",variant:"demonstrative",description:"Near: one shell this, three shells these. Farther: one shell that, three shells those.",labels:["You","Near · here","Farther · there","this","that","these","those"]},
 {id:"GRA-A2-01",variant:"habit-progress",description:"Repeated events on different days contrasted with an action around now",labels:["Repeated habit","Now","Activity in progress"]},
 {id:"GRA-A2-04",variant:"comparison",description:"Two columns compared and one tallest column in a group of three",labels:["Taller of two","Tallest in the group"]},
 {id:"GRA-A2-07",variant:"progress",description:"An ongoing activity around the present, with now inside the activity",labels:["Activity around now","NOW"]},
 {id:"GRA-B1-03",variant:"event-reference",description:"Earlier and later past events",labels:["Earlier event","Past reference","had + participle","past simple","Now"]},
 {id:"GRA-B1-06",variant:"condition",description:"Imagined condition and result",labels:["Imagined condition","if + past simple","Imagined result","would + base verb"]},
 {id:"GRA-B1-10",variant:"referent",description:"Defining selects one referent; non-defining adds information to a known referent",labels:["Identify which one","Add information","extra detail","defining"]},
 {id:"GRA-B2-01",variant:"modal-time",description:"Earlier event and present state on a timeline",labels:["Earlier event","Now","modal + have + V3","modal + base verb"]},
 {id:"GRA-B2-02",variant:"conditional-comparison",description:"Third conditional past to past and mixed conditional past to present",labels:["Third","unreal past","past result","Mixed","unreal past","present result"]}
];
const allGrammarEntries:Record<string,{title:string;baselineExplanation:string}>={...wave1.lessons,...wave2.lessons,...wave3a.lessons,...wave3b.lessons,...wave4a.lessons,...wave4b.lessons};
function ReviewedAdaptiveSpecimens(){
 return <>{[...new Set([...adaptiveFixtures.map(f=>f.id),'GRA-A1-05'])].map(id=>{
  const entry=allGrammarEntries[id];
  const lesson={id,module:'grammar',title:entry.title,explanation:{en:entry.baselineExplanation}} as SeedLesson;
  return <GrammarKnowledgeV23 key={id} lesson={lesson} version={wave1.source_curriculum_version} showVi={true}/>;
 })}</>;
}
function ReviewedTimelineSpecimens(){
 return <>{reviewedTimelines.map(({id})=>{
  const entry=wave1.lessons[id];
  const lesson={id,module:'grammar',title:entry.title,explanation:{en:entry.baselineExplanation}} as SeedLesson;
  return <GrammarKnowledgeV23 key={id} lesson={lesson} version={wave1.source_curriculum_version} showVi={false}/>;
 })}</>;
}
function ReviewedGrammarSpecimens(){
 return <>{approvedFlows.map(({id})=>{
  const entry=wave3b.lessons[id];
  const lesson={id,module:'grammar',title:entry.title,explanation:{en:entry.baselineExplanation}} as SeedLesson;
  return <GrammarKnowledgeV23 key={id} lesson={lesson} version={wave3b.source_curriculum_version} showVi={false}/>;
 })}</>;
}
const check=(value:unknown,message:string)=>{if(!value)throw Error(message)};
const rect=(e:Element)=>e.getBoundingClientRect();
const delay=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
const overlap=(a:DOMRect,b:DOMRect)=>a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5;
const luminance=(rgb:number[])=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const contrast=(a:string,b:string)=>{const rgb=(s:string)=>s.startsWith('#')?s.slice(1).match(/../g)!.map(x=>parseInt(x,16)):s.match(/\d+/g)!.slice(0,3).map(Number);const x=luminance(rgb(a)),y=luminance(rgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
(async()=>{
 createRoot(shell).render(<Specimens/>);
 for(let i=0;i<100&&!shell.querySelector('.sle-v-route');i++)await delay();
 check(shell.querySelectorAll('.sle-visual').length===5,'five representative specimens mounted');
 // Render the real reviewed grammar consumer on a separate host, then retain
 // the two actual rendered figures for the focused visual size checks.
 const host=document.createElement('div');document.body.appendChild(host);
 const grammarRoot=createRoot(host);grammarRoot.render(<><ReviewedGrammarSpecimens/><ReviewedTimelineSpecimens/><ReviewedAdaptiveSpecimens/></>);
 for(let i=0;i<100&&(host.querySelectorAll('.sle-v-flow').length<2||host.querySelectorAll('.sle-v-timeline').length<4||host.querySelectorAll('.sle-v-adaptive').length<13);i++)await delay();
 for(const {id,labels} of approvedFlows){
  const section=host.querySelector('[data-lesson-id="'+id+'"]');
  const figure=section?.querySelector('.sle-visual');
  check(figure&&JSON.stringify([...figure.querySelectorAll('.sle-v-label')].map(e=>e.textContent))===JSON.stringify(labels),'exact reviewed flow '+id);
  shell.appendChild(figure!.cloneNode(true));
 }
 const grammarScope=document.createElement('section');grammarScope.className='sle-gra02 sle-grammar-v23';
 for(const {id,variants} of reviewedTimelines){
  const lesson=host.querySelector('[data-lesson-id="'+id+'"]');
  const grid=document.createElement('div');grid.className='module-grid';
  for(const {name,labels} of variants){
   const timeline=lesson?.querySelector('.sle-v-timeline[data-variant="'+name+'"]');
   const figure=timeline?.closest('.sle-visual');
   check(figure&&JSON.stringify([...figure.querySelectorAll('.sle-v-label')].map(e=>e.textContent))===JSON.stringify(labels),'exact reviewed timeline '+name);
   const card=document.createElement('article');card.className='module-card';card.appendChild(figure!.cloneNode(true));grid.appendChild(card);
  }
  grammarScope.appendChild(grid);
 }
 const clonedAdaptiveFrames=new Set<Element>();
 for(const fixture of adaptiveFixtures){
  const lesson=host.querySelector('[data-lesson-id="'+fixture.id+'"]');
  const adaptive=[...lesson?.querySelectorAll('.sle-v-adaptive')??[]].find(e=>e.getAttribute('aria-label')===fixture.description);
  const figure=adaptive?.closest('.sle-visual');
  check(figure&&adaptive?.getAttribute('data-variant')===fixture.variant&&JSON.stringify([...figure.querySelectorAll('.sle-v-label')].map(e=>e.textContent).sort())===JSON.stringify([...fixture.labels].sort()),'exact reviewed adaptive labels '+fixture.description);
  const parent=figure!.closest('.diagram,.module-grid');
  check(parent,'existing teaching frame '+fixture.description);
  if(!clonedAdaptiveFrames.has(parent!)){clonedAdaptiveFrames.add(parent!);grammarScope.appendChild(parent!.cloneNode(true));}
 }
 // Retain the actual complete seven-card preposition grid and two-card
 // there-is/are grid, not artificial one-card desktop widths.
 const retainedContracts=[["GRA-A1-06","Yellow target in blue reference object"],["GRA-A1-06","Yellow target on blue reference object"],["GRA-A1-06","Yellow target under blue reference object"],["GRA-A1-06","Yellow target next to blue reference object"],["GRA-A1-06","Yellow target between blue reference object"],["GRA-A1-05","One fountain"],["GRA-A1-05","Two benches"]];
 const countGrid=host.querySelector('[data-lesson-id="GRA-A1-05"] .module-grid:has(svg[aria-label="One fountain"])');
 check(countGrid,'original count pictograms present');
 grammarScope.appendChild(countGrid!.cloneNode(true));
 for(const [id,description] of retainedContracts){
  const selector='svg[aria-label="'+description+'"]';
  check(host.querySelector('[data-lesson-id="'+id+'"] '+selector),'retained original diagram '+description);
  const svg=grammarScope.querySelector(selector);
  check(svg&&!svg.querySelector('text'),'retained text-free diagram '+description);
  svg!.setAttribute('data-retained-diagram','true');
 }
 shell.appendChild(grammarScope);
 grammarRoot.unmount();host.remove();
 const readingHost=document.createElement('div');document.body.appendChild(readingHost);
 const readingRoot=createRoot(readingHost);readingRoot.render(<ReviewedReadingSpecimens/>);
 for(let i=0;i<100&&readingHost.querySelectorAll('.sle-visual').length<2;i++)await delay();
 for(const {id,labels} of readingVisuals){
  const figure=readingHost.querySelector('[data-reading-lesson="'+id+'"] .sle-visual');
  check(figure&&JSON.stringify([...figure.querySelectorAll('.sle-v-label')].map(e=>e.textContent))===JSON.stringify(labels),'exact reviewed reading visual '+id);
  if(id==='REA-A2-11')check(figure?.querySelector('figcaption [lang="vi"]')?.textContent==='Sơ đồ thứ tự, không theo tỉ lệ.','preserve optional Vietnamese timeline caption');
  const readingScope=document.createElement('section');readingScope.className='sle-rea-v23';
  const card=document.createElement('div');card.className='sle-rea-card';readingScope.appendChild(card);card.appendChild(figure!.cloneNode(true));shell.appendChild(readingScope);
 }
 readingRoot.unmount();readingHost.remove();
 check(shell.querySelectorAll('.sle-visual').length===26,'26 specimens including 21 real reviewed lesson visuals');
 let cases=0;
 for(const viewport of [320,375,768,1024,1440])for(const scale of [1,2]){
  shell.style.width=viewport+'px';document.documentElement.style.fontSize=16*scale+'px';await delay();
  const figures=[...shell.querySelectorAll<HTMLElement>('.sle-visual')];
  check(shell.scrollWidth<=shell.clientWidth+1,'page content overflow '+viewport+'@'+scale);
  for(const f of figures){
   const cap=({small:320,medium:480,wide:640} as Record<string,number>)[f.dataset.size!]*scale;
   check(rect(f).width<=cap+1&&f.scrollWidth<=f.clientWidth+1,'frame size/overflow '+f.dataset.kind);
   const token=(name:string)=>getComputedStyle(f).getPropertyValue(name).trim();
   check(contrast(token('--sle-v-ink'),token('--sle-v-paper'))>=4.5&&contrast(token('--sle-v-ink'),token('--sle-v-fill'))>=4.5,'text contrast');
   check(contrast(token('--sle-v-line'),token('--sle-v-paper'))>=3&&contrast(token('--sle-v-line'),token('--sle-v-fill'))>=3,'graphic stroke contrast');
   for(const label of f.querySelectorAll<HTMLElement>('.sle-v-label')){
    check(parseFloat(getComputedStyle(label).fontSize)>=14*scale-.01,'label too small '+label.textContent);
    check(label.scrollWidth<=label.clientWidth+1&&label.scrollHeight<=label.clientHeight+1,'label clipped '+label.textContent);
   }
  }
  const places=[...shell.querySelectorAll('.sle-v-place')];
  check(places.length===6&&places.every((a,i)=>places.slice(i+1).every(b=>!overlap(rect(a),rect(b)))),'map overlap');
  const crossing=rect(shell.querySelector('.sle-v-crossing')!);
  const cx=crossing.x+crossing.width/2,cy=crossing.y+crossing.height/2;
  const destinationCenter=(selector:string)=>{const r=rect(shell.querySelector(selector)!);return [r.x+r.width/2,r.y+r.height/2]};
  const destinations=['.sle-v-nw','.sle-v-ne','.sle-v-sw','.sle-v-se'].map(destinationCenter);
  check(destinations.every(([x,y],i)=>(i%2===0?x<cx:x>cx)&&(i<2?y<cy:y>cy)),'map quadrant contract');
  const distances=destinations.map(([x,y])=>Math.hypot(x-cx,y-cy));
  check(Math.max(...distances)-Math.min(...distances)<2,'equal destination distance');
  const rows=[...shell.querySelectorAll('.sle-v-bar-row')];
  check(rows.length===4&&rows.every((r,i)=>{const track=rect(r.querySelector('.sle-v-bar-track')!),bar=rect(r.querySelector('.sle-v-bar-fill')!);return track.width>0&&Math.abs(bar.width/track.width-values[i].value/100)<.02}),'data bars match source values');
  const north=rect(shell.querySelector('.sle-v-map-north')!),west=rect(shell.querySelector('.sle-v-map-west')!),center=rect(shell.querySelector('.sle-v-map-center')!),east=rect(shell.querySelector('.sle-v-map-east')!);
  check(north.bottom<=center.top&&Math.abs(north.x+north.width/2-center.x-center.width/2)<1&&west.right<=center.left&&center.right<=east.left&&Math.abs(west.top-center.top)<1&&Math.abs(east.top-center.top)<1,'reading map directional contract');
  const eventRows=[...shell.querySelectorAll('.sle-v-event-list li')];
  check(eventRows.length===5&&eventRows.every((row,i)=>i===0||rect(eventRows[i-1]).bottom<=rect(row).top),'ordered event model');
  for(const flow of shell.querySelectorAll('.sle-v-flow')){
   const children=[...flow.children];
   check(children.length===3&&!overlap(rect(children[0]),rect(children[2])),'flow node overlap');
   const a=rect(children[0]),b=rect(children[2]);
   check(b.x>a.x||b.y>a.y,'flow reading order');
  }
  for(const timeline of shell.querySelectorAll('.sle-v-timeline'))for(const graphic of timeline.querySelectorAll('.sle-v-time-graphic')){
   check(Math.abs(rect(graphic).width-rect(timeline).width)<1,'timeline geometry and labels share width');
  }
  const findTimeline=(variant:string)=>shell.querySelector('.sle-v-timeline[data-variant="'+variant+'"]')!;
  // Check the actual rendered geometry, not an invented numerical timescale.
  const interrupted=findTimeline('interrupt'),interruptBar=rect(interrupted.querySelector('.sle-v-time-marks rect')!),interruptDot=rect(interrupted.querySelector('.sle-v-time-marks circle')!);
  check(interruptDot.x+interruptDot.width/2>interruptBar.left&&interruptDot.x+interruptDot.width/2<interruptBar.right,'short event inside background activity');
  const [barA,barB]=[...findTimeline('overlap').querySelectorAll('.sle-v-time-marks rect')].map(rect);
  check(barA.left<barB.left&&barA.right>barB.left&&barA.right<barB.right,'two partially overlapping actions');
  for(const name of ['past','perfect']){
   const t=findTimeline(name),dot=rect(t.querySelector('.sle-v-time-marks circle')!),nowMark=rect(t.querySelector('.sle-v-time-axis-shapes path:last-child')!);
   check(dot.right<nowMark.left,'past event before now '+name);
   if(name==='perfect'){const arc=rect(t.querySelector('.sle-v-time-marks path[stroke]')!);check(arc.left<=dot.right&&Math.abs(arc.right-nowMark.left)<Math.max(2,rect(t).width*.025),'past result connected toward now');}
  }
  const retained=[...shell.querySelectorAll<SVGSVGElement>('svg[data-retained-diagram]')];
  check(retained.length===7,'seven unchanged text-free diagrams');
  for(const s of retained){
   const b=s.getBBox(),v=s.viewBox.baseVal;
   check(b.width>0&&b.height>0&&b.x>=v.x-.01&&b.y>=v.y-.01&&b.x+b.width<=v.x+v.width+.01&&b.y+b.height<=v.y+v.height+.01,'retained original vector bounds '+s.getAttribute('aria-label'));
  }
  const spatial=[...shell.querySelectorAll('.sle-v-spatial-box')];
  check(spatial.length===2&&spatial.every((s,i)=>{const box=rect(s.querySelector('rect')!),dot=rect(s.querySelector('circle')!);return i===0?dot.top+dot.height/2<box.top:dot.top+dot.height/2>box.bottom}),'front/behind direction preserved');
  const adaptive=(variant:string)=>shell.querySelector('.sle-v-adaptive[data-variant="'+variant+'"]')!;
  const count=(e:Element,selector:string)=>e.querySelectorAll(selector).length;
  const demo=adaptive('demonstrative');
  check(count(demo,'.sle-v-near-panel .sle-v-count-strip:first-of-type circle')===1&&count(demo,'.sle-v-near-panel .sle-v-count-strip:last-of-type circle')===3&&count(demo,'.sle-v-far-panel .sle-v-count-strip:first-of-type circle')===1&&count(demo,'.sle-v-far-panel .sle-v-count-strip:last-of-type circle')===3,'demonstrative one vs three in each distance group');
  check(rect(demo.querySelector('.sle-v-near-panel')!).right<=rect(demo.querySelector('.sle-v-far-panel')!).left+.5,'near/far reading order');
  check(count(adaptive('routine'),'.sle-v-routine-dot')===4,'four repeated routine markers');
  const tiers=[...adaptive('memory-tiers').querySelectorAll('.sle-v-memory-tier')].map(rect);
  check(tiers.length===3&&tiers[0].width<tiers[1].width&&tiers[1].width<tiers[2].width,'memory tier widths');
  const comparison=adaptive('comparison'),groups=[...comparison.querySelectorAll('.sle-v-diagram-panel')].map(e=>[...e.querySelectorAll('rect')].map(rect));
  check(groups.length===2&&groups[0].length===2&&groups[1].length===3&&groups.every(g=>g.every((r,i)=>i===0||r.height>g[i-1].height)),'comparative/superlative geometry');
  for(const kind of ['habit-progress','progress']){
   const a=adaptive(kind),bar=a.querySelector('rect')!,centerMark=[...a.querySelectorAll('path')].at(-1)!;
   const br=rect(bar),mr=rect(centerMark);check(br.left<mr.left&&mr.left<br.right,'now inside ongoing activity '+kind);
  }
  for(const fig of shell.querySelectorAll('.sle-v-adaptive'))for(const seq of fig.querySelectorAll('.sle-v-sequence')){
   const cells=[...seq.querySelectorAll('.sle-v-sequence-cell')].map(rect);
   check(cells.every((r,i)=>i===0||(!overlap(r,cells[i-1])&&(r.left>cells[i-1].left||r.top>cells[i-1].top))),'adaptive sequence reading order');
  }
  cases++;
 }
 out.textContent='PASS_SLE_LEARNING_VISUAL_'+cases;
})().catch(e=>{out.textContent='FAIL '+(e instanceof Error?e.message:String(e));console.error(e)});
