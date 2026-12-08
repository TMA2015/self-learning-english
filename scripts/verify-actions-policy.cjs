#!/usr/bin/env node
'use strict';
// Executable subset of governance/SLE_TECHNICAL_STANDARD.md.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.github/workflows');
// Canonical document IDs and locations are stable identity contracts.
// Semantic policy is reviewed at source, not tested by historical sentence matching.
for(const [file,id] of [['AGENTS.md','SLE-AGENT-001'],['governance/SLE_MASTER_PLAN.md','SLE-MASTER-001'],['governance/SLE_ACADEMIC_STANDARD.md','SLE-ACADEMIC-001'],['governance/SLE_TECHNICAL_STANDARD.md','SLE-TECH-001']]){
 const content=fs.readFileSync(path.join(root,file),'utf8');
 assert(content.includes('**'+id+' ·'),'Missing canonical document identity: '+file);
}
// Audit tracked executable consumers and entry READMEs, not historical receipts.
const {spawnSync}=require('node:child_process');
const legacy='SLE_MASTER_CONTENT_AND_SELF_LEARNING_STANDARD.md';
const scope=['*.cjs','*.mjs','*.js','*.ts','*.tsx','*.py','*.sh','*.yml','*.yaml','README.md',':(exclude)scripts/verify-actions-policy.cjs'];
const refs=spawnSync('git',['grep','-l','-F',legacy,'--',...scope],{cwd:root,encoding:'utf8'});
if(refs.error)throw refs.error;
assert.equal(refs.status,1,'Legacy Master reference or incomplete source audit: '+(refs.stdout||refs.stderr||''));
const files=fs.readdirSync(dir).filter(x=>/\.ya?ml$/.test(x)).sort();
assert.deepEqual(files,['english-manual-release-qa.yml','english-pr-qa.yml'],
 'Exactly one PR QA and one English LIVE release workflow are allowed');
const pr=fs.readFileSync(path.join(dir,'english-pr-qa.yml'),'utf8');
const live=fs.readFileSync(path.join(dir,'english-manual-release-qa.yml'),'utf8');
function triggers(src){
 const lines=src.split(/\r?\n/),start=lines.findIndex(x=>/^on:\s*$/.test(x));
 assert(start>=0,'Missing on:');
 const events=[];
 for(let i=start+1;i<lines.length;i++){
  if(lines[i].trim()&&!/^\s/.test(lines[i]))break;
  const m=/^  ([\w-]+):/.exec(lines[i]);if(m)events.push(m[1]);
 }
 return events;
}
assert.deepEqual(triggers(pr),['pull_request']);
assert.deepEqual(triggers(live),['push']);
assert(pr.includes('branches: [main]'));
assert(live.includes('branches: [main]'));
assert(live.includes("'sites-p0-phase-a-20260926/**'"));
assert(live.includes("contains(github.event.head_commit.message, '[release-english]')"),
 'LIVE must require the owner release marker');
assert(!/secrets\.|channelId:\s*live|action-hosting-deploy|firebaseServiceAccount/.test(pr),
 'PR QA cannot access secrets or deploy');
