// Initial integration slice: six source-free tasks from reviewed authoring blob e1c4e09d3219034e7c6297ed67ce946507c8a044.
// No source-based, revision-note or cross-modal task is routed by this resolver yet.
// Policy and package identity must come from the trusted application/release layer, not editable answer fields.
import {prepareFormativeReview,validateFormativeReview} from './writing-formative-review.mjs';
const tasks={
  "WRI-A1-01-Q5": {
    "lessonId": "WRI-A1-01",
    "level": "A1",
    "prompt": "Write a friendly self-introduction to a new classmate. Include your name or nickname, one school detail and one hobby. Aim for about 35–55 words. First plan your ideas, then write your own paragraph. Do not include an address, phone number or other private information.",
    "requirements": [
      "Friendly self-introduction to a new classmate",
      "Name or nickname, one school detail and one hobby"
    ]
  },
  "WRI-A2-01-Q3": {
    "lessonId": "WRI-A2-01",
    "level": "A2",
    "prompt": "Your friend Sam wants to visit a community garden with you. Write an email: suggest a day and time, explain how to get there, and say what you can do together. Write about 80–110 words.",
    "requirements": [
      "Email to Sam",
      "Suggest a day and time",
      "Explain how to get there",
      "Say what you can do together"
    ]
  },
  "WRI-A2-01-Q7": {
    "lessonId": "WRI-A2-01",
    "level": "A2",
    "prompt": "Your friend Alex has joined your school book club but missed the first meeting. Write an EMAIL to Alex (about 80–110 words). Give a fictional day, time and place for the next meeting; explain what Alex should bring; and suggest ONE way to prepare. Use a friendly greeting and closing. Sign with a first name only. Do not include real personal contact details.",
    "requirements": [
      "Email to Alex with friendly greeting and closing",
      "Fictional day, time and place of next meeting",
      "What to bring",
      "One way to prepare",
      "Sign with a first name only"
    ]
  },
  "WRI-A1-02-Q5": {
    "lessonId": "WRI-A1-02",
    "level": "A1",
    "prompt": "Write a friendly message inviting a classmate to an art-club activity. Say what you will do, give the day and time, and name a clear meeting place. Aim for about 35–55 words. Make a short plan before writing; do not include private home addresses or phone numbers.",
    "requirements": [
      "Friendly invitation to an art-club activity",
      "What you will do",
      "Day and time",
      "Clear meeting place"
    ]
  },
  "WRI-A1-03-Q5": {
    "lessonId": "WRI-A1-03",
    "level": "A1",
    "prompt": "Write one paragraph about EITHER a familiar person at school OR a place at school (real or imaginary). If you choose a person, explain who they are, what they do and why you like or appreciate them. If you choose a place, explain where it is, describe two features and say why you like it. Aim for about 40–60 words. Brainstorm three facts, make a short plan, then self-check your own paragraph. Do not include a private address, phone number or other personal contact details.",
    "requirements": [
      "Choose one familiar person or place at school",
      "For a person: who they are, what they do, and why you like or appreciate them; OR for a place: where it is, two features, and why you like it"
    ]
  },
  "WRI-A1-04-Q5": {
    "lessonId": "WRI-A1-04",
    "level": "A1",
    "prompt": "Write one paragraph about a typical SCHOOL DAY (real or imaginary). Include what you do before school, one thing you do at school, one activity after school, and a short ending. Aim for about 45–65 words. First brainstorm four relevant details and order them by time. Check the present simple and any frequency word. Do not include your address or other private details.",
    "requirements": [
      "Typical school day",
      "Before school",
      "One thing at school",
      "One activity after school",
      "Short ending"
    ]
  }
};
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const unavailable=reason=>({status:'unavailable',reason,score:null,retryable:true});
export function resolveSourceFreeSavedWriting(attempts,packages,request,policy){
 if(policy?.providerEligible!==true||request?.consent!==true)return unavailable('review-not-authorized');
 if(!nonempty(policy.packageVersion)||!nonempty(policy.packageDigest))return unavailable('missing-approved-package');
 if(!nonempty(request.attemptId)||!Object.hasOwn(tasks,request.activityId))return unavailable('unsupported-task');
 const task=tasks[request.activityId];
 const matches=attempts.filter(a=>a.id===request.attemptId);
 if(matches.length!==1)return unavailable('saved-attempt-not-found');
 const a=matches[0];
 if(a.lessonId!==task.lessonId||a.version!==policy.packageVersion||!['pending_review','approved'].includes(a.status)||!Number.isFinite(a.submittedAt)||!nonempty(a.answers?.[request.activityId]))return unavailable('saved-attempt-not-eligible');
 const pkgs=packages.filter(p=>p.id===a.packageId&&p.version===a.version&&p.digest===policy.packageDigest);
 if(pkgs.length!==1)return unavailable('package-version-mismatch');
 const p=pkgs[0];
 const l=p.source?.lessons?.find(l=>l.id===a.lessonId);
 const q=l?.activities?.find(q=>q.id===request.activityId);
 if(l?.module!=='writing'||l.cefr_target!==task.level||q?.type!=='extended_response'||q.prompt!==task.prompt)return unavailable('task-version-mismatch');
 const snapshot={activityId:request.activityId,draftId:a.id,taskVersion:a.version,sourceVersion:p.digest,rubricVersion:'SLE-WRI-R1',
  draft:a.answers[request.activityId],task:q.prompt,requirements:[...task.requirements],sources:[],
  ownershipVerified:true,saved:true,consent:true,providerEligible:true,responseLanguage:request.responseLanguage==='vi'?'vi':'en'};
 return {status:'resolved',snapshot};
}
// Read only from the active account repository. No save, grade write, cache write or automatic retry.
// Re-read after asynchronous AI: reject changed/deleted submissions or policy revocation.
export async function reviewSourceFreeSavedWriting(readOwned,readPolicy,request,provider){
 try{
  const read=async()=>{const {attempts,packages}=await readOwned();return resolveSourceFreeSavedWriting(attempts,packages,request,await readPolicy())};
  const first=await read();
  if(first.status!=='resolved')return first;
  if(!provider?.available)return unavailable('provider-unavailable');
  const prepared=prepareFormativeReview(first.snapshot);
  if(prepared.status!=='prepared')return prepared;
  const result=await provider.generate(prepared.request);
  const latest=await read();
  if(latest.status!=='resolved'||JSON.stringify(latest.snapshot)!==JSON.stringify(first.snapshot))return unavailable('saved-context-changed');
  return validateFormativeReview(prepared,result);
 }catch{return unavailable('review-unavailable')}
}
