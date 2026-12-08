// Draft-only adapter for the interactive pilot. No import, release, storage or grading side effects.
// Existing AcademicAttempt.answers remains Record<string,string>. A new content version is mandatory
// when the task/answer representation changes. The existing grader will receive projected strings.
import {uniqueIds,validPairs,checkTileSequence} from './interactive-practice.mjs';
const clone=v=>JSON.parse(JSON.stringify(v));
const normalization=['trim','casefold','collapse_spaces','strip_terminal_punctuation'];
/** @returns {never} */
const fail=message=>{throw new Error('Interactive pilot: '+message)};
const require=(ok,message)=>{if(!ok)fail(message)};
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const ids=tokens=>tokens.map(t=>t.id);
const validTokens=tokens=>Array.isArray(tokens)&&tokens.length>0&&tokens.every(t=>record(t)&&typeof t.id==='string'&&typeof t.text==='string'&&!!t.text.trim())&&uniqueIds(ids(tokens));
const sameSet=(a,b)=>a.length===b.length&&uniqueIds(a)&&uniqueIds(b)&&a.every(id=>b.includes(id));
const hexDigest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const version=v=>typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v);
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
const textFor=(tokens,id)=>tokens.find(t=>t.id===id)?.text;
const phrase=(tiles,order)=>order.map(id=>textFor(tiles,id)).join(' ');
const short=(q,prompt,accepted,explanation)=>{
 const {options,...rest}=q;
 require(Array.isArray(accepted)&&accepted.length>0&&accepted.every(s=>typeof s==='string'&&s.trim()),'invalid derived short answer '+q.id);
 return {...rest,type:'short_answer',prompt,answer:{accepted_answers:accepted,normalization:[...normalization]},feedback:{explanation_en:explanation}};
};

/** Compile a review candidate, not a released package. baseDigest is the canonical digest
 * computed by the existing package service (not a client claim). New version is explicit.
 * Independent groups map to source question IDs; guided practice has no academic score slot.
 */
