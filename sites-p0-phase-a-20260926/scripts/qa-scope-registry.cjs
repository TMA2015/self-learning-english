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
module.exports={groups,scopedCommon,scopedLevel2};
