import {spawnSync,execFileSync} from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import scopedRegistry from "./qa-scope-registry.cjs";
import {pathToFileURL} from "node:url";

const mode=process.argv.includes("--preflight-v1281")?"preflight-v1281":process.argv.includes("--core")?"core":"full";
const root=process.cwd();

const coreTests=[
  "typescript-syntax.cjs",
  "run.cjs",
  "academic.cjs",
  "pedagogy-v1181.cjs",
  "speaking-prep-stage3.cjs",
  "stage3-notebooklm-remediation.cjs",
  "sle-release-safety.cjs",
  "speaking-notes-stage3.cjs",
  "ai-tutor-stage3.cjs",
  "ai-tutor-response-detail-stage3.cjs",
  "issue114-provider-policy-gate.cjs",
  "issue114-server-provider-policy-gate.cjs",
  "ai-tutor-language-stage3.cjs",
  "ai-tutor-stale-request-stage3.cjs",
  "ai-tutor-markdown-stage3.cjs",
  "listening-option-order-stage3.cjs",
  "stage3-import-preview.cjs",
  "stage3-browser-storage-compact.cjs",
  "stage3-quota-readonly-fallback.cjs",
  "storage-retention-v2.cjs",
  "local-recovery-v2.cjs",
  "ipad-recovery-lossless-quota.cjs",
  "restore-v2-auto-retention-quota.cjs",
  "storage-chromium-smoke.cjs",
  "storage-ui-browser.cjs",
  "content-quality.cjs",
  "current-curriculum-integrity.cjs",
  "current-curriculum-audio-readiness.cjs",
  "curriculum1-knowledge-projection.cjs",
  "lesson-overview.cjs",
  "version-aware-attempt-ux.cjs",
  "practice-progress-p2a.cjs",
  "github-first-browser-storage.cjs",
  "github-first-g1-local-runtime.cjs",
  "browser-curriculum-upgrade.cjs",
  "automatic-curriculum-v120.cjs",
  "github-first-g2-backup-restore.cjs",
  "github-first-g2-course-selection.cjs",
  "github-first-g2-local-diagnostic.cjs",
  "g3-firebase-ai-provider-contract.cjs",
  "g3-firebase-browser-bridge.cjs",
  "listening-dictation-contract.cjs",
  "listening-turn-compact.cjs",
  "foundation-compact-practice.cjs",
  "foundation-compact-browser.cjs",
  "adaptive-practice-unit.cjs",
  "adaptive-practice-browser.cjs",
  "legacy-listening-kokoro-repair-preflight.cjs",
  "writing-step-feedback-ux.cjs",
  "offline-lesson-postfeedback.cjs",
  "learner-result-copy-dedup.cjs",
  "any-topic-writing-review-shell.cjs",
  "any-topic-writing-academic-r1.cjs",
  "writing-studio-cefr-target.cjs",
  "writing-studio-v14-integration.mjs",
  "writing-studio-adaptive.mjs",
  "writing-studio-history.mjs",
  "writing-ai-on-demand.cjs",
  "writing-formative-curriculum-sources.mjs",
  "writing-formative-score.mjs",
  "writing-formative-review.mjs",
  "writing-formative-c2-sources.mjs",
  "writing-formative-c2-saved.mjs",
  "foundation-writing-u01-v1.cjs",
  "foundation-writing-u02-u03-v1.cjs",
  "foundation-writing-u04-u06-v1.cjs",
  "foundation-writing-u07-u09-v1.cjs",
  "foundation-writing-wave4-readiness.cjs",
  "foundation-writing-wave4-content.cjs",
  "foundation-writing-wave4-source-fidelity.cjs",
  "foundation-writing-wave4-ai-contract.cjs",
  "foundation-writing-u01-u06-live-entry.cjs",
  "foundation-writing-course-navigation.cjs",
  "foundation-writing-all-units-ux.cjs",
  "writing-source-corpus-audit.cjs",
  "vocabulary-pilot-contract.cjs",
  "rgw-depth-pilot-contract.cjs",
  "highlight-left-edge-contract.cjs",
  "reference-library-v2-irregular-candidate.cjs",
  "reference-library-wave2-grammar-writing.cjs",
  "reference-library-wave3-crossskill.cjs",
  "reference-library-wave4-degree-usage.cjs",
  "study-notebook-local-mvp.cjs",
  "pronunciation-runtime-audio.cjs",
];

