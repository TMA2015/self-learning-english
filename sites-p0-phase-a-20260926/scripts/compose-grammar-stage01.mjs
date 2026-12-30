import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const load=p=>JSON.parse(read(p,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>sha(JSON.stringify(canonical(v))), version='1.43.0';
const stagingPath='content/batches/grammar-a1a2-stage01-staging.json';
assert.equal(sha(read(stagingPath)),'4a9561ad3dc533a9ed667ed5af087e85a08b3a29d3fdd04782e7c5779e5d5ef9');
const packet=load(stagingPath),base=load('content/curriculum-1.42.1-candidate.json'),prior=load('content/interactive-1.42.1.json');
assert.equal(digest(base),prior.packageDigest);
const oldIds=new Set(base.lessons.flatMap(l=>[l.id,...l.activities.map(q=>q.id)]));
const tags={GN01:['present_simple','present_simple','question_formation','present_simple'],GN02:['adjectives','adjectives','adjectives'],GN03:['articles','articles','articles','articles'],GN09:['adjectives','adjectives','adverbs'],GN05a:['quantifiers','quantifiers','quantifiers'],GN06:['pronouns','quantifiers','pronouns'],GN05b:['quantifiers','quantifiers','quantifiers'],GN08:['comparison','degree','degree'],GN10:['prepositions_time','time_relationships','time_relationships'],GN07:['pronouns','pronouns','pronouns'],GN11:['prepositions_place','prepositions_place','prepositions_place']};
const plain=s=>s.replaceAll('**','').replaceAll('*','').replaceAll('`','').replaceAll('~~','');
const node=(tag,children,attrs)=>({tag,...(attrs?{attrs}:{}),children});
function inline(s){
 const parts=[];let text='';const stack=[];
 const pushText=()=>{if(text){parts.push(text);text=''}};
 // Existing V2.3 semantic vocabulary; nested emphasis is retained.
 for(let i=0;i<s.length;){const token=['**','~~','*','`'].find(t=>s.startsWith(t,i));if(!token){text+=s[i++];continue}
  const end=s.indexOf(token,i+token.length);if(end<0){text+=token;i+=token.length;continue}
  pushText();let e=end;
  if(token==='*'){while(s.startsWith('**',e)&&s.indexOf('**',e+2)>=0){e=s.indexOf('**',e+2)+2;e=s.indexOf('*',e);if(e<0){e=end;break}}}
  const inner=s.slice(i+token.length,e),tag={'**':'strong','*':'em','~~':'s','`':'code'}[token];parts.push(node(tag,token==='`'?[inner]:inline(inner)));i=e+token.length;
 }
 pushText();return parts;
}
const p=(s,attrs)=>node('p',inline(s),attrs);
function blocks(s){if(!s)return [];const lines=s.split('\n').filter(l=>l.trim());if(lines.every(l=>l.startsWith('|'))){
 const rows=lines.map(l=>l.split('|').slice(1,-1).map(x=>x.trim())).filter(r=>!r.every(x=>/^:?-+:?$/.test(x)));
 assert(rows.every(r=>r.length===rows[0].length),'table width');
 return [node('div',[node('table',[node('thead',[node('tr',rows[0].map(x=>node('th',inline(x),{scope:'col'})))]),node('tbody',rows.slice(1).map(r=>node('tr',r.map(x=>node('td',inline(x))))))])],{class:'compact-table',role:'region','aria-label':'Grammar comparison table',tabindex:'0'})];
 }
 if(lines.every(l=>l.startsWith('- ')))return [node('ul',lines.map(l=>node('li',inline(l.slice(2)))))];
 return lines.map(l=>p(l));
}
const section=(step,title,bs)=>({step:String(step),title,viTitle:'',blocks:bs});
const navigation={}, lessons={}, extensions={};
const newLessons=packet.lessons.map(l=>{
 const t=l.teaching,id=l.proposedLessonId;
 assert(!oldIds.has(id));oldIds.add(id);navigation[id]=l.targetUnitId;
 const en=[t.context, t.coreEN,t.decisionTableMarkdown,t.workedExamplesMarkdown,t.guidedSelfCheckMarkdown,t.commonMistakesMarkdown,t.transferMarkdown].filter(Boolean).join('\n\n');
 const sections=[section(1,'What you will learn',[node('ul',l.objectives.map(x=>node('li',[node('span',['✓']),node('div',inline(x))])),{class:'sle-gra02-goals'})]),section(2,'The Core Idea',[node('div',[...(t.context?[p(t.context)]:[]),p(t.coreEN),p(t.helpVI,{class:'sle-gra02-translation',lang:'vi'})],{class:'sle-gra02-core'})]),section(3,'How to Use in Context',[...blocks(t.decisionTableMarkdown),...blocks(t.workedExamplesMarkdown)]),section(4,'Guided self-check',blocks(t.guidedSelfCheckMarkdown)),section(5,'Common mistakes',blocks(t.commonMistakesMarkdown)),section(6,'Try a new situation (unscored)',blocks(t.transferMarkdown))];
 lessons[id]={title:l.title,baselineExplanation:en,sections};
 return {id,module:'grammar',cefr_target:l.cefr_target,title:l.title,estimated_minutes:l.workKey==='GN03'?20:Math.min(22,14+l.items.length),objectives:l.objectives.map(plain),explanation:{en,vi:t.helpVI},examples:[],activities:l.items.map(q=>{
  assert(!oldIds.has(q.proposedItemId));oldIds.add(q.proposedItemId);
  let tag=tags[l.workKey][q.objectiveOrdinal-1];assert(tag);
  if(q.workKey==='GN06-Q03')tag='countability';
  if(q.workKey==='GN08-Q06')tag='quantifiers';
  if(q.workKey==='GN07-Q04')tag='object_pronouns';
  return {id:q.proposedItemId,type:q.type,prompt:plain(q.promptMarkdown),...(q.options?{options:q.options.map(o=>({id:o.id,text:plain(o.textMarkdown)}))}:{}),answer:q.answer,feedback:{explanation_en:plain(q.feedbackMarkdown)},skill_tags:['grammar.'+tag],evidence_weight:1};
 })};
});
for(const x of packet.extensions){assert(x.evidence_weight===0&&x.selfCheck.evidence_weight===0);extensions[x.targetLessonId]={step:null,title:x.title,viTitle:'',blocks:[node('details',[node('summary',['Optional extension']),p(x.noteEN),p(x.helpVI,{class:'sle-gra02-translation',lang:'vi'}),p(x.workedContrast),p(x.selfCheck.prompt),node('details',[node('summary',['Check your answer']),p(x.selfCheck.reveal)])])]};}
const sequence=base.course.sequence.slice(), byWork=Object.fromEntries(packet.lessons.map(l=>[l.workKey,l.proposedLessonId]));
for(const l of packet.lessons){let idx;if(l.workKey==='GN11'){const stage=load('content/curriculum2-stage3-runtime.json');idx=sequence.findIndex(id=>stage.navigation[id]===l.targetUnitId);assert(idx>=0);sequence.splice(idx,0,l.proposedLessonId);}else{idx=sequence.indexOf(byWork[l.anchorAfter]??l.anchorAfter);assert(idx>=0,l.workKey);sequence.splice(idx+1,0,l.proposedLessonId);}}
const source={...base,schema_version:version,course:{...base.course,sequence},lessons:[...base.lessons,...newLessons]};
const manifest={...prior.manifest,baseVersion:base.schema_version,baseDigest:prior.packageDigest,version};
const packageDigest=digest(source),manifestDigest=digest(manifest),lessonDigests=Object.fromEntries(source.lessons.map(l=>[l.id,digest(l)]));
assert.equal(newLessons.length,11);assert.equal(newLessons.flatMap(l=>l.activities).length,86);assert.equal(Object.keys(extensions).length,8);
const sourcePath='content/curriculum-'+version+'-candidate.json',reviewedPath='content/review-packets/curriculum-'+version+'-composite-reviewed-source.json',reviewReceiptPath='content/review-packets/SLE-GRA-A1A2-STAGE01-INTEGRATION.md';
const bytes=JSON.stringify(source)+'\n';
const emit=(p,v)=>process.argv.includes('--write')?write(p,v):assert(read(p).equals(Buffer.from(v)),p);
emit(sourcePath,bytes);emit(reviewedPath,bytes);if(!process.argv.includes('--historical'))emit('content/active-curriculum.json',bytes);
emit('content/interactive-'+version+'.json',JSON.stringify({manifest,manifestDigest,packageDigest,lessonDigests},null,2)+'\n');
emit('content/grammar-knowledge-v23-stage01.json',JSON.stringify({sourceVersion:version,packageDigest,lessons,extensions,navigation},null,2)+'\n');
if(!process.argv.includes('--historical'))emit('content/active-release.json',JSON.stringify({schema:1,version,sourcePath,reviewedPath,reviewReceiptPath,reviewReceiptSha256:sha(read(reviewReceiptPath)),rawSha256:sha(bytes),canonicalSha256:packageDigest,lessons:source.lessons.length,activities:source.lessons.flatMap(l=>l.activities).length,bundledAt:'2026-12-29T15:30:00.000Z'},null,2)+'\n');
console.log({version,packageDigest,manifestDigest,lessons:source.lessons.length,activities:source.lessons.flatMap(l=>l.activities).length});
