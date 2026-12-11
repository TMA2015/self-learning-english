import {WRITING_STUDIO_V14_SOURCE} from './writing-studio-v14-source';

export const STUDIO_WORKSPACE_KEY='g-learning:english:writing-studio:workspace:v1';
export const STUDIO_FEEDBACK_PREFIX='writing-studio-v14-';
export type StudioReviewSelection={n:number;time:string;task:string;text:string;level:'A1'|'A2'|'B1'|'B2'|'C1'|'C2'};
type SavedVersion={n:number;time:string;text:string};
type SavedProject={format:string;template:string;task:string;versions:SavedVersion[]};

function replaceOnce(source:string,from:string,to:string){
 const at=source.indexOf(from);
 if(at<0||source.indexOf(from,at+from.length)>=0)throw Error('Writing Studio baseline mismatch.');
 return source.slice(0,at)+to+source.slice(at+from.length);
}

/** Read only the exact, already-submitted version. The live draft, notebook and
 * outline are deliberately not included in the AI review payload. */
export function readSubmittedStudioVersion(raw:string|null,n:number):StudioReviewSelection|null{
 if(!raw||raw.length>20_000_000||!Number.isSafeInteger(n)||n<1)return null;
 try{
  const p=JSON.parse(raw) as SavedProject;
  if(p.format!=='SLE_WRITING_STUDIO_V1'||typeof p.template!=='string'||typeof p.task!=='string'||!p.task.trim()||p.task.length>20000||!Array.isArray(p.versions))return null;
  const level=p.template.split('-')[0].toUpperCase();
  if(!['A1','A2','B1','B2','C1','C2'].includes(level))return null;
  const v=p.versions[n-1];
  if(!v||v.n!==n||typeof v.time!=='string'||v.time.length>40||!Number.isFinite(Date.parse(v.time))||typeof v.text!=='string'||!v.text.trim()||v.text.length>200000)return null;
  return {n,time:v.time,task:p.task,text:v.text,level:level as StudioReviewSelection['level']};
 }catch{return null}
}

export function sameStudioReview(a:StudioReviewSelection|null,b:StudioReviewSelection|null){
 return !!a&&!!b&&a.n===b.n&&a.time===b.time&&a.task===b.task&&a.text===b.text&&a.level===b.level;
}

/** Trusted, repository-owned source only. Never interpolate learner content,
 * an imported document, or a provider response into executable HTML. */
