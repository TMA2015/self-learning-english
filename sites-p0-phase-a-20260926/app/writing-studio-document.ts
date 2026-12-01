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
 // The manual Adaptive Plan remains as in the accepted source until its direct
 // existing-Firebase connection is separately integrated.
 const originalRenderReview=renderReview;
 renderReview=function(){originalRenderReview();nativeButton.disabled=!state.versions.length;};
 if(state.tab==='review')renderReview();
})();
</script>`;
 return replaceOnce(s,'</body></html>',adapter+'</body></html>');
}
