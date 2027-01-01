/** Static SLE Reference Library selectors only.
 * No scoring, learner data writes, AI calls, or runtime network requests.
 * The 26 reference entries were independently reviewed: NotebookLM academic PASS.
 * Additional search keywords are optional frontend-only discovery metadata.
 */
export const REFERENCE_KINDS=[
 {id:'irregular_verbs',label:'Irregular verbs'},
 {id:'collocations',label:'Collocations'},
 {id:'phrasal_verbs',label:'Phrasal verbs'},
 {id:'idioms',label:'Idioms'},
 {id:'common_mistakes',label:'Common mistakes'},
 {id:'learning_tips',label:'Learning tips'},
] as const;
export const REFERENCE_V2_KINDS=[
 {id:'writing_connectors',label:'Writing connectors'},
 {id:'frequency_expressions',label:'Frequency expressions'},
 {id:'grammar_comparisons',label:'Grammar comparisons'},
 {id:'writing_toolkit',label:'Writing toolkit'},
 {id:'word_families',label:'Word families'},
 {id:'confusable_words',label:'Confusable words'},
 {id:'reading_strategies',label:'Reading strategies'},
 {id:'listening_strategies',label:'Listening strategies'},
 {id:'degree_expressions',label:'Degree & intensity'},
 {id:'preposition_patterns',label:'Preposition patterns'},
 {id:'writing_functions',label:'Writing functions'},
 ] as const;
export const REFERENCE_B04_KINDS=[
 {id:'lexical',label:'Words & phrases'},
 {id:'strategy',label:'Strategy'},
 {id:'worked_example',label:'Worked example'},
] as const;
export type ReferenceKind=typeof REFERENCE_KINDS[number]['id']|typeof REFERENCE_V2_KINDS[number]['id']|typeof REFERENCE_B04_KINDS[number]['id'];
export type ReferenceLevel='A1'|'A2'|'B1'|'B2'|'C1'|'C2'|'not_tagged';
export type ReferenceRegister='neutral'|'informal'|'formal'|'neutral to formal'|'not_tagged';
export type ReferenceSkill='grammar'|'vocabulary'|'reading'|'writing'|'listening';
export type ReferenceEntry={
 id:string;kind:ReferenceKind;level:ReferenceLevel;register:ReferenceRegister;
 vi?:string; examples?: (string|{context:string;model:string})[];
 check?:{prompt:string;model:string}; stimulus?:{type:string;title:string;columns?:string[];rows?:(string|number)[][];stages?:string[];steps?:string[]};
 relatedIds?:string[]; lessonIds?:string[]; aliases?:string[];
 term:string;meaning:string;example:string;note:string;skill:ReferenceSkill;
 forms?:{base:string;past:string;participle:string};
 sourceCard?:{lessonId:string;level:string;exampleVi?:string};
 wordForms?:Partial<Record<'N'|'V'|'Adj'|'Adv',string>>;
 search_keywords?:string[];
 // Reviewed v2 specialist fields; legacy 26 references do not require them.
 pattern_group?:string;common_error?:string;
 verb_priority?:'core'|'extended';
 function?:string;grammatical_type?:string;construction?:string;
 frequency_type?:'indefinite_frequency'|'definite_frequency';
 qualitative_band?:string;position_rule?:string;
 // Reviewed Wave 2 reference-only specialist content; suggested levels may
 // be ranges (A1–A2 / B1–B2), not proficiency labels or learner scores.
 suggested_level?:string;
 concept?:string;use_decision?:string;patterns?:string;contrast?:string;watch_out?:string;
 process_step?:string;purpose?:string;steps?:string;
 worked_micro_example?:string;self_check?:string;avoid?:string;
 keywords?:string[];
 // Reviewed Wave 3 educational reference fields: keep text source-authored.
 register_or_mode?:string;meaning_or_strategy?:string;
 pattern_or_procedure?:string;independent_illustration?:string;
 contrast_or_reasoning?:string;watch_out_or_limits?:string;
 learner_self_check?:string;search_hints?:string[];
};
export type ReferenceFilters={
 query:string;kind:'all'|ReferenceKind;level:'all'|ReferenceLevel;
 register:'all'|ReferenceRegister;
};
export type RelatedCatalogLesson={id:string;title:string;module:string;cefr:string};

