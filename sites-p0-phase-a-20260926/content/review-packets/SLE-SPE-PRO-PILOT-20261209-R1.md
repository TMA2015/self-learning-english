# SLE-SPE-PRO-PILOT-20261209-R1

**Academic review packet — DRAFT / NOT IMPORT READY**

## 1. Baseline and scope

- Owner roadmap: 2026-12-08, Issue #112 comment 7521595940. Upgrade Speaking Preparation and Pronunciation through meaningful scenario/dialogue and verified audio, not unvalidated oral scoring.
- Governing sources: SLE-MASTER-001 v3.0.0 and SLE-ACADEMIC-001 v1.0.0, both dated 02/12/2026; current Curriculum Framework v1.0 and other current permanent academic references. Report the actual selected source headers. NotebookLM reviews academic content only, not code, release or audio playback.
- Exact source: repository TMA2015/self-learning-english, main a69f6150b6a372e527951a368c275c0cff3a6364; `sites-p0-phase-a-20260926/content/active-curriculum.json` Git blob 480b0db42bab0345b284f590a8899d972b17b053, Curriculum 1.36.0. Existing lesson IDs and objective IDs below are preserved in the proposed successor version. No historic record is to be changed, regraded or reinterpreted as oral evidence.
- Source inventory: SPE-A1-01 introductions (4 MCQ + 1 open), SPE-A2-01 routine (1+1), SPE-A2-02 request help (4+1), SPE-B1-01 opinion (1+1), SPE-B1-02 comparison (5+1), SPE-B1-03 problem/solution (5+1); PRO-A2-01 vowel contrast (2+1), PRO-A2-02 word stress (4+1), PRO-A2-03 -ed (5+1), PRO-B1-01 sentence stress (5+1), PRO-B1-02 intonation (5+1). Total 11 lessons: 41 objective written MCQs and 11 open tasks. Source keys: 38 A, 2 B, 1 C. This is a source-order observation, not proof of actual UI option order or of every item's validity. Existing Pronunciation audio inventory: all five IDs present in `content/pronunciation-audio.json`; all five paths APPROVED in `content/audio-rights-register.json`. This packet reviews two lessons only.
- Existing contract: Speaking objective tags are preparation knowledge only; Pronunciation objective tags are written sound awareness only. Open practice and new guided groups have evidence_weight 0, no change to old attempt score/evidence or oral proficiency. No new AI, microphone requirement, storage, renderer, CEFR scoring, auditory assessment or audio production. Audio model is not a blind stimulus.
- Pilot design: independent teaching/model → existing independent objective practice (revised cues and distractors) → keyword/speak-aloud or listen/repeat task → optional post-submit guided practice → new transfer, self-check. Existing version-bound item numbering, score denominator and data history remain intact. The open task is not automatically graded. Proposed content below is complete for the two changes; untouched rubric, IDs, mode, tags, recording permissions and source audio remain as before. UI implementation and exact rendering will be checked after academic acceptance; owner acceptance of pilot direction before scaling.

## 2. SPE-A2-02 — Explain a simple problem and ask for help

### 2.1 Current lesson and reason for delta

Current estimated minutes 16. Existing objectives: state a simple problem clearly; add one useful detail or reason; make a polite request; give a connected spoken response without reading a full script. Existing teaching example: cannot find Room 18; club starts in ten minutes; ask for directions. Existing Q1 asks for a clear science-room problem, Q2 repeats the Room 18 request, Q3 tests ordering problem/detail/request, Q4 uses the club-start reason. All four source keys A. Q5 school activity / cannot find correct room / problem, detail, request; optional recording; no automatic oral score. Proposed delta below retains the instructional goals but replaces the model and independent questions to reduce direct cues, adds a realistic reciprocal exchange and transfer, and retains school-room open task as a distinct situation. No need for personal data or real microphone.

### 2.2 Exact proposed teaching content (English)

**Situation.** You need help at a sports centre. The person you ask does not know what has happened. Begin with the problem, add a detail that helps the person understand, and make a specific polite request. You may need to respond to a follow-up question; listen to or read the whole exchange before you plan your reply. These are fictional situations.

**Useful language.** Start politely with “Excuse me.” Say what is wrong: “I can't …” or “There is a problem with …”. Give a relevant detail: “I tried …” or “I need … because …”. Ask clearly: “Could you help me …?” or “Could you tell me …?” If a person asks for more information, answer the question before repeating your request. You can say “Thank you” when the person offers help. A different order can also be natural; the aim is for the listener to understand the problem and the request, not to memorise a fixed script.

