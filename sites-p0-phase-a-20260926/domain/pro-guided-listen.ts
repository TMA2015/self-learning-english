// Academic Design PASS: SLE-PRO-A2-03-BROWSER-VOICE-DELTA-R1.
// Optional guided practice only; no persisted grades or learning evidence.
export const proGuidedListen={
 id:'PRO-A2-03-GUIDED-LISTEN-01',lessonId:'PRO-A2-03',evidence_weight:0,relatedSourceIds:[],
 options:['/t/','/d/','/ɪd/'],
 items:[
  {id:'PRO-A2-03-GUIDED-LISTEN-01-A',word:'stayed',key:'/d/',feedback:'Stayed ends in /d/. Stay ends in a voiced vowel sound. There is no extra syllable.'},
  {id:'PRO-A2-03-GUIDED-LISTEN-01-B',word:'laughed',key:'/t/',feedback:'Laughed ends in /t/. Laugh ends in voiceless /f/. There is no extra syllable.'},
  {id:'PRO-A2-03-GUIDED-LISTEN-01-C',word:'ended',key:'/ɪd/',feedback:'Ended has an extra syllable /ɪd/. End ends in /d/.'},
  {id:'PRO-A2-03-GUIDED-LISTEN-01-D',word:'hoped',key:'/t/',feedback:'Hoped ends in /t/. Hope ends in voiceless /p/. There is no extra syllable.'},
  {id:'PRO-A2-03-GUIDED-LISTEN-01-E',word:'decided',key:'/ɪd/',feedback:'Decided has an extra syllable /ɪd/. Decide ends in /d/.'},
  {id:'PRO-A2-03-GUIDED-LISTEN-01-F',word:'lived',key:'/d/',feedback:'Lived ends in /d/. Live (the verb, pronounced /lɪv/) ends in voiced /v/. There is no extra syllable.'}
 ]
} as const;
export type Ending=typeof proGuidedListen.options[number];
export function canCheckGuidedSound(status:string,choice:Ending|null,checked:Ending|null):boolean{
 return status==='finished'&&choice!==null&&proGuidedListen.options.includes(choice)&&checked===null;
}