const fullRegressionTests=[
  "learning-visual-browser.cjs",
  "p0-writing-review-browser.cjs",
  "writing-studio-native-browser.cjs",
  "foundation-writing-u01-browser.cjs",
  "foundation-writing-radio-layout-browser.cjs",
  "foundation-writing-u02-u03-browser.cjs",
  "foundation-writing-u04-u06-browser.cjs",
  "foundation-writing-u07-u09-browser.cjs",
  "foundation-writing-wave4-readback-browser.cjs",
  "foundation-writing-wave4-renderer-browser.cjs",
  "writing-source-bundle-browser.cjs",
  "vocabulary-pilot-browser.cjs",
  "rgw-depth-pilot-browser.cjs",
  "listening-dictation-browser.cjs",
  "highlight-left-edge-browser.cjs",
  "learner-result-browser.cjs",
  "learning-plan-direct-review-browser.cjs",
  "writing-course-v2-a.cjs",
  "writing-course-v2-b.cjs",
  "writing-week2-preview-acceptance.cjs",
  "writing-week2-r2-contract.cjs",
  "writing-week2-optional-ai-r0.cjs",
  "writing-week2-persistence-r1.cjs",
  "writing-week2-runtime-r2.cjs",
  "foundation-writing-home-browser.cjs",
  "writing-course-v2-c.cjs",
  "g3e-firebase-reliability.cjs",
  "issue64-task-b.cjs",
  "issue66-writing-progress.cjs",
  "content-density-wave6-audio.cjs",
  "curriculum-1150-density-wave6.cjs",
  "assisted-review.cjs",
  "attempt-navigation-ui.cjs",
  "today-learning-path.cjs",
  "foundation-practice-plan.cjs",
  "learning-plan-direct-review-contract.cjs",
  "p0-integration-safety.cjs",
  "a2-u10-transfer-summary.cjs",
  "reference-library-pilot.cjs",
  "reference-library-v2-wave1.cjs",
  "reference-library-v2-connectors-wave2.cjs",
  "reference-library-browser.cjs",
  "study-notebook-browser.cjs",
  "p1-responsive-browser.cjs",
  "p0-p1-union-integration.cjs",
  "unit-guide-60.cjs",
  "f2-a1u05-a2u03-v122.cjs",
  "f2-v122-upgrade-storage-safety.cjs",
  "b1-u02-v123.cjs",
  "b1-u02-v123-upgrade-storage-safety.cjs",
  "f2-a1u08-a2u07-v124.cjs",
  "f2-v124-upgrade-storage-safety.cjs",
  "curriculum-250-capacity-preflight.cjs",
  "f2-bulk12-v125-machine-schema.cjs",
  "f3-b2-bulk12-v126-machine-schema.cjs",
  "b2-u05u06-wave2-v127-machine-schema.cjs",
  "vocab-b1-u06-reviewed-v128-machine-schema.cjs",
  "f3-b2-bulk12-v126-storage-safety.cjs",
  "f3-v126-multi-version-quota-fallback.cjs",
  "f3-v126-chromium-long-history.cjs",
  "f2-v125-upgrade-storage-safety.cjs",
  "f2-v125-long-history-quota-fallback.cjs",
  "lesson-status-course-cards-plan.cjs",
  "a2-unit-guide-pilot.cjs",
  "batch02-v11-release.cjs",
  "batch04-code-compat.cjs",
  "catalog-groups.cjs",
  "catalog-taxonomy-ui.cjs",
  "content-batch02.cjs",
  "course-v21-p1.cjs",
  "curriculum-13-compat-v15.cjs",
  "curriculum-160-grammar-a1a2.cjs",
  "curriculum-161-relative-that.cjs",
  "curriculum-170-grammar-b1-wave2a.cjs",
  "curriculum-180-grammar-b1-wave2b.cjs",
  "curriculum-190-grammar-b1-wave2c.cjs",
  "curriculum-1190-release.cjs",
  "curriculum-1200-release.cjs",
  "unit10-academic-candidate-v121.cjs",
  "unit10-audio-owner-receipts.cjs",
  "unit10-staged-manifest-safety.cjs",
  "c1c2-importer-compat.cjs",
  "curriculum-1100-vocab-reading-b1-density-wave1.cjs",
  "curriculum-1110-listening-writing-density-wave2.cjs",
  "curriculum-batch02.cjs",
  "curriculum-coverage.cjs",
  "curriculum.cjs",
  "foundation-coaching.cjs",
  "foundation-results-ux.cjs",
  "g-learning-brand.cjs",
  "grammar-a1-02-knowledge-layout.cjs",
  "grammar-a1-02-browser.cjs",
  "grammar-knowledge-v23.cjs",
  "grammar-knowledge-v23-browser.cjs",
  "sle-combined-ui-browser.cjs",
  "multiskill-knowledge-v2.cjs",
  "multiskill-knowledge-v2-browser.cjs",
  "vocabulary-knowledge-v23.cjs",
  "vocabulary-knowledge-v23-browser.cjs",
  "reading-knowledge-v23.cjs",
  "reading-knowledge-v23-browser.cjs",
  "curriculum-v1281-wording-source.cjs",
  "curriculum-v1281-knowledge-compat.cjs",
  "curriculum-v1281-import-history-quota.cjs",
  "importer-capacity-150.cjs",
  "listening-retake-audio-readiness.cjs",
  "listening-submit-feedback.cjs",
  "ux-v20-lesson-navigation.cjs",
  "v20-route-draft-safety.cjs",
  "writing-nav-save-feedback.cjs",
  "skill-overview-cleanup.cjs",
  "writing-tutor.cjs",
];

