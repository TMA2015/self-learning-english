import {validateTeachingRating} from "./teaching-validation";
import registry from './prompts/registry.json';
import rubric from '../content/writing-rubric.json';
import {CEFR_TARGET_GUIDANCE,WRITING_STUDIO_CEFR_RUBRIC_VERSION,validCEFRWritingLevel} from '../domain/writing-studio-reference';
import {validateWritingStudioScore,WRITING_STUDIO_SCORING_VERSION} from '../domain/writing-studio-scoring';
import type {AITutor,AITutorProvider,TutorPurpose} from './contracts';
import type {EvaluationMetadata} from '../domain/ai-metadata';
import {validateRating} from './validation';
export function createTutorService(provider:AITutorProvider):AITutor{
 function invalidResponse():null{provider.reportFailure?.('invalid-response');return null}

 // Formative curriculum requests use the versioned rubric adapter directly, not the legacy prompt registry.
 async function run(purpose:Exclude<TutorPurpose,'writing-formative-review'>,input:Record<string,unknown>,context:Record<string,string>,temperature:number):Promise<EvaluationMetadata|null>{if(!provider.available)return null;const prompt=registry[purpose];if(prompt.status==='reserved')return null;const instructions=prompt.system.replace(/\{\{(\w+)\}\}/g,(_,key)=>context[key]??'');try{const result=await provider.generate({schemaVersion:1,purpose,promptVersion:prompt.version,instructions,input,temperature});return result?{provider:result.provider,model:result.model,promptId:purpose,promptVersion:prompt.version,timestamp:new Date().toISOString(),structuredResult:result.result}:null}catch{return null}}
 return {available:provider.available,async teachWriting(text,task,context){const evaluation=await run("writing-teaching",{task,studentWriting:text,learnerContext:context},{},0);if(!evaluation)return null;const rating=validateTeachingRating(evaluation.structuredResult,text);return rating?{...rating,evaluation:{...evaluation,structuredResult:rating}}:invalidResponse()},async evaluateWriting(text,task){const evaluation=await run('writing-evaluation',{task,studentWriting:text},{criteria:rubric.criteria.join(', ')},0);if(!evaluation)return null;const rating=validateRating(evaluation.structuredResult,text);if(!rating)return invalidResponse();return {...rating,evaluation:{...evaluation,structuredResult:rating}}},async coach(stage,task,answer,learnerContext){if(stage==='cefr-writing'&&!validCEFRWritingLevel(learnerContext?.targetCEFR))return invalidResponse();const evaluation=await run(stage==='foundation-writing'?'foundation-writing-review':stage==='brainstorm'?'brainstorming-coaching':stage==='revision'?'revision-coaching':stage==='cefr-writing'?'cefr-writing-coaching':stage==='any-topic'?'any-topic-writing':'feedback',{stage,task,studentAnswer:answer,learnerContext,...(['any-topic','cefr-writing','foundation-writing'].includes(stage)?{responseLanguage:learnerContext?.responseLanguage==='vi'?'vi':'en'}:{})},{task,stage,...(stage==='cefr-writing'&&validCEFRWritingLevel(learnerContext?.targetCEFR)?{targetLevel:learnerContext.targetCEFR,levelGuidance:CEFR_TARGET_GUIDANCE[learnerContext.targetCEFR]}:{})},.3);if(!evaluation)return null;const raw=evaluation.structuredResult;if(!raw||typeof raw!=='object')return invalidResponse();const r=raw as Record<string,unknown>;if(typeof r.summary!=='string'||(stage==='foundation-writing'? !['strengths','improvements'].every(k=>Array.isArray(r[k])&&(r[k] as unknown[]).every(x=>typeof x==='string')) : typeof r.exercise!=='string'||!['strengths','improvements','tags'].every(k=>Array.isArray(r[k])&&(r[k] as unknown[]).every(x=>typeof x==='string'))))return invalidResponse();if(stage==='foundation-writing'){
  const submitted=answer&&typeof answer==='object'&&!Array.isArray(answer)?answer as Record<string,unknown>:null;
  const text=typeof submitted?.text==='string'?submitted.text:'';
  const strengths=r.strengths as string[],improvements=r.improvements as string[];
  const quotes=r.quotes,questions=r.questions;
  const allowedFixtures:Record<string,readonly string[]>={
    'FW-U01':['FW-U01-A','FW-U01-B','FW-U01-T'],
    'FW-U02':['FW-U02-A','FW-U02-B','FW-U02-T'],
    'FW-U03':['FW-U03-A','FW-U03-B','FW-U03-T'],
    'FW-U04':['FW-U04-A','FW-U04-B','FW-U04-T'],
    'FW-U05':['FW-U05-A','FW-U05-B','FW-U05-T'],
    'FW-U06':['FW-U06-A','FW-U06-B','FW-U06-T'],
    'FW-U07':['FW-U07-A','FW-U07-B','FW-U07-T'],
    'FW-U08':['FW-U08-A','FW-U08-B','FW-U08-T'],
    'FW-U09':['FW-U09-A','FW-U09-B','FW-U09-T'],
    'FW-U10':['FW-U10-B','FW-U10-T'],
    'FW-U11':['FW-U11-B','FW-U11-T'],
    'FW-U12':['FW-U12-B','FW-U12-T'],
  };
  const unitId=typeof submitted?.unitId==='string'?submitted.unitId:'';
  if(!Object.hasOwn(allowedFixtures,unitId)||
     !allowedFixtures[unitId].includes(String(submitted?.fixtureId))||
     text.length<20||text.length>7000||r.scores!==null||r.level!==null||
     typeof r.summary!=='string'||!r.summary.trim()||
     strengths.length>2||improvements.length>2||
     !Array.isArray(quotes)||quotes.length>3||
     !quotes.every(q=>typeof q==='string'&&q.length>0&&text.includes(q))||
     !Array.isArray(questions)||questions.length<1||questions.length>2||
     !questions.every(q=>typeof q==='string'&&q.trim().length>0)||
     typeof r.nextAction!=='string'||!r.nextAction.trim())return invalidResponse();
  return {...evaluation,structuredResult:{
    summary:r.summary,strengths,improvements,quotes,questions,nextAction:r.nextAction,
    scores:null,level:null,canEstimateLevel:false,
  }};
 }
 if(stage==='cefr-writing'||stage==='any-topic'){
  const selected=learnerContext?.targetCEFR;
  const submitted=answer&&typeof answer==='object'&&!Array.isArray(answer)?answer as Record<string,unknown>:null;
  const draft=submitted?.draft;
  if(typeof draft!=='string'||(stage==='cefr-writing'&&!validCEFRWritingLevel(selected)))
    return invalidResponse();
  const scored=validateWritingStudioScore(r,draft);
  if(!scored)return invalidResponse();
  return {...evaluation,structuredResult:{
    ...scored,
    framework:stage==='cefr-writing'?'cefr':'general',
    ...(stage==='cefr-writing'?{targetCEFR:selected,rubricVersion:WRITING_STUDIO_CEFR_RUBRIC_VERSION}:
    {rubricVersion:WRITING_STUDIO_SCORING_VERSION}),
    // Six criterion marks represent this response ONLY, never learner CEFR proficiency.
    level:null,canEstimateLevel:false,
  }};
 }
 return {...evaluation,structuredResult:{summary:r.summary,strengths:(r.strengths as string[]).slice(0,3),improvements:(r.improvements as string[]).slice(0,3),exercise:r.exercise,tags:r.tags,corrections:[],scores:stage!=='revision'&&r.scores&&typeof r.scores==='object'&&Object.values(r.scores).every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=10)?r.scores:null}}}};
}

