'use client';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Bookmark,X} from 'lucide-react';
import {r3Entries,r3CardEntries,r3CardById,r3Topics,r3CommunicationCollections,r3GrammarIndex,r3LinkSupplement,r3CardLinks,r3Secondary,r3Equivalent,r3RelatedLessons,referenceHasKind,wordForms,frequencyRank,frequencyLabels} from '../domain/reference-library-r3';
import {soundReference,referenceModelCue,pronunciationFormativeEntries} from '../domain/pronunciation-formative-r1';
import {SyncedModelAudio} from './synced-model-audio';
import type {ReactNode} from 'react';
import b04 from '../content/reference-library-b04.json';
import {loadStudyNotebook} from '../infrastructure/browser/study-notebook-storage';
import source from '../content/reference-library-pilot-v1.json';
import waveOne from '../content/reference-library-v2-wave1-reviewed.json';
import connectorWaveTwo from '../content/reference-library-v2-writing-connectors-wave2-reviewed.json';
import grammarWritingWaveTwo from '../content/reference-library-v2-grammar-writing-reviewed.json';
import crossSkillWaveThree from '../content/reference-library-v3-cross-skill-reviewed.json';
import degreeUsageWaveFour from '../content/reference-library-v4-degree-usage-reviewed.json';
import fullVerbs from '../content/reference-library-v2-irregular-candidate.json';
import {foundationRequest} from '../infrastructure/browser/client-services';
import type {Catalog} from './foundation';
import {
 REFERENCE_KINDS,REFERENCE_V2_KINDS,REFERENCE_B04_KINDS,filterReferenceEntries,referenceRank,referenceLevels,
 type ReferenceEntry,type ReferenceFilters,type ReferenceKind,
 type ReferenceLevel,type ReferenceRegister,type ReferenceSkill
} from '../domain/reference-library';

// Six original approved verbs stay byte-for-byte in the 26-entry pilot.
// The 185-entry full corpus independently covers all 15 reviewed Wave 1 verbs;
// use its literal approved forms/examples instead of duplicating those lemmas.
const CORPUS_ENTRIES=fullVerbs.new_entries.map(item=>({
 id:item.id,kind:'irregular_verbs' as const,term:item.base,
 meaning:item.meaning,example:item.example,note:item.usage_note,
 level:'not_tagged' as const,register:'not_tagged' as const,skill:'grammar' as const,
 forms:{base:item.base,past:item.past,participle:item.participle},
 search_keywords:item.search_terms,verb_priority:item.tier,
}));
type ReviewedGrammarComparison={
 id:string;kind:'grammar_comparisons';title:string;suggested_level:string;
 concept:string;use_decision:string;patterns:string;example:string;
 contrast:string;watch_out:string;keywords:string[];
};
type ReviewedWritingToolkit={
 id:string;kind:'writing_toolkit';title:string;suggested_level:string;
 process_step:string;purpose:string;steps:string;worked_micro_example:string;
 self_check:string;avoid:string;keywords:string[];
};
// Typed, reviewed static source. No learner storage, network, AI or topic lesson links.
const GRAMMAR_WRITING_ENTRIES:ReferenceEntry[]=
 (grammarWritingWaveTwo.entries as unknown as (ReviewedGrammarComparison|ReviewedWritingToolkit)[]).map(x=>
  x.kind==='grammar_comparisons'
   ?{id:x.id,kind:x.kind,term:x.title,meaning:x.use_decision,
     example:x.example,note:x.watch_out,level:'not_tagged',register:'not_tagged',skill:'grammar',
     suggested_level:x.suggested_level,concept:x.concept,use_decision:x.use_decision,
     patterns:x.patterns,contrast:x.contrast,watch_out:x.watch_out,keywords:x.keywords}
   :{id:x.id,kind:x.kind,term:x.title,meaning:x.purpose,
     example:x.worked_micro_example,note:x.avoid,level:'not_tagged',register:'not_tagged',skill:'writing',
     suggested_level:x.suggested_level,process_step:x.process_step,purpose:x.purpose,
     steps:x.steps,worked_micro_example:x.worked_micro_example,self_check:x.self_check,
     avoid:x.avoid,keywords:x.keywords}
 );
type ReviewedWaveThree={
 id:string;kind:ReferenceKind;title:string;suggested_level:string;register_or_mode:string;
 meaning_or_strategy:string;pattern_or_procedure:string;independent_illustration:string;
 contrast_or_reasoning:string;watch_out_or_limits:string;learner_self_check:string;search_hints:string[];
};
const WAVE3_ENTRIES:ReferenceEntry[]=(crossSkillWaveThree.entries as unknown as ReviewedWaveThree[]).map(x=>{
 const skill:ReferenceSkill=x.kind==='reading_strategies'?'reading'
  :x.kind==='listening_strategies'?'listening':'vocabulary';
 // Source-authored register detail is rendered verbatim. Only unambiguous
 // standard tags are projected into legacy navigation filter.
 const reg=x.register_or_mode.toLowerCase();
 const register:ReferenceRegister=reg.startsWith('neutral to formal')?'neutral to formal'
  :reg.startsWith('neutral')?'neutral'
  :reg.startsWith('informal')?'informal'
  :reg.startsWith('formal')?'formal':'not_tagged';
 return {id:x.id,kind:x.kind,term:x.title,meaning:x.meaning_or_strategy,
  example:x.independent_illustration,note:x.watch_out_or_limits,
  skill,level:'not_tagged',register,suggested_level:x.suggested_level,
  register_or_mode:x.register_or_mode,meaning_or_strategy:x.meaning_or_strategy,
  pattern_or_procedure:x.pattern_or_procedure,independent_illustration:x.independent_illustration,
  contrast_or_reasoning:x.contrast_or_reasoning,watch_out_or_limits:x.watch_out_or_limits,
  learner_self_check:x.learner_self_check,search_hints:x.search_hints};
});
const WAVE3_KINDS:ReferenceKind[]=[
 'phrasal_verbs','collocations','word_families','confusable_words','idioms',
 'reading_strategies','listening_strategies'
];
type ReviewedWaveFour={
 id:string;kind:ReferenceKind;title:string;suggested_level:string;register_or_mode:string;
 meaning_or_strategy:string;pattern_or_procedure:string;independent_illustration:string;
 contrast_or_reasoning:string;watch_out_or_limits:string;learner_self_check:string;search_hints:string[];
};
const WAVE4_ENTRIES:ReferenceEntry[]=(degreeUsageWaveFour.entries as unknown as ReviewedWaveFour[]).map(x=>{
 const skill:ReferenceSkill=x.kind==='reading_strategies'?'reading'
  :x.kind==='listening_strategies'?'listening'
  :x.kind==='writing_functions'?'writing'
  :x.kind==='preposition_patterns'?'grammar':'vocabulary';
 const reg=x.register_or_mode.toLowerCase();
 const register:ReferenceRegister=reg.startsWith('neutral to formal')?'neutral to formal'
  :reg.startsWith('neutral')?'neutral':reg.startsWith('informal')?'informal'
  :reg.startsWith('formal')?'formal':'not_tagged';
 return {id:x.id,kind:x.kind,term:x.title,meaning:x.meaning_or_strategy,
  example:x.independent_illustration,note:x.watch_out_or_limits,skill,
  level:'not_tagged',register,suggested_level:x.suggested_level,
  register_or_mode:x.register_or_mode,meaning_or_strategy:x.meaning_or_strategy,
  pattern_or_procedure:x.pattern_or_procedure,independent_illustration:x.independent_illustration,
  contrast_or_reasoning:x.contrast_or_reasoning,watch_out_or_limits:x.watch_out_or_limits,
  learner_self_check:x.learner_self_check,search_hints:x.search_hints};
});
const WAVE4_KINDS:ReferenceKind[]=[
 'degree_expressions','preposition_patterns','writing_functions',
 'reading_strategies','listening_strategies'
];
const OLD_ENTRIES=[...source.entries,
 ...waveOne.entries.filter(x=>x.kind!=='irregular_verbs'),
 ...connectorWaveTwo.entries,
 ...CORPUS_ENTRIES,...GRAMMAR_WRITING_ENTRIES,...WAVE3_ENTRIES,...WAVE4_ENTRIES] as ReferenceEntry[];

