'use client';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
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
 REFERENCE_KINDS,REFERENCE_V2_KINDS,REFERENCE_B04_KINDS,availableRelatedLessons,filterReferenceEntries,referenceRank,referenceLevels,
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
export const REFERENCE_ENTRIES:ReferenceEntry[]=[...OLD_ENTRIES.map(e=>({...e,lessonIds:lessonMap[e.id],vi:(b04.legacy_vi_support as Record<string,string>)[e.id]})),...newEntries];
const byId=new Map(REFERENCE_ENTRIES.map(e=>[e.id,e]));
export const referenceKindLabel=(k:ReferenceKind)=>[...REFERENCE_KINDS,...REFERENCE_V2_KINDS,...REFERENCE_B04_KINDS].find(x=>x.id===k)?.label??k;
const categories=[
 ['Words & Phrases','Word forms, phrases, collocations and vocabulary by topic',['irregular_verbs','collocations','phrasal_verbs','idioms','word_families','confusable_words','lexical']],
 ['Grammar & Usage','Grammar comparisons, usage patterns and common mistakes',['grammar_comparisons','preposition_patterns','common_mistakes','frequency_expressions','degree_expressions']],
 ['Writing','Connections, clear paragraphs and useful expressions',['writing_connectors','writing_toolkit','writing_functions']],
 ['Reading','Find key ideas, evidence and meaning',['reading_strategies']],
 ['Listening','Listen for purpose, details and meaning',['listening_strategies']]
] as const;
const categoryFor=(e:ReferenceEntry)=>categories.find(c=>(c[2] as readonly string[]).includes(e.kind))?.[0]??(e.skill==='writing'?'Writing':e.skill==='reading'?'Reading':e.skill==='listening'?'Listening':e.skill==='grammar'?'Grammar & Usage':'Words & Phrases');
type Browse={scope:Scope;category:string;group:string;subtopic:string;query:string;kind:ReferenceFilters['kind'];level:ReferenceFilters['level'];register:ReferenceFilters['register'];limit:number;page:'home'|'category'|'browse'};
export type ReferenceNavigationMemory={browse:Browse;entryId:string|null;scroll:number;origin?:{y:number;id:string}|null};
const initial:Browse={scope:'General English',category:'',group:'',subtopic:'',query:'',kind:'all',level:'all',register:'all',limit:12,page:'home'};
function scoped(s:Browse){
 const aliases=new Map<string,string[]>();const ids=new Set<string>();
 const groups=REFERENCE_GROUPS.filter(g=>groupScope(g)===s.scope&&(!s.group||g.group_id===s.group));
 if(s.scope==='General English'&&!s.group)for(const e of OLD_ENTRIES)if(!s.category||categoryFor(e)===s.category)ids.add(e.id);
 if(s.scope!=='General English'||!s.category||s.category==='Words & Phrases'||s.group)
 for(const g of groups)for(const p of g.entries){if(s.subtopic&&p.subtopic_id!==s.subtopic)continue;const id=canonicalId(p);ids.add(id);aliases.set(id,[...(aliases.get(id)??[]),p.title_or_term,...p.search_tags.filter(x=>!x.startsWith('layer:'))]);}
 return {entries:[...ids].map(id=>byId.get(id)!).filter(Boolean),aliases};
}
const levelLabel=(e:ReferenceEntry)=>referenceLevels(e).length?e.suggested_level||e.level:'No CEFR tag';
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
function Block({label,children,cls=''}:{label:string;children:ReactNode;cls?:string}){return <section className={cls}><h2>{label}</h2>{children}</section>}
function Detail({entry:e,showVi,catalog,openLesson,openRef}:{entry:ReferenceEntry;showVi:boolean;catalog:Catalog|null;openLesson:(id:string,skill:ReferenceSkill)=>void;openRef:(id:string)=>void}){
 const examples=e.examples??[e.example].filter(Boolean);const p=pattern(e),c=contrast(e);const q=e.check?.prompt||e.learner_self_check||e.self_check;
 const t=e.stimulus;const related=catalog?.imported?availableRelatedLessons(e,catalog.lessons):[];
 return <>
 <Block label="Meaning / purpose" cls="core-section"><p>{e.concept||e.meaning}</p></Block>
 <VerbForms entry={e}/>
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
 {e.note&&e.note!==caution(e)&&<Block label="Usage"><p>{e.note}</p></Block>}
 {caution(e)&&caution(e)!=="Past simple is used for a finished past action; the past participle is used in perfect and passive constructions where appropriate."&&<Block label="Watch out" cls="supplementary"><p className="warning">{caution(e)}</p></Block>}
 {showVi&&e.vi&&<Block label="Vietnamese Support" cls="supplementary"><p lang="vi" className="vi-help">{e.vi}</p></Block>}
 {q&&<Block label="Self-check" cls="supplementary"><div className="self-check"><p>{q}</p><details><summary>{e.check?'Show answer':'Review the principle'}</summary><p className="answer">{e.check?.model||c||e.meaning}</p></details></div></Block>}
 {!!related.length&&<Block label="Related lessons">{related.map(linked=><button className="secondary-button" key={linked.id} onClick={()=>openLesson(linked.id,e.skill)}>{linked.title}</button>)}</Block>}
 {!!e.relatedIds?.length&&<Block label="Related references">{e.relatedIds.filter(id=>byId.has(id)).map(id=><button key={id} className="secondary-button" onClick={()=>openRef(id)}>{byId.get(id)!.term}</button>)}</Block>}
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
 catalog:Catalog|null;onCatalog:(next:Catalog)=>void;onOpenLesson:(lessonId:string,skill:ReferenceSkill)=>void;
 onSaveForReview?:(id:string)=>void;saveStatus?:string;initialSearch?:string;showVi?:boolean;onNotebook?:()=>void;onOpenPronunciation?:(id:string)=>void;navigationMemory?:{current:ReferenceNavigationMemory|null};
}){
 const [s,setS]=useState<Browse>(()=>initialSearch&&!byId.has(initialSearch)?{...initial,query:initialSearch,page:'browse'}:navigationMemory?.current?.browse??initial);
 const [entry,setEntry]=useState<ReferenceEntry|null>(()=>byId.get(initialSearch||navigationMemory?.current?.entryId||'')??null);const [saved,setSaved]=useState<Set<string>>(new Set());const [error,setError]=useState('');
 const initialQuery=useRef(s.query);const [filtersOpen,setFiltersOpen]=useState(false);
 const [verbTier,setVerbTier]=useState("all"),[verbInitial,setVerbInitial]=useState("all");
 const composing=useRef(false),input=useRef<HTMLInputElement>(null),origin=useRef<{y:number;id:string}|null>(initialSearch?null:navigationMemory?.current?.origin??null);
 const savedScroll=useRef(initialSearch?0:navigationMemory?.current?.scroll??0);
 useLayoutEffect(()=>{window.scrollTo({top:savedScroll.current,behavior:'instant'})},[]);
 useLayoutEffect(()=>{
  if(!navigationMemory)return;
  const remember=()=>{navigationMemory.current={browse:s,entryId:entry?.id??null,scroll:window.scrollY,origin:origin.current}};
  remember();window.addEventListener('scroll',remember,{passive:true});return()=>window.removeEventListener('scroll',remember);
 },[navigationMemory,s,entry]);
 const scope=useMemo(()=>scoped(s),[s.scope,s.category,s.group,s.subtopic]);
 const results=useMemo(()=>filterReferenceEntries(scope.entries,{...s,level:'all'},scope.aliases).filter(e=>(s.level==='all'||(s.level==='not_tagged'?!referenceLevels(e).length:!referenceLevels(e).length||referenceLevels(e).includes(s.level)))&&(e.kind!=='irregular_verbs'||((verbTier==='all'||(e.verb_priority??'core')===verbTier)&&(verbInitial==='all'||e.term.toUpperCase().startsWith(verbInitial))))).sort((a,b)=>referenceRank(a,s.query,scope.aliases.get(a.id))-referenceRank(b,s.query,scope.aliases.get(b.id))||a.term.localeCompare(b.term,'en')),[scope,s,verbTier,verbInitial]);
 const specific=s.level!=='all'&&s.level!=='not_tagged';
 const pinned=results.filter(e=>specific&&s.query.trim()&&!referenceLevels(e).length&&referenceRank(e,s.query,scope.aliases.get(e.id))<=1);
 const tagged=results.filter(e=>!specific||referenceLevels(e).length);
 const untagged=specific?results.filter(e=>!referenceLevels(e).length&&!pinned.includes(e)):[];
 const rest=[...tagged,...untagged];
 const group=REFERENCE_GROUPS.find(g=>g.group_id===s.group);
 const readSaved=()=>{try{setSaved(new Set(loadStudyNotebook(window.localStorage).cards.map(c=>c.referenceId)));setError('')}catch(e){setError(e instanceof Error?e.message:'Study Notebook unavailable')}};
 useEffect(()=>{readSaved();window.addEventListener('storage',readSaved);return()=>window.removeEventListener('storage',readSaved)},[]);
 useEffect(()=>{readSaved()},[saveStatus]);
 useEffect(()=>{if(catalog)return;let active=true;void foundationRequest<Catalog>('/api/foundation').then(r=>{if(active)onCatalog(r)}).catch(()=>{});return()=>{active=false}},[catalog,onCatalog]);
 const choose=(next:Partial<Browse>)=>{setEntry(null);setS({...initial,...next});if(input.current)input.current.value=next.query??'';setFiltersOpen(false);setVerbTier("all");setVerbInitial("all");origin.current=null;requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))};
 const search=(v:string)=>{setS(old=>({...old,query:v,page:'browse',limit:12}))};
 const filter=(next:Partial<Browse>)=>{if(next.kind!==undefined&&next.kind!==s.kind){setVerbTier("all");setVerbInitial("all")}setS(old=>({...old,...next,page:'browse',limit:12}))};
 const open=(id:string)=>{const next=byId.get(id);if(!next)return;if(!entry)origin.current={y:window.scrollY,id};setEntry(next);requestAnimationFrame(()=>{window.scrollTo({top:0,behavior:"instant"});document.getElementById('reference-heading')?.focus({preventScroll:true})})};
 const back=()=>{if(initialSearch&&byId.has(initialSearch)&&!origin.current&&onNotebook){onNotebook();return}setEntry(null);requestAnimationFrame(()=>{const o=origin.current;window.scrollTo({top:o?.y??0,behavior:"instant"});document.getElementById('reference-open-'+o?.id)?.focus({preventScroll:true});origin.current=null})};
 const save=(e:ReferenceEntry)=>{onSaveForReview?.(e.id);readSaved()};
 const saveButton=(e:ReferenceEntry,detail=false)=><button className={detail&&!saved.has(e.id)?'primary-button':'secondary-button'} type="button" disabled={!onSaveForReview} aria-pressed={saved.has(e.id)} aria-label={(saved.has(e.id)?'Remove '+e.term+' from Study Notebook':'Save '+e.term+' to review')} onClick={()=>save(e)}>{saved.has(e.id)?'Saved · Remove':detail?'Save to review':'Save'}</button>;
 const title=entry?entry.term:s.query.trim()?'Search results':group?.subtopics.find(t=>t.subtopic_id===s.subtopic)?.title||group?.title||s.category||(s.page==='home'?'English Reference Library':s.scope);
 const tile=(label:string,desc:string,action:()=>void)=><button className="entry-group" key={label} type="button" onClick={action}><span><strong>{label}</strong><small>{desc}</small></span><span aria-hidden="true">›</span></button>;
 const groupTiles=(gs:Group[])=>gs.map(g=>tile(g.title,referenceCount(new Set(g.entries.map(canonicalId)).size),()=>choose({scope:groupScope(g),category:g.scope==='shared'?'Words & Phrases':'',group:g.group_id,page:'browse'})));
 const list=(rows:ReferenceEntry[])=><div className="ref2-results">{rows.map(e=><article className="result" key={e.id}><div className="result-head"><button id={'reference-open-'+e.id} className="ref2-open" type="button" onClick={()=>open(e.id)}><Highlight value={e.term} query={s.query}/></button>{saveButton(e)}</div><p className="meta">{referenceKindLabel(e.kind)} · {levelLabel(e)}{e.register!=='not_tagged'?' · '+e.register:''}</p><VerbForms entry={e} query={s.query}/><p className="meaning"><Highlight value={e.meaning} query={s.query}/></p>{showVi&&e.vi&&<p className="vi-help" lang="vi"><Highlight value={e.vi} query={s.query}/></p>}<button className="text-button" onClick={()=>open(e.id)}>View details</button></article>)}</div>;
 const levels=(['A1','A2','B1','B2','C1','C2'] as const).filter(l=>l===s.level||scope.entries.some(e=>referenceLevels(e).includes(l)));
 return <div className="sle-reference ref2" aria-label="Reference Library">
 <div className="eyebrow">LEARN · QUICK REFERENCE</div><div className="page-heading"><div><h1 id="reference-heading" tabIndex={-1}>{title}</h1><p>{entry?'Reference details':s.page==='home'?'Look up words, grammar and strategies. Save useful references to review later.':s.query?'Results for “'+s.query+'”':'Choose a topic or level to find forms, meaning and examples.'}</p></div></div>
 <section className="panel search-panel" hidden={!!entry}><form className="search-form" onSubmit={e=>{e.preventDefault();if(!composing.current)search(input.current?.value??s.query)}}><label className="search-field"><span>Search {group?.title||s.category||s.scope}</span><input type="search" ref={input} aria-label="Search references" defaultValue={initialQuery.current} placeholder={s.scope==="IELTS"?"e.g. Task 1, overview, paraphrase":s.scope==="TOEFL iBT"?"e.g. email, lecture, academic discussion":"e.g. eaten, too, since vs for"} autoComplete="off" onCompositionStart={()=>{composing.current=true}} onCompositionEnd={e=>{composing.current=false;search(e.currentTarget.value)}} onChange={e=>{if(!composing.current)search(e.currentTarget.value)}}/></label><button className="primary-button" type="submit">Search</button></form><p className="search-hint">Search a word, phrase or grammar point.</p></section>
 {saveStatus&&<p className="study-notebook-saved" role="status">{saveStatus}</p>}{error&&<p className="notice" role="alert">{error}</p>}
 {entry?<><div className="return-bar"><button className="text-button" onClick={back}>{initialSearch&&byId.has(initialSearch)&&!origin.current?'‹ Back to Study Notebook':'‹ Back to results'}</button></div><article className="panel detail"><div className="detail-top"><p className="meta">{referenceKindLabel(entry.kind)} · {levelLabel(entry)}</p>{saveButton(entry,true)}</div><Detail key={entry.id} entry={entry} showVi={showVi} catalog={catalog} openLesson={onOpenLesson} openRef={open}/></article></>:
 s.page==='home'?<>
 <section className="panel section"><h2>General English</h2><div className="ref2-grid">{categories.map(([name,desc])=>tile(name,desc+' · '+referenceCount(scoped({...initial,category:name}).entries.length),()=>choose({category:name,page:'category'})))}</div></section>
 {onOpenPronunciation&&<SoundReference catalog={catalog} showVi={showVi} onOpen={onOpenPronunciation}/>}
 <section className="panel section"><h2>Exam Reference</h2><p className="muted">Preparation guides for international English tests.</p><div className="ref2-grid">{(['IELTS','TOEFL iBT'] as const).map(name=>tile(name,(name==='IELTS'?'Academic & General Training':'Current test format')+' · '+REFERENCE_GROUPS.filter(g=>groupScope(g)===name).length+' topics · '+referenceCount(scoped({...initial,scope:name}).entries.length),()=>choose({scope:name,page:'category'})))}</div></section>
 {onNotebook&&<section className="notebook-link"><span><strong>Study Notebook</strong><small>{saved.size} saved references · Practise recall with flashcards.</small></span><button className="secondary-button" onClick={onNotebook}>Open notebook</button></section>}
 </>:<>
 <div className="return-bar"><button className="text-button" onClick={()=>choose({})}>‹ Reference Library</button>{s.group&&<button className="text-button" onClick={()=>choose({scope:s.scope,category:s.category,page:'category'})}>{s.category||s.scope}</button>}</div>
 {s.page==='category'&&<section className="panel section"><h2>{group?'Subtopics':s.scope==='General English'?'Reference types':'Reference topics'}</h2><div className="ref2-grid">
 {group?group.subtopics.map(t=>tile(t.title,referenceCount(new Set(group.entries.filter(p=>p.subtopic_id===t.subtopic_id).map(canonicalId)).size),()=>filter({subtopic:t.subtopic_id}))):
 s.scope!=='General English'?groupTiles(REFERENCE_GROUPS.filter(g=>groupScope(g)===s.scope)):
 [...new Set(scope.entries.filter(e=>OLD_ENTRIES.some(x=>x.id===e.id)).map(e=>e.kind))].map(k=>tile(referenceKindLabel(k),referenceCount(scope.entries.filter(e=>e.kind===k).length),()=>filter({kind:k})))}
 {tile('Browse all',referenceCount(scope.entries.length),()=>filter({}))}</div>
 {s.category==='Words & Phrases'&&!s.group&&<><h2>Vocabulary by Topic</h2><div className="ref2-grid">{groupTiles(REFERENCE_GROUPS.filter(g=>g.scope==='shared'))}</div></>}
 </section>}
 {s.page==='browse'&&<><section className={'panel filterbar '+(filtersOpen?'is-open':'')}><button type="button" className="filter-toggle" aria-expanded={filtersOpen} aria-controls="reference-filters" onClick={()=>setFiltersOpen(v=>!v)}>Filters {s.kind!=='all'||s.level!=='all'||s.register!=='all'?'· active':''}</button><div className="filters" id="reference-filters">
 {group&&<label>Subtopic<select aria-label="Subtopic" value={s.subtopic} onChange={e=>filter({subtopic:e.target.value,kind:'all'})}><option value="">All subtopics</option>{group.subtopics.map(t=><option key={t.subtopic_id} value={t.subtopic_id}>{t.title}</option>)}</select></label>}
 <label>Reference type<select aria-label="Reference type" value={s.kind} onChange={e=>filter({kind:e.target.value as Browse['kind']})}><option value="all">All types</option>{[...new Set(scope.entries.map(e=>e.kind))].map(k=><option key={k} value={k}>{referenceKindLabel(k)}</option>)}</select></label>
 <label>CEFR<select aria-label="CEFR level" value={s.level} onChange={e=>filter({level:e.target.value as Browse['level']})}><option value="all">All levels</option>{levels.map(l=><option key={l}>{l}</option>)}<option value="not_tagged">No CEFR tag</option></select></label>
 <label>Register<select aria-label="Register" value={s.register} onChange={e=>filter({register:e.target.value as Browse['register']})}>{['all','neutral','formal','informal','neutral to formal','not_tagged'].map(r=><option key={r} value={r}>{r==='all'?'All registers':r==='not_tagged'?'Not tagged':r}</option>)}</select></label>
 {s.kind==='irregular_verbs'&&<><label>Verb tier<select aria-label="Verb tier" value={verbTier} onChange={e=>{setVerbTier(e.target.value);filter({})}}><option value="all">All verbs</option><option value="core">Core</option><option value="extended">Extended</option></select></label><label>Initial letter<select aria-label="Filter irregular verbs by initial letter" value={verbInitial} onChange={e=>{setVerbInitial(e.target.value);filter({})}}><option value="all">A–Z</option>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(x=><option key={x}>{x}</option>)}</select></label></>}
 <button className="text-button" onClick={()=>{setVerbTier("all");setVerbInitial("all");filter({kind:'all',level:'all',register:'all',subtopic:''})}}>Clear filters</button></div></section>
 <p className="result-summary" role="status">{results.length} matching {results.length===1?'reference':'references'}{specific?" · "+tagged.length+" tagged "+s.level+" · "+(pinned.length+untagged.length)+" not tagged":""}</p>
 {!!pinned.length&&<section className="result-group"><h2>Exact matches without a CEFR tag</h2><p className="muted">These match your search but have no assigned level.</p>{list(pinned)}</section>}
 {list(tagged.slice(0,s.limit))}
 {specific&&untagged.length>0&&s.limit>tagged.length&&<section className="result-group"><h2>Other references without a CEFR tag</h2><p className="muted">These have no assigned level.</p>{list(untagged.slice(0,Math.max(0,s.limit-tagged.length)))}</section>}
 {!results.length&&<section className="panel"><h2>No matching references</h2><p>Try another word or clear the filters.</p></section>}
 {rest.length>s.limit&&<button className="secondary-button" onClick={()=>setS(x=>({...x,limit:x.limit+12}))}>Show more ({rest.length-s.limit})</button>}
 </>}
 </>}
 </div>
}
