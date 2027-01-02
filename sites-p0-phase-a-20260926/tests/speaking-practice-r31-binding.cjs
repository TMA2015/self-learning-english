'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out='.sites-runtime/speaking-practice-r31-binding';
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','domain/speaking-practice-r31.ts','domain/speaking-formative-r31.ts','domain/unit-guide-60.ts','domain/speaking-practice-voice.ts','--outDir',out,'--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--strict','--skipLibCheck'],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(root,out,'package.json'),'{"type":"commonjs"}');
const {speakingPracticeR31For}=require('../'+out+'/domain/speaking-practice-r31.js');
const {createContinuousCapture,selectVoice,defaultVoicePreference}=require('../'+out+'/domain/speaking-practice-voice.js');
const canonical=require('../content/curriculum-1.42.1-candidate.json'),assets=[require('../content/spe-pro-phase1-media.json'),...require('../content/spe-pro-phase2-media.json').assets],packet=require('../content/speaking-practice-r31.json');
let lessons=0,scenarios=0,roles=0,turns=0,mcq=0;
for(const l of canonical.lessons){
 const lesson={...l,curriculum1Projection:canonical.schema_version},a=assets.find(a=>a.lessonId===l.id),audio=a?{url:a.url,duration:a.duration}:null,bound=speakingPracticeR31For(lesson,canonical.schema_version,audio);
 if(l.module!=='speaking'){assert.equal(bound,null);continue}
 assert.ok(bound,l.id);assert.equal(bound.activity.id,packet.lessons[l.id].guided.id);assert.ok(l.activities.includes(bound.activity));assert.equal(speakingPracticeR31For(lesson,'1.42.0',audio),null);assert.equal(speakingPracticeR31For({...lesson,curriculum1Projection:undefined},canonical.schema_version,audio),null);assert.equal(speakingPracticeR31For(lesson,canonical.schema_version,{...audio,url:'/wrong.mp3'}),null);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public',a.url))).digest('hex'),bound.echo.sha);
 lessons++;scenarios+=bound.scenarios.length;for(const value of Object.values(bound.rolesByScenario)){roles+=Object.keys(value).length;turns+=Object.values(value).reduce((n,r)=>n+r.length,0)}mcq+=l.activities.filter(a=>a.type==='single_choice').length;
}
assert.deepEqual([lessons,scenarios,roles,turns,mcq],[6,24,48,122,27]);
// The exact reviewed 1.42.1 Speaking records are unchanged in each additive
// Grammar/Vocabulary successor. Require the real current binding, not a
// relabelled fixture or a generic future-version allowlist.
for(const version of ['1.43.0','1.43.1','1.43.2']){
 const candidate=require('../content/curriculum-'+version+'-candidate.json');assert.equal(candidate.schema_version,version);
 const ids=Object.keys(packet.lessons); const seen=candidate.lessons.filter(l=>l.module==='speaking');assert.deepEqual(seen.map(l=>l.id).sort(),ids.sort());
 let currentScenarios=0;
 for(const l of seen){
  const historical=canonical.lessons.find(x=>x.id===l.id);assert.deepEqual(l,historical,'retained source '+l.id+'@'+version);
  const a=assets.find(x=>x.lessonId===l.id),audio={url:a.url,duration:a.duration};
  const bound=speakingPracticeR31For({...l,curriculum1Projection:version},version,audio);
  const original=speakingPracticeR31For({...historical,curriculum1Projection:canonical.schema_version},canonical.schema_version,audio);
  assert.ok(bound,l.id+'@'+version);assert.deepEqual(bound,original,'all approved practice unchanged');
  assert.equal(speakingPracticeR31For({...l,curriculum1Projection:'1.42.1'},version,audio),null);
  assert.equal(speakingPracticeR31For({...l,curriculum1Projection:'1.43.5'},'1.43.5',audio),null);
  assert.equal(speakingPracticeR31For({...l,curriculum1Projection:version},version,{...audio,url:'/wrong.mp3'}),null);
  assert.equal(a.ownerAudioQA,'PASS');assert.equal(a.ownerWebsiteUse,'APPROVED_EXACT_SHA_ONLY');
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public',a.url))).digest('hex'),bound.echo.sha);
  currentScenarios+=bound.scenarios.length;
 }
 assert.equal(currentScenarios,24);
 console.log('PASS exact retained Speaking R3.1 binding '+version+' 6 lessons / 24 scenarios / 6 verified audio assets');
}