export function compileInteractivePilot(source,fixture,baseDigest,candidateVersion){
 require(source.schema_version===fixture.curriculumVersion&&hexDigest(baseDigest)&&baseDigest===fixture.curriculumCanonicalSha256,'wrong baseline');
 require(version(candidateVersion)&&newer(candidateVersion,source.schema_version),'new content version required');
 const candidate=clone(source);candidate.schema_version=candidateVersion;
 const groups=[],guidedGroups=[],seen=new Set();
 for(const spec of [...fixture.mixedPractice.items,...fixture.additionalConversions.items]){
  const lesson=candidate.lessons.find(l=>l.id===spec.lessonId);
  require(lesson&&['grammar','vocabulary','reading'].includes(lesson.module)&&lesson.cefr_target===spec.cefr,'unsupported lesson '+spec.lessonId);
  require(Array.isArray(spec.sourceIds)&&spec.sourceIds.length&&uniqueIds(spec.sourceIds),'bad source IDs');
  const originals=spec.sourceIds.map(id=>lesson.activities.find(q=>q.id===id));
  require(originals.every(q=>q&&q.type!=='extended_response'&&q.evidence_weight===1&&!seen.has(q.id)),'unknown/duplicate/non-objective source');
  spec.sourceIds.forEach(id=>seen.add(id));
  const guided=['sequence','matching','sort'].includes(spec.kind);
  require(spec.evidence_weight===(guided?0:1),'R1 evidence disposition mismatch');
  const g={id:spec.sourceIds[0]+'-interactive',lessonId:lesson.id,kind:spec.kind,sourceIds:[...spec.sourceIds],prompt:spec.prompt,evidence_weight:spec.evidence_weight};
  const replace=(id,next)=>{const at=lesson.activities.findIndex(q=>q.id===id);require(at>=0,'missing source');lesson.activities[at]=next};
  const q=originals[0];
  if(spec.kind==='sequence'){
   require(originals.length===1&&q.type==='short_answer'&&validTokens(spec.tiles)&&checkTileSequence(ids(spec.tiles),[],spec.accepted)==='incomplete','bad sequence');
   const accepted=spec.accepted.map(order=>phrase(spec.tiles,order));
   require(accepted.every(a=>a.trim()),'invalid guided sequence');
   require(spec.inline&&typeof spec.inline.before==='string'&&typeof spec.inline.after==='string','inline context required');
   Object.assign(g,{tiles:clone(spec.tiles),inline:clone(spec.inline)});
   Object.assign(g,{accepted:clone(spec.accepted),explanation:spec.explanation});
  }else if(spec.kind==='gap'){
   require(originals.length===1&&q.type==='single_choice'&&validTokens(spec.options)&&sameSet(ids(spec.options),ids(q.options))&&spec.options.every(o=>textFor(q.options,o.id)===o.text)&&spec.key===q.answer.correct_option_id,'gap key/options drift');
   require(typeof spec.before==='string'&&typeof spec.after==='string'&&q.prompt.includes(spec.before+'___'+spec.after),'gap context drift');
   Object.assign(g,{options:clone(spec.options),before:spec.before,after:spec.after});
   // Identical original task and options; no change to underlying question.
  }else if(spec.kind==='matching'||spec.kind==='sort'){
   const matching=spec.kind==='matching',items=matching?spec.left:spec.cards,options=matching?spec.right:spec.zones;
   const mapping=matching?spec.pairSourceIds:spec.sourceByCard,key=matching?spec.answer:spec.key;
   require(validTokens(items)&&validTokens(options)&&record(mapping)&&record(key)&&sameSet(Object.keys(mapping),ids(items))&&sameSet(Object.values(mapping),spec.sourceIds)&&sameSet(Object.keys(key),ids(items))&&items.every(t=>ids(options).includes(key[t.id])),'bad grouped mapping');
   if(matching)require(validPairs(ids(items),ids(options),key),'invalid one-to-one key');
   Object.assign(g,{items:clone(items),options:clone(options),sourceByItem:clone(mapping)});
   Object.assign(g,{key:clone(key),explanations:clone(spec.explanations)});
  }else if(spec.kind==='error'){
   require(originals.length===1&&validTokens(spec.words)&&ids(spec.words).includes(spec.key)&&Array.isArray(spec.accepted)&&spec.accepted.length,'bad repair');
   Object.assign(g,{words:clone(spec.words)});
   replace(q.id,short(q,spec.prompt+' '+spec.words.map(w=>w.text).join(' '),spec.accepted.map(r=>textFor(spec.words,spec.key)+' -> '+r),spec.explanation));
  }else if(spec.kind==='evidence'){
   require(originals.length===1&&lesson.module==='reading'&&validTokens(spec.sentences)&&ids(spec.sentences).includes(spec.key)&&lesson.reading_asset?.id===spec.readingAssetId&&spec.sentences.map(s=>s.text).join(' ')===lesson.reading_asset.body,'reading asset mismatch');
   Object.assign(g,{sentences:clone(spec.sentences),readingAssetId:spec.readingAssetId});
   require(sameSet(spec.skill_tags??[],['reading.detail']),'R1 reading tag required');
   replace(q.id,{...short(q,spec.prompt,[textFor(spec.sentences,spec.key)],spec.explanation),skill_tags:['reading.detail']});
  }else fail('unsupported renderer');
  if(guided){
   // No AcademicAttempt slot; preserve original questions and isolate guided keys.
   const {sourceIds,sourceByItem,...practice}=g;
   guidedGroups.push({...practice,relatedSourceIds:sourceIds,placement:'post-submit-or-separate-guided'});
  }else groups.push(g);
 }
 return {status:'author-draft',source:candidate,manifest:{format:2,packageId:source.package_id,baseVersion:source.schema_version,baseDigest,version:candidateVersion,groups,guidedGroups}};
}

/** Bind only to a trusted immutable package with the independently approved digest.
 * The manifest must itself be the trusted reviewed artifact, pinned together with the package.
 * This is a contract helper, not authorization to activate the draft.
 * Legacy attempts return null; a mismatched candidate fails closed. */
