'use strict';
/**
 * v1.25.0 long-history capacity boundary, SYNTHETIC data only.
 * 1.22 + 1.23 + 1.24 cumulative packages are an important counterexample to
 * one-version and two-version "fits 5MiB" tests. No Safari or real owner state.
 * Proves fail-closed runtime warning and exact historical attempt immutability
 * under an attempted additive upgrade to the actual bundled current version;
 * retains v1.25.0 as the independently checked historical candidate.
 */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir='.sites-runtime/f2-v125-long-history';
execFileSync(process.execPath,['node_modules/typescript/bin/tsc',
 'infrastructure/browser/local-runtime.ts','--outDir',dir,'--module','commonjs',
 '--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck',
 '--lib','es2022,dom'],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(root,dir,'package.json'),'{"type":"commonjs"}\n');
const runtime=require(path.join(root,dir,'infrastructure/browser/local-runtime.js'));
const {BrowserLocalAcademicRepository}=require(path.join(root,dir,'infrastructure/storage/browser-local-repositories.js'));
const {sourceDigest}=require(path.join(root,dir,'application/academic-service.js'));
const {mapSeed}=require(path.join(root,dir,'domain/academic.js'));
const old=[
 require('../content/curriculum-1.22.0-candidate.json'),
 require('../content/curriculum-1.23.0-candidate.json'),
 require('../content/curriculum-1.24.0-candidate.json'),
];
const next=require('../content/curriculum-1.25.0-candidate.json');
const {manifest:release,source:active}=require('../scripts/active-release.cjs').verifyActiveRelease();
const owner='local-family',limit=5*1024*1024;
const size=map=>[...map].reduce((n,[k,v])=>n+2*(k.length+v.length),0);
class Storage{
 constructor(){this.map=new Map();this.max=Infinity;this.writes=[];this.deletions=0}
 get length(){return this.map.size}
 key(i){return [...this.map.keys()][i]??null}
 getItem(k){return this.map.get(k)??null}
 setItem(k,v){
  const future=new Map(this.map);future.set(k,String(v));
  if(size(future)>this.max){const e=Error('quota');e.name='QuotaExceededError';throw e}
  this.map=future;this.writes.push(k);
 }
 removeItem(){this.deletions++;throw Error('Curriculum upgrade must never delete browser data')}
}
(async()=>{
 assert.deepEqual(old.map(p=>p.schema_version),['1.22.0','1.23.0','1.24.0']);
 assert.equal(next.schema_version,'1.25.0');
 assert.deepEqual(next.lessons.slice(0,142),old[2].lessons);
 assert.equal(active.schema_version,release.version);
 // The exact v1.25 append invariant above protects the historical source.
 // Curriculum 1.34.0 is a reviewed revision, not an append-only release.
 // Its exact composition is checked by stage3-release-activation-gate.cjs.
 // Here protect historical identity/order and stored versioned bytes.
 const reviewedRawDigests={
  '1.34.0':'9670eb3252ecad18cd9c258b541c2850bb5bb97e4291747d86793974d1f82725',
  '1.35.0':'5469875210bc0d9d72398681c891d73af3168a68af3665a9405b46e64d541139',
  '1.36.0':'17a8bf892d9b4e367d363d59f29892577ad590d77a53ffb6c76cefacaa9344c3',
  '1.37.0':'398a2cd640eb3ecc361e286592ed0f18ee549efde3ceb9558b9d74ea98d09f1b',
  '1.38.0':'caeae3024a46c9c2dfacce0924e67a13f4fccbfb661fbe5f953a7f76cb32ad10',
  '1.39.0':'506bb28fcc311cf3c602ee7c4939cc8c6fdf05dd3d3dec7b083c5ff64b52001c',
  '1.40.0':'ae439d12c6262182c374b5a677f03d9757b545b80be02f7a80d0d7b7111b3729',
  '1.40.1':'eb32d5aefb3caafdce54eb6386ee933b5364b5727d3db3ca28f296cc7beaa400',
  '1.42.0':'0c8f0ec0d752b625017c19d71249e8cba535f8455e7e24d0af77f92e17c0e3da',
  '1.42.1':'10127055c3fd65a294a04aa572d56969cf4a3b9fd5517a5bcb6dd5fafb9d196b',
  '1.43.2':'7537969f130a4b5bb93197b220fd0ef6cd95fcc7d41f851ebfaddcc110776c14',
  '1.43.3':'1d898b729bd3097d3b41169abaef792ffff2a8ac869384de611ea023f56a570b',
  '1.43.4':'f3819616f4304df9c3adf45e1fbe01afa2bd253e7b255a5b490e6d35bcb9ecfe'
 };
 if(Object.hasOwn(reviewedRawDigests,release.version)){
  assert.equal(release.rawSha256,reviewedRawDigests[release.version]);
  assert.deepEqual(active.lessons.filter(l=>old[2].lessons.some(b=>b.id===l.id)).map(l=>l.id),old[2].lessons.map(l=>l.id));
  assert.deepEqual(active.course.sequence.filter(id=>old[2].course.sequence.includes(id)),old[2].course.sequence);
 }else assert.deepEqual(active.lessons.slice(0,142),old[2].lessons);
 const store=new Storage(),repo=new BrowserLocalAcademicRepository(store);
 for(let i=0;i<old.length;i++){
  const p=old[i];
  await repo.addPackage({id:p.package_id,version:p.schema_version,
   digest:await sourceDigest(p),source:p,bundle:mapSeed(p),at:i+1});
 }
 const lessonIds=['GRA-A1-01','LIS-A1-03','WRI-A1-05','VOC-A2-03','REA-A2-08'];
 for(let i=0;i<73;i++){
  const version=old[i%old.length],id='synthetic-history-v125-'+String(i+1).padStart(3,'0');
  const lesson=version.lessons.find(l=>l.id===lessonIds[i%lessonIds.length]);
  assert(lesson,'Historical test lesson must exist in '+version.schema_version);
  const q=lesson.activities[0],scored=i<52;
  await repo.start(owner,{
   id,rootId:id,packageId:version.package_id,version:version.schema_version,
   lessonId:lesson.id,status:scored?'scored':'started',
   answers:{[q.id]:'protected-answer-'+i},createdAt:1700000000000+i,
   evidence:[{id:'synthetic-evidence-'+i,at:1700000000000+i,tag:'mock'}],
   ...(scored?{submittedAt:1700000001000+i,results:[{
    id:q.id,correct:i%2===0,explanation:'Original scoring snapshot remains unchanged',
    tags:[...q.skill_tags]}]}:{})
  });
 }
 const stateKey='g-learning:english:v1:owner:local-family:learner:primary:state';
 store.setItem(stateKey,JSON.stringify({writing:'Historical draft must remain intact',
  reviews:[{id:'synthetic-review',note:'Do not alter'}],completed:[1,2,3]}));
 const before=new Map(store.map),beforeBytes=size(before);
 const attempts=await repo.attempts(owner),state=store.getItem(stateKey),historicalPackages=await repo.packages();
 for(const p of old)assert.deepEqual(historicalPackages.find(x=>x.version===p.schema_version).source,p,'Historical source before upgrade');
 assert.equal(attempts.length,73);
 assert.equal(attempts.filter(a=>a.status==='scored').length,52);
 assert.equal(attempts.filter(a=>a.status==='started').length,21);
 // Always force quota failure, even if available simulated 5MiB varies.
 store.max=beforeBytes+128;store.writes=[];global.window={localStorage:store};
 const blocked=await runtime.localAcademicRuntime();
 const catalog=await blocked.service.catalog();
 assert.equal(catalog.version,'1.24.0','Failed bundled upgrade must not report new curriculum');
 assert.equal(catalog.lessons.length,142);
 assert.match(blocked.warning??'',/automatic English lesson update was paused/i);
 assert.match(blocked.warning??'',/New saves may also fail/i);
 assert.deepEqual([...store.map],[...before],'Quota failure changed any localStorage key');
 assert.deepEqual(store.writes,[],'Quota failure performed a successful write');
 assert.equal(store.deletions,0);
 assert.deepEqual(await repo.attempts(owner),attempts,'No scored/draft evidence changes');
 assert.deepEqual(await repo.packages(),historicalPackages,'Failed upgrade must preserve every historical package');
 assert.equal(store.getItem(stateKey),state,'Writing/reviews/state must remain unchanged');
 for(const p of old)assert.equal((await blocked.service.lesson('GRA-A1-01',p.schema_version)).version,p.schema_version);
 const retention=await repo.previewRetention(); // read-only; never call compactRetention
 assert.equal(retention.activeVersion,'1.24.0');
 assert.deepEqual(retention.beforeVersions,old.map(p=>p.schema_version));
 assert.deepEqual([...store.map],[...before],'Read-only retention preview wrote storage');
 // Optional representative 5MiB attempt on SAME synthetic state.
 let fiveMiBResult='PREEXISTING_HISTORY_EXCEEDS_5MIB';
 let afterFiveMiBBytes=beforeBytes;
 if(beforeBytes<limit){
  store.max=limit;store.writes=[];
  const maybe=await runtime.localAcademicRuntime();
  const v=(await maybe.service.catalog()).version;
  assert(['1.24.0',active.schema_version].includes(v));
  fiveMiBResult=v===active.schema_version?'FITS_SYNTHETIC_5MIB':'BLOCKED_BY_QUOTA';
  if(v===active.schema_version){assert.deepEqual(store.writes,['g-learning:english:v1:academic:packages']);for(const [k,value] of before)if(k!=='g-learning:english:v1:academic:packages')assert.equal(store.getItem(k),value);}
  if(v==='1.24.0'){
   assert.match(maybe.warning??'',/storage space/i);
   assert.deepEqual([...store.map],[...before],'5MiB failure must be atomic');
   assert.deepEqual(store.writes,[]);
  }
  const stored=await repo.packages();
  for(const p of historicalPackages)assert.deepEqual(stored.find(x=>x.version===p.version),p,'Historical source/bundle must remain unchanged');
  if(v===active.schema_version)assert.deepEqual(stored.find(x=>x.version===v).source,active,'Installed source must equal exact active release');
  afterFiveMiBBytes=size(store.map);
  assert.deepEqual(await repo.attempts(owner),attempts);
  assert.equal(store.getItem(stateKey),state);
 }
 console.log(JSON.stringify({
  result:'PASS',gate:'F2_THREE_VERSION_LONG_HISTORY_CURRENT_BUNDLE_FAIL_CLOSED',
  historicalPackageVersions:old.map(p=>p.schema_version),
  historicalCandidateVersion:next.schema_version,attemptedVersion:active.schema_version,historicalAttemptCount:73,
  scoredPreserved:52,draftsPreserved:21,
  beforeBytes,syntheticQuotaBytes:limit,fiveMiBResult,afterFiveMiBBytes,
  forcedLowQuotaFallback:true,userFacingWarning:true,
  retainedOldCatalogVersion:'1.24.0',historicalVersionsAccessible:true,
  immutableLearnerEvidence:true,writingAndReviewsPreserved:true,
  noWritesOnFailedUpgrade:true,storageDeletions:0,
  retentionPreviewOnly:true,realIPadSafari:'NOT_TESTED',
  realLearnerData:'NOT_ACCESSED',migration:false,productionDeploy:false
 }));
})().catch(e=>{console.error(e);process.exitCode=1});