export function buildStudioDocument(){
 let s=WRITING_STUDIO_V14_SOURCE;
 s=replaceOnce(s,"const KEY='sle-writing-studio-unified-preview-v11';","const KEY="+JSON.stringify(STUDIO_WORKSPACE_KEY)+";");
 s=replaceOnce(s,"localStorage.getItem(KEY)||localStorage.getItem('sle-writing-studio-unified-preview-v1')","localStorage.getItem(KEY)");
 s=replaceOnce(s,'Offline prototype: submission saves a version locally. Copy the review request to Gemini or ChatGPT, then record the response below. No AI connection or automatic scoring yet.','Submit a version to save it locally. Open the website AI Tutor to request feedback on that exact saved version.');
 s=replaceOnce(s,'Studio V1.4 preview · Offline prototype · Local workspace · Export a project to keep a backup.','Writing Studio · Browser-local workspace · Export a project to keep a backup.');
 s=replaceOnce(s,'saved locally. Copy the request to obtain external feedback.','recorded. Open AI Tutor after a successful local save.');
 s=replaceOnce(s,'Generate planning questions for this exact task. Your notes and drafts are not sent. For this offline HTML, copy the request to Gemini and paste its JSON response here.','Generate planning questions with Gemini. Only the task, CEFR target, selected writing type and optional word target are sent. Do not include personal information in the task. Your notes and drafts are not sent. Manual request/import remains available.');
 const adapter=`<script>
(function(){
 'use strict';
 const nativeButton=btn('Open AI Tutor for selected version',()=>{
  const n=Number($('feedbackVersion').value),v=state.versions[n-1];
  if(!v)return;
  try{
   persist();
   const saved=JSON.parse(localStorage.getItem(KEY)||'null');
   const copy=saved?.versions?.[n-1];
   if(saved?.task!==state.task||saved?.template!==state.template||copy?.n!==n||copy?.time!==v.time||copy?.text!==v.text)throw Error();
   if(typeof window.sleStudioOpenReview!=='function'){say('Website AI Tutor is not connected. Your version remains available.','reviewStatus');return;}
   window.sleStudioOpenReview({n,time:v.time,task:state.task,text:v.text,level:template().level});
  }catch{say('Could not verify the saved version. Export your project before leaving.','reviewStatus')}
 },'primary');
 nativeButton.id='nativeStudioReview';
 $('reviewActions').prepend(nativeButton);
 const legacyControls=['copyReview','exportReview','score','feedback','saveFeedback'];
 for(const id of legacyControls){const e=$(id);if(e)e.hidden=true;}
 for(const e of $('reviewActions').querySelectorAll('h3,hr,label[for="score"],label[for="feedback"]'))e.hidden=true;
 $('reviewActions').querySelectorAll('.field').forEach(e=>{if(e.querySelector('#score,#feedback'))e.hidden=true;});
 // No new provider call. The existing website's review button initiates it.
 // Use the existing native Firebase bridge; never call the obsolete /api/plan.
 const originalModeView=modeView;
 modeView=function(){
  originalModeView();
  const adaptive=$('planMode').value==='ai';
  $('livePlan').hidden=!adaptive;
  $('livePlan').disabled=liveBusy;
  if(adaptive&&liveBusy)$('start').disabled=true;
 };
 $('startView').onchange=modeView;
 liveGenerate=async function(){
  if(liveBusy)return;
  let o;try{o=settings();if(o.mode!=='ai')return;}catch(e){say(e.message,'aiStatus');return;}
  if(typeof window.sleStudioGenerateAdaptive!=='function'){say('Website AI Tutor is not connected. Use the offline or manual plan.','aiStatus');return;}
  if(!confirm('Send this writing task and selected planning settings to Gemini? Your notes and drafts will not be sent. Do not include personal information.'))return;
  const serial=++requestSerial,project=state;
  liveBusy=true;modeView();say('Generating planning questions…','aiStatus');
  try{
   const response=await window.sleStudioGenerateAdaptive({task:o.task,level:o.level,target:o.target,preferredType:o.preferredType,writingTypeName:o.t.name});
   if(serial!==requestSerial||state!==project)return;
   if(response?.status!=='received'||typeof response.raw!=='string'){
    say((typeof response?.reason==='string'?response.reason:'Gemini is unavailable.')+' Use the manual request or offline template.','aiStatus');return;
   }
   const next=parsePlan(response.raw,o);
   $('aiResponse').value=response.raw;
   say('Plan received. Review the proposed questions before starting.','aiStatus');
   showPreview(next);
  }catch{if(serial===requestSerial&&state===project)say('Gemini did not return a valid plan. Your project is unchanged. Use the manual request or offline template.','aiStatus');}
  finally{liveBusy=false;modeView();}
 };
 $('livePlan').onclick=liveGenerate;
 modeView();
 // The authoritative project owns native review records. Store synchronously
 // against the exact existing workspace; never overwrite another tab's state.
 window.sleStudioStoreReview=function(record){
  try{
   const sel=record?.selection,v=state.versions[sel?.n-1];
   if(!v||record.schema!=='SLE_STUDIO_REVIEW_1'||sel.n!==v.n||sel.time!==v.time||sel.task!==state.task||sel.text!==v.text||sel.level!==template().level)return false;
   const before=JSON.stringify(state);
   if(localStorage.getItem(KEY)!==before)return false;
   const old=v.nativeReviews;
   if(old!==undefined&&(!Array.isArray(old)||old.length>=100))return false;
   const copy=JSON.parse(JSON.stringify(record));
   if(old?.some(item=>JSON.stringify(item)===JSON.stringify(copy)))return true;
   v.nativeReviews=[...(old||[]),copy];
   try{
    const next=JSON.stringify(state);
    if(next.length>MAX_FILE)throw Error();
    localStorage.setItem(KEY,next);
    if(localStorage.getItem(KEY)!==next)throw Error();
   }catch{if(old===undefined)delete v.nativeReviews;else v.nativeReviews=old;return false;}
   say('AI feedback saved with V'+v.n+'. Export the project to keep a backup.','reviewStatus');
   if(state.tab==='review')renderReview();
   return true;
  }catch{return false;}
 };
 const originalRenderReview=renderReview;
 renderReview=function(){
  originalRenderReview();nativeButton.disabled=!state.versions.length;
  if(typeof window.sleStudioReviewInfo!=='function')return;
  const rows=$('history').querySelectorAll('.versionrow');
  [...state.versions].reverse().forEach((v,i)=>{
   const info=window.sleStudioReviewInfo(v.n);
   if(!info||!rows[i])return;
   const summary=rows[i].querySelector('summary');
   if(summary)summary.textContent='V'+v.n+' · '+info;
   rows[i].append(btn('View saved AI feedback',()=>{$('feedbackVersion').value=String(v.n);nativeButton.click();}));
  });
 };
 const originalRenderCompare=renderCompare;
 renderCompare=function(){
  originalRenderCompare();
  if(comparePair&&typeof window.sleStudioCompareInfo==='function'){
   const info=window.sleStudioCompareInfo(...comparePair);
   if(info)say(info,'compareScore');
  }
 };
 window.sleStudioRefreshHistory=function(){if(state.tab==='review')renderReview();};
 if(state.tab==='review')renderReview();
})();
</script>`;
 return replaceOnce(s,'</body></html>',adapter+'</body></html>');
}

