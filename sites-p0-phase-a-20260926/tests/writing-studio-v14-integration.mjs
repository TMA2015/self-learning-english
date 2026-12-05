import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source=readFileSync(new URL('../app/writing-studio-v14-source.ts',import.meta.url),'utf8');
const adapter=readFileSync(new URL('../app/writing-studio-document.ts',import.meta.url),'utf8');
const original=JSON.parse(source.slice(source.indexOf(' = ')+3).trim().replace(/;$/,''));
assert.equal(createHash('sha256').update(original).digest('hex'),'1023628647896cc84dbed6f0aeaa44d94068af5390882a6ed380e9862fa73438');
const compiled=ts.transpileModule(adapter,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert.equal((compiled.diagnostics??[]).filter(x=>x.category===ts.DiagnosticCategory.Error).length,0);
const exports={};
vm.runInNewContext(compiled.outputText,{exports,require(name){
 assert.equal(name,'./writing-studio-v14-source');
 return {WRITING_STUDIO_V14_SOURCE:original};
}});
const {buildStudioDocument,readSubmittedStudioVersion,sameStudioReview,STUDIO_WORKSPACE_KEY}=exports;
const html=buildStudioDocument();
assert.ok(html.includes(STUDIO_WORKSPACE_KEY));
assert.ok(html.includes('nativeStudioReview'));
assert.ok(html.includes("canvas.addEventListener('wheel'"));
assert.ok(!html.includes('Offline prototype: submission'));
const project={format:'SLE_WRITING_STUDIO_V1',template:'b1-opinion',task:'Write about hobbies',draft:'Not submitted',studio:{notes:'Private notes',wordBank:[{word:'private',note:''}]},versions:[
 {n:1,time:'2026-12-01T10:00:00Z',text:'This is version one.'},
 {n:2,time:'2026-12-01T10:10:00Z',text:'This is version two.'}
]};
const read=(n)=>readSubmittedStudioVersion(JSON.stringify(project),n);
const v1=read(1),v2=read(2);
assert.deepEqual(JSON.parse(JSON.stringify(v1)),{n:1,time:project.versions[0].time,task:project.task,text:project.versions[0].text,level:'B1'});
assert.equal(v2.text,project.versions[1].text);
assert.equal(read(0),null);assert.equal(read(3),null);
assert.equal(readSubmittedStudioVersion('invalid',1),null);
assert.equal(sameStudioReview(v1,read(1)),true);
assert.equal(sameStudioReview(v1,v2),false);
project.versions[0].text='Changed saved version';
assert.equal(sameStudioReview(v1,read(1)),false);
project.template='unknown';assert.equal(read(1),null);
console.log('Writing Studio V1.4 frozen source and exact submitted version boundary PASS');