// Historical/authoring checks remain manually runnable; see exact rationale in PR #253.
const archivedChecks={
  "writing-week2-course-simplified.cjs": "Retired 12-week teaching/UI copy; current Foundation Writing source/navigation/renderer tests replace presentation coverage. Legacy no-egress, saved-only AI and reflection/model gates remain in Week 2 compatibility and provider tests.",
  "writing-week2-r1-browser.cjs": "Superseded Week 2 content-width presentation; current real Foundation Writing Home and radio/browser tests cover active responsive UI.",
  "grammar-b1-wave2a-draft.cjs": "Historical packet regeneration; reviewed curriculum-170-grammar-b1-wave2a.cjs retained.",
  "grammar-b1-wave2b-draft.cjs": "Historical packet regeneration; reviewed curriculum-180-grammar-b1-wave2b.cjs retained.",
  "grammar-b1-wave2c-draft.cjs": "Historical packet regeneration; reviewed curriculum-190-grammar-b1-wave2c.cjs retained.",
  "listening-writing-density-wave2-draft.cjs": "Historical packet regeneration; reviewed curriculum-1110-listening-writing-density-wave2.cjs retained.",
  "vocab-reading-b1-density-wave1-draft.cjs": "Historical packet regeneration; reviewed curriculum-1100-vocab-reading-b1-density-wave1.cjs retained.",
  "content-density-wave6-draft.cjs": "Pre-review reconstruction; curriculum-1150-density-wave6.cjs and content-density-wave6-audio.cjs retained.",
  "c1c2-draft-source.cjs": "Historical pre-review packet; curriculum-1200-release.cjs retained.",
  "c1c2-authored-content-schema.cjs": "Historical pre-review dry-run; curriculum-1200-release.cjs and active schema/option-order gate retained.",
  "f2-bulk12-v125-intake-contract.cjs": "Historical authoring intake tool, not current release behavior; f2-bulk12-v125-machine-schema.cjs retained.",
  "writing-week2-r1-export.cjs": "Manual legacy preview exporter, not a release gate; Legacy persistence and provider safety remain; current Foundation Writing home and renderer tests replace retired presentation.",
  "listening-audio-manifest-coverage.cjs": "Historical subset-only duplicate; current-curriculum-audio-readiness.cjs now covers all active Listening and Pronunciation."
};

