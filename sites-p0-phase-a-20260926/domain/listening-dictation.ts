/**
 * Listening Dictation — after-submission, unscored practice only.
 * Pass in ONLY an authorized, already-revealed transcript from the existing
 * gated attempt transcript API. Never import transcript strings into a bundle.
 */
export const DICTATION_PILOT_IDS=['LIS-A1-03','LIS-A2-01','LIS-B1-01'] as const;
export const dictationPilotEligible=(id:string,audioUrl?:string):boolean=>
 (DICTATION_PILOT_IDS as readonly string[]).includes(id)||
 Boolean(dictationDialogueExtension(id)&&(!audioUrl||dictationDialogueExtension(id)?.url===audioUrl));
export type DictationDensity=10|20|30;
export type DictationPart={kind:'text';text:string}|{kind:'gap';id:string};
export type DictationLine={id:string;parts:DictationPart[];displayText:string};
export type DictationGap={id:string;answer:string;lineId:string;ordinal:number};
export type DictationSheet={lines:DictationLine[];gaps:DictationGap[];spokenWords:number;density:DictationDensity};
export type VerifiedSentenceSegment={lineId:string;startMs:number;endMs:number;assetSha256:string};

const stopwords=new Set(['that','this','with','from','have','were','been','they','them',
 'your','their','there','then','than','into','about','could','would','should','which','where',
 'when','what','will','because','these','those','some','also','only','just','really']);
const words=/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g;

