const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');

// Compile the actual transitive TypeScript/JSON dependency graph. A manual
// transpileModule whitelist went stale when the storage adapter gained a
// runtime import from domain/academic and produced MODULE_NOT_FOUND.
const root=path.resolve(__dirname,'..');
const out='.sites-runtime/github-first-browser-storage';
const outDir=path.join(root,out);
fs.rmSync(outDir,{recursive:true,force:true});
execFileSync(process.execPath,[
  path.join(root,'node_modules/typescript/bin/tsc'),
  'infrastructure/storage/browser-local-repositories.ts',
  '--outDir',out,
  '--module','commonjs','--target','es2022',
  '--resolveJsonModule','--esModuleInterop','--skipLibCheck',
  '--lib','es2022,dom',
],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(outDir,'package.json'),'{"type":"commonjs"}\n');
const outFile=path.join(outDir,'infrastructure/storage/browser-local-repositories.js');
const {BrowserLocalLearningRepository,BrowserLocalAcademicRepository,browserLocalRepositories}=require(outFile);

class MemoryStorage{
  constructor(){this.map=new Map()}
  getItem(key){return this.map.has(key)?this.map.get(key):null}
  setItem(key,value){this.map.set(key,String(value))}
  removeItem(key){this.map.delete(key)}
}

