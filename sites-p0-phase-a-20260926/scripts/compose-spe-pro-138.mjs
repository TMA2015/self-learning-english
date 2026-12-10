import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Exact source composition; this does not activate the release.
function compose(base,binding,delta,digest){
 const ck=(ok,m)=>{if(!ok)throw Error('SPE/PRO UX: '+m)},clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 ck(base.schema_version==='1.37.0'&&delta.baseVersion===base.schema_version&&delta.version==='1.38.0'&&delta.baseDigest===binding.packageDigest&&digest(base)===delta.baseDigest&&digest(binding.manifest)===binding.manifestDigest,'base identity');
 ck(delta.packet==='SLE-SPE-PRO-PILOT-UX-20261210-R1'&&delta.packetSha256==='df4d0b528813f7633b2ef75a1ca8c60097d48d377d64a33f23afda958e304077'&&delta.academicVerdict==='PASS','review identity');
 ck(same(delta.lessons.map(l=>l.id),['SPE-A2-02','PRO-A2-03']),'scope');
 const result=clone(base),manifest=clone(binding.manifest);result.schema_version=delta.version;manifest.baseVersion=base.schema_version;manifest.baseDigest=binding.packageDigest;manifest.version=delta.version;
 for(const d of delta.lessons){
  const l=result.lessons.find(l=>l.id===d.id),old=base.lessons.find(l=>l.id===d.id);
  ck(l&&digest(old)===binding.lessonDigests[l.id]&&d.explanation.en.trim()&&d.explanation.vi.trim(),'lesson identity');
  const q=l.activities.at(-1);ck(q.id===d.activity.id&&q.type==='extended_response'&&q.evidence_weight===0&&q.answer===null&&d.activity.prompt.trim()&&d.activity.pending_message.trim()&&d.activity.blank_message.trim(),'open task');
  l.explanation=clone(d.explanation);q.prompt=d.activity.prompt;q.feedback.pending_message=d.activity.pending_message;
  ck(same(l.activities.slice(0,-1),old.activities.slice(0,-1)),'objective preservation');
  const strip=x=>({...x,explanation:null,activities:x.activities.map(a=>a.type==='extended_response'?{...a,prompt:null,feedback:null}:a)});
  ck(same(strip(l),strip(old)),'lesson contract');
 }
 const g=delta.guided;
 ck(g.id==='SPE-A2-02-GUIDED-DIALOGUE-02'&&g.lessonId==='SPE-A2-02'&&g.kind==='dialogue'&&g.evidence_weight===0&&g.placement==='post-submit-or-separate-guided'&&same(g.relatedSourceIds,[])&&g.start==='1'&&g.situation.trim()&&g.end.trim()&&g.transfer.trim(),'dialogue boundary');
 ck(!manifest.guidedGroups.some(x=>x.id===g.id)&&same(g.turns.map(t=>t.id),['1','2A','2B','3']),'turn identity');
 for(const t of g.turns)ck(t.staff.trim()&&same(t.choices.map(c=>c.id),['A','B','C'])&&t.choices.every(c=>c.text.trim()&&c.feedback.trim())&&t.choices.filter(c=>c.next===null).length===1&&t.choices.filter(c=>c.next!==null).length===2,'choice contract');
 function walk(id,seen=[]){if(id==='end')return 1;ck(!seen.includes(id),'cycle');const t=g.turns.find(x=>x.id===id);ck(t,'missing branch');return t.choices.filter(c=>c.next!==null).reduce((n,c)=>n+walk(c.next,[...seen,id]),0)}
 ck(walk(g.start)===8,'all accepted paths');
 ck(same(g.turns.map(t=>t.choices.map(c=>c.next)),[['2A','2B',null],['3','3',null],['3','3',null],['end','end',null]]),'branch mapping');
 ck(same(delta.proSelfCheck.options,['worked late','played outside','wanted help','needed time'])&&same(delta.proSelfCheck.accepted,['wanted help','needed time'])&&delta.proSelfCheck.feedback.trim(),'self check');
 manifest.guidedGroups.push(clone(g));
 const counts=x=>x.lessons.flatMap(l=>l.activities).reduce((a,q)=>(a[q.type]=(a[q.type]??0)+1,a),{});
 ck(result.lessons.length===244&&result.lessons.flatMap(l=>l.activities).length===1542&&same(counts(result),counts(base))&&counts(result).single_choice===1311&&counts(result).short_answer===163&&counts(result).extended_response===68,'counts');
 ck(same(result.lessons.filter(l=>!delta.lessons.some(d=>d.id===l.id)),base.lessons.filter(l=>!delta.lessons.some(d=>d.id===l.id))),'untouched lessons');
 const lessonDigests={...binding.lessonDigests};for(const d of delta.lessons)lessonDigests[d.id]=digest(result.lessons.find(l=>l.id===d.id));
 return {source:result,binding:{manifest,manifestDigest:digest(manifest),packageDigest:digest(result),lessonDigests}};
}
const load=p=>JSON.parse(read(new URL('../'+p,import.meta.url),'utf8'));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const deltaPath='content/spe-pro-pilot-ux-02.json';
assert.equal(createHash('sha256').update(read(new URL('../'+deltaPath,import.meta.url))).digest('hex'),'59a6e0ea9cd27b9bba646e89856011c9e189d6b12aa1a7ab6343e8a2b5a08d3e');
const result=compose(load('content/curriculum-1.37.0-candidate.json'),load('content/interactive-1.37.0.json'),load(deltaPath),digest);
for(const [path,value] of [['content/curriculum-1.38.0-candidate.json',JSON.stringify(result.source)+'\n'],['content/interactive-1.38.0.json',JSON.stringify(result.binding,null,2)+'\n']]){
 const url=new URL('../'+path,import.meta.url);if(existsSync(url))assert.equal(read(url,'utf8'),value,path);else if(process.argv.includes('--write'))write(url,value,{flag:'wx'});else throw Error('Missing artifact '+path)
}
console.log({result:'PASS',packageDigest:result.binding.packageDigest,manifestDigest:result.binding.manifestDigest,lessons:244,activities:1542,singleChoice:1311,shortAnswer:163,extendedResponse:68,guided:result.binding.manifest.guidedGroups.length});