assert(/cancel-in-progress:\s*true/.test(pr));
assert(/target: english/.test(live)&&/channelId: live/.test(live));
assert(/projectId: roadmap-toan-ai/.test(live));
assert(!/PREVIEW_STAGE3_1181|sle-stage3-1181-qa|workflow_dispatch:/.test(live));
const qa=live.indexOf('run: pnpm qa:release'),deploy=live.indexOf('name: Deploy Firebase Hosting English LIVE only');
assert(qa>=0&&deploy>qa,'Full QA must precede English LIVE deployment');
assert(pr.includes('run: node scripts/classify-release.cjs')&&live.includes('run: node scripts/classify-release.cjs'),'Both gates must classify actual Git diff');
assert(pr.includes('run: node scripts/qa-scoped.mjs')&&live.includes('run: node scripts/qa-scoped.mjs'),'Scoped QA must be executable in both workflows');
assert(live.indexOf('run: node scripts/qa-scoped.mjs')<deploy&&live.includes('FULL_QA')&&live.includes('SCOPED_QA'),'Selected QA must pass before deploy');
assert(live.includes('SLE_QA_BASE: ${{ github.event.before }}')&&live.includes('SLE_ACTIONS_READ_TOKEN: ${{ github.token }}'),'Verify exact prior LIVE base for reduced QA');
assert(pr.includes('SLE_QA_BASE: ${{ github.event.pull_request.base.sha }}')&&pr.includes('fetch-depth: 0')&&live.includes('fetch-depth: 0'));
// A clean checkout must generate the exact existing Unit10 fixture before semantic tsc.
const qaPackage=JSON.parse(fs.readFileSync(path.join(root,'sites-p0-phase-a-20260926/package.json'),'utf8'));
assert.equal(qaPackage.scripts['qa:typecheck'],'node scripts/compose-unit10-v121-candidate.cjs && tsc --noEmit --incremental false','Typecheck must prepare the real fixture and fail closed on composer/compiler errors');
// The workflow preflight is mandatory where FFmpeg installation precedes the runner.
function verifyEarlyTypecheck(src,expected,mediaName){
 const steps=src.split(/\n(?=      - name: )/);
 const matches=steps.filter(s=>s.startsWith('      - name: Early semantic TypeScript preflight before FFmpeg\n'));
 assert.equal(matches.length,1,'Exactly one early semantic typecheck step required');
 assert.equal(matches[0].trimEnd(),expected,'Early typecheck must use the mandatory command and lane, without continue-on-error');
 const install=steps.findIndex(s=>s.startsWith('      - name: Frozen dependency install\n'));
 const media=steps.findIndex(s=>s.startsWith('      - name: '+mediaName+'\n'));
 const check=steps.indexOf(matches[0]);
 assert(install>=0&&check>install&&media>check,'Typecheck must follow frozen install and precede FFmpeg');
}
verifyEarlyTypecheck(pr,"      - name: Early semantic TypeScript preflight before FFmpeg\n        if: ${{ steps.app.outputs.present == 'true' && steps.scope.outputs.mode != 'policy-only' && steps.scope.outputs.tier == '3' }}\n        working-directory: sites-p0-phase-a-20260926\n        run: pnpm run qa:typecheck",'Setup pinned FFmpeg and FFprobe binaries');
verifyEarlyTypecheck(live,"      - name: Early semantic TypeScript preflight before FFmpeg\n        run: pnpm run qa:typecheck",'Ensure FFmpeg and FFprobe with bounded installation');

 // Exact execution conditions are release-control contracts.
 const prSteps=pr.split(/\n(?=      - name: )/);
 for(const [name,id,condition,command] of [["Verify approved workflow and trigger policy","policy",null,"node scripts/verify-actions-policy.cjs"],["Install pnpm for full application QA",null,"steps.app.outputs.present == 'true' && steps.scope.outputs.mode != 'policy-only'",null],["Frozen dependency install",null,"steps.app.outputs.present == 'true' && steps.scope.outputs.mode != 'policy-only'","pnpm install --frozen-lockfile"],["Full application release QA and static build (NO DEPLOY)","full_qa","steps.app.outputs.present == 'true' && steps.scope.outputs.mode != 'policy-only' && steps.scope.outputs.tier == '3'","pnpm qa:release"],["Scoped application QA and static build (NO DEPLOY)","scoped_qa","steps.app.outputs.present == 'true' && steps.scope.outputs.mode != 'policy-only' && (steps.scope.outputs.tier == '1' || steps.scope.outputs.tier == '2')","node scripts/qa-scoped.mjs"],["Verify Level 1 runner on governance changes (NO DEPLOY)","verify_l1","steps.app.outputs.present == 'true' && steps.scope.outputs.mode != 'policy-only' && steps.scope.outputs.policy_change == 'true'","node scripts/qa-scoped.mjs"],["Verify Level 2 runner on governance changes (NO DEPLOY)","verify_l2","steps.app.outputs.present == 'true' && steps.scope.outputs.mode != 'policy-only' && steps.scope.outputs.policy_change == 'true'","node scripts/qa-scoped.mjs"],["Record scope accurately",null,"success()","node scripts/verify-actions-policy.cjs --verify-pr-result"]]){
  const matches=prSteps.filter(s=>s.startsWith('      - name: '+name+'\n'));
  assert.equal(matches.length,1,'Missing/duplicate step '+name);
  const s=matches[0];
  if(id)assert(s.includes('\n        id: '+id+'\n'),'Missing step id '+id);
  if(condition)assert(s.includes('\n        if: ${{ '+condition+' }}\n'),'Wrong gate condition '+name);
  if(command)assert(s.includes('\n        run: '+command),'Wrong gate command '+name);
  assert(!/continue-on-error:\s*true/.test(s),'Gate may not ignore errors '+name);
 }
 const policyPaths=['AGENTS.md','README.md','governance/SLE_MASTER_PLAN.md','governance/SLE_ACADEMIC_STANDARD.md','governance/SLE_TECHNICAL_STANDARD.md','scripts/classify-release.cjs','scripts/verify-actions-policy.cjs','.github/workflows/english-pr-qa.yml'];
 function verifyReceipt(e,changes,appUnchanged){
  assert.equal(e.SLE_QA_POLICY_RESULT,'success','Policy verification did not run');
  assert(['true','false'].includes(e.SLE_QA_POLICY_CHANGE),'Missing policy flag');
  if(e.SLE_QA_MODE==='policy-only'){
   assert.equal(e.GITHUB_EVENT_NAME,'pull_request');
   assert(changes.length>0&&changes.every(c=>c.status==='M'&&policyPaths.includes(c.path))&&appUnchanged,'Policy-only diff not proven');
   assert.equal(e.SLE_QA_TIER,'1');
   for(const k of ['FULL','SCOPED','L1','L2'])assert.equal(e['SLE_QA_'+k+'_RESULT'],'skipped','Unexpected app gate outcome: '+k);
   return 'Policy QA PASS; exact application tree unchanged. Application QA NOT_APPLICABLE; no deployment.';
  }
  assert.equal(e.SLE_QA_MODE,'application','Missing/unknown QA mode');
  assert(['1','2','3'].includes(e.SLE_QA_TIER),'Missing/unknown QA tier');
  assert.equal(e.SLE_QA_TIER==='3'?e.SLE_QA_FULL_RESULT:e.SLE_QA_SCOPED_RESULT,'success','Selected application QA did not pass');
  if(e.SLE_QA_POLICY_CHANGE==='true')for(const k of ['L1','L2'])assert.equal(e['SLE_QA_'+k+'_RESULT'],'success','Required runner verification did not pass');
  return 'Selected Level '+e.SLE_QA_TIER+' application QA PASS on PR merge candidate. No deployment or live AI test.';
 }
 function receiptSelfTest(){
  const policy={GITHUB_EVENT_NAME:'pull_request',SLE_QA_MODE:'policy-only',SLE_QA_TIER:'1',SLE_QA_POLICY_CHANGE:'true',SLE_QA_POLICY_RESULT:'success',SLE_QA_FULL_RESULT:'skipped',SLE_QA_SCOPED_RESULT:'skipped',SLE_QA_L1_RESULT:'skipped',SLE_QA_L2_RESULT:'skipped'};
  const docs=[{status:'M',path:'governance/SLE_TECHNICAL_STANDARD.md'}];
  assert.match(verifyReceipt(policy,docs,true),/NOT_APPLICABLE/);
  for(const changes of [[],[...docs,{status:'M',path:'sites-p0-phase-a-20260926/app/foundation.tsx'}],[{status:'D',path:docs[0].path}],[{status:'M',path:'.github/workflows/english-manual-release-qa.yml'}]])assert.throws(()=>verifyReceipt(policy,changes,true));
  assert.throws(()=>verifyReceipt(policy,docs,false));
  assert.throws(()=>verifyReceipt({...policy,GITHUB_EVENT_NAME:'push'},docs,true));
  assert.throws(()=>verifyReceipt({...policy,SLE_QA_POLICY_RESULT:'skipped'},docs,true));
  assert.throws(()=>verifyReceipt({...policy,SLE_QA_MODE:'unknown'},docs,true));
  const full={...policy,SLE_QA_MODE:'application',SLE_QA_TIER:'3',SLE_QA_FULL_RESULT:'success',SLE_QA_L1_RESULT:'success',SLE_QA_L2_RESULT:'success'};
  assert.match(verifyReceipt(full,[],false),/Level 3/);
  assert.throws(()=>verifyReceipt({...full,SLE_QA_FULL_RESULT:'skipped'},[],false));
  assert.throws(()=>verifyReceipt({...full,SLE_QA_L2_RESULT:'failure'},[],false));
  const scoped={...policy,SLE_QA_MODE:'application',SLE_QA_TIER:'2',SLE_QA_POLICY_CHANGE:'false',SLE_QA_SCOPED_RESULT:'success'};
  assert.match(verifyReceipt(scoped,[],false),/Level 2/);
  assert.throws(()=>verifyReceipt({...scoped,SLE_QA_SCOPED_RESULT:'skipped'},[],false));
  console.log('QA_RECEIPT_SELF_TEST_PASS');
 }
 receiptSelfTest();
 if(process.argv.includes('--verify-pr-result')){
  const e=process.env,base=e.SLE_QA_BASE,head=e.GITHUB_SHA;
  assert(/^[0-9a-f]{40}$/.test(base||'')&&/^[0-9a-f]{40}$/.test(head||'')&&base!==head,'Unverified PR identity');
  const git=(...args)=>require('node:child_process').execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});
  assert.equal(git('rev-parse','HEAD').trim(),head);
  git('merge-base','--is-ancestor',base,head);
  const parts=git('diff','--name-status','--no-renames','-z',base,head).split('\0');
  assert.equal(parts.pop(),'');assert.equal(parts.length%2,0);
  const changes=[];for(let i=0;i<parts.length;i+=2)changes.push({status:parts[i],path:parts[i+1]});
  const prefix='sites-p0-phase-a-20260926';
  const unchanged=e.SLE_QA_MODE==='policy-only'&&git('rev-parse',base+':'+prefix).trim()===git('rev-parse',head+':'+prefix).trim();
  const summary=verifyReceipt(e,changes,unchanged);
  console.log(summary);if(e.GITHUB_STEP_SUMMARY)fs.appendFileSync(e.GITHUB_STEP_SUMMARY,summary+'\n');
 }
console.log('CI_POLICY_PASS: single PR QA + owner-authorized main LIVE release, no Preview');
