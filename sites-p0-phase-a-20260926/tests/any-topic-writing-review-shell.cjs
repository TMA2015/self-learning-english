// Any Topic: local persistence and explicit-click Gemini feedback remain separate from grades.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const view=fs.readFileSync(path.join(root,'app/any-topic-writing-review.tsx'),'utf8');
const home=fs.readFileSync(path.join(root,'app/home-client.tsx'),'utf8');
const platform=fs.readFileSync(path.join(root,'app/platform.tsx'),'utf8');
const runner=fs.readFileSync(path.join(root,'scripts/qa-free-first.mjs'),'utf8');
const get=(pattern)=>Array.from(view.matchAll(pattern));
assert.equal(get(/<textarea\b/g).length,2,'Exactly two writing input textareas');
assert.equal(get(/<textarea\b[^>]*\brequired\b/g).length,2,'Both writing textareas must be required');
assert.match(view,/name="writing-topic"/);
assert.match(view,/name="student-written-content"/);
assert.match(view,/DRAFT_KEY/);
assert.match(view,/localStorage\.getItem/);
assert.match(view,/localStorage\.setItem/);
assert.match(view,/storage\.removeItem/);
assert.match(view,/reviewed\?\.topic===topic&&reviewed\?\.writing===writing/,'Never show stale AI Tutor review');
assert.doesNotMatch(view,/\bfetch\s*\(|XMLHttpRequest|sendBeacon|requestWritingAI|evaluateWritingProcess/i,'The draft shell must not call any provider directly');
assert.match(view,/import \{WritingAIReview\}/,'Reuse the existing Firebase Gemini AI component');
assert.match(view,/<WritingAIReview\b[^>]*reviewId="any-topic-writing"/,'Gemini is optional on the AI Tutor writing screen');
assert.match(view,/kind="draft" enabled=\{aiEligible\}/,'Gemini must be gated by successfully saved content');
assert.doesNotMatch(view,/AcademicAttempt|setEvidence\(|writingEvidence\(|RUBRIC-|score\s*:/,'No grade or Foundation attempt mutation');
assert.match(view,/Save and revise locally without AI/i,'Writing without AI remains possible');
assert.match(view,/explicitly ask Gemini to review this draft/i,'No automatic send');
assert.match(view,/savedSignature===JSON\.stringify\(\[topic,writing\]\)/,'Only exact persisted draft enables AI');
assert.match(view,/currentReview&&savedSignature/,'Do not use unsaved or stale drafts for Gemini');
assert.match(view,/writing\.length<=7000/,'Bound Gemini text while allowing longer local drafts');
assert.match(view,/setSavedSignature\(null\)/,'A failed save must invalidate AI eligibility');
assert.match(view,/Save again after any editing/,'Require new saved snapshot after edits');
assert.match(view,/This browser only|this browser only/i);
assert.match(view,/Writing Studio · Any Topic/);
assert.match(view,/<h2>AI Tutor · Writing Review<\/h2>/,'Saved Writing gets learner-visible AI Tutor review');
assert.doesNotMatch(view,/Self-revision checklist|Open self-review checklist|Task response:<\/strong>|Organization:<\/strong>/,
 'Do not reintroduce a generic checklist masquerading as individualized assessment');
assert.match(view,/if\(save\(\)\)setReviewed/,'Only successful save may open AI Tutor');
assert.match(home,/import \{AnyTopicWritingReview\}/);
assert.match(home,/view==="writing-any-topic"&&<AnyTopicWritingReview showVi=\{!!state.vietnameseSupport\}\/>/);
assert.match(view,/reviewMode="any-topic" reference=\{reference\} responseLanguage=\{showVi \? 'vi' : 'en'\}/);

assert.match(home,/writingIntro=\{view==="writing"\?[^\n]*onClick=\{\(\)=>void navigate\("writing-any-topic"\)\}>Writing Studio/,
 'Writing skill overview must link directly to independent Gemini Writing');
assert.match(home,/view==="tutor"&&<TutorOverview onWriting=\{\(\)=>navigate\("writing-any-topic"\)\}/,
 'AI Tutor Writing-feedback entry must not redirect to 12-week Week 1');
assert.match(platform,/<h2>Writing Studio<\/h2>/,'AI Tutor card uses the Writing Studio name');
assert.match(platform,/Open Writing Studio/,'AI Tutor CTA opens the existing independent Writing Studio');
assert.match(platform,/After saving, you can optionally ask Gemini/,'Explicit save-first optional provider promise retained');
assert.doesNotMatch(platform.split('export function TutorOverview')[1],/12-week Writing Course/,'Obsolete 12-week copy is removed from the AI Tutor card');
assert.doesNotMatch(view,/English Writing Coach · 12 Weeks/,'Any Topic workspace no longer references the retired course');
assert.doesNotMatch(platform.split('export function TutorOverview')[1],/Try Writing practice/,
 'Do not route feedback users to Writing Course');
assert.match(runner,/any-topic-writing-review-shell\.cjs/,'Register mandatory QA in full suite');

// Exercise the real Any Topic React handlers without a network provider.
// The provider component is stubbed, so no Firebase connection or request is made.
const ts=require('typescript'),vm=require('node:vm'),React=require('react');
const StubAI=()=>null;
const compiled=ts.transpileModule(view,{fileName:'any-topic-writing-review.tsx',
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
}).outputText;
function makeHarness({failSave=false}={}){
 const values=[],effects=[],store=new Map(),calls={provider:0};
 let cursor=0;
 const fakeReact={
  useState(initial){const i=cursor++;if(!(i in values))values[i]=initial;
   return[values[i],v=>{values[i]=typeof v==='function'?v(values[i]):v}]},
  useEffect(fn,deps){const i=cursor++,old=values[i];
   if(!old||deps.some((v,n)=>!Object.is(v,old[n]))){values[i]=deps;effects.push(fn)}},
 };
 const memory={
  get length(){return store.size},
  key:i=>Array.from(store.keys())[i]??null,
  getItem:k=>store.get(k)??null,
  setItem(k,v){if(failSave)throw Error('quota denied');store.set(k,v)},
  removeItem:k=>store.delete(k),
 };
 const holder={exports:{}};
 vm.runInNewContext(compiled,{
  require(name){
   if(name==='react')return fakeReact;
   if(name==='react/jsx-runtime')return require('react/jsx-runtime');
   if(name==='./writing-ai-review')return {WritingAIReview:StubAI};
   if(name==='./writing-studio-workspace')return {WritingStudioWorkspace:()=>null}; // Separate real-browser workspace test covers this new entry.
   if(name==='../domain/writing-studio-reference')return {
     CEFR_WRITING_LEVELS:['A1','A2','B1','B2','C1','C2'],
     normalizeWritingStudioReference(value){
       return value?.kind==='cefr'&&['A1','A2','B1','B2','C1','C2'].includes(value.level)
         ?value:{kind:'general'};
     },
   };
   throw Error('Unexpected import '+name);
  },module:holder,exports:holder.exports,localStorage:memory,
  window:{confirm:()=>true},Date,JSON,
 },{timeout:3000});
 const Component=holder.exports.AnyTopicWritingReview;
 const render=(showVi=false)=>{cursor=0;return Component({showVi})};
 const flush=()=>{for(let i=0;i<8&&effects.length;i++)for(const f of effects.splice(0))f()};
 const walk=(node,pred)=>{if(!node||typeof node!=='object')return null;
  if(pred(node))return node;
  for(const child of React.Children.toArray(node.props?.children)){const hit=walk(child,pred);if(hit)return hit}
  return null};
 const input=(id,text)=>{
  const el=walk(render(),e=>e.type==='textarea'&&e.props.id===id);
  assert(el,'Writing textarea missing '+id);el.props.onChange({target:{value:text}});flush();
 };
 const submit=()=>{
  const form=walk(render(),e=>e.type==='form');
  assert(form);form.props.onSubmit({preventDefault(){}});
 };
 return{render,flush,walk,input,submit,store,calls,StubAI};
}
{
 const h=makeHarness();
 h.render();h.flush();h.render();h.flush();
 assert.equal(h.walk(h.render(),e=>e.type===h.StubAI),null,'No Gemini control on an empty draft');
 h.input('any-topic-writing-topic','Describe your school library and why it helps.');
 h.input('any-topic-writing-content','A quiet reading area helps students focus and discover new books.');
 assert.equal(h.walk(h.render(),e=>e.type===h.StubAI),null,'Autosave alone must not call or display Gemini');
 h.submit();h.render();h.flush();
 const ai=h.walk(h.render(),e=>e.type===h.StubAI);
 assert(ai&&ai.props.enabled,'Successfully saved reviewed draft must enable optional Gemini');
 assert.equal(ai.props.kind,'draft');
 assert.equal(ai.props.reviewMode,'any-topic','Qualitative review must use the isolated mode');
 assert.equal(ai.props.responseLanguage,'en','English should be the default language');
 assert.equal(ai.props.reference.kind,'general','General feedback stays the default');
 const framework=h.walk(h.render(),e=>e.type==='select'&&e.props.id==='writing-studio-framework');
 assert(framework,'Reference selection must exist without triggering Gemini');
 framework.props.onChange({target:{value:'cefr'}});h.render();h.flush();
 const target=h.walk(h.render(),e=>e.type==='select'&&e.props.id==='writing-studio-cefr-level');
 assert(target,'A1–C2 selector must appear for CEFR');
 target.props.onChange({target:{value:'A2'}});h.render();h.flush();
 const targeted=h.walk(h.render(),e=>e.type===h.StubAI);
 assert(targeted?.props.enabled&&targeted.props.reference.kind==='cefr'&&targeted.props.reference.level==='A2',
  'Changing only reference keeps saved text eligible but changes the selected AI rubric');
 assert.equal(h.calls.provider,0,'Selecting a framework must not contact Gemini');
 const vi=h.walk(h.render(true),e=>e.type===h.StubAI);
 assert.equal(vi.props.responseLanguage,'vi','Vietnamese preference must reach Gemini UI');
 assert.equal(ai.props.fields.draft,'A quiet reading area helps students focus and discover new books.');
 h.input('any-topic-writing-content','I changed my writing before saving another review.');
 assert.equal(h.walk(h.render(),e=>e.type===h.StubAI),null,'Edited draft invalidates previous review eligibility');
 assert.equal(h.calls.provider,0,'No provider request before learner click');
 const prefix='g-learning:english:ai-feedback:v1:';
 h.store.set(prefix+'any-topic-writing:old-answer','cached private feedback');
 h.store.set(prefix+'week-9:kept','another course review');
 const clear=h.walk(h.render(),e=>e.type==='button'&&e.props.children==='Clear local draft');
 assert(clear,'Clear local draft button must be present');
 clear.props.onClick();h.render();h.flush();
 assert(!Array.from(h.store.keys()).some(k=>k.startsWith(prefix+'any-topic-writing:')),
   'Clearing an Any Topic draft must remove all its cached Gemini feedback');
 assert.equal(h.store.get(prefix+'week-9:kept'),'another course review',
   'Clearing Any Topic must never delete another week\'s Gemini feedback');
 assert(!h.store.has('g-learning:english:any-topic-writing:draft:v1'),
   'Draft must be removed along with its cached feedback');
 assert.equal(h.calls.provider,0,'Clearing does not contact Gemini');
}
{
 const h=makeHarness({failSave:true});
 h.render();h.flush();h.render();h.flush();
 h.input('any-topic-writing-topic','Describe a useful change at school.');
 h.input('any-topic-writing-content','A study room would give students a quiet place to read after lunch.');
 h.submit();h.render();h.flush();
 const ai=h.walk(h.render(),e=>e.type===h.StubAI);
 assert.equal(ai,null,'Failed save MUST NOT open AI Tutor or request Gemini');
 assert.equal(h.calls.provider,0);
}

const provider=fs.readFileSync(path.join(root,'app/writing-ai-review.tsx'),'utf8');
assert(provider.includes('if(!mounted.current||!currentlyEligible.current||latestSignature.current!==requestedSignature)return;'),
 'Unsubscribed review must ignore late Gemini responses and avoid cache resurrection');
assert(provider.includes('return ()=>{mounted.current=false};'),
 'Review must invalidate pending AI work on unmount');

console.log('PASS any-topic-writing-review-shell: 2 required fields, save-bound optional Gemini, no automatic requests or official grade');
