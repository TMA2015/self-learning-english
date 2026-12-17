'use strict';
// Deterministic projections of exact reviewed source packets; no scored items or new learner store.
const assert=require('node:assert/strict');
const clean=s=>s.trim().replace(/\n---\s*$/,'').trim();
const slice=(s,a,b)=>{const x=s.indexOf(a);assert(x>=0,a);const y=b?s.indexOf(b,x+a.length):s.length;assert(y>x,b);return clean(s.slice(x,y));};
const block=(s,a,b)=>slice(s,a,b);
const split=(s,marker)=>{const i=s.indexOf(marker);assert(i>0,marker);return [clean(s.slice(0,i)),clean(s.slice(i))]};
const noMeta=s=>clean(s.replace(/\n(?:Guided transfer metadata:|Fresh guided transfer is evidence_weight:|Both open sections are teaching\/repair,).*$/s,''));
function projectSupports(wrapper){
 const markers={'REA-B2-16':'Then compare with this model after attempting:', 'REA-C1-13':'Post-attempt comparison:', 'REA-C2-11':'Post-attempt comparison:', 'VOC-B2-05':'Post-attempt comparison,', 'VOC-C1-04':'Post-attempt comparison:', 'VOC-A1-05':'Possible response (show only after attempt):', 'VOC-A1-06':'Possible response', 'VOC-A1-07':'Possible response (show only after attempt):', 'VOC-C2-03':'Possible model (reveal only after learner attempt, not a unique key):', 'LIS-B2-05':'Possible model (after attempting; not a unique answer):', 'REA-B1-12':'Possible model (reveal only after attempting, not a unique correct wording):'};
 return Object.fromEntries(Object.entries(wrapper.supports).map(([id,s])=>{
  const recall=s.guidedRecall.map(g=>{const m=g.match(/(?:Reveal separately after trying:|Reveal after trying:|then reveal:|Reveal after attempting:)/i);assert(m,id+' recall');const [prompt,feedback]=split(g,m[0]);return {prompt,feedback};});
  let post;
  if(id.startsWith('WRI-'))post={prompt:'Review your submitted draft against the criteria below before revising it.',feedback:noMeta(s.postAttempt),savedWriting:true};
  else {let [prompt,feedback]=split(noMeta(s.postAttempt),markers[id]);let extra;if(id==='LIS-B2-05'){const [main,optional]=split(feedback,'Optional fresh written application');const [q,a]=split(optional,'then compare:');feedback=main;extra={prompt:q,feedback:a};}post={prompt,feedback,savedWriting:false,...(extra?{extra}:{})};}
  return [id,{sourceBlob:s.sourceBlob,batch:s.batch,unit:s.placement,recall,post,evidenceWeight:0,oralProficiencyWeight:0}];
 }));
}
function projectTransfers(wrapper,read,media){
 const get=n=>{const t=wrapper.transfers.find(t=>t.batch===n);return read(t.path).toString()};
 const b3=get(3),b4=get(4),b7=get(7),b14=get(14),result={};
 function add(id,title,teaching,context,steps,feedback,opts={}){
  const ref=wrapper.transfers.find(t=>t.id===id);assert(ref,id);assert(steps.length>0&&steps.every(s=>s.prompt.trim()&&s.fields.length));
  result[id]={id,unit:id.slice(0,6),title,sourceBlob:ref.blob,teaching,context,steps,feedback,evidenceWeight:0,oralProficiencyWeight:0,...opts};
 }
 const stepsFromTurns=(s,marker='**Turn ')=>{const parts=s.split(/(?=\*\*Turn [1-4] —)/);assert.equal(parts.length,5);return {context:clean(parts[0]),steps:parts.slice(1).map((p,i)=>({prompt:clean(p),fields:i===3&&s.includes('holding update')?['Internal status note','Public holding update']:['Your response'],allowAloud:i!==3}))}};
 const u8=block(b3,'### Your turn — welcoming visiting pupils','### Compare, repair');
 const [first,rest]=split(u8,'After rehearsing, reveal the next question:');const [second,third]=split(rest,'After responding, reveal the changed situation:');
 add('B2-U08-TRANSFER-01','Make a shared plan clear',block(b3,'### Learn the strategy','### Your turn — welcoming visiting pupils'),'', [first,second,third].map(prompt=>({prompt,fields:['Your response or rehearsal notes'],allowAloud:true})),block(b3,'### Compare, repair','Delivery contract:'));
 const b2u10=block(b3,'## 2. B2-U10','## 3. Reviewer questions');
 const b2teaching=block(b2u10,'### Learn the strategy','### Written source A');
 const b2written=block(b2u10,'### Written source A','### Spoken source B');
 const b2orientation=block(b2u10,'Learner orientation before listening:','Audio ID:');
 add('B2-U10-TRANSFER-01','Write a nature-trail guide using two sources',b2teaching,b2written,[{prompt:block(b2u10,'### Independent mixed-source task','### Feedback and revision'),fields:['Your nature-trail guide']}],block(b2u10,'### Feedback and revision','Delivery contract:'),{audio:media['B2-U10-TRANSFER-01'],orientation:b2orientation,revisionFields:['Source-fidelity correction or verified detail','Reason for improving a sentence or paragraph']});
 const c1=stepsFromTurns(block(b4,'### Your turn — a collaborative audio storytelling workshop','### Compare and repair'));
 add('C1-U09-TRANSFER-01','Keep a difficult conversation moving',block(b4,'### Learn: respond to the problem','### Your turn — a collaborative audio storytelling workshop'),c1.context,c1.steps,block(b4,'### Compare and repair','## 2. C2-U09'));
 const c2=stepsFromTurns(block(b4,'### Your turn — a community radio programme','### Feedback and repair'));
 add('C2-U09-TRANSFER-01','Reframe a disagreement without manufacturing consent',block(b4,'### Learn: preserve the disagreement','### Your turn — a community radio programme'),c2.context,c2.steps,block(b4,'### Feedback and repair','## 3. Shared delivery'));
 add('C2-U07-TRANSFER-01','Mediate information for two audiences',block(b7,'## 1. Learner goal and teaching','## 2. Independent task'),block(b7,'### Written source A','### Spoken source C'),[{prompt:block(b7,'## 3. Independent response instructions','## 4. Post-attempt comparison'),fields:['Technical briefing','Accessible visitor message','Mediation audit']}],block(b7,'## 4. Post-attempt comparison','## 5. Integration and media boundary'),{audio:media['C2-U07-TRANSFER-01'],orientation:block(b7,'Neutral orientation before listening:','### Written source A'),revisionFields:['Explain one important revision']});
 const b1first=block(b14,'### Source card','### Possible model');
 const [b1feedback,changed]=split(block(b14,'### Possible model','## 4. Formative/evidence'),'New fictional update — after the previous response:');
 const [changedPrompt,changedFeedback]=split(changed,'Compare after trying:');
 add('B1-U05-TRANSFER-01','Help plan a photo practice',block(b14,'## 2. Brief bridge','## 3. B1-U05-TRANSFER-01'),'', [{prompt:b1first,fields:['Your reply']}],b1feedback,{extra:{prompt:changedPrompt,feedback:changedFeedback}});
 assert.equal(Object.keys(result).length,6);return result;
}
module.exports={projectSupports,projectTransfers};