export function splitDictationLines(source:string):string[]{
 if(typeof source!=='string'||!source.trim())return [];
 // Newline boundaries take priority for speaker-labeled conversations.
 // One-line legacy scripts are split on sentence punctuation for display only;
 // these boundaries NEVER authorize independent audio seeking.
 const lines=source.replace(/\r\n?/g,'\n').trim().split(/\n+/).flatMap(raw=>
  raw.trim().split(/(?<=[!?])\s+(?=[A-Z“"'])|(?<=\.)\s+(?=[A-Z“"'])(?![a-z])/)
   .map(s=>s.trim()).filter(Boolean));
 return lines.slice(0,240);
}
function stableRank(value:string):number{
 let n=2166136261;
 for(let i=0;i<value.length;i++){n^=value.charCodeAt(i);n=Math.imul(n,16777619)}
 return n>>>0;
}
export function buildDictationSheet(source:string,density:DictationDensity):DictationSheet{
 if(![10,20,30].includes(density))throw Error('Unsupported dictation density');
 const raw=splitDictationLines(source);
 const candidates:{line:number;start:number;end:number;answer:string;global:number}[]=[];
 const all=raw.map((line,lineIndex)=>{
  // A speaker label is structural metadata, never a spoken cloze answer.
  // Explicitly protect A/B/Woman/Man/Host/Guest and longer labeled speakers,
  // including transcripts with no space after the colon.
  const speakerEnd=line.match(/^\s*(?:A|B|Woman|Man|Host|Guest|[\p{L}][\p{L} .'-]{0,22})\s*:\s*/iu)?.[0].length??0;
  const found=[...line.matchAll(words)].map(m=>({
   line:lineIndex,start:m.index??0,end:(m.index??0)+m[0].length,answer:m[0],global:0,
   spoken:(m.index??0)>=speakerEnd,
   eligible:(m.index??0)>=speakerEnd&&m[0].length>=4&&!stopwords.has(m[0].toLowerCase())
  }));
  return found;
 });
 let spokenWords=0;
 for(const line of all)for(const token of line){
  if(!token.spoken)continue; // speaker metadata is not an audible word
  if(token.eligible)candidates.push({...token,global:spokenWords});
  spokenWords++;
 }
 const total=Math.min(candidates.length,Math.max(1,Math.round(spokenWords*density/100)));
 const sorted=[...candidates].sort((a,b)=>
  stableRank(source.length+'|'+a.line+'|'+a.start+'|'+a.answer)-
  stableRank(source.length+'|'+b.line+'|'+b.start+'|'+b.answer));
 const selected=new Map<string,typeof candidates[number]>();
 for(const c of sorted){
  if(selected.size>=total)break;
  const near=[...selected.values()].some(a=>a.line===c.line&&Math.abs(a.start-c.start)<14);
  if(!near)selected.set(c.line+':'+c.start,c);
 }
 if(selected.size<total)for(const c of sorted){
  if(selected.size>=total)break;
  selected.set(c.line+':'+c.start,c);
 }
 const gaps:DictationGap[]=[];
 const lines=raw.map((displayText,i)=>{
  const picks=[...selected.values()].filter(c=>c.line===i).sort((a,b)=>a.start-b.start);
  const parts:DictationPart[]=[];
  let cursor=0;
  for(const p of picks){
   if(p.start>cursor)parts.push({kind:'text',text:displayText.slice(cursor,p.start)});
   const id='L'+(i+1)+'-G'+(gaps.length+1);
   parts.push({kind:'gap',id});
   gaps.push({id,answer:p.answer,lineId:'L'+(i+1),ordinal:gaps.length+1});
   cursor=p.end;
  }
  if(cursor<displayText.length)parts.push({kind:'text',text:displayText.slice(cursor)});
  return {id:'L'+(i+1),parts,displayText};
 });
 return {lines,gaps,spokenWords,density};
}
/** Literal orthographic answer check; no semantic, accent or CEFR quality judgement. */
export function normalizeDictationAnswer(value:string):string{
 return value.trim().toLowerCase().replace(/[‘’]/g,"'").replace(/^[\s.,!?;:]+|[\s.,!?;:]+$/g,'');
}
export function checkDictationAnswers(sheet:Pick<DictationSheet,'gaps'>,answers:Readonly<Record<string,string>>){
 return sheet.gaps.map(g=>({id:g.id,correct:normalizeDictationAnswer(answers[g.id]??'')===
  normalizeDictationAnswer(g.answer),expected:g.answer}));
}
/** Segment replay requires times from the EXACT MP3. No inferred timestamps. */
export function validVerifiedSegments(lines:readonly DictationLine[],segments:readonly VerifiedSentenceSegment[]|undefined,
 assetSha256:string|undefined,durationSeconds:number|undefined):boolean{
 if(!segments?.length||!assetSha256||!Number.isFinite(durationSeconds)||!durationSeconds)return false;
 if(segments.length!==lines.length)return false;
 let previousEnd=0;
 for(let i=0;i<segments.length;i++){
  const s=segments[i];
  if(s.lineId!==lines[i].id||s.assetSha256!==assetSha256||
   !Number.isFinite(s.startMs)||!Number.isFinite(s.endMs)||
   s.startMs<previousEnd||s.startMs<0||s.endMs<=s.startMs||
   s.endMs>(durationSeconds as number)*1000+150)return false;
  previousEnd=s.endMs;
 }
 return true;
}


/**
 * Owner-approved compact A/B-turn Dictation, sourced ONLY from the transcript
 * returned by the gated, already-scored attempt API. No answers or transcripts
 * are bundled into the web client.
 */
export type TurnPracticeMode='light'|'focus';
export type TurnDictationSheet={
 lines:DictationLine[];gaps:DictationGap[];spokenWords:number;mode:TurnPracticeMode;
};
const turnTargets:Readonly<Record<string,{count:number;light:readonly number[]}>>={
 'LIS-A1-03':{count:9,light:[1,2,4,6,7]},
 'LIS-A2-01':{count:7,light:[0,2,3,5]},
 'LIS-B1-01':{count:6,light:[0,1,3,5]}
};
// R1 reviewed positions, not a new answer bank. Bind to the exact normalized
// post-submit transcript and current recording; fingerprint is a drift guard,
// not an authorization or cryptographic integrity claim. New clips remain disabled.
type DialogueExtension={url:string;sha256:string;duration:number;sourceFingerprint:number;count:number;light:readonly number[];ordinals:readonly number[]};
const dialogueExtensions:Readonly<Record<string,DialogueExtension>>=Object.freeze({
 "LIS-A1-05": {
  "url": "/foundation-audio/LIS-A1-05-v1.mp3",
  "sha256": "f97d2a280d3800b70f45fd99e32de2d0a5a01c0cb541f48d9cfc5443ea75f109",
  "duration": 35.275,
  "sourceFingerprint": 3267502705,
  "count": 9,
  "light": [
   1,
   2,
   3,
   5,
   6
  ],
  "ordinals": [
   4,
   4,
   9,
   9,
   8,
   2,
   8,
   4,
   7
  ]
 },
 "LIS-A2-03": {
  "url": "/foundation-audio/LIS-A2-03-v1.mp3",
  "sha256": "9142946715f6108c8b8ea7bca13f0d253cbe4f4770d87edad9d0905b2f17aaef",
  "duration": 58.566531,
  "sourceFingerprint": 3230596786,
  "count": 9,
  "light": [
   1,
   2,
   4,
   6,
   8
  ],
  "ordinals": [
   12,
   2,
   9,
   5,
   9,
   6,
   2,
   4,
   3
  ]
 },
 "LIS-A2-04": {
  "url": "/foundation-audio/LIS-A2-04-v1.mp3",
  "sha256": "7bdc3f53e355e3bb5d2c630277a90fe8c8a2d8ec0d93ee23dd851e42e81795b9",
  "duration": 47.85,
  "sourceFingerprint": 2804527690,
  "count": 9,
  "light": [
   1,
   2,
   3,
   4,
   7
  ],
  "ordinals": [
   11,
   11,
   7,
   23,
   4,
   4,
   10,
   12,
   9
  ]
 },
 "LIS-A2-06": {
  "url": "/foundation-audio/LIS-A2-06-v1.mp3",
  "sha256": "3196ce810efbaf5d15e2472e2eac41e2d87ba6ba25ee607713fcb12b94485494",
  "duration": 40.475,
  "sourceFingerprint": 538269978,
  "count": 8,
  "light": [
   0,
   1,
   5,
   7
  ],
  "ordinals": [
   6,
   9,
   3,
   12,
   3,
   16,
   8,
   6
  ]
 },
 "LIS-B1-04": {
  "url": "/foundation-audio/LIS-B1-04-v2.mp3",
  "sha256": "5dde5cf6514d40c37dd4e04d0c1dd21b43fefbc722fba700e3278c8dae017a51",
  "duration": 84.576,
  "sourceFingerprint": 1477975865,
  "count": 9,
  "light": [
   1,
   3,
   4,
   7,
   8
  ],
  "ordinals": [
   22,
   7,
   7,
   11,
   29,
   22,
   3,
   20,
   11
  ]
 },
 "LIS-B1-05": {
  "url": "/foundation-audio/LIS-B1-05-v1.mp3",
  "sha256": "104a38b181fa7588ccab4619e0655cdbc513494f7c0e925e52b6bfaf8ae2eea1",
  "duration": 64.219,
  "sourceFingerprint": 622562529,
  "count": 9,
  "light": [
   0,
   2,
   3,
   6,
   7
  ],
  "ordinals": [
   17,
   17,
   16,
   1,
   0,
   5,
   4,
   22,
   12
  ]
 },
 "LIS-B1-07": {
  "url": "/foundation-audio/LIS-B1-07-v1.mp3",
  "sha256": "e601704b3e7579a4880b490f4b07b6b10092415cdd25fa238384cec37e89b435",
  "duration": 68.816,
  "sourceFingerprint": 4046948625,
  "count": 10,
  "light": [
   0,
   2,
   5,
   6,
   8
  ],
  "ordinals": [
   23,
   10,
   6,
   11,
   11,
   20,
   8,
   5,
   20,
   8
  ]
 }
});
export function dictationDialogueExtension(id:string):DialogueExtension|undefined{
 return Object.prototype.hasOwnProperty.call(dialogueExtensions,id)?dialogueExtensions[id]:undefined;
}
export function splitSpeakerTurns(source:string):string[]{
 if(typeof source!=='string'||!source.trim())return [];
 return source.replace(/\r\n?/g,'\n').trim().split(/\n+/).map(s=>s.trim()).filter(Boolean);
}
export function buildTurnDictationSheet(
 source:string,lessonId:string,mode:TurnPracticeMode='light'
):TurnDictationSheet{
 const extension=dictationDialogueExtension(lessonId);
 const spec=extension??turnTargets[lessonId];
 if(!spec||!['light','focus'].includes(mode))throw Error('Unsupported turn-based Dictation pilot/mode');
 const turns=splitSpeakerTurns(source);
 if(turns.length!==spec.count)throw Error('Original speaker-turn count differs from approved pilot');
 if(extension&&stableRank(turns.join('\n'))!==extension.sourceFingerprint)throw Error('Transcript differs from reviewed dialogue');
 const chosen=new Set(mode==='light'?spec.light:turns.map((_,i)=>i));
 const gaps:DictationGap[]=[];
 let spokenWords=0;
 const lines=turns.map((line,i)=>{
  const label=line.match(/^\s*[\p{L}][\p{L} .'-]{0,22}:\s*/u)?.[0]||'';
  if(!label)throw Error('Missing speaker label on original audio turn');
  const candidates=[...line.slice(label.length).matchAll(words)].map(m=>({
   answer:m[0],start:label.length+(m.index??0),
   eligible:m[0].length>=4&&!stopwords.has(m[0].toLowerCase())
  }));
  spokenWords+=candidates.length;
  const good=candidates.filter(c=>c.eligible);
  if(chosen.has(i)&&!(extension?candidates[extension.ordinals[i]]:good.length))throw Error('Turn has no valid fill-in target');
  // Select one content word from the AUTHORIZED transcript at runtime.
  // The selection metadata has turn positions only, never bundled answer keys.
  const pick=chosen.has(i)?(extension?candidates[extension.ordinals[i]]:[...good].sort((a,b)=>
   stableRank(lessonId+'|'+i+'|'+a.answer)-stableRank(lessonId+'|'+i+'|'+b.answer))[0]):null;
  const parts:DictationPart[]=pick
   ?[
     {kind:'text',text:line.slice(0,pick.start)},
     {kind:'gap',id:'L'+(i+1)+'-G1'},
     {kind:'text',text:line.slice(pick.start+pick.answer.length)}
    ]
   :[{kind:'text',text:line}];
  if(pick)gaps.push({id:'L'+(i+1)+'-G1',answer:pick.answer,lineId:'L'+(i+1),ordinal:gaps.length+1});
  return {id:'L'+(i+1),parts,displayText:line};
 });
 if(gaps.length!==chosen.size)throw Error('Compact Dictation gap target mismatch');
 return {lines,gaps,spokenWords,mode};
}
