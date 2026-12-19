import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {qaTestArgs,releaseTests} from './qa-free-first.mjs';
import registry from './qa-scope-registry.cjs';
const {groups}=registry;
const isBrowser=name=>name.endsWith('-browser.cjs');
export function scopedTestPlan(tier,skills){
 assert(['1','2'].includes(tier),'Explicit scoped tier required');
 assert(skills.length&&skills.every(s=>Object.hasOwn(groups,s)),'Unknown scope; full QA required');
 const tests=['sle-release-safety.cjs','stage3-release-activation-gate.cjs','stage3-multiversion-storage-gate.cjs','nov-2026-content-preflight.cjs',...skills.flatMap(s=>groups[s].tests)];
 if(tier==='2')tests.push('version-aware-attempt-ux.cjs','foundation-results-ux.cjs','foundation-compact-practice.cjs','foundation-compact-browser.cjs','adaptive-practice-browser.cjs','storage-retention-v2.cjs','sle-combined-ui-browser.cjs');
 const unique=[...new Set(tests)];
 for(const test of unique.filter(isBrowser))assert(releaseTests.includes(test),'Stale scoped browser fixture: '+test);
 // Cheap source/contract checks must finish before real-browser work; use
 // exactly the same invocation flags as the integrated release runner.
 return [...unique.filter(t=>!isBrowser(t)),...unique.filter(isBrowser)].map(test=>({test,args:qaTestArgs(test),browser:isBrowser(test)}));
}
const pnpm=process.platform==='win32'?'pnpm.cmd':'pnpm';
function run(cmd,args,env=process.env){
 console.log('=== '+[cmd,...args].join(' ')+' ===');
 const r=spawnSync(cmd,args,{stdio:'inherit',env});
 if(r.error)throw r.error;
 if(r.status!==0)process.exit(r.status??1);
}
function main(){
 const tier=process.env.SLE_QA_TIER,skills=(process.env.SLE_QA_SKILLS||'').split(',');
 const plan=scopedTestPlan(tier,skills);
 // Semantic type-check before any expensive QA invocation.
 run(pnpm,['run','qa:typecheck']);
 for(const {test,args} of plan)run(process.execPath,['tests/'+test,...args],{...process.env,QA_AGGREGATE:'1'});
 run(process.execPath,['tests/audio-rights-release-gate.cjs','--require-clearance']);
 const env={...process.env,STATIC_EXPORT:'1',NEXT_PUBLIC_LEARNING_RUNTIME:'browser',NEXT_PUBLIC_BASE_PATH:''};
 run(pnpm,['run','build'],env);
 run(process.execPath,['tests/firebase-hosting-static.cjs'],env);
 console.log(JSON.stringify({result:'PASS',suite:'scoped-release',tier,skills,tests:plan.map(x=>x.test),fullRegression:false}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main();