**Independent worked model — A locker that will not open.**

- Visitor: Excuse me. I can't open my locker.
- Staff member: Have you tried the key again?
- Visitor: Yes, I have. My bag is inside. Could you help me open it, please?
- Staff member: Of course. I'll come with you.
- Visitor: Thank you.

The first turn tells the listener what is wrong. The second visitor turn answers the question, adds a useful detail and asks for a specific action. “Could you …?” is a polite way to ask. The final thanks acknowledges the offer. This is a text model, not an audio conversation and not a scored response. Try reading the two roles aloud if you wish.

**Plan in keywords.** Think of a problem, one useful detail, and an action you need. Try saying your message without looking at a complete script. If someone asks a question, respond with a short relevant answer. Do not share your address, phone number or other private details. You do not need to record yourself.

**Vietnamese support:** Khi cần giúp đỡ, hãy chào lịch sự, nêu vấn đề, thêm một chi tiết hữu ích rồi nói rõ muốn người nghe giúp gì. Trả lời câu hỏi phụ trước khi nhắc lại yêu cầu. “Could you …?” là cách nhờ giúp lịch sự. Ghi từ khóa, tự luyện nói; không bắt buộc ghi âm hay cung cấp thông tin riêng tư.

### 2.3 Proposed independent written questions (replace four existing MCQs in a forward-only version)

All retain type single_choice, evidence_weight 1 **only for objective preparation knowledge**. Keys in source order B/D/A/C. Feedback shown after submission. None is an oral task. Do not place the answer-bearing items in the teaching model or guided pre-submit view.

**SPE-A2-02-Q1 — `speaking.task_response`**

You are at a station. The ticket machine has taken your money but has not printed a ticket. Which opening tells the staff member the problem most clearly?

A. I want to know the train times.
B. The ticket machine hasn't given me my ticket.
C. I have a ticket for the next train.
D. The station is very busy today.

Key B. B identifies the problem that needs help; A asks about a different matter, C says you already have a ticket, D describes the station without identifying the problem.

**SPE-A2-02-Q2 — `speaking.vocabulary`**

You are in an art class and need a ruler for the activity. Which request is polite and asks for the right thing?

A. Could I have a different seat, please?
B. I used a ruler yesterday.
C. You must finish the drawing now.
D. Could I borrow a ruler, please?

Key D. “Could I borrow …, please?” politely asks permission to use the ruler; A is polite but asks for a seat, B describes the past and C gives an instruction unrelated to the request.

**SPE-A2-02-Q3 — `speaking.organization`**

You cannot return a library book today because the library is closing early. You want to ask whether you can return it tomorrow. Which message gives a clear problem, useful detail and request in that order?

A. I can't return my book today. The library is closing early. Could I bring it back tomorrow?
B. Could I bring it back tomorrow? The library is closing early. I can't return my book today.
C. The library is closing early. Could I bring it back tomorrow? I can't return my book today.
D. I can't return my book today. Could I bring it back tomorrow? The library is closing early.

Key A. All four messages could be understandable in some contexts; A alone follows the explicitly requested order. This is a knowledge-of-organisation exercise, not a judgement that other orders are always wrong or impolite.

**SPE-A2-02-Q4 — `speaking.task_response`**

You ask a staff member to help you find your lost water bottle. Which detail would best help them look for it?

A. I usually drink water at home.
B. I bought a new notebook yesterday.
C. I left a green bottle beside the basketball court.
D. I like watching basketball.

Key C. It gives the location and a useful description; the other details do not help locate the lost bottle. The item measures selection of useful context, not grammar or oral proficiency.

### 2.4 Proposed open task (SPE-A2-02-Q5, weight 0)

Imagine you are at a school activity and cannot find the correct room. Plan three keywords: problem, useful detail, request. Speak for about 45–60 seconds or a shorter time if your message is complete. Ask a staff member politely for help. Then imagine the person asks, “Which activity are you looking for?” Answer that question and thank the person for any help. Use fictional details. You may practise without recording; optionally record if available. A keyword note can be saved as preparation. No automatic speaking, pronunciation or CEFR score.

