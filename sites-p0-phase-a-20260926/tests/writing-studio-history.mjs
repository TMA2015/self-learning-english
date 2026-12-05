import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

// Exercise repository-owned TypeScript directly, without Firebase or network.
const cache=new Map();
function load(path){
 if(cache.has(path))return cache.get(path);
 const source=readFileSync(path,'utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 assert.equal((compiled.diagnostics??[]).filter(x=>x.category===ts.DiagnosticCategory.Error).length,0);
 const exports={};cache.set(path,exports);
 vm.runInNewContext(compiled.outputText,{exports,require(name){
  assert.ok(name.startsWith('.'));
  return load(resolve(dirname(path),name+'.ts'));
 }});
 return exports;
}
const root=dirname(fileURLToPath(import.meta.url));
const {validStudioFeedback,makeStudioReviewRecord,readStudioReviewHistory,compareStudioReviews}=load(resolve(root,'../app/writing-studio-history.ts'));
const {CEFR_WRITING_CRITERIA,WRITING_STUDIO_CEFR_RUBRIC_VERSION}=load(resolve(root,'../domain/writing-studio-reference.ts'));
let cases=0;
const check=(result)=>{assert.ok(result);cases++};
const sel={n:1,time:'2026-12-01T10:00:00Z',task:'Write about a club.',text:'I like the reading club.',level:'B1'};
const fb=(s,score=3)=>({provider:'firebase-ai-logic',kind:'draft',framework:'cefr',targetCEFR:s.level,rubricVersion:WRITING_STUDIO_CEFR_RUBRIC_VERSION,level:null,maxScore:30,model:'test-model',reviewedAt:1760000000000,summary:'Practice feedback',exercise:'Check tense',strengths:[],improvements:[],criteria:CEFR_WRITING_CRITERIA.map(c=>({criterion:c.id,score,observation:'Clear meaning',evidence:s.text,nextStep:'Add detail'})),scores:Object.fromEntries(CEFR_WRITING_CRITERIA.map(c=>[c.id,score])),corrections:[],totalScore:score*6});
const f=fb(sel),rec=makeStudioReviewRecord(sel,f,'en');check(!!rec);
for(const invalid of [{...f,totalScore:19},{...f,targetCEFR:'A2'},{...f,rubricVersion:'different'},{...f,level:'B2'},{...f,maxScore:100},{...f,criteria:f.criteria.slice(1)},{...f,criteria:f.criteria.map(r=>({...r,evidence:'not in text'}))},{...f,corrections:[{original:'invented error',why:'why',hint:'fix'}]},{...f,scores:{...f.scores,extra:3}},{...f,criteria:f.criteria.map(r=>({...r,score:6}))}])check(!validStudioFeedback(invalid,sel));
const s2={...sel,n:2,time:'2026-12-01T10:10:00Z',text:'I like the reading club because it helps me learn.'};const rec2=makeStudioReviewRecord(s2,fb(s2,4),'en');
const project={format:'SLE_WRITING_STUDIO_V1',template:'b1-opinion',task:sel.task,versions:[{n:1,time:sel.time,text:sel.text,nativeReviews:[rec,{...rec,selection:{...sel,text:'wrong'}}]},{n:2,time:s2.time,text:s2.text,nativeReviews:[rec2]}]};
check(readStudioReviewHistory(JSON.stringify(project),1).length===1);
check(readStudioReviewHistory(JSON.stringify(project),2).length===1);
check(readStudioReviewHistory(JSON.stringify(project),3).length===0);
check(readStudioReviewHistory('invalid',1).length===0);
const cmp=compareStudioReviews(rec,rec2);
check(cmp.before===18&&cmp.after===24&&cmp.delta===6&&cmp.rows.length===6);
check(compareStudioReviews(rec2,rec)===null);
check(compareStudioReviews(rec,{...rec2,selection:{...s2,task:'Other task'}})===null);
check(compareStudioReviews(rec,{...rec2,feedback:{...rec2.feedback,model:'another-model'},responseLanguage:'vi'}).differentModel);
console.log(cases+' history validation/comparison cases PASS (synthetic feedback)');
