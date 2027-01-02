'use strict';
/** Reviewed SLE Reference Library v2 Wave 1 — source parity and no learner writes. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.join(__dirname,'..');
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const old=JSON.parse(read('content/reference-library-pilot-v1.json'));
const w=JSON.parse(read('content/review-packets/reference-library-v2-wave1-reviewed-1.43.2.json'));
const wave2=JSON.parse(read('content/reference-library-v2-writing-connectors-wave2-reviewed.json'));
const corpus=JSON.parse(read('content/review-packets/reference-library-v2-irregular-candidate-1.43.2.json'));
const packet=read('notebooklm/SLE_REFERENCE_LIBRARY_V2_WAVE1_R1_20261120.md');
const domain=read('domain/reference-library.ts');
const ui=read('app/reference-library.tsx');
const css=read('app/globals.css');
assert.equal(old.review_status,'NOTEBOOKLM_PASS_26_OF_26');
assert.equal(old.entries.length,26);
assert.equal(w.review_status,'NOTEBOOKLM_PASS_38_OF_38');
assert.equal(w.runtime_state,'DRAFT_NOT_LIVE');
assert.equal(w.entries.length,38);
assert.equal(wave2.review_status,'NOTEBOOKLM_PASS_30_OF_30');
assert.equal(wave2.runtime_state,'DRAFT_NOT_LIVE');
assert.equal(wave2.entries.length,30);
assert(wave2.entries.every(e=>e.kind==='writing_connectors'));
assert.equal(new Set(wave2.entries.map(e=>e.id)).size,30);
assert.equal(corpus.status,'NOTEBOOKLM_PASS_185_OF_185_DRAFT_NOT_LIVE');
assert.equal(corpus.new_entries.length,185);
assert(corpus.new_entries.every(e=>e.review_status==='NOTEBOOKLM_PASS'));
assert(corpus.new_entries.every(e=>!('score' in e)&&!('answer_key' in e)));
assert.equal(new Set(corpus.new_entries.map(x=>x.id)).size,185);
assert.equal(new Set(w.entries.map(e=>e.id)).size,38);
const byKind={irregular_verbs:15,writing_connectors:12,frequency_expressions:11};
for(const [kind,n] of Object.entries(byKind))assert.equal(w.entries.filter(e=>e.kind===kind).length,n);
assert.equal(new Set([...old.entries,...w.entries].map(e=>e.id)).size,64);
assert.equal(new Set([...old.entries,...w.entries].map(e=>e.term.toLowerCase())).size,64);
for(const e of w.entries){
 assert(/^REF2-(IRR|LNK|FRQ)-\d{3}$/.test(e.id),'stable new ID '+e.id);
 const mark='#### '+e.id+' — '+e.term;
 const start=packet.indexOf(mark),next=packet.indexOf('\n#### REF2-',start+mark.length);
 assert(start>=0,'missing review packet entry '+e.id);
 const section=packet.slice(start,next<0?packet.indexOf('\n## 4.',start):next);
 const f={};for(const m of section.matchAll(/^- \*\*([^*]+):\*\* (.+)$/gm))f[m[1]]=m[2];
 for(const [key,val] of [['Kind',e.kind],['Suggested level',e.level],
  ['Register',e.register],['Original example',e.example],['Usage guidance',e.note]]){
  assert.equal(f[key],val,e.id+': original review field diverged: '+key);
 }
 assert(typeof e.common_error==='string'&&e.common_error.length>6,e.id);
 assert(!('answer' in e)&&!('score' in e)&&!('correct_option_id' in e),'no live assessment content');
 if(e.kind==='irregular_verbs'){
  assert.equal(f['Meaning'],e.meaning);
  assert.equal(f['Pattern group'],e.pattern_group);
  assert.equal(f['Common error / contrast'],e.common_error);
  assert.equal(f['Three forms'],'base='+e.forms.base+'; past='+e.forms.past+'; past participle='+e.forms.participle);
 }else if(e.kind==='writing_connectors'){
  assert.equal(f['Function'],e.function);
  assert.equal(f['Grammatical type'],e.grammatical_type);
  assert.equal(f['Construction / punctuation pattern'],e.construction);
  assert.equal(f['Avoid / compare'],e.common_error);
 }else{
  assert.equal(f['Type'],e.frequency_type);
  assert.equal(f['Qualitative band'],e.qualitative_band);
  assert.equal(f['Default placement / pattern'],e.position_rule);
  assert.equal(f['Common error / qualification'],e.common_error);
 }
}
const transpiled=ts.transpileModule(domain,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const out=path.join(root,'.sites-runtime/reference-library-wave1-domain.cjs');
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,transpiled);
const {REFERENCE_KINDS,REFERENCE_V2_KINDS,filterReferenceEntries}=require(out);
assert.equal(REFERENCE_KINDS.length,6,'preserve six reviewed pilot categories');
assert.deepEqual(REFERENCE_V2_KINDS.slice(0,4).map(x=>x.id),['writing_connectors','frequency_expressions','grammar_comparisons','writing_toolkit'],'Preserve original four V2 category IDs/order');
assert.equal(REFERENCE_V2_KINDS.length,11,'Wave 4 adds three more kinds without replacing existing V2 and Wave3 categories');
// Wave 1's 15 review-approved verb IDs also occur in the separately reviewed
// full corpus. Use corpus wordings for those IDs, never count the overlap twice.
const corpusEntries=corpus.new_entries.map(item=>({
 id:item.id,kind:'irregular_verbs',term:item.base,meaning:item.meaning,
 example:item.example,note:item.usage_note,skill:'grammar',
 level:'not_tagged',register:'not_tagged',search_keywords:item.search_terms,
 forms:{base:item.base,past:item.past,participle:item.participle},
 verb_priority:item.tier,
}));
const entries=[...old.entries,...w.entries.filter(e=>e.kind!=='irregular_verbs'),
 ...wave2.entries,...corpusEntries],base={query:'',kind:'all',level:'all',register:'all'};
assert.equal(entries.length,264,'6 pilot + 185 full corpus + 20 pilot other + 23 Wave1 + 30 Wave2');
assert.equal(new Set(entries.map(e=>e.id)).size,264,'No Wave1 verb overlap or Wave2 connector ID duplication');
assert.equal(new Set(entries.map(e=>e.term)).size,264,'No duplicate lemmas or expressions');
assert.equal(filterReferenceEntries(entries,base).length,264);
function find(query,kind='all'){return filterReferenceEntries(entries,{...base,query,kind}).map(e=>e.term)}
for(const [query,expected] of [['did','do'],['done','do'],['thought','think'],
 ['gotten','get'],['learnt','learn'],['laid','lay'],['despite','despite'],
 ['because','because'],['usually','usually'],['every other day','every other day']]){
 assert.equal(find(query)[0],expected,'exact lookup priority: '+query);
}
assert.deepEqual(find('', 'writing_connectors').length,42);
assert.deepEqual(find('', 'frequency_expressions').length,11);
assert.equal(w.entries.filter(e=>e.frequency_type==='indefinite_frequency').length,8);
assert.equal(w.entries.filter(e=>e.frequency_type==='definite_frequency').length,3);
assert(!w.entries.some(e=>/\d+\s*%|percentage=/i.test(e.note||'')),'no fictional fixed percentages');
assert(ui.includes('reference-library-v2-wave1-reviewed.json'));
assert(ui.includes('reference-library-v2-writing-connectors-wave2-reviewed.json'));
assert.equal(find('furthermore','writing_connectors')[0],'furthermore');
assert.equal(find('nevertheless','writing_connectors')[0],'nevertheless');
assert(ui.includes('reference-library-v2-irregular-candidate.json'),
 'The 185 reviewed full-corpus entries should be included in this DRAFT main Reference UI');
assert(ui.includes("...waveOne.entries.filter(x=>x.kind!=='irregular_verbs')"),
 'Do not double-count 15 overlapping Wave 1 verbs');
assert(ui.includes('tagged.slice(0,s.limit)'),'Bounded results, initially 12; exact untagged matches remain visible.');
assert(ui.includes('aria-label="Filter irregular verbs by initial letter"'));
assert(ui.includes('aria-label="Verb tier"'));
assert(ui.includes('Approximate, context-dependent frequency (not a fixed percentage).'));
assert(ui.includes('e.grammatical_type')&&ui.includes('e.construction'));
assert(css.includes('.sle-reference .sle-reference-scroll-cue'));
assert(css.includes('.sle-reference .sle-reference-table-scroll thead th'));
assert(!/\blocalStorage\.setItem\s*\(|\bindexedDB\.open\s*\(/.test(ui+domain));
console.log(JSON.stringify({result:'PASS',gate:'reference-library-v2-wave1-reviewed',
 reviewedWave1:38,reviewedWave2Connectors:30,reviewedCorpus:185,preservedPilot:26,aggregate:264,irregular:191,
 connectors:42,frequency:11,parity:true,academicSourceVersionReconciliation:'RELEASE_GATE',
 projectLiveUnchanged:true,productionWrites:0}));