// New R2 exact role-play content, all six original activities/audio retained.
const r2=require('../content/curriculum-1.43.3-candidate.json'),cdSource=require('../content/curriculum-1.43.4-candidate.json');
for(const l of r2.lessons.filter(x=>x.module==='speaking')){
 const a=assets.find(x=>x.lessonId===l.id),audio={url:a.url,duration:a.duration};
 const bound=speakingPracticeR31For({...l,curriculum1Projection:r2.schema_version},r2.schema_version,audio);
 assert(bound,l.id);assert.deepEqual(bound.rolesByScenario,packet.lessons[l.id].roleplay);
 assert.deepEqual(l,canonical.lessons.find(x=>x.id===l.id));assert.equal(bound.scenarios.length,4);
 assert.equal(bound.echo.sha,a.sha256);
 const updated=cdSource.lessons.find(x=>x.id===l.id);assert.deepEqual(updated,l);assert.deepEqual(speakingPracticeR31For({...updated,curriculum1Projection:'1.43.4'},'1.43.4',audio),bound);
}
// The separately bound, zero-weight curriculum extension must not be imported as scored SeedActivities.
const {formativeEntries,formativeCatalog,formativeBinding,formativeLesson,formativeSupplement,formativeTextSupplement}=require('../'+out+'/domain/speaking-formative-r31.js');
const {unitGuideForCatalog}=require('../'+out+'/domain/unit-guide-60.js');
const formative=formativeEntries('1.42.1'),extra=formativeCatalog('1.42.1');
assert.equal(formativeEntries('1.42.0').length,0);
assert.equal(formativeLesson(extra[0].id,'1.42.0'),undefined);
assert.equal(extra.length,24);assert.equal(formative.length,28);assert.equal(formative.filter(x=>x.disposition==='optional-supplement').length,4);
assert.equal(formative.flatMap(x=>x.checks).length,96);assert.equal(formative.flatMap(x=>x.scenarios).length,29);
assert.equal(formative.flatMap(x=>x.scenarios).flatMap(s=>s.roles).length,58);
assert.equal(formative.reduce((n,x)=>n+Object.values(x.rolesByScenario).reduce((m,s)=>m+Object.values(s).reduce((k,r)=>k+r.length,0),0),0),204);
const oldIds=new Set(canonical.lessons.flatMap(l=>[l.id,...l.activities.map(a=>a.id)]));
const newIds=[...extra.map(l=>l.id),...formative.flatMap(x=>x.checks.map(q=>q.id)),...formative.flatMap(x=>x.scenarios.map(s=>s.id))];
assert.equal(new Set(newIds).size,newIds.length);assert(!newIds.some(x=>oldIds.has(x)));
for(const x of formative){
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'content/review-packets',x.sourceFile))).digest('hex'),x.sourceSha256);
 assert.equal(x.evidenceWeight,0);assert.equal(x.oralProficiencyWeight,0);
 if(!x.audio)continue;
 const binding=formativeBinding(x);assert(binding,x.workKey);assert.equal(binding.lesson.activities.length,0);assert.equal(binding.data.activity.evidence_weight,0);
 assert.equal(formativeBinding({...x,audio:{...x.audio,sha256:'0'.repeat(64)}}),null);
 assert.equal(formativeBinding({...x,audio:{...x.audio,url:'/wrong.mp3'}}),null);
 assert.equal(formativeBinding({...x,rolesByScenario:{}}),null);
 const b02=require('../media-staging/speaking-r31-20261227/AUDIO-ACCEPTANCE-B02.json'),b03=require('../media-staging/speaking-r31-20261227/AUDIO-ACCEPTANCE-B03.json');
 const acceptance=[...require('../media-staging/speaking-r31-20261227/AUDIO-ACCEPTANCE.json').batch.flatMap(b=>b.assets),...[b02,b03].flatMap(batch=>batch.assets.map(a=>({...a,ownerListeningQA:batch.ownerListeningQA,ownerWebsiteUse:batch.ownerWebsiteUse})))].find(a=>a.workKey===x.workKey);assert(acceptance&&acceptance.ownerListeningQA==='PASS'&&acceptance.ownerWebsiteUse==='APPROVED_EXACT_SHA_ONLY');assert.deepEqual(acceptance.mediaFiles,x.audio.sourceFiles);
 const media=fs.readFileSync(path.join(root,'public',x.audio.url.slice(1)));assert.equal(crypto.createHash('sha256').update(media).digest('hex'),x.audio.sha256);
 for(const [name,hash] of Object.entries(x.audio.sourceFiles))if(!name.endsWith('.mp3'))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'media-staging/speaking-r31-20261227',name))).digest('hex'),hash);
}
const all=canonical.lessons.map(l=>({id:l.id,title:l.title,module:l.module,cefr:l.cefr_target,minutes:l.estimated_minutes})).concat(extra);
const guide=unitGuideForCatalog(all,canonical.course.sequence,'1.42.1');
assert.equal(guide.mappedLessonCount,289);assert.equal(guide.units.length,60);assert.equal(guide.unmappedLessons.length,0);
assert.equal(formativeSupplement('A2-U05','1.42.1').lessonId,'SPE-A2-01');
assert.equal(formativeSupplement('B2-U08','1.42.1').lessonId,'B2-U08-TRANSFER-01');
for(const unit of ['C1-U09','C2-U09']){
 const task=unit+'-TRANSFER-01',x=formativeSupplement(unit,'1.42.1');
 assert(x&&!x.audio&&!x.checks.length&&!x.scenarios.length);
 assert.equal(formativeTextSupplement(unit,task,'1.42.1'),x.supplementTeaching);
 assert.equal(formativeTextSupplement(unit,'wrong-id','1.42.1'),null);
 assert.equal(formativeTextSupplement(unit,task,'1.42.0'),null);
 assert.equal(formativeBinding(x),null);
}
assert.equal(formativeTextSupplement('B2-U08','B2-U08-TRANSFER-01','1.42.1'),null);
assert.equal(formativeBinding(formativeLesson('SPE-C2-02','1.42.1')).data.contextAcrossSteps,true);
const currentFormative=formativeEntries('1.43.3'), currentPacket=require('../content/speaking-r31-formative-20261227-1.43.3.json');
assert.deepEqual(currentFormative,currentPacket.anchors);
assert.equal(currentFormative.length,formative.length);
assert.deepEqual(formativeCatalog('1.43.3'),extra);
const till=formativeLesson('SPE-A2-03','1.43.3');assert(till&&formativeBinding(till));assert(till.scenarios[0].shared[0].includes('Customer has not paid'));
assert(formativeLesson('SPE-A2-03','1.43.2').scenarios[0].shared[0].includes('printed receipt'));
const cd=formativeEntries('1.43.4');assert.deepEqual(cd,require('../content/speaking-r31-formative-20261227.json').anchors);assert.deepEqual(formativeCatalog('1.43.4'),extra);const pilot=formativeLesson('SPE-B2-06','1.43.4');assert.equal(pilot.scenarios.length,2);assert(formativeBinding(pilot));assert.equal(formativeLesson('SPE-B2-06','1.43.3').scenarios.length,1);
console.log('PASS formative Speaking 24 new/4 optional/96 checks/29 scenarios/204 turns/25 exact assets; 265 historic lesson sources retained');

