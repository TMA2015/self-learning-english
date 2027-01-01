/** Reviewed R3 metadata and read-only projections. Canonical card IDs stay in Vocabulary. */
import source from '../content/reference-library-r3-reviewed.json';
import vocab from '../content/vocabulary-knowledge-v23.json';
import completion from '../content/vocabulary-knowledge-v23-completion.json';
import type {ReferenceEntry,ReferenceKind,ReferenceLevel,ReferenceSkill} from './reference-library';
export type WordForms=Partial<Record<'N'|'V'|'Adj'|'Adv',string>>;
type Authored={id:string;kind:ReferenceKind;term:string;meaning:string;pattern_or_procedure:string;example:string;note:string;vi:string;level:ReferenceLevel;anchors:string[];relatedIds:string[];secondary?:string[];wordForms?:WordForms;frequency_type?:ReferenceEntry['frequency_type']};
type Card={id:string;term:string;meaningEn:string;meaningVi:string;exampleEn:string;exampleVi?:string};
const originalLessons={...vocab.lessons,...completion.lessons} as Record<string,{cards:Card[]}>;
export const r3Topics=source.topics;
export const r3CommunicationCollections=source.communicationCollections;
export const r3GrammarIndex=source.grammarIndex as Record<string,string[]>;
export const r3LinkSupplement=source.linkedCardSupplement;
export const r3CardLinks=source.cardLinks;
export const r3Secondary=new Map<string,Set<string>>();
function tag(id:string,kind:string){const tags=r3Secondary.get(id)??new Set();tags.add(kind);r3Secondary.set(id,tags)}
for(const [kind,ids] of Object.entries(source.secondaryViews))for(const id of ids)tag(id,kind);
const entries=source.entries as Authored[];
export const r3Entries:ReferenceEntry[]=entries.map(e=>{
 for(const k of e.secondary??[])tag(e.id,k);
 const skill:ReferenceSkill=['grammar_comparisons','frequency_expressions','preposition_patterns','degree_expressions'].includes(e.kind)?'grammar':e.kind==='writing_functions'?'writing':'vocabulary';
 const {anchors,secondary,...rest}=e;
 return {...rest,skill,register:'not_tagged',level:e.level,lessonIds:anchors.filter(x=>/^(GRA|VOC|REA|WRI|LIS|SPE|PRO)-/.test(x)),relatedIds:[...new Set([...e.relatedIds,...anchors.filter(x=>/^(REF|EXR)-/.test(x))])]};
});
export const r3CardEntries:ReferenceEntry[]=Object.entries(originalLessons).flatMap(([lessonId,lesson])=>lesson.cards.map(c=>{
 const supplement=c.id===r3LinkSupplement.id?r3LinkSupplement:undefined;
 return {id:c.id,kind:'lexical',level:'not_tagged',register:'not_tagged',skill:'vocabulary',term:c.term,meaning:c.meaningEn,example:c.exampleEn,vi:c.meaningVi,note:'',sourceCard:{lessonId,level:lessonId.split('-')[1],exampleVi:c.exampleVi},lessonIds:[lessonId],relatedIds:r3CardLinks.filter(x=>x.cardId===c.id).map(x=>x.referenceId),aliases:supplement?[supplement.term,'excuse me','sorry']:[]};
}));
export const r3CardById=new Map(r3CardEntries.map(e=>[e.id,e]));
export function referenceHasKind(e:ReferenceEntry,k:string){return k==='all'||e.kind===k||!!r3Secondary.get(e.id)?.has(k)}
// Only reviewed equivalence in mixed views. Never collapse evidence-specific show/prove senses.
export const r3Equivalent=new Map(r3CardLinks.filter(x=>x.disposition==='reviewed-link').map(x=>[x.cardId,x.referenceId]));
export function r3MixedIds(ids:Iterable<string>){return [...new Set([...ids].map(id=>r3Equivalent.get(id)??id))]}
export function r3RelatedLessons(id:string){return Object.entries(r3GrammarIndex).filter(([,ids])=>ids.includes(id)).map(([lessonId])=>lessonId)}
export function wordForms(e:ReferenceEntry):WordForms|undefined{
 if(e.wordForms)return e.wordForms;
 if(e.kind==='word_families'&&e.id.startsWith('REF3-WFM-')){
  const f=e.term.split(' / ');if(f.length===3)return {V:f[0],N:f[1],Adj:f[2]};
 }
 // Only infer column slots from explicitly labeled existing source card forms.
 if(e.sourceCard&&r3Secondary.get(e.id)?.has('word_families')){
  const result:WordForms={};for(const part of e.term.split(' → ')){
   const m=part.match(/^(N\/V|V\/N|Adj|Adv|N|V) (.+)$/);if(m)for(const k of m[1].split('/'))result[k as keyof WordForms]=m[2];
  }
  if(Object.keys(result).length)return result;
 }
 return undefined;
}
export const frequencyLadder=['always','usually','often','sometimes','occasionally','rarely','hardly ever','never'];
export const frequencyLabels=['Highest','High','Fairly high','Variable','Infrequent','Low','Very low','None'];
export function frequencyRank(e:ReferenceEntry){const i=frequencyLadder.indexOf(e.term.toLowerCase());return i>=0?i: e.frequency_type==='definite_frequency'?10:9}
