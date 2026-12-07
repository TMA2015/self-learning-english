// Deterministic interaction operations. No scoring, storage, AI or lesson-specific content.
/** @param {readonly string[]} ids */
export function uniqueIds(ids){
 return Array.isArray(ids)&&ids.every(x=>typeof x==='string'&&x.length>0)&&new Set(ids).size===ids.length;
}
/** @param {readonly string[]} ids @param {readonly string[]} value */
export function validTiles(ids,value){
 return uniqueIds(ids)&&uniqueIds(value)&&value.every(id=>ids.includes(id));
}
/** Move an existing tile before a target, or append (null). Return null on invalid input.
 * @param {readonly string[]} ids @param {readonly string[]} value @param {string} id @param {string|null} before */
export function placeTile(ids,value,id,before){
 if(!validTiles(ids,value)||!ids.includes(id)||(before!==null&&!value.includes(before)))return null;
 if(id===before)return [...value];
 const next=value.filter(x=>x!==id);
 next.splice(before===null?next.length:next.indexOf(before),0,id);
 return next;
}
/** @param {readonly string[]} ids @param {readonly string[]} value @param {string} id */
export function returnTile(ids,value,id){
 if(!validTiles(ids,value)||!ids.includes(id))return null;
 return value.filter(x=>x!==id);
}
/** @param {readonly string[]} left @param {readonly string[]} right @param {Record<string,string>} value */
export function validPairs(left,right,value){
 if(!uniqueIds(left)||!uniqueIds(right)||!value||typeof value!=='object'||Array.isArray(value))return false;
 const entries=Object.entries(value);
 return entries.every(([l,r])=>left.includes(l)&&right.includes(r))&&new Set(entries.map(([,r])=>r)).size===entries.length;
}
/** Reassigning an endpoint releases its former partner, never duplicates one.
 * @param {readonly string[]} left @param {readonly string[]} right @param {Record<string,string>} value @param {string} l @param {string} r */
export function connectPair(left,right,value,l,r){
 if(!validPairs(left,right,value)||!left.includes(l)||!right.includes(r))return null;
 return Object.fromEntries([...Object.entries(value).filter(([a,b])=>a!==l&&b!==r),[l,r]]);
}
/** @param {readonly string[]} left @param {readonly string[]} right @param {Record<string,string>} value @param {string} l */
export function disconnectPair(left,right,value,l){
 if(!validPairs(left,right,value)||!left.includes(l))return null;
 return Object.fromEntries(Object.entries(value).filter(([a])=>a!==l));
}

/** Keep blank and duplicate category/position assignments; never silently rewrite a saved answer.
 * @param {readonly string[]} cards @param {readonly string[]} zones @param {Record<string,string>} value */
export function validAssignments(cards,zones,value){
 if(!uniqueIds(cards)||!uniqueIds(zones)||!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([id,zone])=>cards.includes(id)&&(zone===''||zones.includes(zone)));
}
/** @param {readonly string[]} cards @param {readonly string[]} zones @param {Record<string,string>} value @param {string} id @param {string} zone */
export function assignCard(cards,zones,value,id,zone){
 if(!validAssignments(cards,zones,value)||!cards.includes(id)||(zone!==''&&!zones.includes(zone)))return null;
 return {...value,[id]:zone};
}