// Fast-fail on changed successor contracts before expensive browser regression.
// The full suite retains all applicable current behavior and safety checks.
const successorPreflight=[
  "curriculum-v1281-wording-source.cjs",
  "curriculum-v1281-knowledge-compat.cjs",
  "curriculum-v1281-import-history-quota.cjs",
  "browser-curriculum-upgrade.cjs",
  "automatic-curriculum-v120.cjs",
  "issue64-task-b.cjs",
  "skill-overview-cleanup.cjs",
  "f2-v125-long-history-quota-fallback.cjs",
];
const full=[...new Set([...coreTests,...fullRegressionTests])];
if(Object.keys(archivedChecks).some(test=>full.includes(test)))throw Error("Archived check accidentally registered");
if(successorPreflight.some(test=>!full.includes(test)))throw Error("Successor preflight must remain part of full QA");
// Current course behavior first; legacy UI-only assertions are available on demand.
export const foundationWritingChecks=[
  "foundation-writing-u01-v1.cjs",
  "foundation-writing-u02-u03-v1.cjs",
  "foundation-writing-u04-u06-v1.cjs",
  "foundation-writing-u07-u09-v1.cjs",
  "foundation-writing-wave4-readiness.cjs",
  "foundation-writing-wave4-content.cjs",
  "foundation-writing-wave4-source-fidelity.cjs",
  "foundation-writing-wave4-ai-contract.cjs",
  "foundation-writing-u01-u06-live-entry.cjs",
  "foundation-writing-course-navigation.cjs",
  "foundation-writing-all-units-ux.cjs",
  "foundation-writing-u01-browser.cjs",
  "foundation-writing-radio-layout-browser.cjs",
  "foundation-writing-u02-u03-browser.cjs",
  "foundation-writing-u04-u06-browser.cjs",
  "foundation-writing-u07-u09-browser.cjs",
  "foundation-writing-wave4-readback-browser.cjs",
  "foundation-writing-wave4-renderer-browser.cjs",
  "foundation-writing-home-browser.cjs"
];
const legacyCompatibilityChecks=new Set(["writing-course-v2-a.cjs","writing-course-v2-b.cjs","writing-course-v2-c.cjs","writing-week2-preview-acceptance.cjs"]);
export function qaTestArgs(name){return legacyCompatibilityChecks.has(name)?["--legacy-compat-only"]:[];}
const earlyFull=["typescript-syntax.cjs","current-curriculum-integrity.cjs","current-curriculum-audio-readiness.cjs","curriculum1-knowledge-projection.cjs","lesson-overview.cjs","foundation-coaching.cjs","ux-v20-lesson-navigation.cjs","stage3-notebooklm-remediation.cjs","pronunciation-runtime-audio.cjs",...successorPreflight,...foundationWritingChecks,"reading-knowledge-v23-browser.cjs"];
if(earlyFull.some(test=>!full.includes(test)))throw Error("Early test must remain part of full QA");
const selected=mode==="preflight-v1281"?successorPreflight:mode==="core"?coreTests:[...new Set([...earlyFull,...full])];

export const fullTests=[...new Set([...earlyFull,...full])];
export {successorPreflight};

// Release registry: current integrated product and protected behavior only.
// The broader inventory below/above remains available via qa:full for explicit
// development or pinned historical diagnosis, never automatically for release.
// Prior per-batch academic/authoring checks are superseded at release by exact
// reviewed composition + immutable historical hashes + current whole-package
// schema/key mapping. Draft media metadata is NOT an activation condition.
// Historical importer variants are represented by current bundled upgrades,
// quota failure, frozen attempts and recovery; legacy route presentation by
// shared render/interaction and current Studio/Unit consumers. Retained older
// providers/skills must still protect data, scoring, privacy and navigation.
export const releaseGroups={
  "Current package identity, source/key mapping, media and Units": [
    "current-curriculum-integrity.cjs",
    "current-curriculum-audio-readiness.cjs",
    "curriculum1-knowledge-projection.cjs",
    "academic.cjs",
    "pronunciation-runtime-audio.cjs",
    "listening-option-order-stage3.cjs",
    "listening-retake-audio-readiness.cjs",
    "listening-submit-feedback.cjs"
  ],
  "Historical attempts and recovery (real runtime/current alias, no source re-review)": [
    "stage3-import-preview.cjs",
    "browser-curriculum-upgrade.cjs",
    "automatic-curriculum-v120.cjs",
    "curriculum-v1281-import-history-quota.cjs",
    "f2-v125-long-history-quota-fallback.cjs",
    "github-first-browser-storage.cjs",
    "stage3-browser-storage-compact.cjs",
    "stage3-quota-readonly-fallback.cjs",
    "storage-retention-v2.cjs",
    "local-recovery-v2.cjs",
    "ipad-recovery-lossless-quota.cjs",
    "restore-v2-auto-retention-quota.cjs",
    "storage-chromium-smoke.cjs",
    "storage-ui-browser.cjs",
    "version-aware-attempt-ux.cjs"
  ],
  "Shared player, notes, visual and save/navigation consumers": [
    "curriculum-v1281-knowledge-compat.cjs",
    "lesson-overview.cjs",
    "foundation-coaching.cjs",
    "ux-v20-lesson-navigation.cjs",
    "v20-route-draft-safety.cjs",
    "stage3-notebooklm-remediation.cjs",
    "skill-overview-cleanup.cjs",
    "learning-visual-browser.cjs",
    "foundation-compact-browser.cjs",
    "adaptive-practice-browser.cjs",
    "sle-combined-ui-browser.cjs"
  ],
  "AI privacy, existing modes, saved task-bound Writing and synthetic rubric": [
    "g3-firebase-browser-bridge.cjs",
    "g3-firebase-ai-provider-contract.cjs",
    "g3e-firebase-reliability.cjs",
    "writing-ai-on-demand.cjs",
    "issue114-provider-policy-gate.cjs",
    "issue114-server-provider-policy-gate.cjs",
    "ai-tutor-stale-request-stage3.cjs",
    "writing-formative-score.mjs",
    "writing-formative-review.mjs",
    "writing-formative-c2-sources.mjs",
    "writing-formative-curriculum-sources.mjs",
    "writing-formative-c2-saved.mjs",
    "writing-studio-v14-integration.mjs",
    "writing-studio-adaptive.mjs",
    "writing-studio-history.mjs",
    "any-topic-writing-review-shell.cjs",
    "writing-studio-native-browser.cjs",
    "p0-writing-review-browser.cjs"
  ],
  "Existing Foundation Writing entry and shared review contracts": [
    "foundation-writing-wave4-ai-contract.cjs",
    "foundation-writing-course-navigation.cjs",
    "foundation-writing-home-browser.cjs"
  ],
  "Release policy": [
    "sle-release-safety.cjs"
  ]
};
export const releaseTests=[...new Set(Object.values(releaseGroups).flat())];
if(releaseTests.some(name=>!full.includes(name)))
 throw Error("Unknown release contract");