/** Curriculum Studio shares the attempt draft. No independent project storage,
 * submission ledger, provider call, or imported project in this mode. */
export function buildCurriculumStudioDocument(){
 let s=WRITING_STUDIO_V14_SOURCE;
 s=replaceOnce(s,"localStorage.setItem(KEY,JSON.stringify(state));say('Saved on this browser','savedState');","if(!window.sleCurriculumPersist)throw Error('Not connected');if(window.sleCurriculumPersist())say('Changes sent to lesson draft','savedState');");
 s=replaceOnce(s,"localStorage.getItem(KEY)||localStorage.getItem('sle-writing-studio-unified-preview-v1')","null");
 const adapter=`<script>
(function(){
 'use strict';
 const settingsCard=$('setupCard');
 settingsCard.hidden=true;
 for(const id of ['open','file','save','reviewActions'])$(id).hidden=true;
 $('file').onchange=null;$('open').onclick=null;
 const lock=()=>{settingsCard.hidden=true;$('reviewActions').hidden=true;};
 const originalReview=renderReview;
 renderReview=function(){originalReview();lock();$('reviewInfo').textContent='Check your draft, then return to the lesson to submit.';$('submit').disabled=false;$('submit').textContent='Return draft to lesson';};
 let lastContent=null;
 const contentSignature=()=>{const studio=studioInit(state);return JSON.stringify({draft:state.draft,checks:state.checks,groups:state.groups.map(g=>({id:g.id,kind:g.kind,title:g.title,fields:g.fields.map(f=>({id:f.id,key:f.key,note:f.note,covered:f.covered,ideaType:f.ideaType,parentId:f.parentId,guide:f.guide}))})),topic:studio.topic,notes:studio.notes,wordBank:studio.wordBank});};
 window.sleCurriculumPersist=()=>{if(lastContent===null)return false;const current=contentSignature();if(current===lastContent)return false;if(!window.sleCurriculumChange)throw Error('Not connected');window.sleCurriculumChange(JSON.stringify(state));lastContent=current;return true;};
 window.sleCurriculumFlush=()=>{try{finishInline(true,false);window.sleCurriculumPersist();return true;}catch(e){say(String(e.message||e),'savedState');return false;}};
 $('submit').onclick=()=>{if(window.sleCurriculumFlush())window.sleCurriculumReturn?.();};
 window.sleCurriculumInit=function(binding,raw){
  try{
   const t=templates.find(t=>t.id===binding.level.toLowerCase()+'-free');
   if(!t)throw Error('Unknown task level');
   const groups=binding.requirements.map((requirement,i)=>group('Requirement '+(i+1),'free',[{label:'Requirement '+(i+1),q:requirement,instruction:'Make a short note in your own words. Check the original task and its source.',vi:'',hint:'',example:'',phrases:[]}]));
   let next;
   if(raw){next=validate(JSON.parse(raw));if(next.task!==binding.task||next.template!==t.id||next.versions.length)throw Error('Planning workspace does not match this task');}
   else next=createProject({t,task:binding.task,level:binding.level,mode:'custom',target:null},{mode:'custom',genre:'Curriculum writing',summary:'Plan your own response to the assigned task. Use the sources in the lesson; no model answer is provided.',checks:[...CHECKS]},groups.length?groups:[group('Ideas','free',[{...fields.free,instruction:'Make a short note in your own words.'}])]);
   next.draft=binding.draft;next.versions=[];state=next;lastContent=contentSignature();
   setupView();lock();goTab(state.tab);renderToolkit();return true;
  }catch(e){say(String(e.message||e),'savedState');return false;}
 };
 lock();
})();
</script>`;
 return replaceOnce(s,'</body></html>',adapter+'</body></html>');
}
