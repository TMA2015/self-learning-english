'use strict';
// Real React + native Studio DOM + actual localStorage. Only AI boundaries
// are replaced, so this cannot access Gemini, App Check or learner data.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const http=require('node:http'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {build}=await import('vite');
 const out=path.join(root,'.sites-runtime/writing-studio-native-browser');
 await build({root,configFile:false,logLevel:'error',plugins:[{
  name:'sle-qa-native-studio-provider-stub',enforce:'pre',
  resolveId(source,importer){
   if(source==='../../content/active-release.json'&&importer?.endsWith('/infrastructure/browser/client-services.ts'))return '\0sle-qa-active-release';
   if(source==='./firebase-ai-browser'&&importer?.endsWith('/infrastructure/browser/client-services.ts')||source==='../infrastructure/browser/firebase-ai-browser'&&importer?.endsWith('/app/english-lesson-tutor.tsx'))return '\0sle-qa-foundation-provider';
   if(source==='../infrastructure/browser/firebase-ai-browser'&&importer?.endsWith('/app/writing-studio-workspace.tsx'))return '\0sle-qa-plan';
   if(source==='../infrastructure/browser/client-services'&&importer?.endsWith('/app/writing-ai-review.tsx'))return '\0sle-qa-review';
  },
  load(id){
   if(id==='\0sle-qa-active-release')return 'export default {get version(){return window.sleQARelease?.version},get canonicalSha256(){return window.sleQARelease?.canonicalSha256}}';
   if(id==='\0sle-qa-foundation-provider')return `export function browserFormativeWritingProvider(){if(!window.sleQAFormativeProvider)throw Error('Unexpected Curriculum provider construction');return window.sleQAFormativeProvider} export function browserTutorConfigured(){return true} export function browserTutorService(){throw Error('Unexpected legacy tutor request')} export function readAIFailure(){return null} export function resetAIFailure(){} export async function explainEnglishLessonAI(){throw Error('Unexpected knowledge tutor request')}`;
   if(id==='\0sle-qa-plan')return "export async function generateWritingStudioAdaptivePlan(){return {status:'unavailable',reason:'Synthetic only'}}";
   if(id==='\0sle-qa-review')return `
   export async function requestWritingAI(task,fields,kind,responseLanguage,mode,target){
    window.sleQARequests.push({task,fields,kind,responseLanguage,mode,target});
    if(window.sleQAUnavailable)return {status:'unavailable',reason:'Synthetic provider unavailable'};
    const text=fields.draft,score=text.includes('because')?4:3;
    const ids=['task-response','ideas-and-support','organization','vocabulary','grammar-and-mechanics','register-and-tone'];
    const criteria=ids.map(criterion=>({criterion,score,observation:'Synthetic observation',evidence:text,nextStep:'Add a detail'}));
    return {status:'validated',feedback:{provider:'firebase-ai-logic',model:'synthetic',reviewedAt:Date.now(),kind:'draft',framework:'cefr',targetCEFR:target,rubricVersion:'cefr-written-production-2020-scored-v2',level:null,summary:'Synthetic review',exercise:'Practise a new sentence',strengths:[],improvements:[],corrections:[],criteria,scores:Object.fromEntries(ids.map(id=>[id,score])),totalScore:score*6,maxScore:30}};
   }`;
  }
 }],define:{'process.env.NODE_ENV':JSON.stringify('production'),'process.env.NEXT_PUBLIC_LEARNING_RUNTIME':JSON.stringify('browser'),'process.env.NEXT_PUBLIC_BASE_PATH':JSON.stringify('')},build:{outDir:out,emptyOutDir:true,target:'es2022',minify:false,lib:{entry:path.join(root,'tests/writing-studio-native-browser-entry.tsx'),formats:['iife'],name:'SleStudioNativeQA',fileName:()=> 'bundle.js'}}});
 const bin=['google-chrome','google-chrome-stable','chromium','chromium-browser'].map(name=>{try{return cp.execFileSync('which',[name],{encoding:'utf8'}).trim()}catch{return ''}}).find(Boolean);
 if(!bin)throw Error('Native Chromium missing');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-studio-native-'));
 const curriculumProfile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-curriculum-native-'));
 const foundationProfile=fs.mkdtempSync(path.join(os.tmpdir(),'sle-foundation-curriculum-'));
 const bundle=fs.readFileSync(path.join(out,'bundle.js'));
 const html='<!doctype html><meta charset="utf-8"><div id="app"></div><div id="sle-test-result">STARTED</div><script src="/bundle.js"></script>';
 const server=http.createServer((req,res)=>{
  // External script avoids altering the exact frozen HTML source in the bundle.
  if(req.url==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(bundle);return;}
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; frame-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'"});res.end(html);
 });
 async function open(url,profileDir=profile,viewport='1440,900'){
  return new Promise((resolve,reject)=>{
   const child=cp.spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-extensions','--disable-background-networking','--no-first-run','--window-size='+viewport,'--virtual-time-budget=90000','--dump-dom','--user-data-dir='+profileDir,url],{stdio:['ignore','pipe','pipe']});
   let stdout='',stderr='',expired=false;
   const timer=setTimeout(()=>{expired=true;child.kill('SIGKILL')},55000);
   child.stdout.on('data',d=>stdout+=String(d));child.stderr.on('data',d=>stderr+=String(d));child.on('error',reject);
   child.on('close',code=>{clearTimeout(timer);if(expired||code!==0)return reject(Error('Chrome exit '+code+' '+stderr.slice(-900)));
    const result=stdout.match(/<div id="sle-test-result">([\s\S]*?)<\/div>/)?.[1]??'';
    if(!result.startsWith('PASS_'))return reject(Error('Studio native browser FAILED: '+result.slice(0,1500)+' '+stderr.slice(-400)));
    resolve(result);
   });
  });
 }
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const url='http://127.0.0.1:'+server.address().port;
  const curriculumOnly=process.env.SLE_STUDIO_CURRICULUM_ONLY==='1',standaloneOnly=process.env.SLE_STUDIO_STANDALONE_ONLY==='1';
  assert(!(curriculumOnly&&standaloneOnly),'Conflicting test scopes');
  if(!curriculumOnly){
  assert.equal(await open(url+'/?phase=save'),'PASS_SAVE_REASSESS');
  assert.equal(await open(url+'/?phase=restore',profile,'390,844'),'PASS_RESTORE');
  }
  if(!standaloneOnly){
  assert.equal(await open(url+'/?phase=curriculum-save',curriculumProfile),'PASS_CURRICULUM_SAVE');
  assert.equal(await open(url+'/?phase=curriculum-restore',curriculumProfile),'PASS_CURRICULUM_RESTORE');
  assert.equal(await open(url+'/?phase=foundation-route',foundationProfile),'PASS_FOUNDATION_CURRICULUM');
  console.log(JSON.stringify({result:'PASS',gate:'Foundation actual Curriculum saved-result route',actualFoundation:true,actualClientServices:true,actualRepository:true,syntheticReleaseAndProvider:true,liveProviderCalls:0}));
  console.log(JSON.stringify({result:'PASS',gate:'Curriculum Writing synthetic browser pilot',actualRepository:true,recoveryV2:true,saveRetryNoProvider:true,scope:'all four exact task/source projections; save, revise and recover each',liveProviderCalls:0}));
  }
  if(!curriculumOnly)console.log(JSON.stringify({result:'PASS',gate:'Writing-Studio-native-React-Chromium',realLocalStorage:true,reload:true,savedV1V2:true,reassessment:true,providerFailurePreservesScore:true,syntheticProvider:true,liveProviderCalls:0}));
 }finally{server.close();fs.rmSync(profile,{recursive:true,force:true});fs.rmSync(curriculumProfile,{recursive:true,force:true});fs.rmSync(foundationProfile,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
