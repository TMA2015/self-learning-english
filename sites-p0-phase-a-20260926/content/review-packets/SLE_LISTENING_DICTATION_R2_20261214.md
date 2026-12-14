# SLE Listening Dictation R2 — Academic Review Packet

Packet ID: SLE-LIS-DICTATION-R2-20261214
Status: AUTHORING DRAFT / independent academic review required; not implemented, not released.
Base: main f3c80817d4ab567ba34860a0f50a205c07817f76 (PR #280 released 14 December 2026). Source: `sites-p0-phase-a-20260926/content/foundation-audio.json` at that exact commit; all 23 remaining LIS IDs in its 33-entry manifest. Previous 10 Dictation lessons are outside review scope; inherit their accepted content and behavior. No changes to scored questions, answers, scripts, audio, rights, curriculum version, learner data or CEFR evidence.

## Review scope and proposed learning experience

Optional post-submission bottom-up sound–spelling practice with existing original audio and exact authorized transcript; not a new lesson, scored comprehension assessment or proficiency evidence. Learner may choose Light (subset) or Extra practice (all proposed gaps). Full recording remains available; for longer recordings provide learner-controlled whole-track seek/replay if technically supported, without presenting approximate positions as exact segments. Monologue, inline speaker-labelled dialogue, and multiline dialogue must preserve original wording and structural labels. Do not mask labels, names, or punctuation; review target choices and density for actual level, context, and length. Light is a true subset of Extra. The full source is shown below with placeholders; replacing each placeholder by its exact key reconstructs the original manifest text character-for-character. No new speech or script is proposed. Runtime must derive display/key from the post-scoring authorized transcript, use only reviewed positional metadata, guard against source drift, and not expose answers pre-submit. Exact-word checking is literal orthographic practice, case-insensitive with boundary punctuation/apostrophe normalization; no paraphrase or semantic scoring, no points, storage, AI or CEFR credit. Feedback shows the correct word after checking and offers retry; retain existing R1 attempt/transcript separation and fallback.

Audio alignment is NOT_TESTED for these 23. Manifest SHA/duration are provenance, not evidence of acoustic cut quality. Independent per-turn/segment playback and repeat are disabled unless exact MP3 SHA, duration, boundaries and full segment listening are validated. Do not guess cuts from word counts, punctuation, speaker tags or silence alone. The approved R1 fixed cuts and pilot controls are unchanged. Engineering will separately verify actual media integrity, authorized transcript path, browser interaction and no scored data writes. For B2–C2, especially 2–3 minute recordings, review whether the proposed sparse full-track task is genuinely usable; suggest focused staged practice where needed, not unverified clip timings.

## Review questions (against current permanent project baselines)

1. Does optional post-submit exact-word dictation serve the intended sound–spelling/decoding purpose across A1–C2 without overstating listening proficiency? Distinguish level suitability from CEFR certification.
2. For EVERY listed lesson and gap, check exact key, context, clarity, level and educational value, including names, speaker labels, contractions and orthographic ambiguity. List required corrections by ID and gap number with replacement source word/anchor or removal. Do not rewrite the original transcript.
3. Review Light/Extra progression and density per lesson; are targets distributed meaningfully, not excessively clustered or burdensome? For lengthy B2–C2 recordings, assess the full-track fallback and identify any required usability/scaffolding change. No invented audio timestamps.
4. Review transcript authorization, source drift protection, literal feedback and no-score/no-storage boundary. Are any required safeguards missing?
5. Review rollout readiness: specify which lessons can proceed to engineering after reconciliation and which need changes or evidence. Independent clip alignment/acoustic verification, runtime integration, implementation QA, device testing and release are outside this academic verdict.

## Required verdict format

- PACKET_ID; BASELINE_SOURCES_VERIFIED (names/versions, gaps in evidence).
- ACADEMIC_VERDICT: PASS / PASS_WITH_REQUIRED_CHANGES / NO_GO.
- Q1–Q5: verdict and concise rationale; explicit per-lesson coverage for all 23 IDs (PASS / REQUIRED_CHANGE / HOLD).
- MUST_FIX: lesson ID, gap ID, exact correction and rationale; NONE if none. Distinguish OPTIONAL improvements.
- ROLLOUT_ELIGIBILITY: exact lesson IDs; whole-track only until exact segment acoustic verification. Separate Academic verdict from engineering/media/deploy authorization.

## Inventory

23 lessons · 122 Light gaps · 231 Extra gaps. Counts describe this proposal only, not quality or CEFR coverage.

| Lesson | Light | Extra |
|---|---:|---:|
| LIS-A1-01 | 4 | 7 |
| LIS-A1-02 | 3 | 6 |
| LIS-A1-04 | 4 | 7 |
| LIS-A1-06 | 4 | 7 |
| LIS-A2-02 | 5 | 9 |
| LIS-A2-05 | 5 | 9 |
| LIS-A2-07 | 5 | 9 |
| LIS-B1-02 | 5 | 10 |
| LIS-B1-03 | 5 | 9 |
| LIS-B1-06 | 5 | 9 |
| LIS-B1-08 | 5 | 9 |
| LIS-B2-01 | 6 | 12 |
| LIS-B2-02 | 6 | 11 |
| LIS-B2-03 | 6 | 11 |
| LIS-B2-04 | 6 | 11 |
| LIS-C1-01 | 6 | 12 |
| LIS-C1-02 | 6 | 12 |
| LIS-C1-03 | 6 | 12 |
| LIS-C1-04 | 6 | 12 |
| LIS-C2-01 | 6 | 12 |
| LIS-C2-02 | 6 | 11 |
| LIS-C2-03 | 6 | 12 |
| LIS-C2-04 | 6 | 12 |

## LIS-A1-01

Original MP3: `/foundation-audio/LIS-A1-01-v2.mp3` · 25.632 s · SHA-256 `99e89bc0ec02c91732b3b265447012841199b52da84db79615f33576bc73dd29`

Light: G01, G03, G05, G07 (4); Extra: all 7 gaps.

### Exact source with proposed Extra gaps

Teacher: Hello, students. Here is a [G01] about the photography club. The club meets this [G02] in Room 12. The meeting starts at four o'clock and [G03] at five. Please bring a [G04] and your phone or camera if you have one. You do not need to bring [G05]. The club will provide [G06] and photo cards. New students should arrive ten minutes [G07] to write their names on the club list. If you cannot come this week, the next meeting is on Thursday the fourteenth.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **message** · offset 36 · token 6 · Light
- G02: **Thursday** · offset 92 · token 15
- G03: **finishes** · offset 152 · token 25 · Light
- G04: **pencil** · offset 185 · token 31
- G05: **money** · offset 259 · token 47 · Light
- G06: **paper** · offset 288 · token 52
- G07: **early** · offset 350 · token 62 · Light

---

## LIS-A1-02

Original MP3: `/foundation-audio/LIS-A1-02-v1.mp3` · 23.52 s · SHA-256 `d12a2d350f04199ddfe918cdd5072bfcaf5489171aaab4738c8d74da1d3af23d`

Light: G01, G03, G05 (3); Extra: all 6 gaps.

### Exact source with proposed Extra gaps

Teacher: Hello, class. Here is a quick [G01] for Thursday's English club. We usually meet in Room 7, but another class needs that room this week. Please go to Room 14 [G02]. The club still [G03] at four o'clock and finishes at five. Bring your English [G04] and a pencil. You do not need your course book because I will give you a short reading [G05]. Please [G06] five minutes early so we can begin on time.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **change** · offset 39 · token 7 · Light
- G02: **instead** · offset 168 · token 29
- G03: **starts** · offset 192 · token 33 · Light
- G04: **notebook** · offset 256 · token 44
- G05: **sheet** · offset 352 · token 63 · Light
- G06: **arrive** · offset 366 · token 65

---

## LIS-A1-04

Original MP3: `/foundation-audio/LIS-A1-04-v1.mp3` · 22.025 s · SHA-256 `dd339af00334eb78d6474b6f83a839830d0afa646e86eaeb4cfa21a8e042c59f`

Light: G01, G03, G05, G07 (4); Extra: all 7 gaps.

### Exact source with proposed Extra gaps

A new [G01] lives in the flat above ours. Their [G02] is called Mia. She is twelve years old, and she moved here last week. Mia likes [G03] animals, but she doesn't like playing [G04]. On Tuesday, she showed me a [G05] of a little fox. It was beautiful. We are going to the [G06] together on Friday afternoon. I want to show her the big trees behind the [G07]. She also wants to meet my little sister, who loves drawing too.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **family** · offset 6 · token 2 · Light
- G02: **daughter** · offset 49 · token 10
- G03: **drawing** · offset 138 · token 27 · Light
- G04: **football** · offset 184 · token 34
- G05: **picture** · offset 222 · token 41 · Light
- G06: **playground** · offset 285 · token 54
- G07: **swings** · offset 370 · token 69 · Light

---

## LIS-A1-06

Original MP3: `/foundation-audio/LIS-A1-06-v1.mp3` · 22.2 s · SHA-256 `91f736e9934476b44df0f4ab59eb2b381326bb144acd4475dcfa91e0fbe5bac6`

Light: G01, G03, G05, G07 (4); Extra: all 7 gaps.

### Exact source with proposed Extra gaps

Good [G01], everyone. The school music room is open for a short song [G02] this Saturday. Please come to Music Room 2 at [G03] o'clock. We will practise two easy [G04]. Bring a [G05]. You do not need to bring an instrument because our school has [G06] and keyboards. The workshop ends at twelve o'clock. To join, write your name on the music list near the [G07] by Friday.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **morning** · offset 5 · token 1 · Light
- G02: **workshop** · offset 71 · token 13
- G03: **eleven** · offset 126 · token 22 · Light
- G04: **songs** · offset 168 · token 29
- G05: **pencil** · offset 183 · token 32 · Light
- G06: **drums** · offset 253 · token 45
- G07: **office** · offset 363 · token 65 · Light

---

## LIS-A2-02

Original MP3: `/foundation-audio/LIS-A2-02-v2.mp3` · 45.84 s · SHA-256 `dc8ddb20211e05be2fdc86ffdb419582268255861f67aeb6f96dd1892b4671e3`

Light: G01, G03, G05, G07, G09 (5); Extra: all 9 gaps.

### Exact source with proposed Extra gaps

Emma: Hi Ben. I'm calling about our science [G01] trip on Saturday. The bus was going to leave school at nine, but the [G02] has changed the time. It will leave at nine thirty now, so please meet at the school [G03] at nine fifteen. Ben: Okay. Do we still need to bring lunch? Emma: Yes. The museum café is closed for [G04], so bring a [G05] lunch. The school will provide [G06]. Ben: Do we need money for the ticket? Emma: No, the teacher has already paid for the [G07]. You only need money if you want to buy something in the [G08] shop. Ben: What time will we get back? Emma: Around three forty-five. Also, if your [G09] change and you cannot come, tell Ms Brown by Friday at twelve.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **museum** · offset 44 · token 8 · Light
- G02: **driver** · offset 120 · token 23
- G03: **gate** · offset 212 · token 41 · Light
- G04: **repairs** · offset 319 · token 62
- G05: **packed** · offset 339 · token 66 · Light
- G06: **water** · offset 377 · token 72
- G07: **tickets** · offset 469 · token 90 · Light
- G08: **gift** · offset 534 · token 103
- G09: **plans** · offset 623 · token 119 · Light

---

## LIS-A2-05

Original MP3: `/foundation-audio/LIS-A2-05-v1.mp3` · 36.125 s · SHA-256 `efa886aaa4e9b952e318d35b34035436a4fb2787a017333773472733f43cf894`

Light: G01, G03, G05, G07, G09 (5); Extra: all 9 gaps.

### Exact source with proposed Extra gaps

Hello, this is a [G01] about the children's art [G02] at the town hall. The exhibition opens on Saturday morning, but please note that the opening time has [G03]. The doors will open at half past ten, not ten o'clock, because the artists need extra time to [G04] their work. You can still visit until four in the afternoon. [G05] is free, and families are welcome. Please use the side [G06] while the front steps are being [G07]. If you would like to take [G08], ask an [G09] first. Some of the young artists do not want pictures of their work posted online. We hope to see you there.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **reminder** · offset 17 · token 4 · Light
- G02: **exhibition** · offset 51 · token 9
- G03: **changed** · offset 164 · token 28 · Light
- G04: **arrange** · offset 267 · token 47
- G05: **Entry** · offset 336 · token 59 · Light
- G06: **entrance** · offset 397 · token 70
- G07: **repaired** · offset 438 · token 77 · Light
- G08: **photographs** · offset 474 · token 84
- G09: **organiser** · offset 494 · token 87 · Light

---

## LIS-A2-07

Original MP3: `/foundation-audio/LIS-A2-07-v1.mp3` · 25.15 s · SHA-256 `04937096a911d5db09b470e97e459ded6e973c970a2ba388a6274883bf82064e`

Light: G01, G03, G05, G07, G09 (5); Extra: all 9 gaps.

### Exact source with proposed Extra gaps

Hi! Can you help me choose something to do this [G01]? The zip on my school bag is [G02], and I'd rather [G03] the bag than buy a new one. I can only go out on Sunday [G04], after two. My aunt can come with me. I'd like to be [G05] because the weather might be [G06]. I don't mind making a small [G07], but I don't want to pay a [G08] entry fee. Could you tell me which event would be useful? And please let me know if they can [G09] fix the bag.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **weekend** · offset 48 · token 10 · Light
- G02: **broken** · offset 85 · token 18
- G03: **repair** · offset 108 · token 22 · Light
- G04: **afternoon** · offset 171 · token 37
- G05: **indoors** · offset 234 · token 50 · Light
- G06: **rainy** · offset 271 · token 56
- G07: **donation** · offset 306 · token 63 · Light
- G08: **fixed** · offset 342 · token 71
- G09: **definitely** · offset 441 · token 91 · Light

---

## LIS-B1-02

Original MP3: `/foundation-audio/LIS-B1-02-v2.mp3` · 71.424 s · SHA-256 `92a7b222b8cf08591f49ac9ad54c6aabf47ab3755af86460a2635ea8efbb011d`

Light: G01, G03, G05, G07, G09 (5); Extra: all 10 gaps.

### Exact source with proposed Extra gaps

Maya: We need to finish our [G01] by Friday. The slides are almost done, but the [G02] chart is hard to read because I tried to show all sixty [G03] at once. Leo: Why don't we group similar responses into three [G04]? We can keep the full data in our notes in case the teacher asks about it. Maya: Good idea. I was also going to print colour copies for everyone, but that will be [G05]. Leo: Let's make one large poster and share the full file online. The school [G06] can produce an A3 poster for free, but we have to send the file before four o'clock on Wednesday. Maya: Then I'll [G07] the chart tonight and send you a draft on Tuesday. Could you check it before lunch on Wednesday? Leo: Yes. I have football after school, so morning is better for me. Maya: One more thing. Twelve students skipped one survey question, and I'm worried people will think our data is [G08]. Leo: Add a note explaining that the question was [G09]. That makes the missing answers clear. Maya: Right. And during the presentation, let's focus on two main [G10] instead of reading every number.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **presentation** · offset 28 · token 6 · Light
- G02: **survey** · offset 88 · token 16
- G03: **responses** · offset 151 · token 29 · Light
- G04: **categories** · offset 223 · token 41
- G05: **expensive** · offset 397 · token 75 · Light
- G06: **printer** · offset 484 · token 90
- G07: **revise** · offset 606 · token 113 · Light
- G08: **incomplete** · offset 892 · token 164
- G09: **optional** · offset 953 · token 174 · Light
- G10: **findings** · offset 1067 · token 192

---

## LIS-B1-03

Original MP3: `/foundation-audio/LIS-B1-03-v1.mp3` · 64.368 s · SHA-256 `7d8bb350809371746697c804356c5ccf1f868d005a931725096e04290af07aeb`

Light: G01, G03, G05, G07, G09 (5); Extra: all 9 gaps.

### Exact source with proposed Extra gaps

Nina: We still need to [G01] for Friday's history quiz. Shall we meet after school tomorrow? Omar: I can, but I have [G02] practice at five, so I need to leave by four thirty. Nina: Then how about meeting in the library at three thirty? We could spend twenty minutes [G03] dates and then practise the longer questions. Omar: That works. I made [G04] for the dates, but I have not finished the chapter [G05]. Nina: I can bring my summary. Could you bring the teacher's practice sheet? Omar: Yes. Should we [G06] Maya too? She said she wanted help with the longer answers. Nina: Good idea, but let's message her now so she has time to [G07]. Omar: One more thing: the library [G08] are often busy after school. Do we need one? Nina: Probably not. The practice sheet and our notes should be enough. Omar: Great. I'll bring the sheet and flashcards, and you bring the summary. We'll meet by the library [G09] at three thirty.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **prepare** · offset 23 · token 5 · Light
- G02: **basketball** · offset 119 · token 22
- G03: **reviewing** · offset 274 · token 50 · Light
- G04: **flashcards** · offset 355 · token 63
- G05: **summary** · offset 417 · token 74 · Light
- G06: **invite** · offset 523 · token 92
- G07: **reply** · offset 652 · token 117 · Light
- G08: **computers** · offset 693 · token 124
- G09: **entrance** · offset 922 · token 164 · Light

---

## LIS-B1-06

Original MP3: `/foundation-audio/LIS-B1-06-v1.mp3` · 51.925 s · SHA-256 `5a94108f77bbebb7f196daf3c6a89cb91fbaf5ea101a9f84a525d1ce87a4517d`

Light: G01, G03, G05, G07, G09 (5); Extra: all 9 gaps.

### Exact source with proposed Extra gaps

Last month, our class [G01] a one-day pop-up sale to raise money for new sports [G02]. At first, we planned to sell only [G03] snacks. However, a survey showed that many students wanted second-hand books as well, so we added a book table. On the morning of the event, we [G04] that the room was smaller than we had expected. We moved the snack table outside, where more people could see it. By [G05], most of the books had sold, but the snacks were selling slowly. Instead of lowering every price, we offered a small [G06] on snack boxes bought by families. That helped, and we reached our [G07] target just before closing. The most useful lesson wasn't about money. We learned to ask people what they wanted, respond [G08] when plans changed, and keep simple records. Next time, we'll check the room size before making the [G09].

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **organised** · offset 22 · token 4 · Light
- G02: **equipment** · offset 84 · token 15
- G03: **homemade** · offset 129 · token 23 · Light
- G04: **discovered** · offset 282 · token 50
- G05: **lunchtime** · offset 410 · token 73 · Light
- G06: **discount** · offset 537 · token 95
- G07: **fundraising** · offset 613 · token 108 · Light
- G08: **calmly** · offset 747 · token 129
- G09: **layout** · offset 854 · token 147 · Light

---

## LIS-B1-08

Original MP3: `/foundation-audio/LIS-B1-08-v1.mp3` · 39.625 s · SHA-256 `9082966b597522148eac25d618eff6e698990168a42305110ede1298f384ac82`

Light: G01, G03, G05, G07, G09 (5); Extra: all 9 gaps.

### Exact source with proposed Extra gaps

I think the Quiet Study Zone is the more [G01] first pilot. Students have told me that a calm place after class would help them prepare for [G02], and the [G03] already has desks. Still, we must be careful about the [G04]. It was sent just before exam week, when students might have been thinking more about [G05] study than they usually do. I also see the value of a Project Studio for [G06]. Because we can fund only one room, I'd begin with the quiet annex and ask students how often they actually use it. After four weeks, we could collect [G07] from students who wanted a project room, too. Then the council would have better [G08] before choosing any [G09] plan.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **practical** · offset 41 · token 9 · Light
- G02: **assessments** · offset 144 · token 27
- G03: **annex** · offset 165 · token 30 · Light
- G04: **questionnaire** · offset 226 · token 41
- G05: **silent** · offset 326 · token 57 · Light
- G06: **teamwork** · offset 406 · token 73
- G07: **feedback** · offset 566 · token 102 · Light
- G08: **evidence** · offset 656 · token 117
- G09: **permanent** · offset 685 · token 121 · Light

---

## LIS-B2-01

Original MP3: `/foundation-audio/LIS-B2-01-v1.mp3` · 119.448 s · SHA-256 `995521c99ec8715758cd295a4de04a1788b8772a9e73d703cc72dd977b415056`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

A: The Fern Bridge [G01] has been asked to take a small display to three neighbourhood halls. We have enough transport [G02] for two visits this term. Before choosing [G03], we need to decide what a useful first trial would look like, not promise every hall a visit.
B: The North Hall offered us Saturday mornings and expects a fairly large [G04] because its craft group meets then. The East Hall suggested a Tuesday afternoon. It is much smaller, but the manager says some people there [G05] travel to the main archive. If the point is to reach people who do not already visit us, a large crowd is not the only thing to consider.
A: Can the [G06] manage that combination with our existing display?
B: I can provide a team on one Saturday and one Tuesday, but the boxes need to be lighter. Our previous display used glass cases, and moving those safely would take more people than we have. I'd support both halls if we use printed copies on [G07] panels rather than original objects.
A: That makes sense. We also need a sensible way of [G08] the visits. The managers could tell us attendance, but those numbers alone wouldn't reveal whether we reached new visitors. Could we ask one optional, [G09] question about whether someone has visited the archive before?
B: Yes, provided we make it clear that people can enjoy the display without answering. We should not compare raw attendance and call the larger event more successful. The venues have different opening hours and [G10].
A: Let's also confirm that both venues can [G11] the lightweight panels before we book transport.
B: Yes. That gives us a realistic plan to take back to the venue managers.
A: Agreed. We will prepare a two-venue trial plan for North and East, check panel safety and venue agreement, then book only if those checks pass. We'll review attendance, voluntary first-visit feedback and the team's workload afterwards. We haven't made a permanent tour [G12].

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **archive** · offset 19 · token 4 · Light
- G02: **funding** · offset 121 · token 21
- G03: **venues** · offset 171 · token 29 · Light
- G04: **audience** · offset 346 · token 61
- G05: **rarely** · offset 495 · token 86 · Light
- G06: **volunteers** · offset 651 · token 118
- G07: **lightweight** · offset 955 · token 172 · Light
- G08: **evaluating** · offset 1056 · token 189
- G09: **anonymous** · offset 1218 · token 214 · Light
- G10: **capacities** · offset 1502 · token 259
- G11: **accommodate** · offset 1557 · token 268 · Light
- G12: **commitment** · offset 1965 · token 334

---

## LIS-B2-02

Original MP3: `/foundation-audio/LIS-B2-02-v1.mp3` · 86.424 s · SHA-256 `425467d684e15d064f7b712c2b8a0ad1da4dfab81139ccc2bfdd1a72bddffa99`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 11 gaps.

### Exact source with proposed Extra gaps

Last month, our school opened a small quiet room where students could spend part of the lunch break. The original idea was to offer an [G01] to the [G02] hall, especially for students who wanted to read or finish a small piece of work. We are now considering how to make the room more useful, rather than simply increasing the number of chairs.

Let me explain what we noticed during the first two weeks. Several students used the room [G03], but the volunteer on duty said that [G04] sometimes stood at the door because they were unsure whether they needed [G05] to enter. That is an [G06] about how the room was used, not evidence that students disliked it. A clearer sign could help newcomers understand the basic arrangements.

There is also a practical issue with space. The room has a [G07] route between the shelves and the tables. Adding more chairs might make it harder for people to move around. Instead, we could try moving one table nearer the window, while keeping the route clear. The caretaker would need to check that the [G08] is safe.

I should [G09] that neither suggestion has been approved yet. We also do not know whether a sign alone would change how students use the room. Before deciding, I would suggest asking the caretaker about the layout, then trying a [G10] sign for a week if the school agrees. [G11] could note whether newcomers still ask how to enter. That information would help us decide whether the sign should stay, or whether we need to explain the arrangements in another way.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **alternative** · offset 135 · token 25 · Light
- G02: **crowded** · offset 154 · token 28
- G03: **regularly** · offset 444 · token 79 · Light
- G04: **newcomers** · offset 491 · token 87
- G05: **permission** · offset 574 · token 100 · Light
- G06: **observation** · offset 606 · token 106
- G07: **narrow** · offset 818 · token 141 · Light
- G08: **arrangement** · offset 1066 · token 184
- G09: **emphasise** · offset 1097 · token 189 · Light
- G10: **temporary** · offset 1321 · token 227
- G11: **Volunteers** · offset 1369 · token 236 · Light

---

## LIS-B2-03

Original MP3: `/foundation-audio/LIS-B2-03-v1.mp3` · 100.488 s · SHA-256 `4263987d6ae97ad3165280424a3f446bf9a51de85860385e155b581bbfd9110a`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 11 gaps.

### Exact source with proposed Extra gaps

We have finished the first month of a small book-exchange trial at the community library. The [G01] is designed for people who want to pass on a book they have read and choose another one, without needing to buy anything. We wanted to find out whether the [G02] was easy to use, not whether it increased the amount of reading in the whole neighbourhood.

We collected two kinds of information. First, the volunteers kept a record of books placed on the exchange shelf. They recorded forty-six additions over four Saturdays. That number tells us how often books were added. It does not tell us how many different people [G03], because the same person could bring several books. Secondly, we invited visitors to leave a short comment. Fourteen of the eighteen people who chose to comment said the [G04] were clear. Two comments mentioned that the shelf was difficult to reach when the nearby reading table was busy.

We must be careful about treating those comments as [G05]. Some visitors did not leave a comment, and we did not ask people who had never tried the exchange. In other words, the [G06] can help us improve the shelf, but it cannot tell us what everyone in the neighbourhood thinks. One volunteer suggested opening another exchange point at the sports centre. That might be worth considering later, although nobody has checked whether the sports centre has [G07] space or staff.

For the next month, I would [G08] keeping the existing shelf and testing a different position for the reading table, subject to the library manager's agreement. We can ask both users and non-users about [G09]. After that, we can decide whether an additional exchange point is [G10]. We should not announce an [G11] before we understand the practical requirements.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **exchange** · offset 94 · token 16 · Light
- G02: **arrangement** · offset 259 · token 47
- G03: **contributed** · offset 628 · token 108 · Light
- G04: **instructions** · offset 810 · token 137
- G05: **representative** · offset 989 · token 166 · Light
- G06: **feedback** · offset 1124 · token 190
- G07: **suitable** · offset 1403 · token 234 · Light
- G08: **recommend** · offset 1457 · token 244
- G09: **accessibility** · offset 1636 · token 272 · Light
- G10: **justified** · offset 1717 · token 284
- G11: **expansion** · offset 1754 · token 290 · Light

---

## LIS-B2-04

Original MP3: `/foundation-audio/LIS-B2-04-v1.mp3` · 113.064 s · SHA-256 `f8530881abbb6c7c3cb924e924028318d01051f481735a22466fde46aa1c5592`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 11 gaps.

### Exact source with proposed Extra gaps

Lina: I've been thinking about the [G01] corner of the community hall. Several neighbours have asked where they can get help with simple repairs, such as [G02] a loose screw or replacing a missing button. I wondered whether we could run a monthly repair workshop. People might learn a useful skill as well as keeping an item for longer.

Ben: I like the [G03] purpose, but I'm not ready to promise a monthly event. Last time the hall hosted a practical activity, the organisers needed someone who could [G04] the equipment and make sure the space was left clear. We haven't established who would take [G05] for that.

Lina: That's fair. I hadn't thought about the [G06] arrangements. I wasn't imagining electrical repairs or anything involving dangerous equipment. We could start with ordinary clothes repairs and simple [G07] using safe materials.

Ben: That narrows the proposal, which makes it easier to discuss. Even so, I'd want to know whether there are volunteers with the [G08] skills and whether the hall manager is comfortable with the plan. We should also find out what residents actually want to learn rather than assume that the requests we've heard reflect everyone.

Lina: Instead of asking the manager to approve a regular programme now, how about asking whether a single supervised demonstration would be possible? We could invite residents to suggest topics on a short [G09] form before planning the session.

Ben: I could support that enquiry. If the manager agrees in principle, we can then check volunteer [G10] and the suitable materials. But we shouldn't advertise a date or invite people to bring items yet.

Lina: Agreed. I'll draft a short message asking the manager about a possible demonstration. You can help me make sure it doesn't promise anything.

Ben: Yes. The decision today is to ask, not to run the workshop. We can discuss whether a longer programme is [G11] once we know more.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **unused** · offset 35 · token 6 · Light
- G02: **tightening** · offset 155 · token 26
- G03: **educational** · offset 360 · token 63 · Light
- G04: **supervise** · offset 515 · token 88
- G05: **responsibility** · offset 617 · token 105 · Light
- G06: **supervision** · offset 689 · token 116
- G07: **demonstrations** · offset 852 · token 137 · Light
- G08: **appropriate** · offset 1020 · token 164
- G09: **voluntary** · offset 1433 · token 230 · Light
- G10: **availability** · offset 1577 · token 253
- G11: **worthwhile** · offset 1948 · token 316 · Light

---

## LIS-C1-01

Original MP3: `/foundation-audio/LIS-C1-01-v1.mp3` · 126.696 s · SHA-256 `c679c9c20308f7b7eacfe3f53207e981c55f308548d6551d3555560bfbf3e13c`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

When an archive makes its catalogue searchable, we tend to imagine that a previously [G01] collection has simply become visible. That is a reasonable starting point, provided we remember what is meant by [G02]. A catalogue can make a document much easier to locate; it can also determine which document is likely to be located in the first place. Those are related benefits and risks, rather than two separate technologies.

Consider a fictional collection of notebooks from an amateur weather society. Some contributors recorded [G03] under the names of villages, while others used informal descriptions such as the fields beyond the railway. A search organised around current place names would make the first group of notebooks relatively easy to [G04]. The second group would not necessarily be missing from the collection, nor would it necessarily be less valuable. It would be less likely to appear in the results of that particular search. The [G05] matters because a researcher could mistake an uneven route into the collection for an uneven [G06] of historical observations.

One might respond that a more [G07] set of labels would solve the problem. It would certainly help. But there is a complication: a label that makes sense to a present-day reader may not [G08] represent the categories used by the people who produced the records. If we replace every [G09] description with a confident modern equivalent, we may be making a decision on the researcher's behalf while appearing merely to improve the interface. That is not an argument for preserving every difficulty of the original material. It is an argument for making [G10] editorial choices visible.

Notice that the example does not establish how often such a [G11] occurs in actual archives. It describes a mechanism by which it could occur. Measuring its [G12] would require a different investigation. For our purposes, the immediate question is whether a catalogue allows a reader to distinguish what was originally written, what an editor has inferred, and what has been left uncertain. A useful catalogue need not answer every historical question. It should make it possible to recognise which questions the catalogue itself cannot answer.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **inaccessible** · offset 85 · token 14 · Light
- G02: **visibility** · offset 211 · token 33
- G03: **observations** · offset 542 · token 84 · Light
- G04: **retrieve** · offset 768 · token 119
- G05: **distinction** · offset 972 · token 153 · Light
- G06: **distribution** · offset 1077 · token 169
- G07: **comprehensive** · offset 1149 · token 179 · Light
- G08: **faithfully** · offset 1313 · token 207
- G09: **ambiguous** · offset 1414 · token 223 · Light
- G10: **consequential** · offset 1687 · token 266
- G11: **distortion** · offset 1789 · token 281 · Light
- G12: **prevalence** · offset 1891 · token 297

---

## LIS-C1-02

Original MP3: `/foundation-audio/LIS-C1-02-v1.mp3` · 138.576 s · SHA-256 `6e03dd7fc035b61447011666e561e7305d3af2d8fcadad332b00e7766569658a`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

Asha: Our mentoring programme was meant to make the transition into the school less [G01]. The pilot attracted more applications than places, and most [G02] completed all four meetings. I would [G03] to redesign something before giving it a fair chance to develop. We have at least established that students were willing to take part.

Daniel: I don't dispute that. What troubles me is the language in the draft report: it says the pilot improved students' confidence. Completing four meetings is [G04] with feeling more confident, but also with feeling [G05] to attend once a teacher has introduced you to a mentor. The problem isn't the attendance figure; it's the job we are asking that figure to do.

Asha: Fair enough. The report should say participation was [G06] rather than confidence improved. But I wouldn't treat the absence of confidence measures as a reason to [G07] the meetings. If we insist on collecting perfect evidence before any activity can continue, the students who might benefit would lose the opportunity while we design our evaluation.

Daniel: I'm not asking for perfect evidence. I am asking whether the programme might be evaluated in a way that gives the students who did not apply some visibility. If the participants were already comfortable asking for help, high attendance might tell us very little about reaching those who find the school hardest to [G08]. A short [G09] invitation to a wider group could explore that question without requiring them to identify themselves to the mentors.

Asha: That changes how I'd frame the next stage. I'd still keep a small version of the existing programme available, but I would not describe it as a successful [G10] yet. The wider invitation could inform whether the next version needs a different entry route. We should be clear that a response to the invitation would be evidence of a reported experience, not a direct measure of changed confidence.

Daniel: I could accept that distinction. My remaining reservation is that we should set a review point before expanding the number of places. Otherwise an initially modest continuation can become a permanent commitment without anyone explicitly deciding it. If the report records the continuation as [G11], and states what is still unknown, I wouldn't oppose it.

Asha: Then we agree on maintaining access at a limited scale while reconsidering the way we evaluate it. The decision about [G12] remains open. Neither of us has evidence yet that mentoring caused an improvement in confidence.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **intimidating** · offset 84 · token 14 · Light
- G02: **participants** · offset 158 · token 24
- G03: **hesitate** · offset 208 · token 31 · Light
- G04: **compatible** · offset 514 · token 81
- G05: **obliged** · offset 576 · token 90 · Light
- G06: **sustained** · offset 788 · token 127
- G07: **suspend** · offset 902 · token 145 · Light
- G08: **navigate** · offset 1415 · token 228
- G09: **confidential** · offset 1433 · token 231 · Light
- G10: **intervention** · offset 1726 · token 279
- G11: **provisional** · offset 2276 · token 364 · Light
- G12: **expansion** · offset 2470 · token 396

---

## LIS-C1-03

Original MP3: `/foundation-audio/LIS-C1-03-v1.mp3` · 143.568 s · SHA-256 `f1481659dc47e4089b00a10d95a9f87e44283133e92026224972f65e79e3b50f`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

Host: You've moved part of the feedback process from written comments to brief [G01]. The trial report says students asked fewer follow-up questions afterwards. Is that an indication that the consultations are simply more effective than written feedback?

Organiser: It is one possible [G02], although I'd put the comparison slightly differently. A written comment remains available when a student returns to a draft two days later; a conversation can allow the student to question a suggestion [G03]. We were trying to understand when each form of feedback is useful. Counting later questions gives us a small part of that picture.

Host: But surely fewer questions means there was less [G04]. Otherwise why would you have introduced the consultations in the first place?

Organiser: Fewer recorded questions means exactly that. A student may have [G05] a difficulty during a consultation, but another may have decided not to raise a further question. We did not collect the same information about both students' reasons. I would rather not let the convenience of a count make that count a [G06] for the thing we want to understand.

Host: So are you suggesting the trial hasn't told you very much?

Organiser: Not about a general improvement in understanding, no. It has told us something more specific. Several students who attended said that discussing one unclear comment helped them decide what to do next. Other students said they wanted to [G07] a written record so they could revisit the advice. Those reports are useful for planning a [G08] version, even though they do not tell us how many students improved their work as a result.

Host: If both forms have a purpose, the obvious answer would be to offer every student a full consultation and a full set of written comments.

Organiser: That might be desirable in an ideal timetable. The issue in this particular department is how to use the same [G09] of staff time. We could test written comments with a brief optional [G10] slot, especially for students who cannot identify a next step. I wouldn't promise identical access to individual consultations until we know what scheduling is [G11].

Host: Then your position is that a consultation is a supplement rather than a replacement?

Organiser: For the next limited trial, yes. I would not turn that into a general rule for every subject or every student. The aim is to see whether students can explain and carry out a next revision step, and to collect feedback from those who do not request a consultation. If we learn that the arrangement leaves some students with [G12] difficulties, that would be a reason to reconsider it.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **consultations** · offset 79 · token 13 · Light
- G02: **interpretation** · offset 294 · token 43
- G03: **immediately** · offset 512 · token 76 · Light
- G04: **confusion** · offset 711 · token 109
- G05: **resolved** · offset 876 · token 133 · Light
- G06: **substitute** · offset 1121 · token 175
- G07: **retain** · offset 1483 · token 234 · Light
- G08: **subsequent** · offset 1581 · token 251
- G09: **allocation** · offset 1950 · token 316 · Light
- G10: **clarification** · offset 2029 · token 329
- G11: **feasible** · offset 2203 · token 354 · Light
- G12: **unresolved** · offset 2640 · token 430

---

## LIS-C1-04

Original MP3: `/foundation-audio/LIS-C1-04-v1.mp3` · 144.72 s · SHA-256 `b5ebcb3967481079fda19713fb38cfd72b9083e9467ba16952d1de04c18e8fec`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

A: When we met last month, I argued that the shared [G01] was reducing the amount of time volunteers spent answering routine questions. I had based that view partly on the enquiry log: it showed fewer requests to the central desk during the trial. I also had the impression that volunteers at the smaller centres were finding the directory useful. I still think the idea deserves attention, but the way I described the evidence needs [G02].

B: The change in requests to the central desk is real, as far as the log goes. The difficulty is that the smaller centres started keeping their own enquiry records halfway through the trial. Before that, a request referred to the central desk was much more likely to appear in the central log. We don't have a [G03] network-wide count for the two periods. So it is possible that work [G04] between desks without the overall amount of work falling.

A: That is an important [G05]. I had treated the central desk as if it were the whole network. The figures could still tell us something about where requests were [G06], but they cannot settle whether volunteers saved time. I wouldn't want to lose the observation about the central desk altogether. We need to [G07] the claim, rather than pretend the log tells us nothing.

B: And there is a second issue. Some volunteers reported that they could find the standard forms more quickly. Others said they spent longer checking whether the version they had found was current. Those were comments from an optional discussion, not timed observations of everyone using the system. We can use them to identify two different things to investigate: retrieval and [G08]. It would be [G09] to average impressions and call the result a time saving.

A: In that case I would change the request I brought to this meeting. Instead of asking the committee to roll the directory out to every centre, I would ask whether we can design a comparison in which [G10] centres use the same enquiry categories and record time spent both finding and checking a document. We should also keep the existing route for people who cannot use the directory. There may be a benefit even if the total number of enquiries does not change, but that is a question for the evaluation, not a result we already have.

B: I can support developing that plan. We have not yet agreed how many centres can take part or who would check the [G11] of the records. Let's agree that we will draft the measurement plan and ask the centre coordinators what capacity they have. We are not authorising another trial today, let alone a network-wide rollout. If we return with a [G12] proposal, the committee can make a separate decision.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **directory** · offset 52 · token 11 · Light
- G02: **revisiting** · offset 438 · token 75
- G03: **consistent** · offset 761 · token 133 · Light
- G04: **shifted** · offset 840 · token 146
- G05: **distinction** · offset 931 · token 161 · Light
- G06: **handled** · offset 1076 · token 186
- G07: **narrow** · offset 1225 · token 210 · Light
- G08: **verification** · offset 1669 · token 282
- G09: **misleading** · offset 1695 · token 286 · Light
- G10: **participating** · offset 1966 · token 335
- G11: **consistency** · offset 2428 · token 418 · Light
- G12: **feasible** · offset 2663 · token 457

---

## LIS-C2-01

Original MP3: `/foundation-audio/LIS-C2-01-v1.mp3` · 164.4 s · SHA-256 `63cb7e3032a72338d964037b509ca7dba499ffc8d4585b7fc07457c3d3ca5fff`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

When people visit a restored building, they are often invited to notice the parts that have been returned to their original condition. There is a [G01] simplicity to that invitation, although the word original [G02] a choice. Buildings have histories rather than a single birthday. One visitor may have in mind the day the building opened, another the period in which it became familiar to the neighbourhood. A later [G03] can be historically significant without having been part of the first design. Let me use an imaginary restoration to illustrate why the way we explain such choices matters.

The exhibition team has prepared two diagrams of a small assembly hall. The first [G04] the hall at the time of its opening; the second identifies additions made during the years in which it served as a training centre. A member of the team objects: if we show visitors both diagrams, surely we will [G05] the claim that the restoration is historically faithful. I think the objection deserves a better answer than simply insisting that more information is always beneficial. Two diagrams could indeed create confusion if neither made clear which period it depicted. But the uncertainty in that case would be a feature of the explanation, not an [G06] consequence of showing more than one period.

There is another argument that sounds rather attractive. We might say that the building should be allowed to speak for itself. I would welcome that principle if it meant not [G07] what visitors ought to feel. If, however, it meant presenting the restored hall without indicating which surviving features were retained and which were [G08], the apparent [G09] of the display would depend on visitors overlooking decisions that had already been made on their behalf. The absence of an explanatory label would not remove the interpretation; it would make its origin harder to identify.

This is where we need to distinguish uncertainty about a historical fact from openness about its [G10]. The team may be able to establish when a partition was installed and still have good reason to leave open the question of which period is most meaningful to a visitor. Conversely, inviting different personal responses is no substitute for [G11] that a particular construction date is uncertain. In neither case do we improve the exhibition by pretending the other kind of uncertainty has disappeared.

My recommendation is therefore not to turn every label into a history of the entire building. Identify the period and evidence relevant to the restoration decision, mark any uncertainty in that evidence, and indicate how a visitor can examine the other period if it interests them. We can explain why a choice was made without suggesting that it is the only legitimate way to value the building. That, rather than the production of an apparently definitive account, is the kind of historical [G12] I would defend.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **reassuring** · offset 146 · token 25 · Light
- G02: **conceals** · offset 215 · token 34
- G03: **alteration** · offset 425 · token 69 · Light
- G04: **depicts** · offset 692 · token 112
- G05: **undermine** · offset 912 · token 152 · Light
- G06: **inevitable** · offset 1262 · token 207
- G07: **dictating** · offset 1493 · token 245 · Light
- G08: **reconstructed** · offset 1656 · token 269
- G09: **neutrality** · offset 1684 · token 272 · Light
- G10: **significance** · offset 2017 · token 325
- G11: **acknowledging** · offset 2270 · token 366 · Light
- G12: **fidelity** · offset 2933 · token 473

---

## LIS-C2-02

Original MP3: `/foundation-audio/LIS-C2-02-v1.mp3` · 118.992 s · SHA-256 `33c2b00cc4e5299cd32fa3e65f11fc495881bdcc27b1010e89b58c6cf3dbacbf`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 11 gaps.

### Exact source with proposed Extra gaps

Nia: We have enough material for the issue, at least on paper. Could we tell the [G01] we're going ahead with the evening launch?

Owen: With the issue, yes. The evening is a different matter.

Priya: I thought the room had been [G02].

Owen: A room has been held for us until Friday. Not [G03] that one, and not for the hours in the draft notice.

Nia: Right, so we can put the notice out without the time—

Priya: I'd rather we didn't call it a launch notice yet. People might take the word launch as a [G04] that there will be an event.

Nia: Even if we say details to follow?

Priya: Especially if we say that. It suggests the event is [G05] and only the details remain. Could we let contributors know that the [G06] work is continuing? They needn't hear about a venue at all.

Owen: That would deal with the immediate message. It doesn't quite deal with the practical question, though. The evening option [G07] one of the volunteers can stay late.

Nia: I wouldn't rule it out on that account. We haven't actually asked.

Owen: Nor would I. I was [G08] to treating the answer as already known, not to asking the question.

Priya: Then an internal enquiry about availability, [G09] from the contributors' update?

Nia: Yes, that makes sense. And if the room is confirmed we can send the launch notice?

Owen: Confirmed for the right hours, and with a volunteer. Even then, we'd need the editor to approve the event. I'm not the person who can give that permission.

Priya: Perhaps leave the notice out of today's action list. We can draft it privately, of course, but the action is to find out whether the evening is [G10].

Nia: Fair enough. I'll change the heading on our task list from “confirm launch” to “check evening option”. Does the contributor message still say we're going ahead?

Priya: With editing, yes. I'd make the object [G11] this time.

Owen: Agreed. We have enough material to continue editing. That's what we can say now.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **contributors** · offset 81 · token 16 · Light
- G02: **reserved** · offset 236 · token 42
- G03: **necessarily** · offset 299 · token 54 · Light
- G04: **promise** · offset 521 · token 97
- G05: **settled** · offset 658 · token 123 · Light
- G06: **editorial** · offset 735 · token 136
- G07: **assumes** · offset 934 · token 168 · Light
- G08: **objecting** · offset 1078 · token 195
- G09: **separately** · offset 1210 · token 215 · Light
- G10: **feasible** · offset 1656 · token 294
- G11: **explicit** · offset 1880 · token 330 · Light

---

## LIS-C2-03

Original MP3: `/foundation-audio/LIS-C2-03-v1.mp3` · 176.856 s · SHA-256 `a450b3ed2594e77741b89550d12ba9fa83b3d3b10394f1fd341a9b646c4e9e3c`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

Moderator: The storytelling programme has been running in small neighbourhood groups. A proposal would bring some sessions together in a larger hall. Before we talk about a trial, I'd like to know what each of you would count as [G01]. The word appears in all three of your notes, but I suspect you mean rather different things by it.

Leena: From the point of view of the coordinators, continuity means that a group can still meet when its usual [G02] is away. At present, when a session is cancelled, the other groups can't readily offer a replacement because their rooms are small. The larger hall might allow a session to go ahead with a [G03]. I'm not saying people would [G04] attend it. We haven't tried the arrangement.

Tomas: For me the continuity worth protecting is the conversation itself. In the smaller group, someone can refer to a story told three weeks ago and expect the others to know what they mean. Bringing groups together might create new connections, which I welcome, but a larger meeting could also interrupt that shared [G05]. A record showing that the scheduled session took place would not tell us whether that continuity was [G06].

Ruth: And I would [G07] both from continuity of access. A participant might know the group and be willing to talk, but not be able to reach the larger hall. The travel enquiry we ran asked people already attending sessions how they usually got there. It did not ask those who had stopped attending. I don't want an [G08] reassuring set of replies to settle a question we didn't ask.

Moderator: Leena, would you accept Tomas's point that a session can go ahead and still lose something the programme values?

Leena: Entirely. I would still like to know whether we can avoid [G09], but I wouldn't call the number of meetings an adequate success measure. In fact, I'd prefer to test a substitute arrangement in one existing group before assuming that bringing groups together is the way to achieve it.

Tomas: That would make the question more [G10]. I would not make a new facilitator reproduce every earlier conversation. I'd ask whether participants can pick up a topic they consider important and whether newcomers can join it. Those are two different possibilities, and continuity need not mean that nothing changes.

Ruth: I could support investigating that smaller option, provided the enquiry includes people who haven't been coming recently. I don't yet have evidence about why they stopped. I wouldn't want the plan to assume it was travel, or assume it wasn't.

Moderator: So there are at least three things to design for: whether a session can be maintained, whether conversations can develop, and who can actually take part. Can we agree to draft an evaluation plan for one existing group, including a way to invite views from [G11], and establish whether a substitute is available? A trial itself would need a separate decision.

Leena: Yes, that's a useful first step.

Tomas: Yes, provided the conversation measures aren't reduced to attendance.

Ruth: And provided the enquiry doesn't [G12] the reason someone stopped attending.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **continuity** · offset 229 · token 39 · Light
- G02: **facilitator** · offset 452 · token 79
- G03: **substitute** · offset 653 · token 114 · Light
- G04: **necessarily** · offset 693 · token 120
- G05: **thread** · offset 1069 · token 181 · Light
- G06: **preserved** · offset 1178 · token 199
- G07: **distinguish** · offset 1208 · token 204 · Light
- G08: **apparently** · offset 1511 · token 258
- G09: **cancellations** · offset 1775 · token 302 · Light
- G10: **manageable** · offset 2051 · token 347
- G11: **non-attenders** · offset 2852 · token 477 · Light
- G12: **presume** · offset 3122 · token 516

---

## LIS-C2-04

Original MP3: `/foundation-audio/LIS-C2-04-v1.mp3` · 148.656 s · SHA-256 `942b76702a147123fd221b3dab636dd8bf8e546b79bf3423d3d5235f7b342579`

Light: G01, G03, G05, G07, G09, G11 (6); Extra: all 12 gaps.

### Exact source with proposed Extra gaps

Chair: The former quarry is being considered for a short public interpretation trail. Some [G01] makes it sound as though we have to decide between [G02] a working landscape and providing access. I wonder whether that is quite the decision before us. We're discussing a trial route, not the [G03] management of the whole site.

Ecologist: That distinction helps, but I would not want the temporary route to become the default simply because it has been used. A survey last spring identified a [G04] section where nesting activity was recorded. It didn't establish that every part of the quarry is equally [G05]. Nor did it establish that the sheltered section will remain occupied throughout the year. My concern is with what would count as a reason to change a route once visitors have become [G06] to it.

Historian: I have heard the suggestion that we should put the interpretation panels at the points with the best surviving industrial features. That sounds reasonable, until you realise that some of the most [G07] traces are also the least visible from the permitted path. I am not asking for access to every trace. I would rather that the interpretation [G08] the limits of what can be seen, instead of treating the visible features as a [G09] sample.

Chair: So, could we agree that a route might be useful even if it is not representative of the entire site?

Historian: Certainly, provided the panels explain the distinction. I would not call it an account of the whole quarry.

Ecologist: I can accept that description. What I cannot accept is an assumption that an educational route is therefore environmentally acceptable. If we trial it, the stopping condition needs to be explicit. I would support a [G10] route outside the sheltered section, subject to a current survey.

Chair: That sounds like support for a trial with conditions, rather than agreement that this is the right permanent route. May I record it that way?

Ecologist: Yes. And if the survey calls the route into question, the trial should not start. If conditions change later, it should be [G11].

Historian: From my side, I would add that the panels should not imply that everything absent from the route is unimportant. A visitor should understand why a partial account is being offered.

Chair: Then the shared proposal is to prepare a reversible route and a [G12] interpretation plan, pending the survey and the site committee's approval. We have not decided a permanent route, and we have not settled how future access should be balanced against conservation. I will record those as separate unresolved matters.

### Exact answer / source anchor (0-based character offset in the unchanged manifest source)

- G01: **correspondence** · offset 91 · token 14 · Light
- G02: **preserving** · offset 157 · token 25
- G03: **eventual** · offset 305 · token 49 · Light
- G04: **sheltered** · offset 510 · token 83
- G05: **sensitive** · offset 626 · token 101 · Light
- G06: **accustomed** · offset 819 · token 134
- G07: **informative** · offset 1045 · token 170 · Light
- G08: **acknowledged** · offset 1198 · token 196
- G09: **representative** · offset 1289 · token 212 · Light
- G10: **reversible** · offset 1768 · token 290
- G11: **suspended** · offset 2130 · token 350 · Light
- G12: **qualified** · offset 2406 · token 396


---

## Academic review receipt — 14 December 2026

Owner supplied NotebookLM verdict for this exact packet (base f3c80817d4ab567ba34860a0f50a205c07817f76). Q1–Q5 PASS; 23/23 eligible, 122 Light / 231 Extra; MUST_FIX NONE. All 231 ordered answer words in the returned verdict were reconciled to the above committed packet. Current manifest and curriculum 1.40.1 exact scripts agree for 23/23; approved rights register matches all 23 manifest SHA values. Reviewer verified SLE-MASTER-001 v3.0.0, SLE-ACADEMIC-001 v1.0.0 and Master Curriculum Framework v1.0. Academic PASS applies to reviewed text/gaps/modes and unscored post-submission practice only. Reviewer wording about audibility and implementation is not actual acoustic or engineering evidence. No independent segment alignment; whole-track only. Adopt optional ±5 s whole-track navigation with native controls. No merge/deploy permission inferred.
