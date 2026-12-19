'use strict';
// Single source for the CURRENT approved scoped domains and their exact tests.
// Preserve path eligibility and historical source contracts. Use the approved
// current integrated browser suite for active routes rather than fixtures whose
// expected live catalog is frozen at 1.28.1 (historical QA remains on demand).
const groups={
 vocabulary:{css:'app/vocabulary-knowledge-v23.css',component:'app/vocabulary-knowledge-v23.tsx',content:['content/vocabulary-knowledge-v23.json'],tests:['vocabulary-knowledge-v23.cjs','curriculum-v1281-knowledge-compat.cjs','curriculum1-knowledge-projection.cjs','interactive-practice-browser.cjs','foundation-writing-home-browser.cjs']},
 grammar:{css:'app/grammar-knowledge-v23.css',component:'app/grammar-knowledge-v23.tsx',content:['wave1','wave2-a1','wave3a-a2','wave3b-a2','wave4a-b1','wave4b-b1-b2'].map(x=>'content/grammar-knowledge-v23-'+x+'.json'),tests:['grammar-knowledge-v23.cjs','curriculum-v1281-knowledge-compat.cjs','curriculum1-knowledge-projection.cjs','learning-visual-browser.cjs','interactive-practice-browser.cjs','sle-combined-ui-browser.cjs']}
};
module.exports={groups};