export const normalizeReferenceText=(text:string)=>text.normalize('NFKC').toLocaleLowerCase('en').trim().replace(/\s+/g,' ');
const tokens=(text:string)=>normalizeReferenceText(text).match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu)??[];
const normalized=(text:string)=>tokens(text).join(' ');
export function referenceRank(e:ReferenceEntry,query:string,aliases:readonly string[]=[]):number{
 const q=normalized(query);if(!q)return 0;
 const terms=[e.term,...Object.values(e.forms??{}).flatMap(x=>x.split(/\s*\/\s*/)),...(e.aliases??[]),...aliases].map(normalized);
 if(terms.includes(q))return 0;
 const hints=[...(e.search_keywords??[]),...(e.keywords??[]),...(e.search_hints??[])].map(normalized);
 if(hints.includes(q))return 1;
 const words=tokens(q);
 const has=(s:string,w:string)=>(' '+s+' ').includes(' '+w+' ');
 if(terms.some(t=>words.every(w=>has(t,w))))return 2;
 if(terms.some(t=>t.startsWith(q)))return 3;
 const fields=[e.meaning,e.example,e.note,e.vi,e.pattern_group,e.common_error,e.function,e.grammatical_type,e.construction,e.position_rule,e.concept,e.use_decision,e.patterns,e.contrast,e.watch_out,e.purpose,e.steps,e.worked_micro_example,e.self_check,e.avoid,e.meaning_or_strategy,e.pattern_or_procedure,e.independent_illustration,e.contrast_or_reasoning,e.watch_out_or_limits,e.learner_self_check,...(e.examples??[]).map(x=>typeof x==='string'?x:x.context+' '+x.model),...hints,...terms].filter(Boolean).map(x=>normalized(x!)).join(' ');
 if(words.every(w=>has(fields,w)))return 4;
 // Legacy discovery synonyms can match an inflected/prefix form, but only after exact word matches.
 if(words.every(w=>fields.split(" ").some(token=>token.startsWith(w))))return 5;
 return Infinity;
}
export function referenceLevels(e:ReferenceEntry):string[]{
 const order=['A1','A2','B1','B2','C1','C2'];
 if(e.level!=='not_tagged')return [e.level];
 const range=e.suggested_level?.split(/[–-]/).map(x=>x.trim())??[];
 const lo=order.indexOf(range[0]),hi=order.indexOf(range[1]??range[0]);
 return lo>=0&&hi>=lo?order.slice(lo,hi+1):[];
}
export function filterReferenceEntries(entries:readonly ReferenceEntry[],filter:ReferenceFilters,aliases:ReadonlyMap<string,string[]>=new Map()):ReferenceEntry[]{
 return entries.map(e=>({e,rank:referenceRank(e,filter.query,aliases.get(e.id))})).filter(({e,rank})=>{
  if(!Number.isFinite(rank)||filter.kind!=='all'&&e.kind!==filter.kind)return false;
  if(filter.level!=='all'&&!(filter.level==='not_tagged'?!referenceLevels(e).length:referenceLevels(e).includes(filter.level))&&!(filter.query.trim()&&rank===0&&!referenceLevels(e).length))return false;
  if(filter.register!=='all'&&e.register!==filter.register&&!(e.register==='neutral to formal'&&['neutral','formal'].includes(filter.register)))return false;
  return true;
 }).sort((a,b)=>a.rank-b.rank).map(x=>x.e);
}
/** Exact, explicitly verified topic mappings only; no arbitrary skill fallback. */
export function availableRelatedLessons(item:ReferenceEntry,lessons:readonly RelatedCatalogLesson[],limit=2):RelatedCatalogLesson[]{
 return lessons.filter(x=>(item.lessonIds??[]).includes(x.id)&&x.module===item.skill&&!!x.title).slice(0,Math.max(0,limit));
}
