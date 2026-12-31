/**
 * Listening Dictation — after-submission, unscored practice only.
 * Pass in ONLY an authorized, already-revealed transcript from the existing
 * gated attempt transcript API. Never import transcript strings into a bundle.
 */
import replayMetadata from '../content/listening-dictation-verified-replay.json';
export const DICTATION_PILOT_IDS=['LIS-A1-03','LIS-A2-01','LIS-B1-01'] as const;
export const dictationPilotEligible=(id:string,audioUrl?:string):boolean=>
 (DICTATION_PILOT_IDS as readonly string[]).includes(id)||
 Boolean(dictationDialogueExtension(id)&&(!audioUrl||dictationDialogueExtension(id)?.url===audioUrl))||
 Boolean(dictationWholeTrackExtension(id)&&(!audioUrl||dictationWholeTrackExtension(id)?.url===audioUrl));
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


/** R2: academic-approved positional metadata only. No transcript or answer bank.
 * Exact source length/fingerprint is a drift guard, not authorization or a cryptographic proof.
 * The existing scored-attempt transcript endpoint remains the authorization boundary.
 * No segment timings or independent clip playback are enabled for R2.
 */
type WholeTrackExtension={url:string;sha256:string;duration:number;sourceLength:number;sourceFingerprint:number;gaps:readonly (readonly [number,number,boolean])[]};
const wholeTrackExtensions:Readonly<Record<string,WholeTrackExtension>>=Object.freeze({
 "LIS-A1-01":{"url":"/foundation-audio/LIS-A1-01-v2.mp3","sha256":"99e89bc0ec02c91732b3b265447012841199b52da84db79615f33576bc73dd29","duration":25.632,"sourceLength":472,"sourceFingerprint":1575435770,"gaps":[[36,7,true],[92,8,false],[152,8,true],[185,6,false],[259,5,true],[288,5,false],[350,5,true]]},
 "LIS-A1-02":{"url":"/foundation-audio/LIS-A1-02-v1.mp3","sha256":"d12a2d350f04199ddfe918cdd5072bfcaf5489171aaab4738c8d74da1d3af23d","duration":23.52,"sourceLength":416,"sourceFingerprint":1623806891,"gaps":[[39,6,true],[168,7,false],[192,6,true],[256,8,false],[352,5,true],[366,6,false]]},
 "LIS-A1-04":{"url":"/foundation-audio/LIS-A1-04-v1.mp3","sha256":"dd339af00334eb78d6474b6f83a839830d0afa646e86eaeb4cfa21a8e042c59f","duration":22.025,"sourceLength":441,"sourceFingerprint":4283704786,"gaps":[[6,6,true],[49,8,false],[138,7,true],[184,8,false],[222,7,true],[285,10,false],[370,6,true]]},
 "LIS-A1-06":{"url":"/foundation-audio/LIS-A1-06-v1.mp3","sha256":"91f736e9934476b44df0f4ab59eb2b381326bb144acd4475dcfa91e0fbe5bac6","duration":22.2,"sourceLength":380,"sourceFingerprint":2640982855,"gaps":[[5,7,true],[71,8,false],[126,6,true],[168,5,false],[183,6,true],[253,5,false],[363,6,true]]},
 "LIS-A2-02":{"url":"/foundation-audio/LIS-A2-02-v2.mp3","sha256":"dc8ddb20211e05be2fdc86ffdb419582268255861f67aeb6f96dd1892b4671e3","duration":45.84,"sourceLength":691,"sourceFingerprint":1101424253,"gaps":[[44,6,true],[120,6,false],[212,4,true],[319,7,false],[339,6,true],[377,5,false],[469,7,true],[534,4,false],[623,5,true]]},
 "LIS-A2-05":{"url":"/foundation-audio/LIS-A2-05-v1.mp3","sha256":"efa886aaa4e9b952e318d35b34035436a4fb2787a017333773472733f43cf894","duration":36.125,"sourceLength":612,"sourceFingerprint":2024850574,"gaps":[[17,8,true],[51,10,false],[164,7,true],[267,7,false],[336,5,true],[397,8,false],[438,8,true],[474,11,false],[494,9,true]]},
 "LIS-A2-07":{"url":"/foundation-audio/LIS-A2-07-v1.mp3","sha256":"04937096a911d5db09b470e97e459ded6e973c970a2ba388a6274883bf82064e","duration":25.15,"sourceLength":464,"sourceFingerprint":2525866630,"gaps":[[48,7,true],[85,6,false],[108,6,true],[171,9,false],[234,7,true],[271,5,false],[306,8,true],[342,5,false],[441,10,true]]},
 "LIS-B1-02":{"url":"/foundation-audio/LIS-B1-02-v2.mp3","sha256":"92a7b222b8cf08591f49ac9ad54c6aabf47ab3755af86460a2635ea8efbb011d","duration":71.424,"sourceLength":1108,"sourceFingerprint":232830894,"gaps":[[28,12,true],[88,6,false],[151,9,true],[223,10,false],[397,9,true],[484,7,false],[606,6,true],[892,10,false],[953,8,true],[1067,8,false]]},
 "LIS-B1-03":{"url":"/foundation-audio/LIS-B1-03-v1.mp3","sha256":"7d8bb350809371746697c804356c5ccf1f868d005a931725096e04290af07aeb","duration":64.368,"sourceLength":947,"sourceFingerprint":851332870,"gaps":[[23,7,true],[119,10,false],[274,9,true],[355,10,false],[417,7,true],[523,6,false],[652,5,true],[693,9,false],[922,8,true]]},
 "LIS-B1-06":{"url":"/foundation-audio/LIS-B1-06-v1.mp3","sha256":"5a94108f77bbebb7f196daf3c6a89cb91fbaf5ea101a9f84a525d1ce87a4517d","duration":51.925,"sourceLength":861,"sourceFingerprint":420227435,"gaps":[[22,9,true],[84,9,false],[129,8,true],[282,10,false],[410,9,true],[537,8,false],[613,11,true],[747,6,false],[854,6,true]]},
 "LIS-B1-08":{"url":"/foundation-audio/LIS-B1-08-v1.mp3","sha256":"9082966b597522148eac25d618eff6e698990168a42305110ede1298f384ac82","duration":39.625,"sourceLength":700,"sourceFingerprint":1827598642,"gaps":[[41,9,true],[144,11,false],[165,5,true],[226,13,false],[326,6,true],[406,8,false],[566,8,true],[656,8,false],[685,9,true]]},
 "LIS-B2-01":{"url":"/foundation-audio/LIS-B2-01-v1.mp3","sha256":"995521c99ec8715758cd295a4de04a1788b8772a9e73d703cc72dd977b415056","duration":119.448,"sourceLength":1976,"sourceFingerprint":275342002,"gaps":[[19,7,true],[121,7,false],[171,6,true],[346,8,false],[495,6,true],[651,10,false],[955,11,true],[1056,10,false],[1218,9,true],[1502,10,false],[1557,11,true],[1965,10,false]]},
 "LIS-B2-02":{"url":"/foundation-audio/LIS-B2-02-v1.mp3","sha256":"425467d684e15d064f7b712c2b8a0ad1da4dfab81139ccc2bfdd1a72bddffa99","duration":86.424,"sourceLength":1563,"sourceFingerprint":2371771619,"gaps":[[135,11,true],[154,7,false],[444,9,true],[491,9,false],[574,10,true],[606,11,false],[818,6,true],[1066,11,false],[1097,9,true],[1321,9,false],[1369,10,true]]},
 "LIS-B2-03":{"url":"/foundation-audio/LIS-B2-03-v1.mp3","sha256":"4263987d6ae97ad3165280424a3f446bf9a51de85860385e155b581bbfd9110a","duration":100.488,"sourceLength":1812,"sourceFingerprint":991384342,"gaps":[[94,8,true],[259,11,false],[628,11,true],[810,12,false],[989,14,true],[1124,8,false],[1403,8,true],[1457,9,false],[1636,13,true],[1717,9,false],[1754,9,true]]},
 "LIS-B2-04":{"url":"/foundation-audio/LIS-B2-04-v1.mp3","sha256":"f8530881abbb6c7c3cb924e924028318d01051f481735a22466fde46aa1c5592","duration":113.064,"sourceLength":1977,"sourceFingerprint":3007921346,"gaps":[[35,6,true],[155,10,false],[360,11,true],[515,9,false],[617,14,true],[689,11,false],[852,14,true],[1020,11,false],[1433,9,true],[1577,12,false],[1948,10,true]]},
 "LIS-C1-01":{"url":"/foundation-audio/LIS-C1-01-v1.mp3","sha256":"c679c9c20308f7b7eacfe3f53207e981c55f308548d6551d3555560bfbf3e13c","duration":126.696,"sourceLength":2283,"sourceFingerprint":1340100629,"gaps":[[85,12,true],[211,10,false],[542,12,true],[768,8,false],[972,11,true],[1077,12,false],[1149,13,true],[1313,10,false],[1414,9,true],[1687,13,false],[1789,10,true],[1891,10,false]]},
 "LIS-C1-02":{"url":"/foundation-audio/LIS-C1-02-v1.mp3","sha256":"6e03dd7fc035b61447011666e561e7305d3af2d8fcadad332b00e7766569658a","duration":138.576,"sourceLength":2576,"sourceFingerprint":524111841,"gaps":[[84,12,true],[158,12,false],[208,8,true],[514,10,false],[576,7,true],[788,9,false],[902,7,true],[1415,8,false],[1433,12,true],[1726,12,false],[2276,11,true],[2470,9,false]]},
 "LIS-C1-03":{"url":"/foundation-audio/LIS-C1-03-v1.mp3","sha256":"f1481659dc47e4089b00a10d95a9f87e44283133e92026224972f65e79e3b50f","duration":143.568,"sourceLength":2705,"sourceFingerprint":114779488,"gaps":[[79,13,true],[294,14,false],[512,11,true],[711,9,false],[876,8,true],[1121,10,false],[1483,6,true],[1581,10,false],[1950,10,true],[2029,13,false],[2203,8,true],[2640,10,false]]},
 "LIS-C1-04":{"url":"/foundation-audio/LIS-C1-04-v1.mp3","sha256":"b5ebcb3967481079fda19713fb38cfd72b9083e9467ba16952d1de04c18e8fec","duration":144.72,"sourceLength":2725,"sourceFingerprint":1030935829,"gaps":[[52,9,true],[438,10,false],[761,10,true],[840,7,false],[931,11,true],[1076,7,false],[1225,6,true],[1669,12,false],[1695,10,true],[1966,13,false],[2428,11,true],[2663,8,false]]},
 "LIS-C2-01":{"url":"/foundation-audio/LIS-C2-01-v1.mp3","sha256":"63cb7e3032a72338d964037b509ca7dba499ffc8d4585b7fc07457c3d3ca5fff","duration":164.4,"sourceLength":2957,"sourceFingerprint":1738537809,"gaps":[[146,10,true],[215,8,false],[425,10,true],[692,7,false],[912,9,true],[1262,10,false],[1493,9,true],[1656,13,false],[1684,10,true],[2017,12,false],[2270,13,true],[2933,8,false]]},
 "LIS-C2-02":{"url":"/foundation-audio/LIS-C2-02-v1.mp3","sha256":"33c2b00cc4e5299cd32fa3e65f11fc495881bdcc27b1010e89b58c6cf3dbacbf","duration":118.992,"sourceLength":1987,"sourceFingerprint":3116985753,"gaps":[[81,12,true],[236,8,false],[299,11,true],[521,7,false],[658,7,true],[735,9,false],[934,7,true],[1078,9,false],[1210,10,true],[1656,8,false],[1880,8,true]]},
 "LIS-C2-03":{"url":"/foundation-audio/LIS-C2-03-v1.mp3","sha256":"a450b3ed2594e77741b89550d12ba9fa83b3d3b10394f1fd341a9b646c4e9e3c","duration":176.856,"sourceLength":3167,"sourceFingerprint":164910311,"gaps":[[229,10,true],[452,11,false],[653,10,true],[693,11,false],[1069,6,true],[1178,9,false],[1208,11,true],[1511,10,false],[1775,13,true],[2051,10,false],[2852,13,true],[3122,7,false]]},
 "LIS-C2-04":{"url":"/foundation-audio/LIS-C2-04-v1.mp3","sha256":"942b76702a147123fd221b3dab636dd8bf8e546b79bf3423d3d5235f7b342579","duration":148.656,"sourceLength":2664,"sourceFingerprint":858900341,"gaps":[[91,14,true],[157,10,false],[305,8,true],[510,9,false],[626,9,true],[819,10,false],[1045,11,true],[1198,12,false],[1289,14,true],[1768,10,false],[2130,9,true],[2406,9,false]]},
 "LIS-A1-07":{"url":"/foundation-audio/LIS-A1-07-v1.mp3","sha256":"45af210e2f78a08e4c233a8d39c4698123e5b38c7ba096042a021ff1fb82a05f","duration":17.952,"sourceLength":255,"sourceFingerprint":2747529422,"gaps":[[29,4,true],[65,4,false],[164,5,true],[196,6,true],[214,7,true],[238,4,false]]},
 "LIS-A1-08":{"url":"/foundation-audio/LIS-A1-08-v1.mp3","sha256":"244ac2ad317c2ed53e027f047e2c48fc9c66f12fe467a36885dbaac3cd228360","duration":22.896,"sourceLength":328,"sourceFingerprint":2717746318,"gaps":[[26,9,true],[80,8,true],[140,7,false],[193,3,true],[224,7,false],[242,6,false],[266,4,true]]},
 "LIS-A2-08":{"url":"/foundation-audio/LIS-A2-08-v1.mp3","sha256":"a2f633e4d215f5ca97480a0727bfa54b9adf3b59869b7732334a1e81024f064d","duration":28.152,"sourceLength":481,"sourceFingerprint":434246970,"gaps":[[7,7,true],[92,10,true],[137,7,false],[165,5,false],[260,4,true],[280,10,true],[342,7,false],[384,7,false],[472,8,true]]},
 "LIS-A2-09":{"url":"/foundation-audio/LIS-A2-09-v1.mp3","sha256":"bcf745f04aab67e32662bb62bbb906c3c9cef3ef7125ab163e94451b095d4cb2","duration":31.176,"sourceLength":488,"sourceFingerprint":540733238,"gaps":[[52,6,true],[68,7,false],[124,7,false],[183,7,true],[206,7,true],[244,7,false],[299,4,false],[314,7,true],[466,7,true]]},
 "LIS-A2-10":{"url":"/foundation-audio/LIS-A2-10-v1.mp3","sha256":"1600bb2df9aee2cfb726d6c519842e87cc18f30cc6c898dea38bdc3aabf1983d","duration":31.248,"sourceLength":462,"sourceFingerprint":1311348936,"gaps":[[33,7,true],[77,5,false],[106,7,true],[195,5,false],[252,6,false],[296,7,false],[309,5,true],[385,10,true],[416,6,true]]},
 "LIS-A2-11":{"url":"/foundation-audio/LIS-A2-11-v1.mp3","sha256":"b30dcb4eecdcbff13f676d34c4efab1593ef5dc383043e4dfe0b3fa40762bf59","duration":23.856,"sourceLength":425,"sourceFingerprint":4166320580,"gaps":[[12,4,true],[72,6,true],[109,5,false],[135,5,true],[161,5,false],[199,5,true],[250,10,true],[304,5,false],[383,7,false]]},
 "LIS-B1-09":{"url":"/foundation-audio/LIS-B1-09-v1.mp3","sha256":"d0c11c72030978ce4e89f08f4f1413cf189c33e53ff7759492b385d4ab11a268","duration":62.112,"sourceLength":1066,"sourceFingerprint":494565576,"gaps":[[23,10,true],[99,6,true],[230,7,false],[305,7,false],[338,8,false],[478,7,true],[623,8,false],[741,9,true],[859,5,false],[1029,6,true]]},
 "LIS-B2-05":{"url":"/foundation-audio/LIS-B2-05-v1.mp3","sha256":"2e77b11888893f5d4e0d84c50e725a133e4973fed0887ff58fabb35e4ed7c577","duration":107.976,"sourceLength":1640,"sourceFingerprint":615169364,"gaps":[[52,9,false],[231,9,true],[446,9,false],[561,6,true],[661,10,true],[928,8,true],[959,10,false],[1068,10,true],[1263,10,false],[1440,8,false],[1608,9,true]]}
});
export function dictationWholeTrackExtension(id:string):WholeTrackExtension|undefined{
 return Object.prototype.hasOwnProperty.call(wholeTrackExtensions,id)?wholeTrackExtensions[id]:undefined;
}
/** Exact original-media evidence only; no transcript or answer text is bundled. */
export type VerifiedWholeTrackReplay={
 url:string;sha256:string;duration:number;sourceLength:number;sourceFingerprint:number;
 mode:'turn'|'segment';textOffsets:readonly number[];rangesMs:readonly (readonly number[])[];
};
export function verifiedWholeTrackReplay(id:string,source:string,audioUrl?:string):VerifiedWholeTrackReplay|undefined{
 const records=replayMetadata as Readonly<Record<string,VerifiedWholeTrackReplay>>;
 const spec=dictationWholeTrackExtension(id);
 const replay=Object.prototype.hasOwnProperty.call(records,id)?records[id]:undefined;
 if(!replay||!spec||!['turn','segment'].includes(replay.mode)||replay.url!==spec.url||
  (audioUrl!==undefined&&audioUrl!==replay.url)||replay.sha256!==spec.sha256||
  replay.duration!==spec.duration||replay.sourceLength!==source.length||
  replay.sourceFingerprint!==stableRank(source)||replay.sourceFingerprint!==spec.sourceFingerprint)return;
 const offsets=replay.textOffsets,ranges=replay.rangesMs;
 if(offsets.length<2||offsets[0]!==0||offsets[offsets.length-1]!==source.length||
  ranges.length!==offsets.length-1||offsets.some((x,i)=>!Number.isSafeInteger(x)||(i>0&&x<=offsets[i-1])))return;
 if(ranges.some((r,i)=>r.length!==2||!r.every(Number.isSafeInteger)||r[0]!==(i===0?0:ranges[i-1][1])||r[1]-r[0]<300)||
  Math.abs(ranges[ranges.length-1][1]-spec.duration*1000)>150)return;
 if(spec.gaps.some(([start,length])=>offsets.some(o=>o>start&&o<start+length)))return;
 return replay;
}
export function buildWholeTrackDictationSheet(source:string,id:string,mode:TurnPracticeMode):TurnDictationSheet{
 const spec=dictationWholeTrackExtension(id);
 if(!spec||!['light','focus'].includes(mode)||source.length!==spec.sourceLength||stableRank(source)!==spec.sourceFingerprint)
  throw Error('Transcript differs from reviewed whole-track practice');
 const gaps:DictationGap[]=[],lines:DictationLine[]=[];
 // Display-only sentence/paragraph boundaries; preserve all original characters.
 // These are NOT replay ranges or speaker-turn timing.
 const edges=verifiedWholeTrackReplay(id,source)?.textOffsets??[0,...Array.from(source.matchAll(/(?:[.!?]\s+|\n+)/g),m=>(m.index??0)+m[0].length).filter(n=>n<source.length),source.length];
 for(let i=0;i<edges.length-1;i++){
  const start=edges[i],end=edges[i+1],lineId='L'+(i+1),parts:DictationPart[]=[];
  let cursor=start;
  spec.gaps.forEach(([offset,length,isLight],index)=>{
   if(offset<start||offset>=end)return;
   if(offset+length>end||offset<cursor)throw Error('Reviewed gap crosses display boundary');
   const answer=source.slice(offset,offset+length);
   if(!/^[A-Za-z]+(?:['’\-][A-Za-z]+)*$/.test(answer))throw Error('Invalid reviewed word');
   if(mode==='light'&&!isLight)return;
   if(offset>cursor)parts.push({kind:'text',text:source.slice(cursor,offset)});
   const gapId='G'+String(index+1).padStart(2,'0');
   parts.push({kind:'gap',id:gapId});gaps.push({id:gapId,answer,lineId,ordinal:gaps.length+1});
   cursor=offset+length;
  });
  if(cursor<end)parts.push({kind:'text',text:source.slice(cursor,end)});
  lines.push({id:lineId,parts,displayText:source.slice(start,end)});
 }
 if(gaps.length!==spec.gaps.filter(g=>mode==='focus'||g[2]).length)throw Error('Reviewed whole-track gap count differs');
 return {lines,gaps,spokenWords:(source.replace(/(?:^|\s)[A-Z][a-zA-Z]{0,20}:\s*/g,' ').match(words)||[]).length,mode};
}
/** Whole-track seek is learner-controlled navigation, not verified segment replay. */
export function wholeTrackSeekTarget(current:number,duration:number,delta:number):number|null{
 if(!Number.isFinite(current)||!Number.isFinite(duration)||duration<=0||!Number.isFinite(delta))return null;
 return Math.max(0,Math.min(duration,current+delta));
}

