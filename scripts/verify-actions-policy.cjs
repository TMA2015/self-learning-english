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
verifyEarlyTypecheck(pr,"      - name: Early semantic TypeScript preflight before FFmpeg\n        if: ${{ steps.app.outputs.present == 'true' && steps.scope.outputs.tier == '3' }}\n        working-directory: sites-p0-phase-a-20260926\n        run: pnpm run qa:typecheck",'Setup pinned FFmpeg and FFprobe binaries');
verifyEarlyTypecheck(live,"      - name: Early semantic TypeScript preflight before FFmpeg\n        run: pnpm run qa:typecheck",'Ensure FFmpeg and FFprobe with bounded installation');

console.log('CI_POLICY_PASS: single PR QA + owner-authorized main LIVE release, no Preview');