(async()=>{
  const storage=new MemoryStorage();
  const learning=new BrowserLocalLearningRepository(storage);
  const scopeA={ownerId:'family-a',learnerId:'primary'};
  const scopeB={ownerId:'family-b',learnerId:'primary'};

  assert.equal(await learning.readState(scopeA),null);
  await learning.writeState(scopeA,{draft:'hello',unknownLegacyField:{kept:true}});
  assert.deepEqual(await learning.readState(scopeA),{draft:'hello',unknownLegacyField:{kept:true}});
  assert.equal(await learning.readState(scopeB),null,'owner namespaces must be isolated');

  const event={id:'e1',skill:'Grammar',source:'exercise',score:1,max:1,at:10};
  await learning.appendEvidence(scopeA,[event,event]);
  await learning.appendEvidence(scopeA,[{...event,score:0},{id:'e2',skill:'Reading',source:'exercise',score:1,max:1,at:20}]);
  const evidence=await learning.readEvidence(scopeA);
  assert.equal(evidence.length,2,'evidence IDs must be idempotent');
  assert.equal(evidence[0].score,1,'first write must win like D1 ON CONFLICT DO NOTHING');

  const assessment={sessionId:'d1',startedAt:100,finishedAt:200,result:{done:true}};
  await learning.appendAssessment(scopeA,assessment);
  await learning.appendAssessment(scopeA,{...assessment,result:{done:false}});
  assert.equal((await learning.readAssessments(scopeA)).length,1,'assessment session IDs must be idempotent');

  assert.equal(await learning.legacyImported(scopeA),false);
  await learning.markLegacyImported(scopeA);
  assert.equal(await learning.legacyImported(scopeA),true);

  const snapshot={model:{skills:{}},engineVersion:'test',at:300};
  await learning.appendSnapshot(scopeA,'s1',snapshot);
  await learning.appendSnapshot(scopeA,'s1',{...snapshot,at:400});
  assert.equal((await learning.readSnapshots(scopeA)).length,1,'snapshot IDs must be idempotent');
  assert.equal((await learning.readSnapshots(scopeA))[0].at,300,'first snapshot write must win');

  const academic=new BrowserLocalAcademicRepository(storage);
  const pkg={id:'pkg',version:'1.0.0',digest:'abc',source:{},bundle:{},at:1};
  await academic.addPackage(pkg);
  await academic.addPackage({...pkg});
  assert.equal((await academic.packages()).length,1,'curriculum version import must be idempotent');
  await assert.rejects(()=>academic.addPackage({...pkg,digest:'different'}),/Immutable curriculum version conflict/);

  const attempt={
    id:'attempt-0001',packageId:'pkg',version:'1.0.0',lessonId:'GRA-A1-01',rootId:'attempt-0001',
    status:'started',answers:{},createdAt:1,evidence:[]
  };
  await academic.start('family-a',attempt);
  await academic.start('family-a',attempt);
  assert.equal((await academic.attempts('family-a')).length,1,'attempt start must be idempotent');
  assert.equal((await academic.attempts('family-b')).length,0,'academic attempts must be owner-isolated');

  await academic.saveDraft('family-a',attempt.id,{answers:{q1:'A'}});
  assert.equal((await academic.attempts('family-a'))[0].answers.q1,'A');

  const finished={...(await academic.attempts('family-a'))[0],status:'scored',submittedAt:2};
  await academic.finish('family-a',finished);
  assert.equal((await academic.attempts('family-a'))[0].status,'scored');

  await assert.rejects(
    ()=>academic.saveDraft('family-a',attempt.id,{audio:{type:'audio/webm',data:'AAAA'}}),
    /IndexedDB/
  );


  // Storage contract only: actual C2 record validation is tested by the
  // formative adapter. The repository callback here deliberately uses a fixture.
  const w={...attempt,id:'writing-v1-fixture',lessonId:'WRI-C2-01',rootId:'writing-v1-fixture',status:'pending_review',submittedAt:3,answers:{'WRI-C2-01-Q1':'Saved response.'}};
  await academic.start('family-a',w);
  const record={id:'review-fixture-001',reviewedAt:4,responseLanguage:'en',result:{fixture:true}};
  const prepare=(rows,packages)=>rows.some(a=>a.id===w.id)&&packages.some(p=>p.digest===pkg.digest)?record:null;
  const readW=async()=>(await academic.attempts('family-a')).find(a=>a.id===w.id);
  assert.equal(academic.appendFormativeReview('family-b',w.id,prepare),'unavailable');
  assert.equal(academic.appendFormativeReview('family-a',w.id,prepare),'saved');
  assert.equal(academic.appendFormativeReview('family-a',w.id,prepare),'saved');
  assert.deepEqual((await readW()).formativeReviews,[record]);
  assert.equal(academic.appendFormativeReview('family-a',w.id,()=>({...record,result:{different:true}})),'unavailable');
  assert.equal(academic.appendFormativeReview('family-a',w.id,()=>null),'unavailable');
  const second={...record,id:'review-fixture-002',reviewedAt:5};
  const originalSet=storage.setItem.bind(storage);
  storage.setItem=()=>{throw Error('fixture write failure')};
  assert.throws(()=>academic.appendFormativeReview('family-a',w.id,()=>second),/fixture write failure/);
  storage.setItem=originalSet;
  assert.deepEqual((await readW()).formativeReviews,[record]);
  assert.equal(academic.appendFormativeReview('family-a',w.id,()=>second),'saved');
  // A previously read adult approval must not overwrite reviews saved later.
  const approved=await academic.approve('family-a',{...w,status:'approved'});
  assert.deepEqual(approved.formativeReviews,[record,second]);
  assert.deepEqual((await readW()).answers,w.answers);
  assert.deepEqual((await readW()).evidence,w.evidence);
  await academic.saveDraft('family-a',w.id,{formativeReviews:[]});
  assert.deepEqual((await readW()).formativeReviews,[record,second]);
  const recoveryKey='g-learning:english:v1:recovery-pending-v2';
  storage.setItem(recoveryKey,'fixture');
  assert.equal(academic.appendFormativeReview('family-a',w.id,()=>({...record,id:'review-fixture-003'})),'unavailable');
  storage.removeItem(recoveryKey);
  const reopened=new BrowserLocalAcademicRepository(storage);
  assert.deepEqual((await reopened.attempts('family-a')).find(a=>a.id===w.id).formativeReviews,[record,second]);
  assert.equal((await reopened.attempts('family-b')).length,0);

  const factory=browserLocalRepositories('family-c','primary',storage);
  assert.equal(factory.scope.ownerId,'family-c');
  assert.ok(factory.learning&&factory.academic);

  console.log('github-first browser storage: PASS');
})().catch(error=>{console.error(error);process.exit(1)});
