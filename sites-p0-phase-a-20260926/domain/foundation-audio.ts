/** Listening media is selected from the immutable lesson's exact script.
 * Keep the existing manifest entry as the historical recording; append new
 * recordings under revisions only after media/rights QA. Never overwrite a URL.
 */
export type ListeningRecording={source:string;url:string;duration:number;sha256?:string};
function validRecording(id:string,value:unknown,revision:boolean):value is ListeningRecording{
 if(!value||typeof value!=='object')return false;
 const row=value as ListeningRecording;
 const prefix='/foundation-audio/'+id+'-v';
 return typeof row.source==='string'&&!!row.source.trim()&&typeof row.url==='string'&&row.url.startsWith(prefix)&&/^[1-9][0-9]*\.mp3$/.test(row.url.slice(prefix.length))&&Number.isFinite(row.duration)&&row.duration>0&&((!revision&&row.sha256===undefined)||(typeof row.sha256==='string'&&/^[a-f0-9]{64}$/.test(row.sha256)));
}
export function listeningRecordings(id:string,entry:unknown):ListeningRecording[]{
 if(!/^LIS-[A-Z][1-2]-\d+$/.test(id)||!validRecording(id,entry,false))return [];
 const revisions=(entry as ListeningRecording&{revisions?:unknown}).revisions;
 if(revisions!==undefined&&(!Array.isArray(revisions)||!revisions.every(row=>validRecording(id,row,true))))return [];
 const rows=[entry,...(Array.isArray(revisions)?revisions as ListeningRecording[]:[])];
 // Exact-script selection must be unambiguous and filenames immutable.
 if(new Set(rows.map(row=>row.source)).size!==rows.length||new Set(rows.map(row=>row.url)).size!==rows.length)return [];
 return rows;
}
export function resolveListeningAudio(id:string,source:unknown,entry:unknown):ListeningRecording|null{
 if(typeof source!=='string'||!source.trim())return null;
 return listeningRecordings(id,entry).find(row=>row.source===source)??null;
}
