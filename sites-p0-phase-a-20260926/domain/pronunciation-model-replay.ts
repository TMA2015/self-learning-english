import manifest from '../content/pronunciation-audio.json';
import type {ModelAudio} from './spe-pro-phase2';
export type PronunciationReplay={url:string;duration:number;sha256:string;rangesMs:readonly (readonly number[])[];examples:readonly string[]};
type Entry={url:string;duration:number;sha256:string;source_text:string[];replay?:{sha256:string;source_text:string[];ranges_ms:number[][]}};
/** Only the exact already-approved example recording. No word-level estimates or new scoring. */
export function pronunciationModelReplay(audio:ModelAudio|null,records:Readonly<Record<string,Entry>>=manifest):PronunciationReplay|undefined{
 if(!audio)return;
 const row=Object.values(records).find(e=>e.url===audio.url&&e.duration===audio.duration);
 const r=row?.replay;
 if(!row||!r||!/^\/pronunciation-audio\/PRO-[A-Z][0-9]-[0-9]+-v[0-9]+\.mp3$/.test(row.url)||
  !Number.isFinite(row.duration)||row.duration<=0||!(/^[a-f0-9]{64}$/).test(row.sha256)||r.sha256!==row.sha256||
  !row.source_text.length||r.source_text.length!==row.source_text.length||!r.source_text.every((x,i)=>x===row.source_text[i]&&x.trim())||
  r.ranges_ms.length!==row.source_text.length||r.ranges_ms.some((a,i)=>a.length!==2||!a.every(Number.isSafeInteger)||a[0]!== (i?r.ranges_ms[i-1][1]:0)||a[1]-a[0]<300)||
  Math.abs(r.ranges_ms[r.ranges_ms.length-1][1]-row.duration*1000)>150)return;
 return {url:row.url,duration:row.duration,sha256:row.sha256,rangesMs:r.ranges_ms,examples:r.source_text};
}
