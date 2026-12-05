import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source=readFileSync(new URL('../app/writing-studio-v14-source.ts',import.meta.url),'utf8');
const domain=readFileSync(new URL('../domain/writing-studio-adaptive.ts',import.meta.url),'utf8');
const originalHtml=JSON.parse(source.slice(source.indexOf(' = ')+3).trim().replace(/;$/,''));
const originalLine=originalHtml.split('\n').find(line=>line.startsWith('function planPrompt(o)'));
assert.ok(originalLine);
const originalPrompt=vm.runInNewContext('('+originalLine+')');
const compiled=ts.transpileModule(domain,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert.equal((compiled.diagnostics??[]).filter(x=>x.category===ts.DiagnosticCategory.Error).length,0);
const exports={};
vm.runInNewContext(compiled.outputText,{exports});
const {normalizeAdaptivePlanInput:normalize,buildAdaptivePlanPrompt:build,serializeAdaptivePlanResponse:serialize}=exports;
let cases=0;
for(const level of ['A1','A2','B1','B2','C1','C2'])for(const target of [null,{min:80,max:120}])for(const preferredType of ['auto',level.toLowerCase()+'-opinion']){
 const p={task:'Write about a library. Explain your choice.',level,target,preferredType,writingTypeName:'Opinion'};
 assert.deepEqual(JSON.parse(JSON.stringify(normalize(p))),p);
 assert.equal(build(p),originalPrompt({...p,t:{name:p.writingTypeName}}));cases++;
}
const p={task:'Write about a club.',level:'B1',target:null,preferredType:'auto',writingTypeName:'Free writing'};
for(const invalid of [null,{}, {...p,notes:'private'},{...p,level:'D1'},{...p,preferredType:'a1-opinion'},{...p,target:{min:10,max:5}},{...p,task:'x'.repeat(8001)},{...p,task:' '},{...p,task:' x '}]){
 assert.equal(normalize(invalid),null);cases++;
}
const good={schema:'SLE_ADAPTIVE_PLAN_1',task:p.task,level:p.level,target:null,groups:[{steps:[{}]}],checks:['Check']};
assert.equal(serialize(good,p),JSON.stringify(good));cases++;
for(const x of [{...good,task:'wrong'},{...good,level:'A1'},{...good,target:{min:1,max:2}},{...good,checks:[]},{...good,groups:[]},{...good,groups:[{steps:Array(9).fill({})}]},{...good,groups:Array(6).fill({steps:Array(7).fill({})})},null]){
 assert.equal(serialize(x,p),null);cases++;
}
console.log('Writing Studio adaptive plan: '+cases+' prompt equivalence/input/response boundary cases PASS (no provider request)');
