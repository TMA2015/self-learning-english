/** SLE-WRI-R1, academic PASS packet SLE-WRI-A1-C2-NUMERIC-R1-20261129.
 * Source SHA256 98b34547d9de20d1616e06aa4715939b588ebafce4e464a72030041ba956fb1b.
 * Prospective arithmetic only; do not call on unvalidated inputs. No runtime activation.
 */
const weights={"A1":[35,15,0,15,35,0],"A2":[30,15,10,15,30,0],"B1":[25,15,15,15,25,5],"B2":[20,20,20,15,20,5],"C1":[20,20,20,15,15,10],"C2":[20,20,15,15,20,10]};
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
const dimensions="TFROLV";
const aliases={"C2-U10-TRANSFER-01":"WRI-C2-05","WRI-C2-05-Q1":"WRI-C2-05"};
export function rubricFor(activityId){
  const id=Object.hasOwn(aliases,activityId)?aliases[activityId]:activityId;
  if(!Object.hasOwn(ids,id))throw new Error("Unknown formative activity");
  const level=id.split("-")[1];
  const mask=ids[id].split("");
  const weight=Object.fromEntries(mask.map(k=>[k,weights[level][dimensions.indexOf(k)]]));
  return {id,level,mask,weight,rubricVersion:"SLE-WRI-R1",
    requiresMedia:id==="WRI-B1-08-Q1"||id==="WRI-C2-05"};
}
export function scoreFormative(activityId,textBands,revisionBand=null){
  // Arithmetic only. Caller MUST validate saved ownership, exact task/rubric/source versions,
  // verified media where required, and provider output/evidence before calling.
  // This function does not authorize a review, infer proficiency, or persist any data.
  const r=rubricFor(activityId);
  const keys=r.mask.filter(k=>k!=="V");
  if(!textBands||typeof textBands!=="object"||Array.isArray(textBands)||
     Object.keys(textBands).length!==keys.length||
     !keys.every(k=>Object.hasOwn(textBands,k)&&Number.isInteger(textBands[k])&&textBands[k]>=0&&textBands[k]<=5))
    throw new Error("Invalid text criterion bands");
  if(revisionBand!==null&&(!r.mask.includes("V")||!Number.isInteger(revisionBand)||revisionBand<0||revisionBand>5))
    throw new Error("Invalid revision band");
  const textWeight=keys.reduce((sum,k)=>sum+r.weight[k],0);
  const numerator=keys.reduce((sum,k)=>sum+r.weight[k]*textBands[k],0);
  const textScore=Math.floor((20*numerator)/textWeight+0.5);
  const pending=r.mask.includes("V")&&revisionBand===null;
  const totalWeight=textWeight+(r.weight.V||0);
  const totalNumerator=numerator+(r.weight.V||0)*(revisionBand??0);
  const finalScore=pending?null:Math.floor(20*totalNumerator/totalWeight+0.5);
  return {rubricVersion:r.rubricVersion,activityId:r.id,level:r.level,
    status:pending?"revision_pending":"scored",textScore,finalScore,textWeight,totalWeight,
    criteria:keys.map(k=>({id:k,band:textBands[k],weight:r.weight[k],rawPoints:r.weight[k]*textBands[k]/5}))
      .concat(r.mask.includes("V")?[{id:"V",band:revisionBand,weight:r.weight.V,rawPoints:revisionBand===null?null:r.weight.V*revisionBand/5}]:[]),
    notApplicable:dimensions.split("").filter(k=>!r.mask.includes(k))};
}
