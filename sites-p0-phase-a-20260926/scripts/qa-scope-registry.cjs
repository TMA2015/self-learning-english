'use strict';
// Single source for the CURRENT approved scoped domains and their exact tests.
// Do not add eligible paths or remove mandatory checks without reviewed coverage.
const groups={
 vocabulary:{css:'app/vocabulary-knowledge-v23.css',component:'app/vocabulary-knowledge-v23.tsx',content:['content/vocabulary-knowledge-v23.json'],tests:['vocabulary-knowledge-v23.cjs','vocabulary-knowledge-v23-browser.cjs']},
 grammar:{css:'app/grammar-knowledge-v23.css',component:'app/grammar-knowledge-v23.tsx',content:['wave1','wave2-a1','wave3a-a2','wave3b-a2','wave4a-b1','wave4b-b1-b2'].map(x=>'content/grammar-knowledge-v23-'+x+'.json'),tests:['grammar-knowledge-v23.cjs','grammar-knowledge-v23-browser.cjs']}
};
// Shared scoped gate membership (order preserved by qa-scoped).
const scopedCommon=["sle-release-safety.cjs","stage3-release-activation-gate.cjs","stage3-multiversion-storage-gate.cjs","nov-2026-content-preflight.cjs"];
const scopedLevel2=["version-aware-attempt-ux.cjs","foundation-results-ux.cjs","foundation-compact-practice.cjs","foundation-compact-browser.cjs","storage-retention-v2.cjs","sle-combined-ui-browser.cjs"];
// Development impact hints: exact paths inspected against current consumers.
// These are NOT extra eligible release paths. Shared/protected changes need
// manual dependency review even if the suggested tests pass.
const developmentChecks={
  "interactive-practice.mjs":{file:"interactive-practice.mjs",args:[]},
  "interactive-pilot-contract.mjs":{file:"interactive-pilot-contract.mjs",args:[]},
  "interactive-practice-browser.cjs":{file:"interactive-practice-browser.cjs",args:[]},
  "interactive-service-browser":{file:"interactive-practice-browser.cjs",args:["--service"]}
};
const developmentGroups={
  listeningCompletion:{
    paths:["domain/listening-completeness.ts","tests/listening-submit-feedback.cjs","tests/listening-retake-audio-readiness.cjs"],
    tests:["listening-submit-feedback.cjs","listening-retake-audio-readiness.cjs","academic.cjs","interactive-service-browser"]
  },
  adaptivePractice:{
    paths:["app/adaptive-practice.tsx","tests/adaptive-practice-unit.cjs","tests/adaptive-practice-browser.cjs","tests/adaptive-practice-browser-entry.tsx"],
    tests:["adaptive-practice-unit.cjs","adaptive-practice-browser.cjs","foundation-compact-practice.cjs","foundation-compact-browser.cjs","interactive-service-browser"]
  },
  interactiveEngine:{
    paths:["domain/interactive-practice.mjs","domain/interactive-pilot-contract.mjs","domain/interactive-pilot-runtime.ts","domain/interactive-response.ts","domain/interactive-release.ts","app/interactive-practice.tsx","app/interactive-practice.css","app/interactive-pilot-player.tsx","tests/interactive-practice.mjs","tests/interactive-pilot-contract.mjs","tests/interactive-practice-browser.cjs","tests/interactive-practice-browser-entry.tsx","tests/interactive-service-browser-entry.tsx","tests/fixtures/interactive-practice-pilot.json","content/interactive-1.35.0.json"],
    tests:["interactive-practice.mjs","interactive-pilot-contract.mjs","academic.cjs","interactive-practice-browser.cjs","interactive-service-browser","current-curriculum-integrity.cjs","browser-curriculum-upgrade.cjs"],
    reviewRequired:true
  },
  sharedPlayer:{
    paths:["app/foundation.tsx","app/globals.css","app/foundation-practice-compact.css","application/academic-service.ts","tests/academic.cjs","infrastructure/browser/local-runtime.ts"],
    tests:["academic.cjs","listening-submit-feedback.cjs","listening-retake-audio-readiness.cjs","adaptive-practice-unit.cjs","adaptive-practice-browser.cjs","foundation-compact-practice.cjs","foundation-compact-browser.cjs","interactive-practice.mjs","interactive-pilot-contract.mjs","interactive-service-browser","version-aware-attempt-ux.cjs","browser-curriculum-upgrade.cjs","sle-combined-ui-browser.cjs"],
    reviewRequired:true
  }
};
module.exports={groups,scopedCommon,scopedLevel2,developmentChecks,developmentGroups};