type Scope='General English'|'IELTS'|'TOEFL iBT';
type Placement={entry_id:string;title_or_term:string;entry_type:'lexical'|'strategy'|'worked_example';register:string;search_tags:string[];decision:'NEW'|'REUSE';existing_ref_ids:string[];related_ref_ids:string[];subtopic_id:string;content:null|{meaning_or_purpose_en:string;usage_or_strategy_en:string;examples_en:NonNullable<ReferenceEntry['examples']>;pitfall_en:string;optional_support_vi:string;pattern_or_contrast_en?:string;optional_self_check?:ReferenceEntry['check'];stimulus_data?:ReferenceEntry['stimulus']}};
type Group={group_id:string;title:string;scope:string;subtopics:{subtopic_id:string;title:string}[];entries:Placement[]};
export const REFERENCE_GROUPS=b04.groups as unknown as Group[];
const groupScope=(g:Group):Scope=>g.scope==='shared'?'General English':g.scope.startsWith('ielts')?'IELTS':'TOEFL iBT';
const referenceCount=(n:number)=>n+' '+(n===1?'reference':'references');
const canonicalId=(p:Placement)=>p.decision==='REUSE'?p.existing_ref_ids[0]:p.entry_id;
// Explicit topic matches, validated again against the imported catalog before navigation.
const lessonMap:Record<string,string[]>={
 'REF-MIS-02':['GRA-B1-02'],'REF2-GRM-001':['GRA-A2-01'],'REF2-GRM-002':['GRA-B1-01'],'REF2-GRM-003':['GRA-A2-08'],
 'REF2-GRM-004':['GRA-B1-02'],'REF2-GRM-005':['GRA-A2-11'],'REF2-GRM-006':['GRA-A2-11'],
 'REF2-GRM-009':['GRA-A2-03'],'REF2-GRM-012':['GRA-A2-06','GRA-A2-12'],'REF2-GRM-013':['GRA-A2-06'],
 'REF2-GRM-015':['GRA-A2-14'],'REF2-GRM-016':['GRA-B1-06'],'REF2-GRM-017':['GRA-A2-04'],
 'REF2-GRM-018':['GRA-A2-15','GRA-B1-11'],'REF2-GRM-019':['GRA-A2-16'],'REF2-GRM-020':['GRA-B1-12']
};
const newEntries:ReferenceEntry[]=REFERENCE_GROUPS.flatMap(g=>g.entries.filter(p=>p.decision==='NEW').map(p=>{
 const c=p.content!;const ex=c.examples_en[0];
 return {id:p.entry_id,term:p.title_or_term,kind:p.entry_type,level:'not_tagged',register:(['neutral','informal','formal'].includes(p.register)?p.register:'not_tagged') as ReferenceRegister,
  skill:p.entry_type==='lexical'?'vocabulary':'writing',meaning:c.meaning_or_purpose_en,note:c.pitfall_en,example:typeof ex==='string'?ex:ex?ex.context+' — '+ex.model:'',
  examples:c.examples_en,meaning_or_strategy:c.meaning_or_purpose_en,pattern_or_procedure:c.pattern_or_contrast_en,
  use_decision:c.usage_or_strategy_en,vi:c.optional_support_vi,check:c.optional_self_check,stimulus:c.stimulus_data,
  search_keywords:p.search_tags.filter(x=>!x.startsWith('layer:')),relatedIds:p.related_ref_ids};
}));
export const REFERENCE_ENTRIES:ReferenceEntry[]=[...OLD_ENTRIES.map(e=>({...e,lessonIds:lessonMap[e.id],vi:(b04.legacy_vi_support as Record<string,string>)[e.id]})),...newEntries,...r3Entries].map(e=>({...e,lessonIds:[...new Set([...(e.lessonIds??[]),...r3RelatedLessons(e.id)])],relatedIds:[...new Set([...(e.relatedIds??[]),...r3CardLinks.filter(x=>x.referenceId===e.id).map(x=>x.cardId)])]}));
const canonicalIds=new Set(REFERENCE_ENTRIES.map(e=>e.id));
const byId=new Map([...REFERENCE_ENTRIES,...r3CardEntries].map(e=>[e.id,e]));
// Mixed lists use one canonical ID for approved equivalent references; lesson-card browse retains every original ID.
for(const [card,id] of r3Equivalent){const tags=r3Secondary.get(card);if(tags)r3Secondary.set(id,new Set([...(r3Secondary.get(id)??[]),...tags]))}

