import {spawnSync} from "node:child_process";
import {releaseGroups,releaseTests,qaTestArgs} from "./qa-free-first.mjs";
const root=process.cwd(),pnpm=process.platform==="win32"?"pnpm.cmd":"pnpm";
function run(command,args,env=process.env){
 console.log("\n=== "+[command,...args].join(" ")+" ===");
 const result=spawnSync(command,args,{cwd:root,stdio:"inherit",env});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1);
}
const completed=new Set();
function test(name,args=qaTestArgs(name)){
 if(completed.has(name))throw Error("Duplicate release check "+name);
 run(process.execPath,["tests/"+name,...args],{...process.env,QA_AGGREGATE:"1"});
 completed.add(name);
}
run(pnpm,["run","qa:typecheck"]);
test("stage3-release-activation-gate.cjs");
test("audio-rights-release-gate.cjs",["--require-clearance"]);
test("english-tutor-knowledge-only.cjs");
for(const [scope,names] of Object.entries(releaseGroups)){
 console.log("\nRELEASE SCOPE: "+scope);
 for(const name of names)test(name);
}
if(releaseTests.some(name=>!completed.has(name)))throw Error("Incomplete scoped L3 release QA");
const hostingEnv={...process.env,STATIC_EXPORT:"1",NEXT_PUBLIC_LEARNING_RUNTIME:"browser",NEXT_PUBLIC_BASE_PATH:""};
run(pnpm,["run","build"],hostingEnv);
run(process.execPath,["tests/firebase-hosting-static.cjs"],hostingEnv);
console.log(JSON.stringify({result:"PASS",suite:"release",hosting:"firebase",scope:"L3 current integrated product",checks:completed.size,githubActionsRequired:false}));
