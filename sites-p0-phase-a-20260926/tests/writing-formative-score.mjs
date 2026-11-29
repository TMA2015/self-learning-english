import assert from 'node:assert/strict';
import {rubricFor,scoreFormative} from '../domain/writing-formative-score.mjs';
const ids={
  "WRI-A1-01-Q5": "TOL",
  "WRI-A1-02-Q5": "TOL",
  "WRI-A1-03-Q5": "TOL",
  "WRI-A1-04-Q5": "TOL",
  "WRI-A2-01-Q3": "TOL",
  "WRI-A2-01-Q7": "TOL",
  "WRI-A1-05-Q1": "TFOL",
  "WRI-A1-06-Q1": "TFOL",
  "WRI-A1-07-Q1": "TFOL",
  "WRI-A1-08-Q1": "TFOL",
  "WRI-A1-09-Q1": "TFOL",
  "WRI-A2-04-Q7": "TFOL",
  "WRI-A2-05-Q8": "TFOL",
  "WRI-A2-08-Q1": "TFOL",
  "WRI-A2-09-Q1": "TFOL",
  "WRI-A2-10-Q1": "TFOL",
  "WRI-B1-10-Q1": "TFOL",
  "WRI-B2-02-Q1": "TFOL",
  "WRI-B2-04-Q1": "TFOL",
  "WRI-B2-10-Q1": "TFOL",
  "WRI-A2-02-Q5": "TROL",
  "WRI-A2-06-Q8": "TROL",
  "WRI-B1-01-Q3": "TROL",
  "WRI-B1-02-Q10": "TROL",
  "WRI-B1-04-Q8": "TROL",
  "WRI-B1-05-Q8": "TROL",
  "WRI-B1-06-Q8": "TROL",
  "WRI-B1-12-Q1": "TROL",
  "WRI-B1-07-Q8": "TROLV",
  "WRI-A2-03-Q5": "TFROL",
  "WRI-A2-07-Q1": "TFROL",
  "WRI-A2-11-Q1": "TFROL",
  "WRI-B1-03-Q9": "TFROL",
  "WRI-B1-08-Q1": "TFROL",
  "WRI-B1-09-Q1": "TFROL",
  "WRI-B1-11-Q1": "TFROL",
  "WRI-B2-01-Q1": "TFROL",
  "WRI-B2-03-Q1": "TFROL",
  "WRI-B2-05-Q1": "TFROL",
  "WRI-B2-07-Q1": "TFROL",
  "WRI-B2-08-Q1": "TFROL",
  "WRI-B2-11-Q1": "TFROL",
  "WRI-B2-12-Q1": "TFROL",
  "WRI-B2-06-Q1": "TFROL",
  "WRI-C1-01-Q1": "TFROL",
  "WRI-B2-09-Q1": "TFROLV",
  "WRI-C1-02-Q1": "TFROLV",
  "WRI-C1-03-Q1": "TFROLV",
  "WRI-C1-04-Q1": "TFROLV",
  "WRI-C1-05-Q1": "TFROLV",
  "WRI-C1-06-Q1": "TFROLV",
  "WRI-C1-07-Q1": "TFROLV",
  "WRI-C2-01-Q1": "TFROLV",
  "WRI-C2-02-Q1": "TFROLV",
  "WRI-C2-03-Q1": "TFROLV",
  "WRI-C2-04-Q1": "TFROLV",
  "WRI-C2-05": "TFROLV"
};
function regression(assert){
  const eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),JSON.stringify({actual:a,expected:b}));
  const rejects=fn=>{let rejected=false;try{fn()}catch{rejected=true}assert(rejected,"Expected rejection")};
  const counts={};
  for(const id of Object.keys(ids)){
    const r=rubricFor(id);counts[r.level]=(counts[r.level]||0)+1;
    assert(r.mask.every(k=>r.weight[k]>0),"Inactive criterion");
    const keys=r.mask.filter(k=>k!=="V");
    for(let band=0;band<=5;band++){
      const marks=Object.fromEntries(keys.map(k=>[k,band]));
      let s=scoreFormative(id,marks,r.mask.includes("V")?band:null);
      eq(s.textScore,band*20);eq(s.finalScore,band*20);
      if(r.mask.includes("V")){s=scoreFormative(id,marks);eq(s.finalScore,null);eq(s.textScore,band*20)}
    }
  }
  eq(Object.keys(ids).length,57);
  for(const [level,n] of Object.entries({A1:9,A2:12,B1:12,B2:12,C1:7,C2:5}))eq(counts[level],n);
  const c={T:4,F:3,R:4,O:4,L:5};
  eq(scoreFormative("WRI-C2-03-Q1",c,3).textScore,80);
  eq(scoreFormative("WRI-C2-03-Q1",c,3).finalScore,78);
  eq(scoreFormative("WRI-C2-03-Q1",c).status,"revision_pending");
  eq(scoreFormative("WRI-A1-02-Q5",{T:4,O:4,L:3}).textScore,72);
  eq(rubricFor("C2-U10-TRANSFER-01").id,"WRI-C2-05");
  assert(rubricFor("WRI-B1-08-Q1").requiresMedia,"B1 media flag");
  assert(rubricFor("WRI-C2-05").requiresMedia,"C2 media flag");
  rejects(()=>scoreFormative("WRI-A1-02-Q5",{T:4,O:4,L:6}));
  rejects(()=>scoreFormative("WRI-A1-02-Q5",{T:4,O:4,L:3,F:0}));
  rejects(()=>scoreFormative("WRI-A1-02-Q5",{T:4,O:4}));
  rejects(()=>scoreFormative("WRI-A1-02-Q5",{T:4,O:4,L:3},2));
  rejects(()=>scoreFormative("WRI-C2-03-Q1",c,3.5));
  rejects(()=>scoreFormative("unknown",c));
}
regression((ok,msg)=>assert.ok(ok,msg));
console.log('SLE-WRI-R1 deterministic arithmetic regression PASS');
