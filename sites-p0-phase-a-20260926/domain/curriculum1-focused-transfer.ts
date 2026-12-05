// Exact approved staging a4dab30cca11a2ce378a6ced32e270a7c647a467;
// receipt 3a1c028c550eafe28e5f32859308963e852d2b6b. Source teaching remains in the versioned lesson.
export type FocusedTransfer={id:string;lessonId:string;prompt:{en:string;vi:string};feedback:string;criteria:readonly string[];maxScore:number;proficiencyWeight:number;oralProficiencyWeight:number;fields:readonly string[]};
export const focusedGrammarTransfers:readonly FocusedTransfer[]=[
  {
    "id": "A2-U06-TRANSFER-01",
    "lessonId": "GRA-A2-12",
    "prompt": {
      "en": "Independent notice: Community craft room — Visitors must book a place before coming. Wet paint must stay on the drying shelf until a staff member says it is ready. No drinks near the worktables. Aprons are provided; you may bring your own. Problem: Sam has not booked, wants to carry a wet painting home immediately, and has a drink. Write 4–5 short sentences to Sam: explain the booking and drying rules; explain the drink restriction and whether an apron is necessary; suggest a feasible next action. Use must/have to, mustn't, don't have to, and should or could where appropriate. Do not invent available spaces or permission.",
      "vi": "Viết 4–5 câu ngắn giải thích quy định đặt chỗ, chờ tranh khô, đồ uống, tạp dề và đề xuất bước tiếp theo."
    },
    "feedback": "Feedback model (reveal after independent attempt; other valid phrasings accepted): \"You have to book before you go. You must leave the wet painting on the shelf until a staff member says it is ready. You mustn't take drinks near the worktables. You don't have to bring your own apron. You should ask a staff member about booking and when you can collect the painting.\" Repair: if \"mustn't bring an apron\", distinguish optional from forbidden; if \"could take it home now\", point to the drying rule and ask for a safe alternative. Retake with own phrasing; don't require copying model.",
    "criteria": [
      "rule/permission fidelity",
      "functional modal form and meaning",
      "feasible advice"
    ],
    "maxScore": 6,
    "proficiencyWeight": 0,
    "oralProficiencyWeight": 0,
    "fields": [
      "Your advice"
    ]
  },
  {
    "id": "A2-U07-TRANSFER-01",
    "lessonId": "GRA-A2-09",
    "prompt": {
      "en": "Independent card: Maya has never entered a school cooking competition. She made bread at home last Saturday. She has already written a recipe, but she has not chosen a photo yet. Imagine you are Maya. Write a 2–3 sentence introduction about the experience and dated event. Then write three short interview questions and your answers: one with ever, one asking when the bread was made, and one asking whether the photo has been chosen yet. Use only the fictional card.",
      "vi": "Giới thiệu ngắn về trải nghiệm và mốc quá khứ, rồi tự viết ba cặp hỏi–đáp về trải nghiệm, thời điểm làm bánh và ảnh chưa chọn. Không thêm thông tin thật của bản thân."
    },
    "feedback": "Feedback model (after attempt): \"I've never entered a school cooking competition. I made bread at home last Saturday. I've already written a recipe.\" / \"Have you ever entered a school cooking competition?\" \"No, I haven't.\" / \"When did you make bread?\" \"I made it last Saturday.\" / \"Have you chosen a photo yet?\" \"No, I haven't.\" Other grammatical equivalent answers accepted. Repair: if \"I have made bread last Saturday\", underline the finished time and change to past simple; if the learner claims Maya has never cooked, restrict the negative experience to the competition. Revise the affected lines and resubmit. Written practice, not observed oral proficiency.",
    "criteria": [
      "experience/date/status fidelity",
      "meaningful question and answer coverage",
      "tense/auxiliary/participle accuracy at A2"
    ],
    "maxScore": 6,
    "proficiencyWeight": 0,
    "oralProficiencyWeight": 0,
    "fields": [
      "Introduction",
      "Question and answer 1",
      "Question and answer 2",
      "Question and answer 3"
    ]
  }
];
export const focusedB2={
  "lessonId": "VOC-B2-01",
  "expectedOriginal": {
    "prompt": {
      "en": "A sports equipment library reports increased borrowing after changing its membership form. Write a cautious evaluation with one alternative explanation, one limitation and one stronger comparison.",
      "vi": ""
    },
    "criteria": "Use at least two evidence-aware chunks, distinguish observation from cause, name a relevant limit and propose a feasible comparison.",
    "model": {
      "en": "The records establish that borrowing increased during the observed period. A possible alternative explanation is the start of the sports season. The figures do not necessarily imply better access for all members. Comparable branches or periods, with similar seasonal conditions, would help test the change.",
      "vi": "Hồ sơ xác nhận lượt mượn tăng trong giai đoạn quan sát. Một cách giải thích khác có thể là mùa thể thao bắt đầu. Số liệu không nhất thiết cho thấy mọi thành viên dễ tiếp cận hơn. Các chi nhánh hoặc giai đoạn tương đương với điều kiện mùa vụ giống nhau sẽ giúp kiểm tra thay đổi."
    }
  },
  "appendPrompt": "Write for the library committee. After your cautious evaluation, quote one stance phrase from your own text and compare it with a stronger alternative (for example, suggests versus proves). Explain in one or two sentences why your choice fits the available evidence and the audience.",
  "appendVietnamese": "Sau đoạn đánh giá, trích một cụm thể hiện lập trường trong bài của em, so sánh với cách nói mạnh hơn và giải thích vì sao cách chọn phù hợp với bằng chứng và người đọc.",
  "appendFeedback": "the justification accurately explains the difference in commitment and connects the chosen phrase to the limited evidence and formal audience; more than one defensible choice is possible. Existing model is preserved, with this illustrative addition after attempt: \"I used 'do not necessarily imply' rather than 'prove' because the figures establish a change in borrowing, not its cause or universal access. The committee needs a measured claim before deciding how to investigate.\" Repair: if a learner chooses a strong claim of causation, identify missing comparison and have them replace and justify their own wording. Do not demand specific vocabulary when an equivalent achieves the same effect.",
  "criteria": [
    "evidence-aware evaluation",
    "suitable stance/register",
    "justified contrast with alternative"
  ],
  "maxScore": 6,
  "proficiencyWeight": 0,
  "oralProficiencyWeight": 0
};
export const focusedTransferAnchors={"0":"no relevant achievement on that criterion despite available task evidence","1":"partly meets it or a repairable material error","2":"meets the stated criterion with observable evidence"};
export function focusedTransferComplete(fields:readonly string[],expected:number):boolean{return Number.isInteger(expected)&&expected>0&&fields.length===expected&&fields.every(f=>typeof f==='string'&&f.trim().length>0);}
export function focusedB2Task(original:typeof focusedB2.expectedOriginal):FocusedTransfer|null{
 if(original.prompt.en!==focusedB2.expectedOriginal.prompt.en||original.prompt.vi!==focusedB2.expectedOriginal.prompt.vi||original.criteria!==focusedB2.expectedOriginal.criteria||original.model.en!==focusedB2.expectedOriginal.model.en||original.model.vi!==focusedB2.expectedOriginal.model.vi)return null;
 return {id:'VOC-B2-01-focused-transfer',lessonId:focusedB2.lessonId,prompt:{en:original.prompt.en+' '+focusedB2.appendPrompt,vi:focusedB2.appendVietnamese},feedback:original.model.en+'\\n\\n'+focusedB2.appendFeedback,criteria:focusedB2.criteria,maxScore:focusedB2.maxScore,proficiencyWeight:focusedB2.proficiencyWeight,oralProficiencyWeight:focusedB2.oralProficiencyWeight,fields:['Your evaluation','Your stance justification']};
}
