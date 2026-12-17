'use strict';
// Non-importable technical projection; authored packets are immutable source.
// Supplemental rehearsals/transfers remain outside the Seed until renderer QA.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manifest={
  "3": {
    "batch": 3,
    "ref": "3f54445b02b434b169d0460b46c38a4ad772ee7e",
    "path": "content/batches/curriculum2-b2-batch03-r0.md",
    "blob": "17d7bb5bf0df464ab313b7dea5027289a3457c4e"
  },
  "4": {
    "batch": 4,
    "ref": "4a0e06953c2fa6dd9c3be9e81df6ce5cb5d87b99",
    "path": "content/batches/curriculum2-c1-c2-batch04-r0.md",
    "blob": "ef8b2f1e4c09348e8572b0bb3c92dcdb7854914c"
  },
  "5": {
    "batch": 5,
    "ref": "3b1b1f392d0af29a0030c9ba785ce34a504e0003",
    "path": "content/batches/curriculum2-advanced-reading-batch05-r0.md",
    "blob": "5263caca33aa011e55535ae8aeed48c54fc44e46"
  },
  "6": {
    "batch": 6,
    "ref": "4b9dabf837393cc249131d80ab8beb9185645cae",
    "path": "content/batches/curriculum2-lexical-range-batch06-r0.md",
    "blob": "2889ef1f93fa78312bd7d3d848a187f78b8e1f55"
  },
  "7": {
    "batch": 7,
    "ref": "2dccdbf124122ffd97902fbdd8bc1554d4ba6436",
    "path": "content/batches/curriculum2-c2-mediation-batch07-r0.md",
    "blob": "d36da90beaa232127364645876f0951f77dbb79e"
  },
  "8": {
    "batch": 8,
    "ref": "9b4d9ce9ee5aa0bc5b81e3126ae9f1d87ce62484",
    "path": "content/batches/curriculum2-a1-functional-vocabulary-batch08-r0.md",
    "blob": "110b039a8c815c868643c8b77d127f5601702e15"
  },
  "9": {
    "batch": 9,
    "ref": "520f0414ae2c328811039e1413010757852500d4",
    "path": "content/batches/curriculum2-a1-descriptions-batch09-r0.md",
    "blob": "7c0aa08ad91960d53567e7afc0de00613b936c9e"
  },
  "10": {
    "batch": 10,
    "ref": "4b9c055acf20e7a86c47c314e84e9ed74fdfaeea",
    "path": "content/batches/curriculum2-writing-genres-batch10-r0.md",
    "blob": "205dd9982a3fbe9b54498c796ca8124c2f3f4a74"
  },
  "11": {
    "batch": 11,
    "ref": "584f124f03138422d37e732b823a98478b149dfe",
    "path": "content/batches/curriculum2-c2-idiomatic-evaluation-batch11-r0.md",
    "blob": "590f1d1318b9743189e6b8934ed08a9ea082eaed"
  },
  "12": {
    "batch": 12,
    "ref": "0a64622d6de5ec922131932c3a555cf5183050b7",
    "path": "content/batches/curriculum2-b2-explanatory-listening-batch12-r0.md",
    "blob": "6e6e0f6c3229fc1379666899b9408d1985798f07"
  },
  "13": {
    "batch": 13,
    "ref": "acfb8cec55f4c75c7bbe152aba9f6509be417ddb",
    "path": "content/batches/curriculum2-b1-personal-reading-batch13-r0.md",
    "blob": "b6b16ecdfe1541b2755e499e23b41a6790c926e9"
  },
  "14": {
    "batch": 14,
    "ref": "4d74bcfa17785a1d66abc9068b203443da18d476",
    "path": "content/batches/curriculum2-b1-grammar-transfer-batch14-r0.md",
    "blob": "c4a029844ccd5fda0f325bc3593b51dcb3c96324"
  }
};
const digest=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const source=n=>{const m=manifest[n],s=read(m.path);assert.equal(digest(s),m.blob,m.path);return s};
const baseText=read('content/curriculum-1.41.0-candidate.json');
assert.equal(digest(baseText),'e3d8e8113f49af188cf3d99ea9184cb3b930067f');
const base=JSON.parse(baseText);
const delta=JSON.parse(read('content/batches/curriculum2-b1-batch02-integration.json'));
assert.equal(digest(read('content/batches/curriculum2-b1-batch02-integration.json')),'f7b432269d1c28396b870d1bd55d7372b32d49bc');
assert.equal(base.lessons.length,250);
const seed=structuredClone(base);
seed.schema_version='1.99.0';seed.status='CAPACITY_QA_ONLY_NOT_FOR_RELEASE';
const supports={},placement={},transfers=[],activities=[];
const unitMap=JSON.parse(read('content/sle-unit-navigation-map-v1.json'));
const unitCatalog=JSON.parse(read('content/sle-unit-catalog-v1.json'));
const units=new Set(unitCatalog.units.map(u=>u.id)),plannedNavigation={};
for(const group of Object.values(unitMap).filter(v=>v&&typeof v==='object')){
 for(const [id,unit] of Object.entries(group)){
  assert(!Object.hasOwn(plannedNavigation,id),id+' duplicate base navigation');
  assert(units.has(unit),unit);plannedNavigation[id]=unit;
 }
}
assert.equal(Object.keys(plannedNavigation).length,base.lessons.length);
for(const lesson of base.lessons)assert(plannedNavigation[lesson.id],lesson.id+' base navigation');
// Existing owner-accepted exact assets, not a runtime/rights register. The
// delivery gates still have to bind these digests to the released player.
const mediaReceipts={
 'C2-U07-TRANSFER-01':{receipt:'https://github.com/TMA2015/self-learning-english/issues/112#issuecomment-7795063531',mp3:'8a4f0c35bfa8ccb4addc221402982564ed70f9c9f21cb65b11f1091d6f0967ab',producer:'306bb87b8dd1784e332b1ec00e4ef01f312e21716a4cc9192b33c6829f47c621',sync:'f6375e0d11018d445ae5b09db1d0008e70341de74d67e491bfeb3bec0e98e55f',delivery:'NOT_INTEGRATED'},
 'AUD-LIS-B2-05':{receipt:'https://github.com/TMA2015/self-learning-english/issues/112#issuecomment-7801778173',mp3:'2e77b11888893f5d4e0d84c50e725a133e4973fed0887ff58fabb35e4ed7c577',producer:'6105290477e5bbf9e51ecd0f24c7e48af3a85335f06abb05bf723dbf83b823d9',sync:'b381aed40ca5e08c3e2570d05013f55cc9cf4f478104a594370966abd42862b3',duration:107.976,delivery:'NOT_INTEGRATED'}
};
const add=(lesson,unit,after)=>{
 assert(!seed.lessons.some(l=>l.id===lesson.id),lesson.id);
 const prev=after||seed.lessons.filter(l=>l.module===lesson.module&&l.cefr_target===lesson.cefr_target).at(-1)?.id;
 const i=seed.lessons.findIndex(l=>l.id===prev),j=seed.course.sequence.indexOf(prev);
 assert(i>=0&&j>=0,lesson.id+' insertion');
 seed.lessons.splice(i+1,0,lesson);seed.course.sequence.splice(j+1,0,lesson.id);
 assert(units.has(unit)&&unit.startsWith(lesson.cefr_target+'-'),lesson.id+' unit');
 plannedNavigation[lesson.id]=unit;placement[lesson.id]={unit,after:prev};activities.push(...lesson.activities);
};
for(const ins of delta.insertions)add(delta.lessons.find(l=>l.id===ins.id),ins.unit,ins.after);
const specs={
 5:['REA-B2-16','REA-C1-13','REA-C2-11'],6:['VOC-B2-05','VOC-C1-04'],8:['VOC-A1-05','VOC-A1-06'],9:['VOC-A1-07'],10:['WRI-B2-13','WRI-C1-08'],11:['VOC-C2-03'],12:['LIS-B2-05'],13:['REA-B1-12']
};
const tails={5:/^## 4\. Integration/m,6:/^## 3\. Objective contract/m,8:/^## 3\. Assessment/m,9:/^## Assessment boundary/m,10:/^## Assessment and integration/m,11:/^## Academic \/ implementation/m,12:/^## Media \/ evidence/m,13:/^## Academic \/ delivery/m};
const section=(s,start,end)=>{
 const a=s.match(start);assert(a,'missing section '+start);
 const rest=s.slice(a.index+a[0].length),b=rest.match(end);assert(b,'missing end '+end);return rest.slice(0,b.index).trim();
};
function parseMCQ(id,tag,prompt,body,feedback){
 const opts=[...body.matchAll(/^([A-D])\. (.+?)\s*$/gm)].map(m=>({id:m[1],text:m[2].trim()}));
 const key=body.match(/^Key: ([A-D])(?:\.|\s*$)/m)?.[1];
 assert.equal(opts.length,4,id);assert(key,id);
 assert(feedback,id);
 return {id,type:'single_choice',prompt,options:opts,answer:{correct_option_id:key},skill_tags:[tag],evidence_weight:1,feedback:{explanation_en:feedback}};
}
function parseShort(id,tag,prompt,body,feedback){
 const accepted=body.match(/Accepted answers: (\[[^\n]*?\])/);
 assert(accepted&&feedback,id);const a=JSON.parse(accepted[1]);assert.equal(a.length,1,id);
 return {id,type:'short_answer',prompt,answer:{accepted_answers:a,normalization:['trim','casefold','collapse_spaces','strip_terminal_punctuation']},skill_tags:[tag],evidence_weight:1,feedback:{explanation_en:feedback}};
}
function parseQuestions(s,id,modern){
 if(!modern){
  const ms=[...s.matchAll(/^\*\*([A-Z]{3}-[ABC][12]-\d+-Q\d+)\*\* \[([^\]]+)\] (.+)$/gm)];
  return ms.map((m,i)=>{const body=s.slice(m.index+m[0].length,ms[i+1]?.index??s.length);
   assert(m[1].startsWith(id+'-'),id);const feedback=body.match(/Feedback: ([^\n]+)/)?.[1]?.trim();
   return body.includes('Accepted answers:')?parseShort(m[1],m[2],m[3].trim(),body,feedback):parseMCQ(m[1],m[2],m[3].trim(),body,feedback);
  });
 }
 const ms=[...s.matchAll(/^#{3,4} ([A-Z]{3}-[ABC][12]-\d+-Q\d+)\s*$/gm)];
 return ms.map((m,i)=>{const body=s.slice(m.index+m[0].length,ms[i+1]?.index??s.length).trim();
  const meta=body.match(/^type: (single_choice|short_answer)\s*\nskill_tags: ([\w.]+)\s*\nevidence_weight: 1\s*\n/);
  assert(meta&&m[1].startsWith(id+'-'),m[1]);const content=body.slice(meta[0].length).trim();
  const end=content.search(meta[1]==='single_choice'?/^A\. /m:/^Accepted answers: /m);assert(end>0,m[1]);
  const prompt=content.slice(0,end).trim(),feedback=content.match(/^Post-submit feedback: (.+)$/m)?.[1]?.trim();
  return meta[1]==='short_answer'?parseShort(m[1],meta[2],prompt,content,feedback):parseMCQ(m[1],meta[2],prompt,content,feedback);
 });
}
for(const [n,ids] of Object.entries(specs).map(([n,ids])=>[Number(n),ids])){
 const packet=source(n),headings=ids.map(id=>{const m=packet.match(new RegExp('^#{1,2} (?:\\d+\\. |Lesson \\d+ — )?'+id+' — (.+)$','m'));assert(m,id);return m});
 for(let i=0;i<ids.length;i++){
  const id=ids[i],m=headings[i],module={VOC:'vocabulary',REA:'reading',WRI:'writing',LIS:'listening'}[id.slice(0,3)];
  const end=headings[i+1]?.index??packet.match(tails[n])?.index;assert(end>m.index,id);
  const block=packet.slice(m.index+m[0].length,end).trim(),meta=block.match(/^Primary Unit: ([ABC][12]-U\d+)/m);assert(meta,id);
  const unit=meta[1],mins=block.match(/(?:Suggested|Estimated(?: time:)?)[^\n]*?(\d+)–(\d+) minutes/);assert(mins,id);
  const core=n>=11||n===10;let teaching,questions,post,asset,recall=[],objective,prePractice='';
  if(n===5){
   teaching=section(block,/^### Learn\s*$/m,/^### Independent reading/m);
   const title=block.match(/^### Independent reading — (.+)$/m)[1];
   const body=section(block,/^### Independent reading — .+$/m,/^### Independent objective practice/m);
   asset={reading_asset:{id:'SRC-'+id,title,body,display_to_learner:true}};
   questions=section(block,/^### Independent objective practice.*$/m,/^### Fresh unassessed transfer/m);
   post=block.slice(block.search(/^### Fresh unassessed transfer/m)).trim();
  }else if(n===10){
   teaching=section(block,/^### (?:Learn — )?CORE-1.*$/m,/^### CORE-3/m);
   const task=section(block,/^### CORE-3.*$/m,/^### CORE-4/m);
   const label=task.indexOf('Activity contract (reviewer/engineering metadata):');assert(label>0,id);
   const prompt=task.slice(0,label).trim(),tags=task.match(/^- skill_tags: (.+)$/m)[1].split(', '),
    rubric=task.match(/^- rubric_id: (.+)$/m)[1],w=task.match(/word_range_guidance: min (\d+), max (\d+), not_a_quality_score: true/);
   assert(w,id);questions=[{id:id+'-Q1',type:'extended_response',prompt,answer:null,feedback:{pending_message:'UNASSESSED — trusted review pending. No automatic quality grade or CEFR certification.'},skill_tags:tags,evidence_weight:0,rubric_id:rubric,review_mode:'assisted_ai_or_human',word_range_guidance:{min:+w[1],max:+w[2],not_a_quality_score:true}}];
   post=block.slice(block.search(/^### CORE-4/m)).trim();
  }else if(core){
   teaching=section(block,/^## CORE-1.*$/m,/^## CORE-3/m);
   if(n===11){
    const b=teaching.search(/^### 4\. Guided recall/m);assert(b>0,id);
    const k=teaching.indexOf('Optional Vietnamese',b);assert(k>b,id);
    recall.push(teaching.slice(b,k).trim());teaching=teaching.slice(0,b)+teaching.slice(k);
   }
   if(n===12){
    prePractice=section(block,/^### Learner-facing pre-playback situation \(only\)\s*$/m,/^### Exact assessed source/m);
    const spoken=section(block,/^BEGIN EXACT SPOKEN SCRIPT\s*$/m,/^END EXACT SPOKEN SCRIPT/m);
    asset={audio_asset:{id:'AUD-'+id,language:'en',roles:['narrator'],source_text:spoken,transcript_reveal:'after_submission',requires_real_playback:true,fallback:'If real audio playback is unavailable, do not score Listening or reveal the transcript.'}};
   }
   if(n===13){
    const body=section(block,/^### Assessed text — original fictional email\s*$/m,/^### Six independent objective items/m);
    asset={reading_asset:{id:'TXT-'+id,title:'I went to that Saturday group!',body,display_to_learner:true}};
   }
   questions=section(block,/^## CORE-3.*$/m,/^## CORE-4/m);
   post=block.slice(block.search(/^## CORE-4/m)).trim();
  }else{
   teaching=section(block,/^### Learn.*$/m,/^### Independent practice/m);
   questions=section(block,/^### Independent practice.*$/m,/^### (?:Post-attempt repair|Fresh use and repair)/m);
   post=block.slice(block.search(/^### (?:Post-attempt repair|Fresh use and repair)/m)).trim();
  }
  const vi=teaching.match(/Optional Vietnamese[^:\n]*: (.+)$/m);
  assert(vi,id+' VI help');
  teaching=teaching.replace(vi[0],'').trim();
  teaching=teaching.replace(/^(?:Guided recall before[^\n]*|Try from memory[^\n]*|\*\*Guided repair[^\n]*)$/gm,l=>{recall.push(l);return ''}).trim();
  assert(!/Reveal (?:separately )?after trying:|then reveal:|Reveal after attempting:/i.test(teaching),id+' pre-task reveal');
  const firstGoal=block.match(/^(?:Objectives|Goal): (.+)$/m)?.[1];
  objective=firstGoal||teaching.split(/\n\s*\n/).filter(p=>/^You will|^Write |^When someone|^A reviewer|^A personal/i.test(p)).at(0);
  assert(objective,id+' goal');
  const qq=Array.isArray(questions)?questions:parseQuestions(questions,id,core);
  const expected=module==='writing'?1:module==='vocabulary'?8:6;
  assert.equal(qq.length,expected,id);assert.deepEqual(qq.map(q=>q.id),Array.from({length:expected},(_,j)=>id+'-Q'+(j+1)));
  const lesson={id,module,cefr_target:id.split('-')[1],title:m[1].trim(),estimated_minutes:Math.ceil((+mins[1]+ +mins[2])/2),objectives:[objective],explanation:{en:teaching,vi:vi[1].trim()},examples:[],...asset,activities:qq};
  supports[id]={batch:n,sourceBlob:manifest[n].blob,placement:unit,guidedRecall:recall,prePractice,postAttempt:post,evidence_weight:0,oral_proficiency_weight:0,delivery:'NOT_INTEGRATED'};
  add(lesson,unit);
 }
}
for(const n of [3,4,7,14]){
 const s=source(n);const ids={3:['B2-U08-TRANSFER-01','B2-U10-TRANSFER-01'],4:['C1-U09-TRANSFER-01','C2-U09-TRANSFER-01'],7:['C2-U07-TRANSFER-01'],14:['B1-U05-TRANSFER-01']}[n];
 // Source stays in repository; references not projected into the scored Seed.
 for(const id of ids){assert(s.includes(id),id);transfers.push({id,batch:n,path:manifest[n].path,blob:manifest[n].blob,evidence_weight:0,oral_proficiency_weight:0,delivery:'NOT_INTEGRATED'});}
}
assert.equal(seed.lessons.length,265);assert.equal(seed.lessons.flatMap(l=>l.activities).length,1678);
assert.equal(activities.length,92); // B02 + later: 12 + 80
assert.equal(activities.filter(a=>a.evidence_weight===1).length,90);
assert.equal(activities.filter(a=>a.evidence_weight===0).length,2);
assert.equal(new Set(seed.course.sequence).size,265);
assert.equal(Object.keys(plannedNavigation).length,265);
assert.equal(new Set(Object.values(plannedNavigation)).size,60);
assert.equal(new Set(seed.lessons.flatMap(l=>l.activities.map(a=>a.id))).size,1678);
assert.deepEqual(seed.lessons.filter(l=>base.lessons.some(b=>b.id===l.id)),base.lessons);
assert.deepEqual(seed.course.sequence.filter(id=>base.course.sequence.includes(id)),base.course.sequence);
// Pin key order for the approved source tranche; preserve authored tags,
// including B08's four collocation retrieval items (not word formation).
const approvedKeys={
 'REA-B1-11':['C','A','B','B','C','A'],'LIS-B1-09':['A','B','B','C','A','C'],
 'REA-B2-16':['B','D','A','C','B','D'],'REA-C1-13':['A','D','B','C','A','D'],'REA-C2-11':['C','A','D','B','C','A'],
 'VOC-B2-05':['C','A','D','B','A','C','absorbent','absorption'],'VOC-C1-04':['B','D','A','C','B','D','amplification','susceptibility'],
 'VOC-A1-05':['B','D','A','C','B','D','bottle','slice'],'VOC-A1-06':['A','C','D','B','C','A','read','play'],
 'VOC-A1-07':['B','D','A','C','D','B','straight','helpful'],'VOC-C2-03':['C','A','D','B','A','C','gild','touch'],
 'LIS-B2-05':['D','B','C','A','B','D'],'REA-B1-12':['D','B','A','C','D','B']
};
for(const [id,keys] of Object.entries(approvedKeys)){
 const lesson=seed.lessons.find(l=>l.id===id);
 assert.deepEqual(lesson.activities.map(q=>q.answer?.correct_option_id??q.answer?.accepted_answers?.[0]),keys,id);
 if(id==='VOC-A1-05'||id==='VOC-A1-06')for(const q of lesson.activities.slice(6))assert.deepEqual(q.skill_tags,['vocabulary.collocations']);
}
for(const [id,rubric,min,max] of [['WRI-B2-13','RUBRIC-WRITING-B2',200,260],['WRI-C1-08','RUBRIC-WRITING-C1',300,380]]){
 const q=seed.lessons.find(l=>l.id===id).activities[0];
 assert.equal(q.answer,null);assert.equal(q.evidence_weight,0);assert.equal(q.rubric_id,rubric);
 assert.deepEqual(q.word_range_guidance,{min,max,not_a_quality_score:true});
}
// Optional exact-file readback of accepted B12 export; no re-listening or
// activation. The immutable receipt is authoritative when files are absent.
const mediaArg=process.argv.find(x=>x.startsWith('--verify-b12-media='));
if(mediaArg){
 const dir=mediaArg.slice('--verify-b12-media='.length),r=mediaReceipts['AUD-LIS-B2-05'];
 for(const [file,hash] of [['lis-b2-05.mp3',r.mp3],['lis-b2-05.json',r.producer],['lis-b2-05.sync.json',r.sync]])
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,file))).digest('hex'),hash,file);
 const producer=JSON.parse(fs.readFileSync(path.join(dir,'lis-b2-05.json'),'utf8'));
 const spoken=seed.lessons.find(l=>l.id==='LIS-B2-05').audio_asset.source_text;
 assert.equal(producer.script.text.replace(/\s+/g,' ').trim(),spoken.replace(/\s+/g,' ').trim());
 console.log('B12 exact accepted export and script readback: PASS (delivery not integrated)');
}
const out=path.join(root,'.sites-runtime/curriculum2-stage3');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'capacity-fixture.json'),JSON.stringify(seed));
fs.writeFileSync(path.join(out,'staging-wrapper.json'),JSON.stringify({status:'NOT_IMPORTABLE_NOT_RELEASED',importAuthorized:false,releaseAuthorized:false,sourceManifest:manifest,placement,plannedNavigation,supports,transfers,mediaReceipts,baseDelta:'content/batches/curriculum2-b1-batch02-integration.json'},null,2));
console.log(JSON.stringify({status:'CAPACITY_FIXTURE_ONLY',lessons:265,activities:1678,objectiveNewAfterBatch01:90,writingNew:2,transfers:transfers.length,supports:Object.keys(supports).length}));
