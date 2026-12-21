'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out='.sites-runtime/single-version-recovery';
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','infrastructure/browser/local-recovery.ts','infrastructure/storage/browser-local-repositories.ts','--outDir',out,'--module','commonjs','--target','es2022','--resolveJsonModule','--esModuleInterop','--skipLibCheck','--lib','es2022,dom','--strict'],{cwd:root,stdio:'inherit'});
fs.writeFileSync(path.join(root,out,'package.json'),'{"type":"commonjs"}');
const {sourceDigest}=require('../'+out+'/application/academic-service.js');
const {planSingleVersionHistory,mergeHistoricalResults}=require('../'+out+'/domain/single-version-history.js');
const {encodeRetainedPackages,decodePackageDocument}=require('../'+out+'/domain/storage-retention.js');
const {BrowserLocalAcademicRepository,BrowserLocalLearningRepository}=require('../'+out+'/infrastructure/storage/browser-local-repositories.js');
const recovery=require('../'+out+'/infrastructure/browser/local-recovery.js');
const {englishLosslessStore}=require('../'+out+'/infrastructure/browser/lossless-browser-storage.js');
const old=require('../content/curriculum-1.42.0-candidate.json'),active=require('../content/active-curriculum.json');
const prefix='g-learning:english:v1:',pk=prefix+'academic:packages',ak=o=>prefix+'owner:'+o+':academic-attempts',hk=o=>prefix+'owner:'+o+':historical-results';
const ek=prefix+'owner:local-family:learner:primary:evidence',sk=prefix+'owner:local-family:learner:primary:state';
class Storage{
 constructor(){this.m=new Map();this.failKey='';this.failCount=0;this.max=Infinity;}
 get length(){return this.m.size}
 key(i){return [...this.m.keys()][i]??null}
 getItem(k){return this.m.get(k)??null}
 setItem(k,v){if(this.failKey===k&&this.failCount>0){this.failCount--;throw Error('simulated failure')}
  const sum=[...this.m].reduce((n,[key,val])=>n+(key===k?0:key.length+val.length),0)+k.length+v.length;
  if(sum>this.max){const e=Error('quota');e.name='QuotaExceededError';throw e}this.m.set(k,v);}
 removeItem(k){this.m.delete(k)}
}
global.Storage=Storage;
const use=store=>{global.window={localStorage:store};return englishLosslessStore(store)};
const p=async s=>({id:s.package_id,version:s.schema_version,digest:await sourceDigest(s),source:s,at:1});
const q='VOC-A1-02-Q1';
const ev={id:'foundation:old-scored-001:'+q+':vocabulary',source:'exercise',skill:'Vocabulary',tag:'vocabulary',score:1,max:1,at:2,detail:'old explanation',raw:{answer:'old response',contentVersion:'1.42.0'}};
const diag={id:'diagnostic-independent',source:'diagnostic',score:1,max:1,skill:'Grammar',tag:'grammar',at:1};
const attempt=(pkg,id,status,extra={})=>({id,packageId:pkg.id,version:pkg.version,lessonId:'VOC-A1-02',rootId:id,status,answers:{[q]:'private answer'},createdAt:1,evidence:[],...extra});
const snap=s=>JSON.stringify([...s.m].sort(([a],[b])=>a.localeCompare(b)));
(async()=>{
 const a=await p(old),b=await p(active);
 const previous=attempt(a,'old-scored-001','scored',{submittedAt:2,evidence:[ev],results:[{id:q,correct:true,tags:[],explanation:'private feedback'}]});
 const draft=attempt(a,'old-draft-001','started'),current=attempt(b,'current-draft-001','started');
 const other=attempt(a,'owner-two-001','scored',{submittedAt:2,results:[{id:q,correct:false,tags:[],explanation:'other private answer'}]});
 const store=new Storage(),wrapped=use(store);
 wrapped.setItem(pk,JSON.stringify(await encodeRetainedPackages([{...a,archive:'referenced-lessons',source:{...a.source,lessons:a.source.lessons.filter(l=>l.id==='VOC-A1-02')}},b])));
 wrapped.setItem(ak('local-family'),JSON.stringify([previous,draft,current]));
 wrapped.setItem(ak('other'),JSON.stringify([other]));
 wrapped.setItem(ek,JSON.stringify([ev,diag]));
 wrapped.setItem(sk,JSON.stringify({evidence:[ev,diag],learnerModel:{old:true},learningPlan:{old:true},writing:'Independent Writing Studio draft'}));
 wrapped.setItem('math:progress','untouched');
 const initial=snap(store);
 const preview=await recovery.previewSingleVersion();
 assert.equal(preview.drafts,1);assert.equal(preview.submissions,2);assert.equal(preview.retainedAttempts,1);assert.equal(snap(store),initial);
 const backup=await recovery.exportLocalRecoveryV2(),verified=await recovery.verifyLocalRecoveryV2(backup.text);
 assert.equal(preview.token,verified.sha256,'V3 and portable V2 must match');
 await assert.rejects(recovery.applySingleVersion(preview.token,verified.sha256,false),/confirmation/);
 await assert.rejects(recovery.applySingleVersion(preview.token,'0'.repeat(64),true),/changed/);
 wrapped.setItem(sk,JSON.stringify({new:'time changed'}));
 await assert.rejects(recovery.applySingleVersion(preview.token,verified.sha256,true),/changed/);
 // Fresh fixture; test rollback using the new summary key as a failing write.
 wrapped.setItem(sk,JSON.stringify({evidence:[ev,diag],learnerModel:{old:true},learningPlan:{old:true},writing:'Independent Writing Studio draft'}));
 assert.equal(snap(store),initial);
 store.failKey=hk('local-family');store.failCount=1;
 await assert.rejects(recovery.applySingleVersion(preview.token,verified.sha256,true),/original data has been restored/);
 assert.equal(snap(store),initial);
 // No old source or detailed old attempt left; owner separation and diagnostic intact.
 const result=await recovery.applySingleVersion(preview.token,verified.sha256,true);
 assert.equal(result.removedVersions,1);
 assert.equal(decodePackageDocument(JSON.parse(wrapped.getItem(pk))).records.length,1);
 assert.deepEqual(JSON.parse(wrapped.getItem(ak('local-family'))),[current]);
 assert.deepEqual(JSON.parse(wrapped.getItem(ak('other'))),[]);
 assert.deepEqual(JSON.parse(wrapped.getItem(ek)),[diag]);
 assert.deepEqual(JSON.parse(wrapped.getItem(sk)),{evidence:[diag],writing:'Independent Writing Studio draft'});
 assert.equal(recovery.readHistoricalResults('local-family')[0].objectiveCorrect,1);
 assert.equal(recovery.readHistoricalResults('other')[0].objectiveCorrect,0);
 assert.equal(wrapped.getItem('math:progress'),'untouched');
 const repo=new BrowserLocalAcademicRepository(wrapped);
 await assert.rejects(repo.start('local-family',{...draft,id:'stale-deferred-start',rootId:'stale-deferred-start'}),/no longer present/);
 wrapped.setItem(recovery.RECOVERY_MARKER,verified.sha256);
 await assert.rejects(repo.saveDraft('local-family',current.id,{answers:{[q]:'stale'}}),/Interrupted local recovery/);
 const learning=new BrowserLocalLearningRepository(wrapped);
 await assert.rejects(learning.writeState({ownerId:'local-family',learnerId:'primary'},{stale:true}),/Interrupted local recovery/);
 wrapped.removeItem(recovery.RECOVERY_MARKER);
 const after=snap(store),again=await recovery.previewSingleVersion();
 assert.equal(again.hasChanges,false);
 await recovery.applySingleVersion(again.token,again.token,true);
 assert.equal(snap(store),after);
 const afterBackup=await recovery.exportLocalRecoveryV2(),afterVerified=await recovery.verifyLocalRecoveryV2(afterBackup.text);
 const clean=new Storage();use(clean);
 const cleanPreview=await recovery.previewLocalRecoveryV2(afterBackup.text);
 assert(cleanPreview.valid);
 await recovery.restoreLocalRecoveryV2(afterBackup.text,cleanPreview.token,true);
 assert.deepEqual(recovery.readHistoricalResults('local-family'),JSON.parse(wrapped.getItem(hk('local-family'))));
 // Interrupted conversion: original backup must remove newly introduced summary.
 use(store);wrapped.setItem(recovery.RECOVERY_MARKER,verified.sha256);
 const interrupted=await recovery.previewLocalRecoveryV2(backup.text);assert(interrupted.valid);
 await recovery.restoreLocalRecoveryV2(backup.text,interrupted.token,true);
 assert.equal(wrapped.getItem(hk('local-family')),null);assert.equal(wrapped.getItem(hk('other')),null);
 assert.deepEqual(JSON.parse(wrapped.getItem(ak('local-family'))),[previous,draft,current]);
 // Quota-blocked import: one old package only, no active version locally yet.
 const full=new Storage(),f=use(full);
 f.setItem(pk,JSON.stringify(await encodeRetainedPackages([a])));
 f.setItem(ak('local-family'),JSON.stringify([previous,draft]));
 const missing=await recovery.previewSingleVersion(),missingBackup=await recovery.exportLocalRecoveryV2();
 assert(missing.hasChanges);assert.equal(missing.activeVersion,active.schema_version);
 await recovery.applySingleVersion(missing.token,(await recovery.verifyLocalRecoveryV2(missingBackup.text)).sha256,true);
 assert.equal(decodePackageDocument(JSON.parse(f.getItem(pk))).records[0].version,active.schema_version);
 // Previous historical summaries merge only when new old attempts are removed.
 const prior=recovery.readHistoricalResults('local-family');
 const merged=mergeHistoricalResults(prior,prior);
 assert.equal(merged[0].objectiveCorrect,2);assert.equal(merged[0].submitted,2);
 assert.equal(merged[0].lastObjective.correct,1);
 // V3 backup reset also works against the same portable checksum.
 const finalBackup=await recovery.exportLocalRecoveryV2();
 await recovery.clearLocalEnglishProgress((await recovery.verifyLocalRecoveryV2(finalBackup.text)).sha256,'XOA SLE');
 assert.equal(f.getItem(hk('local-family')),null);
 console.log('PASS single-version conversion: portable checksum, all owners, current draft, independent evidence, rollback, repeat, V2 restore, interrupted recovery, quota-paused import, merged history and reset');
})().catch(e=>{console.error(e);process.exitCode=1});