export function resolveInteractiveGroups(manifest,approvedDigest,pkg,attempt){
 if(attempt.version!==manifest.version)return null;
 require(manifest.format===2&&Array.isArray(manifest.groups)&&manifest.groups.every(g=>g.evidence_weight===1&&['gap','error','evidence'].includes(g.kind)),'invalid independent manifest');
 require(hexDigest(approvedDigest)&&pkg.digest===approvedDigest&&pkg.id===manifest.packageId&&pkg.version===manifest.version&&pkg.source.schema_version===pkg.version&&pkg.source.package_id===pkg.id&&attempt.packageId===pkg.id,'version/digest mismatch');
 const lesson=pkg.source.lessons.find(l=>l.id===attempt.lessonId);
 require(lesson,'lesson unavailable');
 const groups=manifest.groups.filter(g=>g.lessonId===lesson.id);
 require(groups.every(g=>g.sourceIds.every(id=>lesson.activities.some(q=>q.id===id))),'missing bound question');
 return groups;
}
const parse=value=>{try{return JSON.parse(value)}catch{return null}};
/** Serialize real controlled state into existing string-valued per-question fields.
 * Unanswered values are empty; partial sequence/repair state is saved losslessly.
 * No answer is inferred from a key, and unrelated fields remain owned by the parent. */
/** @returns {Record<string,string>} */
export function encodeInteractiveResponse(g,value){
 require(g.evidence_weight===1&&Array.isArray(g.sourceIds)&&['gap','error','evidence'].includes(g.kind),'guided or unsupported academic response');
 const one=g.sourceIds[0];
 if(g.kind==='gap'||g.kind==='evidence'){
  require(typeof value==='string'&&(!value||ids(g.kind==='gap'?g.options:g.sentences).includes(value)),'unknown selected ID');
  return {[one]:value};
 }
 if(g.kind==='error'){
  require(record(value)&&Object.keys(value).length===2&&typeof value.id==='string'&&typeof value.repair==='string'&&value.repair.length<=1000&&(!value.id?!value.repair:ids(g.words).includes(value.id)),'invalid repair response');
  return {[one]:value.id?JSON.stringify({id:value.id,repair:value.repair}):''};
 }
 return fail('unsupported response');
}
export function decodeInteractiveResponse(g,answers){
 require(g.evidence_weight===1&&Array.isArray(g.sourceIds)&&['gap','error','evidence'].includes(g.kind),'guided or unsupported saved response');
 const raw=answers[g.sourceIds[0]]??'';
 require(g.sourceIds.every(id=>answers[id]===undefined||typeof answers[id]==='string'),'invalid saved response');
 let value;
 if(g.kind==='error')value=raw?parse(raw):{id:'',repair:''};
 else value=raw;
 encodeInteractiveResponse(g,value);return value;
}
/** Projection for the existing deterministic grader, never an alternative grader.
 * All interactive items must be complete. Call after loading the exact saved attempt,
 * before format checks / common submit. Do not overwrite raw draft responses.
 */
export function projectInteractiveAnswers(groups,answers){
 require(record(answers)&&Object.values(answers).every(v=>typeof v==='string'),'bad answer map');
 const projected={...answers},seen=new Set();
 for(const g of groups){
  require(g.evidence_weight===1&&Array.isArray(g.sourceIds)&&['gap','error','evidence'].includes(g.kind),'guided response cannot enter grading');
  require(g.sourceIds.every(id=>!seen.has(id)),'overlapping groups');g.sourceIds.forEach(id=>seen.add(id));
  const value=decodeInteractiveResponse(g,answers),one=g.sourceIds[0];
  if(g.kind==='error'){require(value.id&&value.repair.trim(),'incomplete repair');projected[one]=textFor(g.words,value.id)+' -> '+value.repair.trim()}
  else if(g.kind==='evidence'){require(value,'incomplete evidence');projected[one]=textFor(g.sentences,value)}
  else if(g.kind==='gap'){require(value,'incomplete gap');projected[one]=value}
  else fail('unsupported response');
 }
 return projected;
}