Self-check: Did I explain the problem clearly? Did I give a detail that helps? Did I ask for a specific action politely? Did I answer the follow-up question? Do not require every check to be perfect or turn them into a score. Feedback on saved open task: “Preparation saved. You can practise aloud again. No automatic oral or CEFR score is assigned.” Preserve existing rubric ID and zero-evidence mode; do not activate AI/human assessment without the separately applicable authorization and method.

### 2.5 Optional guided sequence: SPE-A2-02-GUIDED-DIALOGUE-01 (weight 0)

After independent submission, or a genuinely separate guided mode that cannot contaminate a scored attempt, arrange a short exchange between a student and a club helper. Existing sequence interaction; no new engine. The cards have speaker labels and are deliberately presented out of order:

- s3 — Student: Yes, I have a photo of the poster. Could you show me where to go?
- s1 — Student: Excuse me. I can't find the photography club.
- s4 — Helper: Of course. I'll take you there.
- s2 — Helper: Do you have any information about the club?
- s5 — Student: Thank you!

Accepted order: s1, s2, s3, s4, s5. Specific dependency: s3 “Yes” answers s2; s4 accepts the request in s3; s5 acknowledges the offer. Other generally natural exchanges are not being graded; this is a reconstruction of these particular turns. Feedback after check: “Start with the problem. The helper asks a question; the student's ‘Yes’ answers it and introduces the request. The helper offers help, and the student thanks them.” Allow retry. Transfer: “A sports club has moved to a different building. Imagine asking a helper where to go; use your own three keywords and respond to one question.” No exact response, no score, no audio or learner-recording requirement. Related original IDs Q1–Q4; guided result cannot change any original score, attempt count, recommendation denominator or CEFR level.

## 3. PRO-A2-03 — Hear the three common -ed endings

### 3.1 Current lesson and reason for delta

Existing 16-minute lesson: recognise /t/, /d/, /ɪd/ in regular past -ed, match common verbs, practise after hearing a model. Current model explanation and examples worked/watched, played/cleaned, wanted/needed, plus picked/called/waited; existing MCQs mostly directly repeat those words, keys AAAAA. Existing Q6: listen and record worked late, played outside, wanted help, needed time; optional/unassessed if media unavailable. Retain the accurate rule, exact approved model, objective awareness only; improve guided comparison and independent transfer. No scored auditory task in this pilot.

**Audio provenance — existing approved teaching model only**

`content/pronunciation-audio.json` blob 86c83347ad771a9ded305ec8f2f183c89b3b102f, PRO-A2-03-v1.mp3, SHA-256 4047089c8461ed41d7ff0cd57632940ad57e9ce64713304a55b67d49ec4d9e00, duration 13.536 s. Source in order: worked; played; wanted; needed; worked late; played outside; wanted help; needed time. Owner final QA PASS; identical approved review hash; Kokoro-82M v1.0 / bf_emma / British English, speed 0.95. Rights register entry APPROVED (owner authorization 2026-11-01). Preserve file and manifest exactly. Prior owner media evidence is inherited for this exact model; this author has not independently listened in the current session. NotebookLM must not claim to hear/verify audio from textual source. No new audio generated, no clip timing asserted, no acoustic analysis. Teaching and rehearsal use the whole track with replay; no playback-gated auditory score. If audio cannot play, only written awareness is available. Do not repurpose labelled training models as blind listening discrimination.

### 3.2 Exact proposed teaching content (English)

**Listen and notice.** Regular past-tense -ed has three common pronunciations. It depends on the last **sound** of the base verb, not the last written letter. Listen to the model words and phrases. Notice that wanted and needed have one extra syllable, but worked and played do not.

| Ending | Rule | Teaching examples |
|---|---|---|
| /ɪd/ | After /t/ or /d/: an extra syllable | wanted, needed, waited |
| /t/ | After other voiceless sounds | worked, watched, picked |
| /d/ | After other voiced sounds (including vowels) | played, cleaned, called |

Voicing is the vibration of the vocal folds. You can gently feel the difference between /s/ and /z/ at your throat if you want. They make a useful contrast: /s/ is voiceless and /z/ is voiced. Do not press hard or strain your voice. For the -ed rule, first check for /t/ or /d/; otherwise ask whether the final sound is voiced or voiceless. The special /ɪd/ case comes first. Some speakers use a reduced vowel in the extra syllable; the three common classroom categories remain the teaching focus. Practise the sound smoothly in the whole phrase, without adding a vowel to every -ed ending. A final consonant may be less strongly released in connected speech; do not force exaggerated sounds.