export function runTests(tests,suite=mode){
for(const test of tests){
  const explicit=suite==="development-explicit"&&Object.hasOwn(scopedRegistry.developmentChecks,test)?scopedRegistry.developmentChecks[test]:null;
  const relative=path.join("tests",explicit?.file??test);
  const flags=explicit?.args??qaTestArgs(test);
  console.log("\n=== "+suite.toUpperCase()+" QA: "+[relative,...flags].join(" ")+" ===");
  const result=spawnSync(process.execPath,[relative,...flags],{
    cwd:root,
    stdio:"inherit",
    env:{...process.env,QA_AGGREGATE:"1"},
  });
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}

console.log(JSON.stringify({
  result:"PASS",
  suite,
  tests:tests.length,
  policy:"ci-free-first",
}));

}
// Explicit development tools share the existing registry. They never emit a release receipt.
const standaloneGates=["stage3-release-activation-gate.cjs","audio-rights-release-gate.cjs","english-tutor-knowledge-only.cjs","firebase-hosting-static.cjs"];
export function qaInventory(){
  const walk=dir=>fs.readdirSync(path.join(root,"tests",dir),{withFileTypes:true}).flatMap(e=>{
    const relative=path.join(dir,e.name);
    return e.isDirectory()?walk(relative):[relative.split(path.sep).join("/")];
  });
  const groups={releaseL3:[],scopedReleaseOnly:[],developmentOnly:[],developmentOrHistorical:[],retired:[],notDirectlyRegistered:[],support:[]};
  const active=new Set([...releaseTests,...standaloneGates]);
  const scoped=new Set([...scopedRegistry.scopedCommon,...scopedRegistry.scopedLevel2,...Object.values(scopedRegistry.groups).flatMap(g=>g.tests)]);
  const other=new Set(fullTests);
  const dev=new Set(Object.values(scopedRegistry.developmentChecks).map(x=>x.file));
  for(const file of walk("").sort()){
    if(active.has(file))groups.releaseL3.push(file);
    else if(scoped.has(file))groups.scopedReleaseOnly.push(file);
    else if(Object.hasOwn(archivedChecks,file))groups.retired.push(file);
    else if(dev.has(file))groups.developmentOnly.push(file);
    else if(other.has(file))groups.developmentOrHistorical.push(file);
    else if(/\.(cjs|mjs|py)$/.test(file)&&!file.includes("/"))groups.notDirectlyRegistered.push(file);
    else groups.support.push(file);
  }
  const all=new Set(Object.values(groups).flat());
  for(const file of [...active,...scoped,...dev,...other,...Object.keys(archivedChecks)])if(!all.has(file))throw Error("Missing registered QA file: "+file);
  return {scope:"direct runner membership only; indirect calls/manual fixtures are not inferred; not a coverage or retirement verdict",total:all.size,counts:Object.fromEntries(Object.entries(groups).map(([key,files])=>[key,files.length])),groups};
}
export function selectDevelopmentTests(names){
  if(!names.length)throw Error("Specify at least one registered test; no implicit full run");
  const allowed=new Set([...fullTests,...releaseTests,...Object.keys(scopedRegistry.developmentChecks)]);
  if(names.some(name=>!allowed.has(name)))throw Error("Unknown or retired test; inspect qa:inventory");
  return [...new Set(names)];
}
// Planner only: no application execution, no release receipt, no fallback
// full run. A HOLD still reports known affected tests for development.
export function planDevelopment(changes){
  const prefix="sites-p0-phase-a-20260926/";
  const domains=new Set(),tests=new Set(),review=[];
  const registry={
    ...Object.fromEntries(Object.entries(scopedRegistry.groups).map(([name,g])=>["knowledge-"+name,{paths:[g.css,g.component,...g.content],tests:g.tests,reviewRequired:true}])),
    ...scopedRegistry.developmentGroups
  };
  for(const change of changes){
    const file=change.path.startsWith(prefix)?change.path.slice(prefix.length):null;
    if(change.status!=="M"||!file){review.push(change);continue;}
    const matches=Object.entries(registry).filter(([,g])=>g.paths.includes(file));
    if(!matches.length){review.push(change);continue;}
    for(const [name,g] of matches){
      domains.add(name);
      for(const test of g.tests)tests.add(test);
    }
    if(matches.some(([,g])=>g.reviewRequired))review.push(change);
  }
  const names=tests.size?selectDevelopmentTests([...tests]):[];
  return {stage:"development-plan",status:!changes.length?"NO_CHANGES":review.length?"HOLD_REVIEW":"PROPOSED",domains:[...domains].sort(),changedPaths:changes,reviewRequired:review,tests:names,
    commands:names.length?[["pnpm","qa:typecheck"],["pnpm","qa:dev",...names]]:[],releaseReceipt:false,
    note:"Suggested affected checks only. Review consumer/dependency delta before execution; unknown, added, deleted, renamed or shared/protected paths require review. No release tier or PASS assigned."};
}
function committedDiff(base){
  if(!/^[0-9a-f]{40}$/.test(base??""))throw Error("Supply exact 40-character base commit SHA");
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",maxBuffer:16*1024*1024});
  const repo=git("rev-parse","--show-toplevel").trim();
  const fromRoot=(...args)=>execFileSync("git",["-C",repo,...args],{encoding:"utf8",maxBuffer:16*1024*1024});
  if(fromRoot("status","--porcelain=v1","--untracked-files=all").trim())throw Error("Commit or remove working-tree changes before planning exact diff");
  const head=fromRoot("rev-parse","HEAD").trim();
  if(fromRoot("rev-parse","--verify",base+"^{commit}").trim()!==base)throw Error("Base must be an exact commit");
  fromRoot("merge-base","--is-ancestor",base,head);
  const raw=fromRoot("diff","--name-status","--no-renames","-z",base,head,"--");
  const parts=raw?raw.split("\0").slice(0,-1):[];
  if(parts.length%2)throw Error("Unrecognized diff format");
  const changes=[];
  for(let i=0;i<parts.length;i+=2)changes.push({status:parts[i],path:parts[i+1]});
  return {base,head,...planDevelopment(changes)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const args=process.argv.slice(2);
  if(args[0]==="--inventory"){
    if(args.length!==1)throw Error("--inventory does not run tests");
    console.log(JSON.stringify(qaInventory(),null,2));
  }else if(args[0]==="--plan-diff"){
    if(args.length!==2)throw Error("Usage: pnpm qa:plan <base-commit-sha>");
    const plan=committedDiff(args[1]);console.log(JSON.stringify(plan,null,2));
    if(plan.status==="HOLD_REVIEW")process.exitCode=2;
  }else if(args[0]==="--tests"){
    runTests(selectDevelopmentTests(args.slice(1)),"development-explicit");
  }else if(args.length===0||args.length===1&&["--core","--full","--preflight-v1281"].includes(args[0]))runTests(selected);
  else throw Error("Unknown QA arguments; use --inventory, --plan-diff <base>, --tests <name...>, --core or --full");
}
