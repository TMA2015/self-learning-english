// Validate an explicitly selected, owner-scoped, submitted Listening attempt.
// This is evidence of the existing playback gate, not a new listening score.
export function verifiedLinkedListening(attempts:readonly any[],writing:any,selected:unknown,lesson:any,assetId:string,duration:number,cutoff:number):any|null{
 if(typeof selected!=='string'||!selected||selected===writing.id||!Number.isFinite(cutoff)||!Number.isFinite(duration)||duration<=0||lesson?.module!=='listening'||lesson.audio_asset?.id!==assetId||lesson.audio_asset?.requires_real_playback!==true||lesson.audio_asset?.transcript_reveal!=='after_submission'||!Array.isArray(lesson.activities)||!lesson.activities.length)return null;
 const matches=attempts.filter(row=>row?.id===selected);if(matches.length!==1)return null;
 const l=matches[0];
 if(l.lessonId!==lesson.id||l.packageId!==writing.packageId||l.version!==writing.version||l.status!=='scored'||l.playbackCompleted!==true||typeof l.playToken!=='string'||!l.playToken||!Number.isFinite(l.createdAt)||!Number.isFinite(l.playStartedAt)||!Number.isFinite(l.submittedAt)||l.createdAt>l.playStartedAt||l.playStartedAt+duration*900>l.submittedAt||l.submittedAt>cutoff||!Array.isArray(l.results)||!Array.isArray(l.evidence))return null;
 for(const q of lesson.activities){
  if(q.type!=='single_choice'||!q.options?.some((o:any)=>o.id===l.answers?.[q.id]))return null;
  const result=l.results.filter((x:any)=>x?.id===q.id);
  if(result.length!==1||typeof result[0].correct!=='boolean'||result[0].correct!==(l.answers[q.id]===q.answer?.correct_option_id))return null;
  if(!l.evidence.some((e:any)=>e?.questionId===q.id&&e.source==='exercise'&&e.activityId==='foundation:'+lesson.id&&e.skill==='Listening'&&e.at===l.submittedAt&&e.raw?.contentId===q.id&&e.raw?.contentVersion===l.version&&e.raw?.packageId===l.packageId&&e.raw?.answer===l.answers[q.id]&&e.raw?.correct===result[0].correct&&e.raw?.playbackCompleted===true))return null;
 }
 return l;
}
