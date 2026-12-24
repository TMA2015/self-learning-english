'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out='.sites-runtime/local-recovery-v2';
execFileSync(process.execPath,['node_modules/typescript/bin/tsc',
 'infrastructure/browser/local-recovery.ts',
 'infrastructure/storage/browser-local-repositories.ts',
 '--outDir',out,'--module','commonjs','--target','es2022',
 '--resolveJsonModule','--esModuleInterop','--skipLibCheck','--lib','es2022,dom'],
 {cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(root,out,'package.json'),'{"type":"commonjs"}');
const recovery=require('../'+out+'/infrastructure/browser/local-recovery.js');
const {BrowserLocalAcademicRepository}=require('../'+out+'/infrastructure/storage/browser-local-repositories.js');
const old=require('../content/curriculum-1.18.0-candidate.json');
const next=require('../content/curriculum-1.18.1-candidate.json');
const prefix='g-learning:english:v1',key=prefix+':academic:packages',
 attemptKey=prefix+':owner:local-family:academic-attempts';
class Store{
 constructor(){this.items=new Map();this.failedKey='';this.failOnce=false;this.removed=[]}
 get length(){return this.items.size}
 key(i){return [...this.items.keys()][i]??null}
 getItem(k){return this.items.get(k)??null}
 setItem(k,v){
  if(this.failedKey===k&&this.failOnce){this.failOnce=false;throw Error('simulated browser write failure')}
  this.items.set(k,String(v));
 }
 removeItem(k){this.removed.push(k);this.items.delete(k)}
}
const use=store=>{global.window={localStorage:store}};
const asPackage=(src)=>({id:src.package_id,version:src.schema_version,
 digest:'hash-'+src.schema_version,at:1,source:src,bundle:{}});
const scored={id:'saved-real-attempt',packageId:old.package_id,version:old.schema_version,
 lessonId:'REA-A1-01',rootId:'saved-real-attempt',status:'scored',
 answers:{'REA-A1-01-Q1':'A'},results:[{id:'REA-A1-01-Q1',correct:true,
 explanation:'Original feedback',answer:'A',tags:[]}],createdAt:1,submittedAt:2,evidence:[]};
(async()=>{
 const source=new Store();use(source);
 const repo=new BrowserLocalAcademicRepository(source);
 await repo.addPackage(asPackage(old));
 await repo.start('local-family',scored);
 await repo.addPackage(asPackage(next));
 const proposed=await repo.previewRetention();
 await repo.compactRetention(proposed.token,true);
 source.setItem(prefix+':owner:local-family:learner:primary:state',JSON.stringify({writing:'Original draft'}));
 const data=await recovery.exportLocalRecoveryV2();
 assert.equal(data.attempts,1);
 // Simulate a recomputed envelope checksum: the versioned lesson must still be genuine.
 const rc=require('../content/curriculum-1.35.0-candidate.json');
 const pkg={...asPackage(rc),digest:require('../content/interactive-1.35.0.json').packageDigest};
 const envelope=JSON.parse(data.text);
 const row=envelope.entries.find(e=>e.key===key);
 const pack=JSON.parse(row.value);
 const seal=()=>{
  row.value=JSON.stringify(pack);
  envelope.sha256=require('node:crypto').createHash('sha256').update(JSON.stringify(envelope.entries)).digest('hex');
  return JSON.stringify(envelope);
 };
 pack.records.push(pkg);
 await recovery.verifyLocalRecoveryV2(seal());
 const initial=new Map(source.items);
 const changed={...rc.lessons[0],title:'Untrusted replacement'};
 pkg.source={...rc,lessons:[changed,...rc.lessons.slice(1)]};
 await assert.rejects(recovery.verifyLocalRecoveryV2(seal()),/checksum mismatch/);
 pkg.archive='referenced-lessons';
 pkg.source={...rc,lessons:[changed]};
 const rc136=require('../content/curriculum-1.36.0-candidate.json');
 const pkg136={...asPackage(rc136),digest:require('../content/interactive-1.36.0.json').packageDigest};
 pack.records.push(pkg136);
 await assert.rejects(recovery.verifyLocalRecoveryV2(seal()),/archived interactive lesson/);
 pkg.source.lessons=[rc.lessons[0]];
 await recovery.verifyLocalRecoveryV2(seal());
 pkg136.source={...rc136,lessons:[changed,...rc136.lessons.slice(1)]};
 await assert.rejects(recovery.verifyLocalRecoveryV2(seal()),/checksum mismatch/);
 pkg136.source=rc136;
 await recovery.verifyLocalRecoveryV2(seal());
 const rc137=require('../content/curriculum-1.37.0-candidate.json');
 const pkg137={...asPackage(rc137),digest:require('../content/interactive-1.37.0.json').packageDigest};
 pack.records.push(pkg137);
 await recovery.verifyLocalRecoveryV2(seal());
 pkg137.source={...rc137,lessons:[changed,...rc137.lessons.slice(1)]};
 await assert.rejects(recovery.verifyLocalRecoveryV2(seal()),/checksum mismatch/);
 pkg137.source=rc137;
 await recovery.verifyLocalRecoveryV2(seal());
 const rc138=require('../content/curriculum-1.38.0-candidate.json');
 const pkg138={...asPackage(rc138),digest:require('../content/interactive-1.38.0.json').packageDigest};
 pack.records.push(pkg138);
 await recovery.verifyLocalRecoveryV2(seal());
 pkg138.source={...rc138,lessons:[changed,...rc138.lessons.slice(1)]};
 await assert.rejects(recovery.verifyLocalRecoveryV2(seal()),/checksum mismatch/);
 pkg138.source=rc138;
 await recovery.verifyLocalRecoveryV2(seal());
 const rc139=require('../content/curriculum-1.39.0-candidate.json');
 const pkg139={...asPackage(rc139),digest:require('../content/interactive-1.39.0.json').packageDigest};
 pack.records.push(pkg139);await recovery.verifyLocalRecoveryV2(seal());
 pkg139.source={...rc139,lessons:[changed,...rc139.lessons.slice(1)]};
 await assert.rejects(recovery.verifyLocalRecoveryV2(seal()),/checksum mismatch/);
 pkg139.source=rc139;await recovery.verifyLocalRecoveryV2(seal());
 assert.deepEqual(source.items,initial);

 // New/unknown local schema keys must not be silently omitted from a supposedly
 // complete backup. Keep them untouched and block export/cleanup until reviewed.
 const unknown=prefix+':owner:local-family:new-progress-schema';
 source.setItem(unknown,JSON.stringify({attempt:'hidden-work'}));
 await assert.rejects(()=>recovery.exportLocalRecoveryV2(),/Unrecognized English storage keys/);
 assert.deepEqual(JSON.parse(source.getItem(unknown)),{attempt:'hidden-work'});
 source.removeItem(unknown);
 const resumed=await recovery.exportLocalRecoveryV2();
 assert.equal(resumed.attempts,1);
 assert.equal(data.filename,recovery.RECOVERY_FILENAME);
 assert(data.bytes>1000&&data.bytes<recovery.RECOVERY_MAX_BYTES);
 const file=JSON.parse(data.text);
 assert.equal(file.schemaVersion,2);
 const verified=await recovery.verifyLocalRecoveryV2(data.text);
 assert.equal(verified.sha256,file.sha256);
 assert.equal(verified.attempts,1);
 assert.equal(file.entries.find(e=>e.key===key).value.includes('referenced-lessons'),true);
 // Study Notebook is a stable, separately stored key inside the SAME complete V2 file.
 const notebookKey='g-learning:english:study-notebook:v1';
 const notebook={format:'g-learning-english.study-notebook',schemaVersion:1,revision:4,cards:[{referenceId:'EXR-COM-01-scholarship-financial-aid',reviews:2,againCount:1,lastChoice:'practised',lastReviewedAt:'2026-12-24T09:00:00.000Z'}],notes:[{id:'fixture-note-001',referenceId:'REF2-IRR-013',text:'Synthetic note',updatedAt:'2026-12-24T09:01:00.000Z'}]};
 source.setItem(notebookKey,JSON.stringify(notebook));const withNotebook=await recovery.exportLocalRecoveryV2();
 assert.deepEqual(JSON.parse(JSON.parse(withNotebook.text).entries.find(e=>e.key===notebookKey).value),notebook);
 assert.deepEqual((await recovery.verifyLocalRecoveryV2(withNotebook.text)).notebook,{cards:1,notes:1});
 assert.equal((await recovery.verifyLocalRecoveryV2(data.text)).notebook,null);
 const damaged=JSON.parse(withNotebook.text);damaged.entries.find(e=>e.key===notebookKey).value='bad';
 damaged.sha256=require('node:crypto').createHash('sha256').update(JSON.stringify(damaged.entries)).digest('hex');
 await assert.rejects(()=>recovery.verifyLocalRecoveryV2(JSON.stringify(damaged)),/Study Notebook data is unreadable/);
 source.setItem(notebookKey,'bad');await assert.rejects(()=>recovery.exportLocalRecoveryV2(),/Study Notebook data is unreadable/);
 source.removeItem(notebookKey);
 const freshNotebook=new Store();use(freshNotebook);
 const nPreview=await recovery.previewLocalRecoveryV2(withNotebook.text);assert(nPreview.valid);
 await recovery.restoreLocalRecoveryV2(withNotebook.text,nPreview.token,true);
 assert.deepEqual(JSON.parse(freshNotebook.getItem(notebookKey)),notebook);
 assert.equal((await recovery.previewLocalRecoveryV2(data.text)).valid,false);
 const notebookOnly=new Store();use(notebookOnly);notebookOnly.setItem(notebookKey,JSON.stringify(notebook));
 assert.equal((await recovery.previewLocalRecoveryV2(withNotebook.text)).valid,false,'Notebook-only profile is occupied');
 const nFail=new Store();use(nFail);await new BrowserLocalAcademicRepository(nFail).addPackage(asPackage(next));
 const nBefore=new Map(nFail.items);const nRecovery=await recovery.previewLocalRecoveryV2(withNotebook.text);
 nFail.failedKey=notebookKey;nFail.failOnce=true;
 await assert.rejects(()=>recovery.restoreLocalRecoveryV2(withNotebook.text,nRecovery.token,true),/Recovery failed/);
 assert.deepEqual(nFail.items,nBefore);
 // An interrupted legacy V2 cannot authorize removal of an independent Notebook key.
 const nLegacy=new Store();use(nLegacy);nLegacy.setItem(notebookKey,JSON.stringify(notebook));
 nLegacy.setItem(recovery.RECOVERY_MARKER,file.sha256);
 const nLegacyPreview=await recovery.previewLocalRecoveryV2(data.text);
 await recovery.restoreLocalRecoveryV2(data.text,nLegacyPreview.token,true);
 assert.deepEqual(JSON.parse(nLegacy.getItem(notebookKey)),notebook);
 // Reset requires a freshly verified complete backup including the Notebook.
 use(freshNotebook);const verifiedNotebook=await recovery.exportLocalRecoveryV2();
 const snap=JSON.parse(verifiedNotebook.text).sha256;
 freshNotebook.setItem(notebookKey,JSON.stringify({...notebook,revision:5}));
 await assert.rejects(()=>recovery.clearLocalEnglishProgress(snap,'XOA SLE'),/changed since/);
 const latest=await recovery.exportLocalRecoveryV2();
 freshNotebook.setItem('g-learning:math:test','preserve');
 await recovery.clearLocalEnglishProgress(JSON.parse(latest.text).sha256,'XOA SLE');
 assert.equal(freshNotebook.getItem(notebookKey),null);
 assert.equal(freshNotebook.getItem('g-learning:math:test'),'preserve');
 // Recovery into an unoccupied device that has already bootstrapped current lessons.
 const target=new Store();use(target);
 const freshRepo=new BrowserLocalAcademicRepository(target);
 await freshRepo.addPackage(asPackage(next));
 const preview=await recovery.previewLocalRecoveryV2(data.text);
 assert.equal(preview.valid,true);
 assert.equal(preview.attempts,1);
 await assert.rejects(()=>recovery.restoreLocalRecoveryV2(data.text,'wrong',true),/Preview again/);
 const recovered=await recovery.restoreLocalRecoveryV2(data.text,preview.token,true);
 assert.equal(recovered.attempts,1);
 assert.equal(target.getItem(recovery.RECOVERY_MARKER),null);
 assert.deepEqual(await freshRepo.attempts('local-family'),[scored]);
 const oldContent=(await freshRepo.packages()).find(p=>p.version===old.schema_version);
 assert.equal(oldContent.source.lessons.length,1);
 assert(oldContent.source.lessons[0].activities.length>0);
 assert.equal(JSON.parse(target.getItem(prefix+':owner:local-family:learner:primary:state')).writing,'Original draft');
 assert.equal((await recovery.previewLocalRecoveryV2(data.text)).valid,false,
  'Must not overwrite an occupied learner profile');
 // Checksum modification and unsupported learner-only backups are blocked before writes.
 const edited=JSON.parse(data.text);edited.entries[0].value+='tampered';
 await assert.rejects(()=>recovery.previewLocalRecoveryV2(JSON.stringify(edited)),/checksum mismatch/);
 await assert.rejects(()=>recovery.previewLocalRecoveryV2('{"schemaVersion":1}'),/Unsupported recovery file/);
 // A partial write must rollback to the original bootstrapped curriculum.
 const faulty=new Store();use(faulty);
 await new BrowserLocalAcademicRepository(faulty).addPackage(asPackage(next));
 const before=new Map(faulty.items);
 const okay=await recovery.previewLocalRecoveryV2(data.text);
 assert.equal(okay.valid,true);
 faulty.failedKey=attemptKey;faulty.failOnce=true;
 await assert.rejects(()=>recovery.restoreLocalRecoveryV2(data.text,okay.token,true),/Recovery failed/);
 assert.deepEqual(faulty.items,before,'Failed restore must revert every modified browser key');
 assert.equal(faulty.getItem(recovery.RECOVERY_MARKER),null);
 // Safari/iPad quota: the recovery file may verify correctly but storage
 // cannot hold all historical curriculum sources. The restore must give the
 // real cause, keep the original keys untouched, and never mask as success.
 const quota=new Store();use(quota);
 await new BrowserLocalAcademicRepository(quota).addPackage(asPackage(next));
 const quotaBaseline=new Map(quota.items);
 const quotaPreview=await recovery.previewLocalRecoveryV2(data.text);
 const oldSet=quota.setItem.bind(quota);
 quota.setItem=(key,value)=>{
  if(key===attemptKey){const error=Error('storage is full');error.name='QuotaExceededError';throw error}
  return oldSet(key,value);
 };
 await assert.rejects(()=>recovery.restoreLocalRecoveryV2(data.text,quotaPreview.token,true),
  /Recovery could not fit in this browser storage \(quota exceeded\)/);
 assert.deepEqual(quota.items,quotaBaseline,'Quota failure must rollback all changed keys');
 assert.equal(quota.getItem(recovery.RECOVERY_MARKER),null);
 assert.equal((await recovery.verifyLocalRecoveryV2(data.text)).attempts,1,
  'Quota failure must not modify the original recovery source');
 use(faulty); // Restore the original test browser profile after quota simulation.
 // An existing learning profile must not be overwritten, even with a valid recovery.
 faulty.setItem(prefix+':owner:local-family:academic-attempts',JSON.stringify([scored]));
 const occupied=await recovery.previewLocalRecoveryV2(data.text);
 assert.equal(occupied.valid,false);
 assert(occupied.errors.some(e=>/already contains learner data/.test(e)));
 // An unrelated recovery marker blocks files from other export sessions.
 faulty.setItem(recovery.RECOVERY_MARKER,'other-file-digest');
 assert.equal((await recovery.previewLocalRecoveryV2(data.text)).valid,false);
 // A matching marker resumes a partially completed transfer rather than
 // leaving an unusable learner profile after a browser crash.
 const interrupted=new Store();use(interrupted);
 interrupted.setItem(recovery.RECOVERY_MARKER,file.sha256);
 interrupted.setItem(key,file.entries.find(e=>e.key===key).value);
 const continued=await recovery.previewLocalRecoveryV2(data.text);
 assert.equal(continued.valid,true);
 const finished=await recovery.restoreLocalRecoveryV2(data.text,continued.token,true);
 assert.equal(finished.attempts,1);
 assert.equal(interrupted.getItem(recovery.RECOVERY_MARKER),null);
 assert.deepEqual(JSON.parse(interrupted.getItem(attemptKey)),[scored]);

 // Empty lesson draft cleanup: one owner key only, verified snapshot, no reset.
 const cleanupStore=new Store();use(cleanupStore);
 const cleanupRepo=new BrowserLocalAcademicRepository(cleanupStore);
 await cleanupRepo.addPackage(asPackage(old));
 const blank=(id,patch={})=>({id,packageId:old.package_id,version:old.schema_version,lessonId:scored.lessonId,rootId:id,status:'started',answers:{},createdAt:3,evidence:[],...patch});
 const remove=[blank('empty-lesson-draft'),blank('audio-only-draft',{playStartedAt:3,playToken:'ticket',playbackCompleted:true}),blank('whitespace-only',{answers:{q:'  '}})];
 const keep=[scored,blank('answered-draft',{answers:{q:'A'}}),blank('notes-draft',{studioPlans:{q:'synthetic plan'}}),blank('unassessed-keep',{status:'unassessed'}),blank('unknown-field',{futurePayload:1}),blank('referenced-root'),blank('referencing-child',{rootId:'referenced-root',parentId:'referenced-root',answers:{q:'B'}}),blank('external-reference')];
 const all=[...remove,...keep];
 cleanupStore.setItem(attemptKey,JSON.stringify(all));
 const stateKey=prefix+':owner:local-family:learner:primary:state';
 cleanupStore.setItem(stateKey,JSON.stringify({attempt:'external-reference'}));
 cleanupStore.setItem('g-learning:math:protected','unchanged');
 const cleanupPreview=await recovery.previewEmptyFoundationDrafts();
 assert.deepEqual(cleanupPreview.rows.map(x=>x.id),remove.map(x=>x.id));
 const cleanupBackup=await recovery.exportLocalRecoveryV2();
 const cleanupDigest=(await recovery.verifyLocalRecoveryV2(cleanupBackup.text)).sha256;
 const cleanupSnapshot=()=>JSON.stringify([...cleanupStore.items].sort(([a],[b])=>a.localeCompare(b)));
 const cleanupOriginal=cleanupSnapshot();
 await assert.rejects(()=>recovery.removeEmptyFoundationDrafts(cleanupPreview.token,cleanupDigest,false),/explicit confirmation/);
 cleanupStore.setItem(stateKey,JSON.stringify({attempt:'external-reference',changed:true}));
 await assert.rejects(()=>recovery.removeEmptyFoundationDrafts(cleanupPreview.token,cleanupDigest,true),/changed since/);
 cleanupStore.setItem(stateKey,JSON.stringify({attempt:'external-reference'}));
 assert.equal(cleanupSnapshot(),cleanupOriginal);
 cleanupStore.failedKey=attemptKey;cleanupStore.failOnce=true;
 await assert.rejects(()=>recovery.removeEmptyFoundationDrafts(cleanupPreview.token,cleanupDigest,true),/original attempts were preserved/);
 assert.equal(cleanupSnapshot(),cleanupOriginal);
 assert.deepEqual(await recovery.removeEmptyFoundationDrafts(cleanupPreview.token,cleanupDigest,true),{removed:3});
 assert.deepEqual(await cleanupRepo.attempts('local-family'),keep);
 assert.equal(cleanupStore.getItem(stateKey),JSON.stringify({attempt:'external-reference'}));
 assert.equal(cleanupStore.getItem('g-learning:math:protected'),'unchanged');
 assert.equal((await recovery.verifyLocalRecoveryV2(cleanupBackup.text)).attempts,all.length);
 
 // English-only reset: a verified external V2 checksum and typed confirmation
 // are mandatory. Never clear another application's or unknown storage keys.
 const resetStore=new Store();use(resetStore);
 const resetRepo=new BrowserLocalAcademicRepository(resetStore);
 await resetRepo.addPackage(asPackage(old));
 await resetRepo.start('local-family',scored);
 await resetRepo.addPackage(asPackage(next));
 const mathKey='g-learning:math:v1:owner:family:academic-attempts';
 const outsideKey='unrelated:device-preference';
 resetStore.setItem(mathKey,'math-history-must-remain');
 resetStore.setItem(outsideKey,'browser-setting');
 const resetBackup=await recovery.exportLocalRecoveryV2();
 const resetDigest=JSON.parse(resetBackup.text).sha256;
 const snapshotReset=()=>JSON.stringify([...resetStore.items].sort(([a],[b])=>a.localeCompare(b)));
 const originalResetSnapshot=snapshotReset();
 await assert.rejects(()=>recovery.clearLocalEnglishProgress(resetDigest,'CLEAR'),/type XOA SLE/);
 await assert.rejects(()=>recovery.clearLocalEnglishProgress('0'.repeat(64),'XOA SLE'),/data changed since/);
 assert.equal(snapshotReset(),originalResetSnapshot,'Unsafe confirmation must not delete anything');
 resetStore.setItem(unknown,'{"progress":"unexpected"}');
 await assert.rejects(()=>recovery.clearLocalEnglishProgress(resetDigest,'XOA SLE'),/Unrecognized English storage keys/);
 resetStore.removeItem(unknown);
 resetStore.setItem(recovery.RECOVERY_MARKER,'interrupted');
 await assert.rejects(()=>recovery.clearLocalEnglishProgress(resetDigest,'XOA SLE'),/Interrupted Recovery V2/);
 resetStore.removeItem(recovery.RECOVERY_MARKER);
 const changedKey=prefix+':owner:local-family:learner:primary:state';
 resetStore.setItem(changedKey,'{"draft":"changed-after-backup"}');
 await assert.rejects(()=>recovery.clearLocalEnglishProgress(resetDigest,'XOA SLE'),/data changed since/);
 resetStore.removeItem(changedKey);
 assert.equal(snapshotReset(),originalResetSnapshot,'Stale backup must not remove data');
 const originalRemove=resetStore.removeItem.bind(resetStore);
 let failDeleteOnce=true;
 resetStore.removeItem=k=>{
  if(k===attemptKey&&failDeleteOnce){failDeleteOnce=false;throw Error('simulated delete failure')}
  return originalRemove(k);
 };
 await assert.rejects(()=>recovery.clearLocalEnglishProgress(resetDigest,'XOA SLE'),/progress was restored/);
 assert.equal(snapshotReset(),originalResetSnapshot,'Deletion failure must rollback data');
 resetStore.removeItem=originalRemove;
 const cleared=await recovery.clearLocalEnglishProgress(resetDigest,'XOA SLE');
 assert.equal(cleared.attempts,1);
 assert(cleared.deletedKeys>=2);
 assert.equal(resetStore.getItem(key),null,'English curriculum key must be removed');
 assert.equal(resetStore.getItem(attemptKey),null,'English attempts must be removed');
 assert.equal(resetStore.getItem(mathKey),'math-history-must-remain');
 assert.equal(resetStore.getItem(outsideKey),'browser-setting');
 assert.equal(resetStore.getItem(recovery.RECOVERY_MARKER),null);
 assert.equal((await recovery.verifyLocalRecoveryV2(resetBackup.text)).attempts,1,'Downloaded V2 stays portable after clearing');
 console.log(JSON.stringify({result:'PASS',gate:'local-recovery-v2',
  portableHistoricalLesson:true,checkedSHA256:true,freshBrowserRestore:true,
  protectedExistingLearner:true,rollbackOnWriteFailure:true,interruptedMarkerGuard:true,interruptedRecoveryResumable:true,
  englishOnlyReset:true,backupGate:true,staleBackupProtected:true,unknownKeysProtected:true,rollbackOnDeleteFailure:true,unrelatedStoragePreserved:true,
  remoteUpload:false,productionWrites:0}));
})().catch(e=>{console.error(e);process.exitCode=1});