export const referenceKindLabel=(k:ReferenceKind)=>[...REFERENCE_KINDS,...REFERENCE_V2_KINDS,...REFERENCE_B04_KINDS].find(x=>x.id===k)?.label??k;
const categories=[
 ['Words & Phrases','Word forms, phrases, collocations and vocabulary by topic',['irregular_verbs','collocations','phrasal_verbs','idioms','word_families','confusable_words','lexical']],
 ['Grammar & Usage','Grammar comparisons, usage patterns and common mistakes',['grammar_comparisons','preposition_patterns','common_mistakes','frequency_expressions','degree_expressions']],
 ['Writing','Connections, clear paragraphs and useful expressions',['writing_connectors','writing_toolkit','writing_functions']],
 ['Reading','Find key ideas, evidence and meaning',['reading_strategies']],
 ['Listening','Listen for purpose, details and meaning',['listening_strategies']]
] as const;
const categoryFor=(e:ReferenceEntry)=>categories.find(c=>(c[2] as readonly string[]).includes(e.kind))?.[0]??(e.skill==='writing'?'Writing':e.skill==='reading'?'Reading':e.skill==='listening'?'Listening':e.skill==='grammar'?'Grammar & Usage':'Words & Phrases');
type Browse={mode?:'lesson-vocab'|'grammar-index'|'exam-language'|'communication';scope:Scope;category:string;group:string;subtopic:string;query:string;kind:ReferenceFilters['kind'];level:ReferenceFilters['level'];register:ReferenceFilters['register'];limit:number;page:'home'|'category'|'browse'};
export type ReferenceNavigationMemory={browse:Browse;entryId:string|null;scroll:number;origin?:{y:number;id:string}|null};
const initial:Browse={scope:'General English',category:'',group:'',subtopic:'',query:'',kind:'all',level:'all',register:'all',limit:25,page:'home'};
function scoped(s:Browse){
 const aliases=new Map<string,string[]>();const ids=new Set<string>();
 const groups=REFERENCE_GROUPS.filter(g=>groupScope(g)===(s.mode==='exam-language'?'General English':s.scope)&&(!s.group||g.group_id===s.group));
 const add=(id:string,extra:string[]=[])=>{const key=s.mode==='lesson-vocab'||s.mode==='communication'?id:r3Equivalent.get(id)??id;ids.add(key);aliases.set(key,[...(aliases.get(key)??[]),...extra,...(key!==id?[byId.get(id)?.term??'']:[])])};
 if(s.mode==='communication'){
  for(const collection of r3CommunicationCollections.filter(c=>!s.group||c.id===s.group))for(const id of collection.entryIds)add(id);
 }else if(s.mode==='lesson-vocab'){
  const topics=s.group?r3Topics.filter(t=>t.title===s.group):r3Topics;
  for(const topic of topics)for(const id of topic.cardIds)add(id);
 }else if(s.mode==='exam-language'){
  for(const g of groups)for(const p of g.entries){if(!s.subtopic||p.subtopic_id===s.subtopic)add(canonicalId(p),[p.title_or_term,...p.search_tags.filter(x=>!x.startsWith('layer:'))])}
  if(!s.group){
   for(const e of REFERENCE_ENTRIES)if(['writing_connectors','writing_functions'].includes(e.kind)||r3Secondary.get(e.id)?.has('academic_language')||s.scope==='IELTS'&&r3Secondary.get(e.id)?.has('ielts_language'))add(e.id);
   for(const id of Object.values(r3Topics).flatMap(t=>t.cardIds))if(r3Secondary.get(id)?.has('academic_language'))add(id);
  }
 }else{
  if(s.scope==='General English'&&!s.group){
   const local=[...OLD_ENTRIES,...r3Entries];
   for(const e of local)if(!s.category||categoryFor(e)===s.category||(categories.find(c=>c[0]===s.category)?.[2]??[]).some(k=>referenceHasKind(e,k)))add(e.id);
   for(const e of [...REFERENCE_ENTRIES,...r3CardEntries]){
    if(!s.category||categories.find(c=>c[0]===s.category)?.[2].some(k=>referenceHasKind(e,k))){
     // Unclassified cards remain in the complete lesson-vocabulary view.
     if([...r3Secondary.get(e.id)??[]].some(k=>k!=='ielts_language')||r3Entries.some(x=>x.id===e.id))add(e.id);
    }
   }
  }
  if(s.scope!=='General English'||!s.category||s.category==='Words & Phrases'||s.group)
   for(const g of groups)for(const p of g.entries){if(s.subtopic&&p.subtopic_id!==s.subtopic)continue;add(canonicalId(p),[p.title_or_term,...p.search_tags.filter(x=>!x.startsWith('layer:'))])}
 }
 return {entries:[...ids].map(id=>byId.get(id)!).filter(Boolean),aliases};
}
const levelLabel=(e:ReferenceEntry)=>e.sourceCard?'Lesson '+e.sourceCard.level:referenceLevels(e).length?e.suggested_level||e.level:'';
const levelsOf=(e:ReferenceEntry)=>e.sourceCard?[e.sourceCard.level]:referenceLevels(e);
const comparison=(e:ReferenceEntry)=>['grammar_comparisons','confusable_words','common_mistakes','degree_expressions'].includes(e.kind)||/\bvs\.?\s|\bversus\b/i.test(e.term);
const pattern=(e:ReferenceEntry)=>e.patterns||e.construction||e.pattern_or_procedure||e.position_rule;
const contrast=(e:ReferenceEntry)=>e.contrast_or_reasoning||e.contrast;
const caution=(e:ReferenceEntry)=>e.watch_out_or_limits||e.watch_out||e.common_error||e.avoid||e.note;
function Highlight({value,query}:{value:string;query:string}){
 const words=query.trim().split(/\s+/).filter(Boolean).sort((a,b)=>b.length-a.length);
 if(!words.length)return <>{value}</>;
 const esc=(v:string)=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const re=new RegExp('(?<![\\p{L}\\p{N}])('+words.map(esc).join('|')+')(?![\\p{L}\\p{N}])','giu');
 return <>{value.split(re).map((x,i)=>i%2?<mark className="search-hit" key={i}>{x}</mark>:x)}</>;
}
export function VerbForms({entry,query=''}:{entry:ReferenceEntry;query?:string}){
 if(!entry.forms)return null;return <div className="verb-grid" aria-label="Three verb forms">{(['base','past','participle'] as const).map((k,i)=><div key={k}><span>{['V1 · Base','V2 · Past','V3 · Participle'][i]}</span><b><Highlight value={entry.forms![k]} query={query}/></b></div>)}</div>;
}
export function ReferenceAnswer({entry,showVi=false}:{entry:ReferenceEntry;showVi?:boolean}){
 return <><VerbForms entry={entry}/><p><strong>Meaning / strategy:</strong> {entry.concept||entry.meaning}</p>{comparison(entry)&&contrast(entry)&&<p><strong>Compare:</strong> {contrast(entry)}</p>}{pattern(entry)&&<p><strong>{entry.kind==='collocations'?'Collocation':'Pattern'}:</strong> {pattern(entry)}</p>}<p><strong>Reviewed example:</strong> {entry.example}</p>{caution(entry)&&<p><strong>Watch out:</strong> {caution(entry)}</p>}{showVi&&entry.vi&&<p className="vi-help" lang="vi">{entry.vi}</p>}</>;
}
function Block({label,children,cls=''}:{label:string;children:ReactNode;cls?:string}){return <section className={cls}><h2>{label}</h2><div className="ref3-detail-value">{children}</div></section>}
function Detail({entry:e,showVi,catalog,openLesson,openRef}:{entry:ReferenceEntry;showVi:boolean;catalog:Catalog|null;openLesson:(id:string,skill:string)=>void;openRef:(id:string)=>void}){
 const examples=e.examples??[e.example].filter(Boolean);const p=pattern(e),c=contrast(e);const q=e.check?.prompt||e.learner_self_check||e.self_check;
 const t=e.stimulus;const related=catalog?.imported?catalog.lessons.filter(l=>(e.lessonIds??[]).includes(l.id)&&!!l.title):[];
 const wf=wordForms(e);const supplement=e.id===r3LinkSupplement.id?r3LinkSupplement:null;
 return <>
 <Block label="Meaning / purpose" cls="core-section"><p>{e.concept||e.meaning}</p></Block>
 {e.forms&&<Block label="Verb forms"><VerbForms entry={e}/></Block>}
 {wf&&<Block label="Word forms"><div className="ref3-word-forms">{(['N','V','Adj','Adv'] as const).map((k,i)=><div key={k}><small>{['Noun','Verb','Adjective','Adverb'][i]}</small><strong>{wf[k]??'—'}</strong></div>)}</div></Block>}
 {supplement&&<Block label={supplement.term}><p>{supplement.meaning}</p><p>{supplement.pattern_or_procedure}</p><p>{supplement.example}</p><p>{supplement.note}</p>{showVi&&<p lang="vi">{supplement.vi}</p>}</Block>}
 {p&&<Block label={e.kind==='collocations'?'Collocation':['reading_strategies','listening_strategies','strategy','writing_toolkit'].includes(e.kind)?'How it works':'Pattern'} cls="pattern-section"><p>{p}</p></Block>}
 {t&&<Block label="Practice data">{t.type==='table'?<table className="stimulus-table"><caption>{t.title}</caption><thead><tr>{t.columns?.map(x=><th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{t.rows?.map((r,i)=><tr key={i}>{r.map((x,j)=><td key={j}>{x}</td>)}</tr>)}</tbody></table>:<><p>{t.title}</p><ol className="stimulus-stages">{(t.stages??t.steps??[]).map((x,i)=><li key={i}>{x}</li>)}</ol></>}</Block>}
 {!!examples.length&&<Block label="Examples">{examples.map((x,i)=><div className="example" key={i}>{typeof x==='string'?x:<><strong>{x.context}</strong><p>{x.model}</p></>}</div>)}</Block>}
 {e.use_decision&&e.use_decision!==(e.concept||e.meaning)&&<Block label="When to use" cls="supplementary"><p>{e.use_decision}</p></Block>}
 {e.purpose&&e.purpose!==e.meaning&&<Block label="Purpose" cls="supplementary"><p>{e.purpose}</p></Block>}
 {e.steps&&<Block label="How to do it"><p>{e.steps}</p></Block>}
 {e.frequency_type&&<Block label="Frequency"><p>{e.frequency_type==='indefinite_frequency'?'Approximate, context-dependent frequency (not a fixed percentage).':'Measured frequency or interval.'} {e.qualitative_band?.replaceAll('_',' ')}</p></Block>}
 {e.register_or_mode&&<Block label="Register / mode" cls="supplementary"><p>{e.register_or_mode}</p></Block>}
 {e.process_step&&<Block label="Step"><p>{e.process_step}</p></Block>}
 {e.grammatical_type&&<Block label="Structure"><p>{e.grammatical_type}</p></Block>}
 {c&&<Block label={comparison(e)?'Compare':'Why it works'} cls="supplementary"><p>{c}</p></Block>}
 {e.note&&e.note!==e.meaning&&e.note!==caution(e)&&<Block label="Usage"><p>{e.note}</p></Block>}
 {caution(e)&&caution(e)!=="Past simple is used for a finished past action; the past participle is used in perfect and passive constructions where appropriate."&&<Block label="Watch out" cls="supplementary"><p className="warning">{caution(e)}</p></Block>}
 {showVi&&e.vi&&<Block label="Vietnamese Support" cls="supplementary"><p lang="vi" className="vi-help">{e.vi}</p>{e.sourceCard?.exampleVi&&<p lang="vi" className="vi-help">{e.sourceCard.exampleVi}</p>}</Block>}
 {q&&<Block label="Self-check" cls="supplementary"><div className="self-check"><p>{q}</p><details><summary>{e.check?'Show answer':'Review the principle'}</summary><p className="answer">{e.check?.model||c||e.meaning}</p></details></div></Block>}
 {!!related.length&&<Block label="Related lessons">{related.map(linked=><button className="secondary-button" key={linked.id} onClick={()=>openLesson(linked.id,linked.module)}>{linked.title}</button>)}</Block>}
 {!!e.relatedIds?.length&&<Block label="Related references">{e.relatedIds.filter(id=>byId.has(id)).map(id=><button key={id} className="secondary-button" onClick={()=>openRef(id)}>{byId.get(id)!.term}{r3CardById.has(id)?' · Lesson card':''}</button>)}</Block>}
 </>;
}
function SoundReference({catalog,showVi,onOpen}:{catalog:Catalog|null;showVi:boolean;onOpen:(id:string)=>void}){
 const [expanded,setExpanded]=useState(false),[selection,setSelection]=useState<{group:string;word:string}|null>(null);
 const word=selection?.word??'';
 const version=catalog?.curriculum1Projection;
 const lessons=[...(catalog?.lessons??[]),...pronunciationFormativeEntries(version).map(l=>({id:l.id,title:l.title,module:'pronunciation'}))];
 const selected=word?referenceModelCue(word,version):undefined;
 if(!catalog?.imported||!pronunciationFormativeEntries(version).length)return null;
 return <details className="panel section" aria-label="Sound Reference" open={expanded} onToggle={e=>{setExpanded(e.currentTarget.open);if(!e.currentTarget.open)setSelection(null)}}>
 <summary><strong>Sound Reference</strong> · IPA and examples</summary>
 {expanded&&<><p>{soundReference.en}</p>{showVi&&<p className="vi-help" lang="vi">{soundReference.vi}</p>}<p className="muted">{soundReference.intro}</p>
 <div className="ref2-results">{soundReference.groups.map(group=><article className="result" key={group.name}><h3>{group.name}</h3><p>{group.examples}</p>{group.tip&&<p className="muted">{group.tip}</p>}
 {Array.from(group.examples.matchAll(/\/[^/]+\/ ([a-z]+)(?=,| |$)/gi),m=>m[1]).filter(w=>referenceModelCue(w,version)).map(w=><button key={w} className="secondary-button" type="button" aria-pressed={selection?.group===group.name&&word===w} onClick={()=>setSelection(old=>old?.group===group.name&&old.word===w?null:{group:group.name,word:w})}>Listen to {w}</button>)}
 {word&&selected&&selection?.group===group.name&&<SyncedModelAudio key={group.name+word} audio={selected.track} replay={selected.track} referenceCueIndex={selected.index}/>}
 <div className="return-bar">{group.lessonIds.map(id=>{const l=lessons.find(l=>l.id===id&&l.module==='pronunciation');return l?<button key={id} className="text-button" onClick={()=>onOpen(id)}>{l.title} ›</button>:null})}</div>
 </article>)}</div><p className="muted">Examples without an audio button are written lookup only.</p></>}
 </details>;
}
export function ReferenceLibrary({catalog,onCatalog,onOpenLesson,onSaveForReview,saveStatus,initialSearch,showVi=false,onNotebook,navigationMemory,onOpenPronunciation}:{
 catalog:Catalog|null;onCatalog:(next:Catalog)=>void;onOpenLesson:(lessonId:string,skill:string)=>void;
 onSaveForReview?:(id:string)=>void;saveStatus?:string;initialSearch?:string;showVi?:boolean;onNotebook?:()=>void;onOpenPronunciation?:(id:string)=>void;navigationMemory?:{current:ReferenceNavigationMemory|null};
}){
 const [s,setS]=useState<Browse>(()=>initialSearch&&!byId.has(initialSearch)?{...initial,query:initialSearch,page:'browse'}:navigationMemory?.current?.browse??initial);
 const [entry,setEntry]=useState<ReferenceEntry|null>(()=>byId.get(initialSearch||navigationMemory?.current?.entryId||'')??null);const [saved,setSaved]=useState<Set<string>>(new Set());const [error,setError]=useState('');
 const originFocus=useRef<HTMLElement|null>(null);const modal=useRef<HTMLDialogElement>(null);const modalBody=useRef<HTMLDivElement>(null);const initialQuery=useRef(s.query);const [filtersOpen,setFiltersOpen]=useState(false);
 const [verbTier,setVerbTier]=useState("all"),[verbInitial,setVerbInitial]=useState("all");
 const composing=useRef(false),input=useRef<HTMLInputElement>(null),origin=useRef<{y:number;id:string}|null>(initialSearch?null:navigationMemory?.current?.origin??null);
 const savedScroll=useRef(initialSearch?0:navigationMemory?.current?.scroll??0);
 useLayoutEffect(()=>{window.scrollTo({top:savedScroll.current,behavior:'instant'})},[]);
 useLayoutEffect(()=>{
  if(!navigationMemory)return;
  const remember=()=>{navigationMemory.current={browse:s,entryId:entry?.id??null,scroll:window.scrollY,origin:origin.current}};
  remember();window.addEventListener('scroll',remember,{passive:true});return()=>window.removeEventListener('scroll',remember);
 },[navigationMemory,s,entry]);
 const scope=useMemo(()=>scoped(s),[s.scope,s.category,s.group,s.subtopic,s.mode]);
 const results=useMemo(()=>filterReferenceEntries(scope.entries,{...s,level:'all',kind:'all'},scope.aliases).filter(e=>referenceHasKind(e,s.kind)&&(s.level==='all'||(s.level==='not_tagged'?!levelsOf(e).length:!levelsOf(e).length||levelsOf(e).includes(s.level)))&&(e.kind!=='irregular_verbs'||((verbTier==='all'||(e.verb_priority??'core')===verbTier)&&(verbInitial==='all'||e.term.toUpperCase().startsWith(verbInitial))))).sort((a,b)=>s.kind==='frequency_expressions'?frequencyRank(a)-frequencyRank(b)||a.term.localeCompare(b.term,'en'):referenceRank(a,s.query,scope.aliases.get(a.id))-referenceRank(b,s.query,scope.aliases.get(b.id))||a.term.localeCompare(b.term,'en')),[scope,s,verbTier,verbInitial]);
 const specific=s.level!=='all'&&s.level!=='not_tagged';
 const pinned=results.filter(e=>specific&&s.query.trim()&&!levelsOf(e).length&&referenceRank(e,s.query,scope.aliases.get(e.id))<=1);
 const tagged=results.filter(e=>!specific||levelsOf(e).length);
 const untagged=specific?results.filter(e=>!levelsOf(e).length&&!pinned.includes(e)):[];
 const rest=[...tagged,...untagged];
 const modalOrder=[...pinned,...rest];const modalIndex=modalOrder.findIndex(e=>e.id===entry?.id);
 const types=[...new Set([...REFERENCE_KINDS,...REFERENCE_V2_KINDS,...REFERENCE_B04_KINDS].map(k=>k.id).filter(k=>scope.entries.some(e=>referenceHasKind(e,k))))] as ReferenceKind[];
 useLayoutEffect(()=>{if(entry&&modal.current&&!modal.current.open){modal.current.showModal();document.getElementById('reference-dialog-close')?.focus({preventScroll:true})}if(entry&&modalBody.current)modalBody.current.scrollTop=0},[entry]);
 const group=REFERENCE_GROUPS.find(g=>g.group_id===s.group);
 const readSaved=()=>{try{setSaved(new Set(loadStudyNotebook(window.localStorage).cards.map(c=>c.referenceId)));setError('')}catch(e){setError(e instanceof Error?e.message:'Study Notebook unavailable')}};
 useEffect(()=>{readSaved();window.addEventListener('storage',readSaved);return()=>window.removeEventListener('storage',readSaved)},[]);
 useEffect(()=>{readSaved()},[saveStatus]);
 useEffect(()=>{if(catalog)return;let active=true;void foundationRequest<Catalog>('/api/foundation').then(r=>{if(active)onCatalog(r)}).catch(()=>{});return()=>{active=false}},[catalog,onCatalog]);
 const choose=(next:Partial<Browse>)=>{setEntry(null);setS({...initial,...next});if(input.current)input.current.value=next.query??'';setFiltersOpen(false);setVerbTier("all");setVerbInitial("all");origin.current=null;requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))};
 const search=(v:string)=>{setS(old=>({...old,query:v,page:'browse',limit:25}))};
 const filter=(next:Partial<Browse>)=>{if(next.kind!==undefined&&next.kind!==s.kind){setVerbTier("all");setVerbInitial("all")}setS(old=>({...old,...next,page:'browse',limit:25}))};
 const open=(id:string)=>{const next=byId.get(id);if(!next)return;if(!entry){origin.current={y:window.scrollY,id};originFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null}setEntry(next)};
 const back=()=>{modal.current?.close();if(initialSearch&&canonicalIds.has(initialSearch)&&!origin.current&&onNotebook){onNotebook();return}setEntry(null);requestAnimationFrame(()=>{const o=origin.current;window.scrollTo({top:o?.y??0,behavior:'instant'});(originFocus.current?.isConnected&&originFocus.current!==document.body?originFocus.current:document.getElementById('reference-open-'+o?.id)??document.getElementById('reference-heading'))?.focus({preventScroll:true});origin.current=null;originFocus.current=null})};
 const save=(e:ReferenceEntry)=>{if(!canonicalIds.has(e.id))return;onSaveForReview?.(e.id);readSaved()};
 const saveButton=(e:ReferenceEntry,detail=false)=>canonicalIds.has(e.id)?<button className={detail&&!saved.has(e.id)?'primary-button ref3-bookmark':'secondary-button ref3-bookmark'} type="button" disabled={!onSaveForReview} aria-pressed={saved.has(e.id)} title={saved.has(e.id)?'Remove from Study Notebook':'Save to review'} aria-label={(saved.has(e.id)?'Remove '+e.term+' from Study Notebook':'Save '+e.term+' to review')} onClick={()=>save(e)}><Bookmark size={16} fill={saved.has(e.id)?'currentColor':'none'}/>{detail&&<span>{saved.has(e.id)?'Saved':'Save'}</span>}</button>:null;
 const collection=r3CommunicationCollections.find(c=>c.id===s.group);
 const title=s.query.trim()?'Search results':s.mode==='communication'?collection?.title||'Communication':s.mode==='lesson-vocab'?s.group||'Lesson vocabulary':s.mode==='grammar-index'?'Grammar index':s.mode==='exam-language'&&!s.group?s.scope+' vocabulary & language':group?.subtopics.find(t=>t.subtopic_id===s.subtopic)?.title||group?.title||s.category||(s.page==='home'?'English Reference Library':s.scope);
 const tile=(label:string,desc:string,action:()=>void)=><button className="entry-group" key={label} type="button" onClick={action}><span><strong>{label}</strong><small>{desc}</small></span><span aria-hidden="true">›</span></button>;
 const groupTiles=(gs:Group[])=>gs.map(g=>tile(g.title,referenceCount(new Set(g.entries.map(canonicalId)).size),()=>choose({scope:s.mode==='exam-language'?s.scope:groupScope(g),category:g.scope==='shared'?'Words & Phrases':'',mode:s.mode==='exam-language'?'exam-language':undefined,group:g.group_id,page:'browse'})));
 const termButton=(e:ReferenceEntry,label=e.id===r3LinkSupplement.id&&s.kind==='confusable_words'?r3LinkSupplement.term:e.term,primary=true)=><button id={primary?'reference-open-'+e.id:undefined} className={primary?'ref2-open':'ref3-form-link'} type="button" onClick={()=>open(e.id)}><Highlight value={label} query={s.query}/></button>;
 const meta=(e:ReferenceEntry)=><>{levelLabel(e)&&<small className="ref3-tag">{levelLabel(e)}</small>}{e.sourceCard&&<small className="ref3-source">Lesson card</small>}</>;
 const table=(headers:string[],children:ReactNode,cls='')=><div className={'ref3-table-wrap '+cls}><table className="ref3-table"><thead><tr>{headers.map((h,i)=><th key={i} scope="col" className={i===headers.length-1?'ref3-savecol':''}>{h||<span className="sr-only">Save</span>}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
 const list=(rows:ReferenceEntry[])=>{
  if(!rows.length)return null;
  if(s.kind==='frequency_expressions'){
   const relative=rows.filter(e=>frequencyRank(e)<8),other=rows.filter(e=>frequencyRank(e)>=8);
   const line=(e:ReferenceEntry)=><tr key={e.id} className="result"><td>{termButton(e)}{meta(e)}</td><td>{frequencyRank(e)<8?<><strong>{frequencyLabels[frequencyRank(e)]}</strong><div className="ref3-frequency" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i} className={i<8-frequencyRank(e)&&frequencyRank(e)!==7?'on':''}/>)}</div></>:e.meaning}</td><td className="ref3-extra">{e.example}</td><td>{saveButton(e)}</td></tr>;
   return <><p className="ref3-hint">Relative frequency, from more often to less often. Not measured percentages; close expressions can overlap.</p>{table(['Expression','Frequency','Example',''],<>{relative.map(line)}{other.length>0&&<tr className="ref3-divider"><th colSpan={4} scope="colgroup" className="ref3-wide-divider">Counts, intervals and other frequency expressions</th><th colSpan={3} scope="colgroup" className="ref3-narrow-divider">Counts, intervals and other frequency expressions</th></tr>}{other.map(line)}</>,'ref3-frequency-table')}</>;
  }
  if(rows.every(e=>!!e.forms))return table(['Base','Past','Participle','Meaning',''],rows.map(e=><tr className="result" key={e.id}><td>{termButton(e,e.forms!.base)}{meta(e)}</td><td>{termButton(e,e.forms!.past,false)}</td><td>{termButton(e,e.forms!.participle,false)}</td><td className="ref3-extra">{e.meaning}</td><td>{saveButton(e)}</td></tr>),'ref3-verbs');
  if(s.kind==='word_families')return <>{table(['Noun','Verb','Adjective','Adverb',''],rows.map(e=>{const f=wordForms(e);if(!f)return <tr className="result" key={e.id}><td colSpan={4}>{termButton(e)}{meta(e)}<small className="ref3-source">Forms in context</small></td><td>{saveButton(e)}</td></tr>;let first=true;return <tr className="result" key={e.id}>{(['N','V','Adj','Adv'] as const).map(k=>{const v=f[k];const primary=first&&!!v&&v!=='—';if(primary)first=false;return <td key={k}>{v&&v!=='—'?termButton(e,v,primary):'—'}</td>})}<td>{saveButton(e)}</td></tr>}),'ref3-families')}<p className="ref3-hint">— = form not supplied in this reference.</p></>;
  return table(['Word / phrase','Meaning / purpose',''],rows.map(e=><tr className="result" key={e.id}><td>{termButton(e)}{meta(e)}</td><td><Highlight value={e.id===r3LinkSupplement.id&&s.kind==='confusable_words'?r3LinkSupplement.meaning:e.meaning} query={s.query}/>{showVi&&e.vi&&<p className="vi-help" lang="vi"><Highlight value={e.vi} query={s.query}/></p>}</td><td>{saveButton(e)}</td></tr>));
 };
 const levels=(['A1','A2','B1','B2','C1','C2'] as const).filter(l=>l===s.level||scope.entries.some(e=>levelsOf(e).includes(l)));
 return <div className="sle-reference ref2" aria-label="Reference Library">
 <div className="eyebrow">LEARN · QUICK REFERENCE</div><div className="page-heading"><div><h1 id="reference-heading" tabIndex={-1}>{title}</h1><p>{s.page==='home'?'Look up words, grammar and strategies. Save useful references to review later.':s.query?'Results for “'+s.query+'”':'Choose a topic or level to find forms, meaning and examples.'}</p></div></div>
 <section className="panel search-panel" hidden={s.mode==='grammar-index'}><form className="search-form" onSubmit={e=>{e.preventDefault();if(!composing.current)search(input.current?.value??s.query)}}><label className="search-field"><span>Search {s.mode==='lesson-vocab'?(s.group||'lesson vocabulary'):collection?.title||group?.title||s.category||s.scope}</span><input type="search" ref={input} aria-label="Search references" defaultValue={initialQuery.current} placeholder={s.scope==="IELTS"?"e.g. Task 1, overview, paraphrase":s.scope==="TOEFL iBT"?"e.g. email, lecture, academic discussion":"e.g. eaten, too, since vs for"} autoComplete="off" onCompositionStart={()=>{composing.current=true}} onCompositionEnd={e=>{composing.current=false;search(e.currentTarget.value)}} onChange={e=>{if(!composing.current)search(e.currentTarget.value)}}/></label><button className="primary-button" type="submit">Search</button></form><p className="search-hint">Search a word, phrase or grammar point.</p></section>
 {saveStatus&&<p className="study-notebook-saved" role="status">{saveStatus}</p>}{error&&<p className="notice" role="alert">{error}</p>}
 { s.page==='home'?<>
 <section className="panel section"><h2>General English</h2><div className="ref2-grid">{categories.map(([name,desc])=>tile(name,desc+' · '+referenceCount(scoped({...initial,category:name}).entries.length),()=>choose({category:name,page:'category'})))}{tile('Communication','7 practical communication topics',()=>choose({category:'Communication',mode:'communication',page:'category'}))}</div></section>
 {onOpenPronunciation&&<SoundReference catalog={catalog} showVi={showVi} onOpen={onOpenPronunciation}/>}
 <section className="panel section"><h2>Exam Reference</h2><p className="muted">Preparation guides for international English tests.</p><div className="ref2-grid">{(['IELTS','TOEFL iBT'] as const).map(name=>tile(name,(name==='IELTS'?'Academic & General Training':'Current test format')+' · '+REFERENCE_GROUPS.filter(g=>groupScope(g)===name).length+' topics · '+referenceCount(scoped({...initial,scope:name}).entries.length),()=>choose({scope:name,page:'category'})))}</div></section>
 {onNotebook&&<section className="notebook-link"><span><strong>Study Notebook</strong><small>{saved.size} saved references · Practise recall with flashcards.</small></span><button className="secondary-button" onClick={onNotebook}>Open notebook</button></section>}
 </>:<>
 <div className="return-bar"><button className="text-button" onClick={()=>choose({})}>‹ Reference Library</button>{(s.group||s.mode&&s.mode!=='communication'||s.mode==='communication'&&s.page==='browse')&&<button className="text-button" onClick={()=>choose({scope:s.scope,category:s.category,mode:s.group||s.mode==='communication'?s.mode:undefined,page:'category'})}>{s.category||s.scope}</button>}</div>
 {s.mode==='grammar-index'&&<section className="panel section ref3-index"><h2>Grammar quick lookup</h2>{!catalog?.imported?<p>Lesson catalog unavailable.</p>:<>{(['A1','A2','B1','B2','C1','C2'] as const).map(level=><section key={level}><h3>{level}</h3><div className="ref3-table-wrap"><table className="ref3-table"><thead><tr><th>Lesson</th><th>Related references</th></tr></thead><tbody>{Object.entries(r3GrammarIndex).filter(([id])=>id.startsWith('GRA-'+level+'-')).sort(([a],[b])=>a.localeCompare(b)).map(([id,links])=>{const lesson=catalog.lessons.find(l=>l.id===id&&l.module==='grammar');if(!lesson)return null;return <tr key={id}><td><button className="ref2-open" type="button" onClick={()=>onOpenLesson(id,'grammar')}>{lesson.title}</button></td><td>{links.length?links.filter(x=>byId.has(x)).map(x=><button key={x} className="ref3-inline-link" type="button" onClick={()=>open(x)}>{byId.get(x)!.term}</button>):<span className="muted">Lesson only</span>}</td></tr>})}</tbody></table></div></section>)}</>}</section>}
 {s.page==='category'&&s.mode!=='grammar-index'&&<section className="panel section"><h2>{s.mode==='communication'?'Communication topics':s.mode==='lesson-vocab'?'Lesson vocabulary by topic':s.mode==='exam-language'?'Vocabulary by topic':group?'Subtopics':s.scope==='General English'?'Reference types':'Reference topics'}</h2><div className="ref2-grid">
 {group?group.subtopics.map(t=>tile(t.title,referenceCount(new Set(group.entries.filter(p=>p.subtopic_id===t.subtopic_id).map(canonicalId)).size),()=>filter({subtopic:t.subtopic_id}))):
 s.mode==='communication'?r3CommunicationCollections.map(c=>tile(c.title,referenceCount(c.entryIds.length),()=>choose({category:'Communication',mode:'communication',group:c.id,page:'browse'}))):
 s.mode==='lesson-vocab'?r3Topics.map(t=>tile(t.title,t.cardIds.length+' lesson cards',()=>choose({scope:'General English',category:'Words & Phrases',mode:'lesson-vocab',group:t.title,page:'browse'}))):
 s.mode==='exam-language'?groupTiles(REFERENCE_GROUPS.filter(g=>g.scope==='shared')):
 s.scope!=='General English'?<>{tile('Vocabulary & language','Shared topics and useful language',()=>choose({scope:s.scope,mode:'exam-language',page:'category'}))}{groupTiles(REFERENCE_GROUPS.filter(g=>groupScope(g)===s.scope))}</>:
 types.filter(k=>categories.find(c=>c[0]===s.category)?.[2].includes(k as never)||k==='learning_tips').map(k=>tile(referenceKindLabel(k),referenceCount(scope.entries.filter(e=>referenceHasKind(e,k)).length),()=>filter({kind:k})))}
 {tile('Browse all',referenceCount(scope.entries.length),()=>filter({}))}</div>
 {s.category==='Grammar & Usage'&&!s.group&&!s.mode&&<>{tile('Grammar index','Browse all 76 Grammar lessons and related references',()=>choose({category:s.category,mode:'grammar-index',page:'category'}))}</>}
 {s.category==='Words & Phrases'&&!s.group&&!s.mode&&<>{tile('Lesson vocabulary','347 source cards · 14 topics',()=>choose({category:s.category,mode:'lesson-vocab',page:'category'}))}<h2>Vocabulary by Topic</h2><div className="ref2-grid">{groupTiles(REFERENCE_GROUPS.filter(g=>g.scope==='shared'))}</div></>}
 </section>}
 {s.mode==='lesson-vocab'&&s.group&&<div className="return-bar">{r3Topics.find(t=>t.title===s.group)?.relatedGroups.map(id=>{const g=REFERENCE_GROUPS.find(x=>x.group_id===id);return g?<button type="button" key={id} className="text-button" onClick={()=>choose({category:'Words & Phrases',group:id,page:'browse'})}>{g.title} ›</button>:null})}</div>}
 {s.page==='browse'&&<><section className={'panel filterbar '+(filtersOpen?'is-open':'')}><button type="button" className="filter-toggle" aria-expanded={filtersOpen} aria-controls="reference-filters" onClick={()=>setFiltersOpen(v=>!v)}>Filters {s.kind!=='all'||s.level!=='all'||s.register!=='all'?'· active':''}</button><div className="filters" id="reference-filters">
 {group&&<label>Subtopic<select aria-label="Subtopic" value={s.subtopic} onChange={e=>filter({subtopic:e.target.value,kind:'all'})}><option value="">All subtopics</option>{group.subtopics.map(t=><option key={t.subtopic_id} value={t.subtopic_id}>{t.title}</option>)}</select></label>}
 <label>Reference type<select aria-label="Reference type" value={s.kind} onChange={e=>filter({kind:e.target.value as Browse['kind']})}><option value="all">All types</option>{types.map(k=><option key={k} value={k}>{referenceKindLabel(k)}</option>)}</select></label>
 <label>CEFR<select aria-label="CEFR level" value={s.level} onChange={e=>filter({level:e.target.value as Browse['level']})}><option value="all">All levels</option>{levels.map(l=><option key={l}>{l}</option>)}<option value="not_tagged">No CEFR tag</option></select></label>
 <label>Register<select aria-label="Register" value={s.register} onChange={e=>filter({register:e.target.value as Browse['register']})}>{['all','neutral','formal','informal','neutral to formal','not_tagged'].map(r=><option key={r} value={r}>{r==='all'?'All registers':r==='not_tagged'?'Not tagged':r}</option>)}</select></label>
 {s.kind==='irregular_verbs'&&<><label>Verb tier<select aria-label="Verb tier" value={verbTier} onChange={e=>{setVerbTier(e.target.value);filter({})}}><option value="all">All verbs</option><option value="core">Core</option><option value="extended">Extended</option></select></label><label>Initial letter<select aria-label="Filter irregular verbs by initial letter" value={verbInitial} onChange={e=>{setVerbInitial(e.target.value);filter({})}}><option value="all">A–Z</option>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(x=><option key={x}>{x}</option>)}</select></label></>}
 <button className="text-button" onClick={()=>{setVerbTier("all");setVerbInitial("all");filter({kind:'all',level:'all',register:'all',subtopic:''})}}>Clear filters</button></div></section>
 <p className="result-summary" role="status">{results.length} matching {s.mode==='lesson-vocab'?(results.length===1?'lesson card':'lesson cards'):(results.length===1?'reference':'references')}{specific?" · "+tagged.length+" tagged "+s.level+" · "+(pinned.length+untagged.length)+" not tagged":""}</p>
 {!!pinned.length&&<section className="result-group"><h2>Exact matches without a CEFR tag</h2><p className="muted">These match your search but have no assigned level.</p>{list(pinned)}</section>}
 {list(tagged.slice(0,s.limit))}
 {specific&&untagged.length>0&&s.limit>tagged.length&&<section className="result-group"><h2>Other references without a CEFR tag</h2><p className="muted">These have no assigned level.</p>{list(untagged.slice(0,Math.max(0,s.limit-tagged.length)))}</section>}
 {!results.length&&<section className="panel"><h2>No matching references</h2><p>Try another word or clear the filters.</p></section>}
 {rest.length>s.limit&&<button className="secondary-button" onClick={()=>setS(x=>({...x,limit:x.limit+25}))}>Show more ({rest.length-s.limit})</button>}
 </>}
 </>}
 {entry&&<dialog ref={modal} className="ref3-dialog" aria-labelledby="reference-dialog-title" onCancel={e=>{e.preventDefault();back()}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back()}}}>
  <header className="ref3-dialog-head"><div><div className="meta">{entry.sourceCard?'Lesson vocabulary':referenceKindLabel(entry.kind)}{levelLabel(entry)&&' · '+levelLabel(entry)}</div><h2 id="reference-dialog-title">{entry.term}</h2></div><div className="ref3-dialog-actions">{saveButton(entry,true)}<button id="reference-dialog-close" className="secondary-button ref3-bookmark" type="button" title="Close" aria-label={initialSearch&&canonicalIds.has(initialSearch)&&!origin.current?'Back to Study Notebook':'Back to results'} onClick={back}><X size={18}/></button></div></header>
  <article ref={modalBody} className="detail ref3-dialog-body">{saveStatus&&<p role="status">{saveStatus}</p>}{error&&<p role="alert">{error}</p>}<Detail key={entry.id} entry={entry} showVi={showVi} catalog={catalog} openLesson={onOpenLesson} openRef={open}/></article>
  <footer className="ref3-dialog-foot"><button className="secondary-button" disabled={modalIndex<=0} onClick={()=>open(modalOrder[modalIndex-1].id)}>Previous</button><span>{modalIndex>=0?modalIndex+1+' / '+modalOrder.length+' results':''}</span><button className="secondary-button" disabled={modalIndex<0||modalIndex>=modalOrder.length-1} onClick={()=>open(modalOrder[modalIndex+1].id)}>Next</button></footer>
 </dialog>}
 </div>
}