**Worked examples.** Work ends in /k/, a voiceless sound, so worked takes /t/. Play ends in a voiced vowel, so played takes /d/. Need ends in /d/, so needed takes an extra syllable /ɪd/. Use the available labelled model, listen again, then say a phrase. Written examples explain the rule; they cannot show whether you personally heard or produced the sound correctly.

**Vietnamese support:** Xét âm cuối của động từ gốc, không chỉ chữ cái. Sau /t/ hoặc /d/ thêm âm tiết /ɪd/. Sau âm vô thanh khác dùng /t/, sau âm hữu thanh khác (gồm nguyên âm) dùng /d/. Nghe mẫu thật, nhắc lại tự nhiên; bài chữ chỉ kiểm tra kiến thức về quy tắc, không chấm khả năng nghe phân biệt hay phát âm.

### 3.3 Proposed independent written questions (replace five MCQs in a forward-only version)

All type single_choice, tag `pronunciation.sound_awareness`, evidence_weight 1 **written awareness only**. Source keys B/C/D/A/B. No audio verification or oral/aural evidence inferred. New target words do not repeat the teaching model or the guided cards; feedback after submission.

**PRO-A2-03-Q1** — Which regular past-tense verb normally ends in /t/?

A. opened · B. helped · C. visited · D. saved

Key B. Help ends in voiceless /p/, so helped takes /t/. Opened and saved take /d/; visited takes the extra syllable /ɪd/.

**PRO-A2-03-Q2** — Which regular past-tense verb normally ends in /d/?

A. looked · B. painted · C. agreed · D. danced

Key C. Agree ends in a voiced vowel; agreed takes /d/. Looked and danced take /t/; painted takes /ɪd/.

**PRO-A2-03-Q3** — Which regular past-tense verb normally gains an extra syllable /ɪd/?

A. closed · B. jumped · C. washed · D. invited

Key D. Invite ends in /t/, so invited adds /ɪd/. Closed takes /d/; jumped and washed take /t/.

**PRO-A2-03-Q4** — Which pair has the same normal final -ed sound?

A. fixed / kissed · B. borrowed / started · C. missed / enjoyed · D. landed / cooked

Key A. Fix ends in /ks/, whose last sound is /s/; kiss also ends in /s/. Both take /t/. The other pairs contrast /d/ with /ɪd/, /t/ with /d/, and /ɪd/ with /t/, respectively.

**PRO-A2-03-Q5** — Why does packed normally end in /t/, without an extra syllable?

A. Because every verb that ends in a written k has an extra syllable.
B. Because pack ends in voiceless /k/, not /t/ or /d/.
C. Because the word ends in a voiced vowel.
D. Because regular past verbs always end in /d/.

Key B. The rule follows the last sound of the base verb. Voiceless /k/ takes /t/, not the special /ɪd/ ending.

### 3.4 Proposed open task (PRO-A2-03-Q6, weight 0)

Listen to the exact approved model. On the first play, follow the words; notice the extra syllable in wanted and needed. On a second play, pause or replay the whole track as needed, then say each phrase aloud: worked late; played outside; wanted help; needed time. Try saying each phrase smoothly rather than reading the spelling letter by letter. Optionally record and listen to your own voice if available; recording is not required. If the model does not play, use the written rule as awareness practice only; do not claim you completed the listening/repetition task. Self-check (unscored): Which two model phrases contain an extra syllable in the past verb? Did I try the phrase after hearing it? Can I explain the rule for a new word? No automatic pronunciation or CEFR score. Feedback on saved open task: “Practice note saved. Replay the model and try again if useful. No automatic pronunciation or CEFR score is assigned.” Existing rubric ID, zero-evidence mode and recording permission unchanged; no automatic judgement of the learner's sound.

### 3.5 Optional guided sorting: PRO-A2-03-GUIDED-ED-01 (weight 0)

Use the existing card-sort interaction after independent submission or safe separate guided mode. Prompt: “Use the last sound of each base verb to sort the written past-tense forms.” Display columns /t/, /d/, /ɪd/; deliberately mixed card order.

