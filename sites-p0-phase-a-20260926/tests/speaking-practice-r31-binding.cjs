'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out='.sites-runtime/speaking-practice-r31-binding';
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','domain/speaking-practice-r31.ts','domain/speaking-practice-voice.ts','--outDir',out,'--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--strict','--skipLibCheck'],{cwd:root,stdio:'inherit'});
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
const voices=[{name:'Compact',voiceURI:'compact',lang:'en-GB',localService:true},{name:'Enhanced',voiceURI:'enh',lang:'en-GB',localService:true},{name:'Premium',voiceURI:'prem',lang:'en-GB',localService:true},{name:'Google',voiceURI:'g',lang:'en-US',localService:false}];
assert.equal(selectVoice(voices,defaultVoicePreference,false).voice,undefined);
assert.equal(selectVoice(voices,defaultVoicePreference,true).voice.voiceURI,'prem');
assert.equal(selectVoice(voices,{...defaultVoicePreference,mode:'manual',voiceURI:'g'},false).voice.voiceURI,'g');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class Mock{static all=[];constructor(){Mock.all.push(this)}start(){}stop(){}abort(){this.aborted=true}result(...results){this.onresult?.({results})}end(){this.onend?.()}}
const res=(transcript,isFinal=true)=>({isFinal,0:{transcript}});
(async()=>{let text='',status=false;const c=createContinuousCapture(Mock,t=>text=t,a=>status=a);
 c.start('Existing','en-GB');let a=Mock.all.at(-1);assert(a.continuous&&a.interimResults);a.result(res('first'),res('in progress',false));assert.equal(text,'Existing first in progress');a.result(res('first'),res('second'));a.end();await sleep(270);let b=Mock.all.at(-1);assert.notEqual(a,b);b.result(res('third'));assert.equal(text,'Existing first second third');c.stop();b.result(res('third final'));b.end();assert(!status);assert.equal(text,'Existing first second third final');await sleep(270);assert.equal(Mock.all.at(-1),b);c.start('','en-GB');let d=Mock.all.at(-1);const late=d.onresult;c.dispose();late({results:[res('stale')]});assert(!text.includes('stale'));console.log('PASS R3.1 exact binding 6/24/48/122, canonical media, browser voice preference, STT final/restart/stop/dispose');})().catch(e=>{console.error(e);process.exitCode=1});
