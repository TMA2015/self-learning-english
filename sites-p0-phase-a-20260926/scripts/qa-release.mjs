import {spawnSync} from "node:child_process";
import {releaseGroups,releaseTests,qaTestArgs} from "./qa-free-first.mjs";
const root=process.cwd(),pnpm=process.platform==="win32"?"pnpm.cmd":"pnpm";
function run(command,args,env=process.env,collect=false){
 console.log("\n=== "+[command,...args].join(" ")+" ===");
 const result=spawnSync(command,args,{cwd:root,stdio:"inherit",env});
 if(result.error)throw result.error;
 if(result.status!==0){if(collect)return false;process.exit(result.status??1)}
 return true;
}
const completed=new Set();
function test(name,args=qaTestArgs(name),collect=false){
 if(completed.has(name))throw Error("Duplicate release check "+name);
 const ok=run(process.execPath,["tests/"+name,...args],{...process.env,QA_AGGREGATE:"1"},collect);
 if(ok)completed.add(name);
 return ok;
}
run(pnpm,["run","qa:typecheck"]);
// Exact staged candidate native recovery; independent of active release checks.
run(process.execPath,["tests/curriculum-250-capacity-preflight.cjs"]);
run(process.execPath,["tests/curriculum2-stage3-runtime.cjs"]);
run(process.execPath,["tests/stage3-exact-recovery.cjs"]);
test("stage3-release-activation-gate.cjs");
test("audio-rights-release-gate.cjs",["--require-clearance"]);
// Fail closed, but collect independent cheap contract failures in one pass.
const browserChecks=new Set(["storage-chromium-smoke.cjs","storage-ui-browser.cjs","learning-visual-browser.cjs","foundation-compact-browser.cjs","adaptive-practice-browser.cjs","sle-combined-ui-browser.cjs","writing-studio-native-browser.cjs","p0-writing-review-browser.cjs","foundation-writing-home-browser.cjs","interactive-practice-browser.cjs"]);
if([...browserChecks].some(name=>!releaseTests.includes(name)))throw Error("Browser scope not registered");
const failed=[];
if(!test("english-tutor-knowledge-only.cjs",[],true))failed.push("english-tutor-knowledge-only.cjs");
for(const [scope,names] of Object.entries(releaseGroups)){
 console.log("\nRELEASE CONTRACTS: "+scope);
 for(const name of names.filter(n=>!browserChecks.has(n)))if(!test(name,qaTestArgs(name),true))failed.push(name);
}
if(failed.length)throw Error("Release contract failures: "+failed.join(", "));
const browserFailed=[];
for(const name of releaseTests.filter(n=>browserChecks.has(n)))if(!test(name,qaTestArgs(name),true))browserFailed.push(name);
if(browserFailed.length)throw Error("Release browser failures: "+browserFailed.join(", "));
if(releaseTests.some(name=>!completed.has(name)))throw Error("Incomplete scoped L3 release QA");
const hostingEnv={...process.env,STATIC_EXPORT:"1",NEXT_PUBLIC_LEARNING_RUNTIME:"browser",NEXT_PUBLIC_BASE_PATH:""};
run(pnpm,["run","build"],hostingEnv);
run(process.execPath,["tests/firebase-hosting-static.cjs"],hostingEnv);
console.log(JSON.stringify({result:"PASS",suite:"release",hosting:"firebase",scope:"L3 current integrated product",checks:completed.size,githubActionsRequired:false}));