const voices=[{name:'Compact',voiceURI:'compact',lang:'en-GB',localService:true},{name:'Enhanced',voiceURI:'enh',lang:'en-GB',localService:true},{name:'Premium',voiceURI:'prem',lang:'en-GB',localService:true},{name:'Google',voiceURI:'g',lang:'en-US',localService:false}];
assert.equal(selectVoice(voices,defaultVoicePreference,false).voice,undefined);
assert.equal(selectVoice(voices,defaultVoicePreference,true).voice.voiceURI,'prem');
assert.equal(selectVoice(voices,{...defaultVoicePreference,mode:'manual',voiceURI:'g'},false).voice.voiceURI,'g');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class Mock{static all=[];constructor(){Mock.all.push(this)}start(){}stop(){}abort(){this.aborted=true}result(...results){this.onresult?.({results})}end(){this.onend?.()}}
const res=(transcript,isFinal=true)=>({isFinal,0:{transcript}});
(async()=>{let text='',status=false;const c=createContinuousCapture(Mock,t=>text=t,a=>status=a);
 c.start('Existing','en-GB');let a=Mock.all.at(-1);assert(a.continuous&&a.interimResults);a.result(res('first'),res('in progress',false));assert.equal(text,'Existing first in progress');a.result(res('first'),res('second'));a.end();await sleep(270);let b=Mock.all.at(-1);assert.notEqual(a,b);b.result(res('third'));assert.equal(text,'Existing first second third');c.stop();b.result(res('third final'));b.end();assert(!status);assert.equal(text,'Existing first second third final');await sleep(270);assert.equal(Mock.all.at(-1),b);c.start('','en-GB');let d=Mock.all.at(-1);const late=d.onresult;c.dispose();late({results:[res('stale')]});assert(!text.includes('stale'));console.log('PASS R3.1 exact binding 6/24/48/122, canonical media, browser voice preference, STT final/restart/stop/dispose');})().catch(e=>{console.error(e);process.exitCode=1});