| Card ID | Card | Key | After-check explanation |
|---|---|---|---|
| c1 | smiled | /d/ | Smile ends in voiced /l/. |
| c2 | stopped | /t/ | Stop ends in voiceless /p/. |
| c3 | shouted | /ɪd/ | Shout ends in /t/; add a syllable. |
| c4 | rained | /d/ | Rain ends in voiced /n/. |
| c5 | brushed | /t/ | Brush ends in voiceless /ʃ/. |
| c6 | added | /ɪd/ | Add ends in /d/; add a syllable. |

Feedback summary: “Check /t/ or /d/ first. If neither, the voicing of the final sound determines /t/ or /d/.” Allow retry. Transfer: “Choose one different regular past verb. Say what its final base sound is, predict its -ed ending, then try saying a short phrase. You can check a trustworthy dictionary model if available; no external service is required.” This card task measures rule practice, not listening or oral pronunciation. Related original Q1–Q5, guided weight 0, no learner history mutation or additional credit.

## 4. Academic self-check and review boundaries

- Proposed scored answers and distractors checked by author; only future version content may change. 9 revised objective items + 2 revised unscored tasks + 2 new guided groups (one sequence, one sort), total original 11 activity IDs in these lessons remain. No increase in objective denominator or new oral/aural evidence claim. Item count outside pilot unchanged.
- Question models and guided examples are separate from scored targets; taught general rules and functional language are intentionally reusable. SPE Q3 tests an explicitly specified order, not all natural dialogue possibilities. Review potential ambiguity, age/level accessibility and naturalness.
- No automatic acoustic or semantic scoring; no use of new media or external AI. Existing audio provenance and rights recorded but technical playback and exact renderer binding are outside this review. Author proposes retaining existing `GuidedInteractiveRepair` post-submit and model player; verify actual source consumer compatibility and historical pinning in engineering. A review PASS does not authorize merge, deploy or import.
- The proposed selected pilot leaves full auditory discrimination, new Speaking dialogue audio, other nine lessons and A1/B1–C2 expansion for later evidence-led work. Do not approve these future scopes by inference.

## 5. Independent review questions

1. Are the two lesson objectives, scope and examples pedagogically appropriate for A2 and consistent with the actual current permanent sources? Are the teaching models sufficient for independent practice without exposing scored answers?
2. SPE-A2-02: Are the four revised questions, keys B/D/A/C and explanations valid, plausible and level-appropriate? Is the explicit ordering constraint sufficiently clear in Q3? Is the open task coherent and safe?
3. SPE guided dialogue: Is the particular five-turn sequence uniquely justified by the wording and turn dependencies, and is its feedback accurate? Is the separate transfer useful without requiring personal data or implying oral assessment?
4. PRO-A2-03: Are the three -ed categories, exceptions/qualified pronunciation notes, and nine written/model examples accurate and accessible? Are the five new question keys B/C/D/A/B and explanations correct, including /s/ in fix, the base vowel in agree and added syllable in invite? Are the guided sorting keys and explanations valid?
5. Does the pilot clearly distinguish written awareness, verified teaching-model provenance, listening discrimination, preparation and production? Are the optional recording, fallback, practice feedback and evidence boundaries honest, with no unjustified scoring or CEFR claims?
6. Identify any required changes to the exact proposed material before implementation. Do not reopen unrelated lessons or award engineering/media/release PASS. Check consistency with the current master and academic headers; if sources are insufficient, say exactly which evidence is missing.

## 6. Required verdict format

- PACKET: SLE-SPE-PRO-PILOT-20261209-R1
- ACTUAL SELECTED BASELINE HEADERS: Master, Academic Standard, curriculum framework/other relevant permanent source versions
- Q1–Q6: PASS / REQUIRED_CHANGE / INSUFFICIENT_EVIDENCE, with reason
- SPE-A2-02: PASS / PASS_WITH_REQUIRED_CHANGES / FAIL; keys and guided sequence confirmed or corrected
- PRO-A2-03: PASS / PASS_WITH_REQUIRED_CHANGES / FAIL; keys and guided sort confirmed or corrected
- MUST_FIX: exact IDs, quotations or sections, issue and replacement direction; NONE if none
- OPTIONAL: separate nonblocking suggestions; NONE if none
- ACADEMIC_VERDICT: PASS / PASS_WITH_REQUIRED_CHANGES / FAIL
- ENGINEERING / AUDIO LISTENING QC / RELEASE: OUT_OF_SCOPE / NOT_TESTED; no permission inferred
