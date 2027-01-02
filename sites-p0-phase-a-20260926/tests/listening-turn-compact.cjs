'use strict';
/** Compact owner-accepted speaker-turn Dictation; original audio and scored data untouched. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const load=(file)=>{
 const mod={exports:{}};
 const output=ts.transpileModule(read(file),{fileName:file,compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 vm.runInNewContext(output,{module:mod,exports:mod.exports,require:id=>{assert.equal(id,'../content/listening-dictation-verified-replay.json');return require(id)},Math,Set,Map,Number,String,Error,
  Float32Array,Uint8Array,URL,Object,Array},{timeout:2000});
 return mod.exports;
};
const dict=load('domain/listening-dictation.ts');
const audio=load('domain/listening-turn-replay.ts');
const manifest=require('../content/foundation-audio.json');
const lessons=[
 {id:'LIS-A1-03',turns:9,light:5,focus:9,filename:'LIS-A1-03-v1.mp3'},
 {id:'LIS-A2-01',turns:7,light:4,focus:7,filename:'LIS-A2-01-v2.mp3'},
 {id:'LIS-B1-01',turns:6,light:4,focus:6,filename:'LIS-B1-01-v2.mp3'}
];
for(const lesson of lessons){
 const source=manifest[lesson.id].source;
 assert.equal(dict.splitSpeakerTurns(source).length,lesson.turns);
 const meta=audio.ORIGINAL_TURN_ASSETS[lesson.id];
 assert.equal(meta.filename,lesson.filename);
 assert.equal(meta.sha256,manifest[lesson.id].sha256);
 assert.equal(meta.turnCount,lesson.turns);
 assert.equal(meta.duration,manifest[lesson.id].duration);
 assert.equal(audio.originalAssetMatchesUrl(lesson.id,manifest[lesson.id].url),true);
 assert.equal(audio.originalAssetMatchesUrl(lesson.id,'/foundation-audio/WRONG.mp3'),false);
 for(const mode of ['light','focus']){
  const sheet=dict.buildTurnDictationSheet(source,lesson.id,mode);
  const copy=dict.buildTurnDictationSheet(source,lesson.id,mode);
  assert.equal(JSON.stringify(sheet),JSON.stringify(copy),'No randomized client cloze answers');
  assert.equal(sheet.lines.length,lesson.turns);
  assert.equal(sheet.gaps.length,lesson[mode]);
  assert.equal(new Set(sheet.gaps.map(x=>x.lineId)).size,sheet.gaps.length,
   'One word maximum per speaker turn');
  assert(!sheet.gaps.some(x=>/^(?:A|B|Woman|Man|Host|Guest)$/i.test(x.answer)),
   'Speaker label must never become hidden answer');
  const byId=Object.fromEntries(sheet.gaps.map(g=>[g.id,g.answer]));
  const results=dict.checkDictationAnswers(sheet,byId);
  assert.equal(results.filter(x=>x.correct).length,sheet.gaps.length);
  assert.equal(dict.checkDictationAnswers(sheet,{})[0].correct,false);
  for(let i=0;i<sheet.lines.length;i++){
   const line=sheet.lines[i];
   const full=line.parts.map(p=>p.kind==='text'?p.text:byId[p.id]).join('');
   assert.equal(full,dict.splitSpeakerTurns(source)[i]);
   assert(/^\s*[A-Za-z]+:/.test(line.parts[0].text));
  }
 }
}
// R1 exact reviewed targets (test-only; no runtime answer bank).
const reviewed={
 "LIS-A1-05": {
  "w": [
   "seen",
   "dark",
   "flower",
   "fountain",
   "bench",
   "office",
   "scarf",
   "name",
   "helping"
  ],
  "light": [
   2,
   3,
   4,
   6,
   7
  ]
 },
 "LIS-A2-03": {
  "w": [
   "term",
   "costs",
   "thirty",
   "badminton",
   "racket",
   "music",
   "finishes",
   "easier",
   "Thursday"
  ],
  "light": [
   2,
   3,
   5,
   7,
   9
  ]
 },
 "LIS-A2-04": {
  "w": [
   "coast",
   "delayed",
   "lunchtime",
   "twelve",
   "direct",
   "route",
   "tickets",
   "platform",
   "station"
  ],
  "light": [
   2,
   3,
   4,
   5,
   8
  ]
 },
 "LIS-A2-06": {
  "w": [
   "noise",
   "wheel",
   "safe",
   "promise",
   "borrow",
   "fixed",
   "river",
   "bridge"
  ],
  "light": [
   1,
   2,
   6,
   8
  ]
 },
 "LIS-B1-04": {
  "w": [
   "garden",
   "available",
   "tight",
   "booked",
   "microphone",
   "clear",
   "questions",
   "noisy",
   "backup"
  ],
  "light": [
   2,
   4,
   5,
   8,
   9
  ]
 },
 "LIS-B1-05": {
  "w": [
   "equipment",
   "expensive",
   "condition",
   "reasonable",
   "Volunteers",
   "sharing",
   "calendar",
   "wasteful",
   "gardening"
  ],
  "light": [
   1,
   3,
   4,
   7,
   8
  ]
 },
 "LIS-B1-07": {
  "w": [
   "chemicals",
   "taken",
   "date",
   "natural",
   "certain",
   "reliable",
   "harmless",
   "possibility",
   "confirmed",
   "ignoring"
  ],
  "light": [
   1,
   3,
   6,
   7,
   9
  ]
 }
};
const curriculum=require('../content/curriculum-1.40.1-candidate.json');
const rights=require('../content/audio-rights-register.json').entries;
const crypto=require('node:crypto');
let extraCount=0,lightCount=0;
// Check the owner-accepted fixed boundaries against the same exact original recordings.
const {spawnSync,execFileSync}=require('node:child_process');
const ffmpegAvailable=spawnSync('ffmpeg',['-version'],{stdio:'ignore'}).status===0;
const turnReview=[];
for(const [id,row] of Object.entries(reviewed)){
 const source=curriculum.lessons.find(l=>l.id===id).audio_asset.source_text;
 const meta=dict.dictationDialogueExtension(id);
 const recording=[manifest[id],...(manifest[id].revisions??[])].find(m=>m.source===source);
 assert.equal(meta.url,recording.url);assert.equal(meta.duration,recording.duration);
 const right=rights.find(r=>r.asset_path==='public'+recording.url);
 assert.equal(right.release_clearance,'APPROVED');assert.equal(meta.sha256,right.sha256);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public'+recording.url))).digest('hex'),meta.sha256);
 assert.equal(dict.dictationPilotEligible(id,recording.url),true);
 assert.equal(dict.dictationPilotEligible(id,'/foundation-audio/wrong.mp3'),false);
 const approved=audio.ORIGINAL_TURN_ASSETS[id];
 assert.equal(approved.filename,recording.url.split('/').pop());assert.equal(approved.sha256,meta.sha256);
 assert.equal(approved.duration,meta.duration);assert.equal(approved.turnCount,meta.count);
 assert.equal(audio.approvedTurnRanges(approved,meta.duration).length,meta.count);
 assert.equal(audio.approvedTurnRanges(approved,meta.duration+1).length,0);
 const extra=dict.buildTurnDictationSheet(source,id,'focus');
 const light=dict.buildTurnDictationSheet(source,id,'light');
 assert.deepEqual(Array.from(extra.gaps,g=>g.answer),row.w);
 assert.deepEqual(Array.from(light.gaps,g=>g.answer),row.light.map(i=>row.w[i-1]));
 assert.deepEqual(Array.from(light.gaps,g=>g.lineId),row.light.map(i=>'L'+i));
 for(const sheet of [extra,light])for(const line of sheet.lines){
  const actual=line.parts.map(p=>p.kind==='text'?p.text:sheet.gaps.find(g=>g.id===p.id).answer).join('');
  assert.equal(actual,line.displayText);
 }
 assert.throws(()=>dict.buildTurnDictationSheet(source.replace(/:/,': Changed'),id,'focus'));
 extraCount+=extra.gaps.length;lightCount+=light.gaps.length;
 if(ffmpegAvailable){
  const sampleRate=24000;
  const pcm=execFileSync('ffmpeg',['-nostdin','-v','error','-i',path.join(root,'public'+recording.url),'-vn','-af','pan=mono|c0=c0','-ar',String(sampleRate),'-f','f32le','-acodec','pcm_f32le','pipe:1'],{maxBuffer:20*1024*1024});
  assert(pcm.length>0&&pcm.length%4===0,'Decoded actual original MP3');
  const samples=new Float32Array(pcm.length/4);
  for(let i=0;i<samples.length;i++)samples[i]=pcm.readFloatLE(i*4);
  const duration=samples.length/sampleRate;
  assert(Math.abs(duration-meta.duration)<1.1,'Decoded duration differs from approved manifest');
  const turns=dict.splitSpeakerTurns(source);
  const pauses=audio.turnPauseCandidates({sampleRate,duration,getChannelData:()=>samples});
  const ranges=audio.approvedTurnRanges(approved,duration);
  assert.equal(ranges.length,turns.length);
  assert.equal(ranges[0].startMs,0);assert.equal(ranges.at(-1).endMs,Math.round(duration*1000));
  for(let i=1;i<ranges.length;i++){
   assert.equal(ranges[i].startMs,ranges[i-1].endMs);
   assert(pauses.some(p=>p.width>=1.1&&Math.abs(p.t*1000-ranges[i].startMs)<=2),'Owner-reviewed cut must remain in original quiet interval');
  }
  turnReview.push({id,turns:turns.length,sha256:meta.sha256,decodedDuration:Number(duration.toFixed(3)),ranges});
 }
}
assert.equal(extraCount,63);assert.equal(lightCount,34);
console.log(JSON.stringify({gate:'SLE_DICTATION_R1_TURN_REVIEW',result:ffmpegAvailable?'FIXED_CUTS_PASS':'NOT_TESTED_FFMPEG_UNAVAILABLE',decodedAssets:turnReview.length,expectedAssets:7,review:turnReview,ownerAcousticAcceptance:'7/7 lessons,63/63 turns (reported 2026-12-13)'}));
console.log(JSON.stringify({result:'PASS',gate:'SLE_DICTATION_R1_REVIEWED_DELTA',lessons:7,extraCount,lightCount,actualAssetSha:true,segmentPlayback:'OWNER_REVIEWED_FIXED_CUTS'}));

// A true speaker pause yields two ordered clip ranges with a short safety pad.
const testRanges=audio.estimateSpeakerTurnRanges([
 'A: Please bring original sandwiches on Monday.',
 'B: Thank you for arranging the library workshop.'
],6,[{t:2.9,width:.3}]);
assert.equal(testRanges.length,2);
assert(testRanges[0].endMs>testRanges[1].startMs,
 'Short overlap pad may preserve beginning/end syllables');
assert.equal(audio.estimateSpeakerTurnRanges(['A: Hi.','B: Bye.'],6,[]).length,0,
 'No fabrication if MP3 pauses are missing');
assert.equal(audio.estimateSpeakerTurnRanges(['A: Hello.','B: Thanks.','A: Bye.'],6,
 [{t:2.9,width:.3}]).length,0,'No fake cuts with too few MP3 silences');
const app=read('app/listening-dictation.tsx');
const parent=read('app/foundation.tsx');
assert(app.includes('data-learning-interaction="ListeningDictation"'));
// Ready-state behavior for source-bound turns is exercised by the existing browser fixture.
assert(app.includes('disabled={!playbackReady}'));
assert(app.includes('range.startMs/1000'));
assert(app.includes('nextInput(event.currentTarget)'));
assert(app.includes('Type the exact word spoken in the recording'));
assert(app.includes('Literal Word Match'));
assert(app.includes('never change scored work'));
assert(app.includes('setMode(\'light\')')&&app.includes('setMode(\'focus\')'));
assert(!/localStorage|sessionStorage|fetch\(|\/api\/foundation|setItem\(/.test(app),
 'The React practice widget must never make a score API or persistence request');
assert(parent.includes("attempt.status==='scored'&&<section aria-label=\"Post-submission Listening practice\""));
assert(parent.includes("if(!attempt||attempt.status!=='scored'||lesson?.module!=='listening')return;"));
assert(parent.includes("key={'post-submit-dictation-'+attempt.id+'-'+attempt.version}"));
assert(parent.includes('lessonId={lesson.id}'));
const rawCSS=read('app/listening-dictation.css');
assert(rawCSS.includes('.sle-turn-gap')&&rawCSS.includes('font-size:14px'));
assert(read('scripts/qa-free-first.mjs').includes('listening-turn-compact.cjs'));
console.log(JSON.stringify({result:'PASS',gate:'SLE_COMPACT_OWNER_ACCEPTED_TURNS',
 lessons:lessons.map(x=>({id:x.id,turns:x.turns,light:x.light,extra:x.focus})),
 originalShaMatchesManifest:true,sourceOnlyAfterScored:true,
 failClosedWithoutRealSilences:true,zeroScoredWrites:true,noClientAnswerBank:true,
 physicalSafari:'NOT_TESTED',firebaseDeploy:false}));

// R2 exact reviewed packet is the test-only source of expected answers/anchors.
// All 23 current assets; exact SHA-bound timing metadata contains no transcript or answers.
const r2packet=read('content/review-packets/SLE_LISTENING_DICTATION_R2_20261214.md');
let r2Lessons=0,r2Light=0,r2Extra=0;
for(const section of r2packet.split(/^## (?=LIS-)/m).slice(1)){
 const id=section.split('\n')[0],m=manifest[id],spec=dict.dictationWholeTrackExtension(id);
 const keys=[...section.matchAll(/^- (G\d+): \*\*(.*?)\*\* · offset (\d+) · token (\d+)( · Light)?$/gm)];
 assert(spec&&keys.length,id+' R2 metadata');
 assert.equal(spec.url,m.url);assert.equal(spec.sha256,m.sha256);assert.equal(spec.duration,m.duration);
 assert.equal(curriculum.lessons.find(l=>l.id===id).audio_asset.source_text,m.source);
 const right=rights.find(r=>r.asset_path==='public'+m.url);
 assert.equal(right.release_clearance,'APPROVED');assert.equal(right.sha256,spec.sha256);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public'+m.url))).digest('hex'),spec.sha256);
 assert(dict.dictationPilotEligible(id,m.url));assert(!dict.dictationPilotEligible(id,'/wrong.mp3'));
 for(const mode of ['light','focus']){
  const sheet=dict.buildWholeTrackDictationSheet(m.source,id,mode);
  const expected=keys.filter(k=>mode==='focus'||k[5]);
  assert.deepEqual(Array.from(sheet.gaps,g=>[g.id,g.answer]),expected.map(k=>[k[1],k[2]]));
  const answers=Object.fromEntries(sheet.gaps.map(g=>[g.id,g.answer]));
  assert.equal(sheet.lines.map(l=>l.parts.map(p=>p.kind==='text'?p.text:answers[p.id]).join('')).join(''),m.source);
  assert(sheet.lines.length>1,'Long text must not collapse into a single display row');
  assert(dict.checkDictationAnswers(sheet,answers).every(x=>x.correct));
  assert(dict.checkDictationAnswers(sheet,{}).every(x=>!x.correct));
  if(mode==='light')r2Light+=sheet.gaps.length;else r2Extra+=sheet.gaps.length;
 }
 assert.throws(()=>dict.buildWholeTrackDictationSheet('x'+m.source.slice(1),id,'focus'));
 assert.throws(()=>dict.buildWholeTrackDictationSheet(m.source+' ',id,'light'));
 assert.equal(dict.validVerifiedSegments([],undefined,spec.sha256,spec.duration),false);
 assert.equal(audio.ORIGINAL_TURN_ASSETS[id],undefined,'R2 must not use the legacy estimated-turn path');
 const verified=dict.verifiedWholeTrackReplay(id,m.source,m.url);
 if(verified){assert.equal(verified.sha256,spec.sha256);assert.equal(verified.rangesMs.length,verified.textOffsets.length-1);}
 assert.equal(dict.verifiedWholeTrackReplay(id,m.source+' ',m.url),undefined);
 r2Lessons++;
}
assert.equal(r2Lessons,23);assert.equal(r2Light,122);assert.equal(r2Extra,231);
assert.equal(dict.wholeTrackSeekTarget(2,20,-5),0);
assert.equal(dict.wholeTrackSeekTarget(18,20,5),20);
assert.equal(dict.wholeTrackSeekTarget(10,20,-5),5);
assert.equal(dict.wholeTrackSeekTarget(0,NaN,5),null);
console.log(JSON.stringify({result:'PASS',gate:'SLE_DICTATION_R2_REVIEWED_WHOLE_TRACK',lessons:r2Lessons,light:r2Light,extra:r2Extra,segmentAlignment:'EXACT_METADATA_OR_FULL_TRACK_FALLBACK'}));

// R3: exact Owner-delivered 8 additional whole-track registrations.
// Keep the R1/R2 gates above, the reviewed packet and the canonical source
// independent of the runtime offset-only registry. R4 adds only verified playback ranges.
const r3path='content/review-packets/SLE-LIS-DICTATION-R3-20261229-R0.md';
const r3packet=read(r3path);
assert.equal(crypto.createHash('sha256').update(r3packet).digest('hex'),'e6a2535848a5eaf23fe0300ec6f8f6c006ce9f829a14dff07dbaf7f3229cf8be');
const r3Manifest={...require('../content/foundation-audio-1.41.0.json'),...require('../content/foundation-audio-1.42.0.json')};
const active=require('../content/active-curriculum.json');
const r3Counts={'LIS-A1-07':[4,6],'LIS-A1-08':[4,7],'LIS-A2-08':[5,9],'LIS-A2-09':[5,9],'LIS-A2-10':[5,9],'LIS-A2-11':[5,9],'LIS-B1-09':[5,10],'LIS-B2-05':[6,11]};
let r3Light=0,r3Extra=0;const r3Ids=[];
for(const section of r3packet.split(/^### (?=LIS-)/m).slice(1)){
 const id=section.split(' ')[0],m=r3Manifest[id],spec=dict.dictationWholeTrackExtension(id);
 const keys=[...section.matchAll(/^\| (G\d+) \| (.*?) \| (\d+) \| (\d+) \| (Yes|No) \|$/gm)];
 assert(spec&&m&&r3Counts[id]&&keys.length,id+' exact reviewed R3 metadata');
 r3Ids.push(id);
 assert.equal(spec.url,m.url);assert.equal(spec.sha256,m.sha256);assert.equal(spec.duration,m.duration);
 assert.equal(spec.sourceLength,m.source.length);
 assert.equal(active.lessons.find(l=>l.id===id&&l.module==='listening').audio_asset.source_text,m.source);
 const expectedKeys=keys.map(k=>[k[1],k[2],Number(k[3]),Number(k[4]),k[5]==='Yes']);
 assert.deepEqual(Array.from(spec.gaps,g=>Array.from(g)),expectedKeys.map(k=>k.slice(2)),id+' exact reviewed offsets');
 const mdMasked=section.match(/```text\n([\s\S]*?)\n```/)[1];
 assert.equal(mdMasked.replace(/\[(G\d+)\]/g,(_,g)=>expectedKeys.find(k=>k[0]===g)[1]),m.source,id+' reviewed source restoration');
 const right=rights.find(r=>r.asset_path==='public'+m.url);
 assert.equal(right.release_clearance,'APPROVED');assert.equal(right.sha256,m.sha256);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public'+m.url))).digest('hex'),m.sha256);
 assert(dict.dictationPilotEligible(id,m.url));assert(!dict.dictationPilotEligible(id,'/wrong.mp3'));
 // R4: exact R3 producer MP3/sync, matched source and complete groups.
 const approvedReplay=dict.verifiedWholeTrackReplay(id,m.source,m.url);
 const expectedReplayCounts={'LIS-A1-07':8,'LIS-A1-08':8,'LIS-A2-08':8,'LIS-A2-09':8,'LIS-A2-10':9,'LIS-A2-11':8,'LIS-B1-09':8,'LIS-B2-05':5};
 assert(approvedReplay,id+' R4 exact replay binding');
 assert.equal(approvedReplay.mode,['LIS-A2-09','LIS-B2-05'].includes(id)?'segment':'turn');
 assert.equal(approvedReplay.rangesMs.length,expectedReplayCounts[id]);
 assert.equal(approvedReplay.sha256,m.sha256);
 assert.equal(dict.verifiedWholeTrackReplay(id,m.source+' ',m.url),undefined);
 assert.equal(dict.verifiedWholeTrackReplay(id,m.source,m.url+'?wrong'),undefined);
 const producerBase='media-staging/curriculum2/'+id.toLowerCase();
 const producer=JSON.parse(read(producerBase+'.json')),sync=JSON.parse(read(producerBase+'.sync.json'));
 assert.equal(producer.script.text,m.source);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,producerBase+'.mp3'))).digest('hex'),m.sha256);
 assert(Math.abs(sync.duration_sec-m.duration)<=.15);
 // Boundaries must be supported by original producer sentence transitions and exact source, never length-proportional.
 let cursor=0,speaker='',offsets=[0],cuts=[0];
 for(const [i,sentence] of sync.sentences.entries()){
  const match=m.source.slice(cursor).match(/^\s*(?:([A-Z]):\s*)?/);
  const separator=match[0],newSpeaker=match[1],start=cursor+separator.length;
  if(newSpeaker)speaker=newSpeaker;
  if(sync.mode==='dialogue')assert.equal(sentence.speaker,speaker,id+' matched role');
  assert(m.source.startsWith(sentence.text,start),id+' exact sentence '+i);
  const split=i>0&&(sync.mode==='dialogue'?!!newSpeaker:id==='LIS-A2-09'||separator.includes('\n'));
  if(split){offsets.push(cursor+separator.length-separator.trimStart().length);cuts.push(Math.round((sync.sentences[i-1].speechEndSec+sentence.speechStartSec)*500));}
  cursor=start+sentence.text.length;
 }
 assert.equal(cursor,m.source.length);
 offsets.push(cursor);cuts.push(Math.round(m.duration*1000));
 assert.deepEqual(Array.from(approvedReplay.textOffsets),offsets);
 assert.deepEqual(Array.from(approvedReplay.rangesMs,r=>Array.from(r)),cuts.slice(1).map((end,i)=>[cuts[i],end]));
 assert.equal(audio.ORIGINAL_TURN_ASSETS[id],undefined);
 const all=dict.buildWholeTrackDictationSheet(m.source,id,'focus'),light=dict.buildWholeTrackDictationSheet(m.source,id,'light');
 assert.deepEqual([light.gaps.length,all.gaps.length],r3Counts[id]);r3Light+=light.gaps.length;r3Extra+=all.gaps.length;
 for(const [sheet,mode] of [[light,'light'],[all,'focus']]){
  const k=expectedKeys.filter(x=>mode==='focus'||x[4]);
  assert.deepEqual(Array.from(sheet.gaps,g=>[g.id,g.answer]),k.map(x=>x.slice(0,2)));
  const answers=Object.fromEntries(sheet.gaps.map(g=>[g.id,g.answer]));
  assert.equal(sheet.lines.map(l=>l.parts.map(p=>p.kind==='text'?p.text:answers[p.id]).join('')).join(''),m.source);
  assert(dict.checkDictationAnswers(sheet,answers).every(x=>x.correct));
  assert(dict.checkDictationAnswers(sheet,{}).every(x=>!x.correct));
  assert(dict.checkDictationAnswers(sheet,Object.fromEntries(sheet.gaps.map(g=>[g.id,' '+g.answer.toLowerCase()+' ']))).every(x=>x.correct));
 }
 assert.throws(()=>dict.buildWholeTrackDictationSheet('x'+m.source.slice(1),id,'focus'));
 assert.throws(()=>dict.buildWholeTrackDictationSheet(m.source+' ',id,'light'));
}
assert.deepEqual(r3Ids,Object.keys(r3Counts));assert.deepEqual([r3Light,r3Extra],[39,70]);
const listening=active.lessons.filter(l=>l.module==='listening');
const allAudio={...manifest,...r3Manifest};
assert.equal(listening.length,41);
for(const lesson of listening){
 const entry=allAudio[lesson.id];
 const exact=[entry,...(entry?.revisions??[])].find(m=>m?.source===lesson.audio_asset.source_text);
 assert(exact&&dict.dictationPilotEligible(lesson.id,exact.url),lesson.id+' exact active version audio must resolve via runtime metadata');
}
assert.equal(listening.filter(l=>!r3Ids.includes(l.id)).length,33);
const segmentEligible=listening.filter(l=>{const entry=allAudio[l.id],recording=[entry,...(entry?.revisions??[])].find(m=>m?.source===l.audio_asset.source_text);return !!audio.ORIGINAL_TURN_ASSETS[l.id]||!!dict.verifiedWholeTrackReplay(l.id,recording.source,recording.url)});
assert.equal(segmentEligible.length,29);
const fullOnly=listening.filter(l=>!segmentEligible.includes(l));assert.equal(fullOnly.length,12);
assert(fullOnly.every(l=>l.audio_asset.roles.length===1),'Remaining whole-track lessons are monologues, never fabricate turns');
const acceptedCounts={'1.42.1':[265,1678],'1.42.0':[265,1678],'1.43.0':[276,1764],'1.43.1':[291,1881],'1.43.2':[291,1881],'1.43.3':[291,1881],'1.43.4':[291,1881]};
assert.deepEqual([active.lessons.length,active.lessons.flatMap(l=>l.activities).length],acceptedCounts[active.schema_version]);
if(['1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(active.schema_version))assert.deepEqual(listening,require('../content/curriculum-1.42.1-candidate.json').lessons.filter(l=>l.module==='listening'));
console.log(JSON.stringify({result:'PASS',gate:'SLE_DICTATION_R3_REVIEWED_WHOLE_TRACK',new:r3Ids.length,existing:33,total:listening.length,light:r3Light,extra:r3Extra,assetShaExact:true,scoredItemsChanged:0,verifiedReplayAdded:8}));
