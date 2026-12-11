// Conservative inventory of legacy empty attempts, never a broad reset.
// Unknown or non-empty learner fields keep the record protected.
const allowed=new Set(['id','packageId','version','lessonId','parentId','rootId','status','answers','optionOrder','createdAt','evidence','playStartedAt','playToken','playbackCompleted']);
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
export type EmptyLessonDraft={id:string;lessonId:string;version:string;createdAt:number};
export function emptyLessonDrafts(rows:unknown[],otherStorage:readonly string[]=[]):EmptyLessonDraft[]{
 if(!rows.every(row=>record(row)&&typeof row.id==='string'&&row.id.length>0))throw Error('Unrecognized academic attempt data; empty draft cleanup blocked.');
 const ids=rows.map(row=>(row as Record<string,unknown>).id as string);
 if(new Set(ids).size!==ids.length)throw Error('Duplicate attempt IDs; empty draft cleanup blocked.');
 const serialized=rows.map(row=>JSON.stringify(row));
 const result:EmptyLessonDraft[]=[];
 for(const [index,row] of rows.entries()){
  if(!record(row)||row.status!=='started'||Object.keys(row).some(key=>!allowed.has(key)))continue;
  if(typeof row.id!=='string'||typeof row.packageId!=='string'||typeof row.version!=='string'||typeof row.lessonId!=='string'||typeof row.rootId!=='string'||typeof row.createdAt!=='number'||!Number.isFinite(row.createdAt))continue;
  if(!record(row.answers)||Object.values(row.answers).some(value=>typeof value!=='string'||value.trim()!==''))continue;
  if(!Array.isArray(row.evidence)||row.evidence.length!==0)continue;
  // Keep anything referenced elsewhere, including unknown historical consumers.
  const needle=JSON.stringify(row.id);
  if(serialized.some((value,i)=>i!==index&&value.includes(needle))||otherStorage.some(value=>value.includes(needle)))continue;
  result.push({id:row.id,lessonId:row.lessonId,version:row.version,createdAt:row.createdAt});
 }
 return result;
}
