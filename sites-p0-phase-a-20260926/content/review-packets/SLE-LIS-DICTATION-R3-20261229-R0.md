# SLE — Listening Fill the gaps R3: final eight lessons
**PACKET ID:** SLE-LIS-DICTATION-R3-20261229-R0  
**Date:** 29 December 2026 ICT  
**Status:** New authoring candidate for academic review; source-only preparation during Pronunciation release, no code changes, no audio generation, NOT integrated or released. Owner approval to extend remaining eight after PRO release: Issue #112 comment 8154165584. 

## 1. Governing sources and scope
Permanent NotebookLM baseline: 00_NOTEBOOK_ENGLISH_PERMANENT_v3.md; 01_SLE_MASTER_PLAN.md (SLE-MASTER-001 v3.0.0, 02 Dec 2026); 02_CONTENT_AUTHORING_STANDARD_v3.md; 03_CURRICULUM_SKILL_MODEL_v3.md; 04_GRAMMAR_ADAPTIVE_ROADMAP_v3.md; 05_SLE_MASTER_CURRICULUM_FRAMEWORK_v1.0.md; 06_SLE_ACADEMIC_STANDARD.md (SLE-ACADEMIC-001 v1.0.0, 02 Dec 2026). Governance R2 ACTIVE.
Canonical sources on main checked 29 Dec 2026: active-curriculum.json blob 46bd0d8ad811017ef6f7f0225f28d54612c80a80; foundation-audio-1.41.0.json blob adea79e4fcd9ba83996800cf336bfe0473312e72 (six A1/A2 assets); foundation-audio-1.42.0.json blob b434e9d5a6f0ef36d1adec9436adfd9f9eb09623 (B1/B2 assets); audio-rights-register.json blob 0f0bfba5ed494532ddfc3eca34db54b049ccc839; domain/listening-dictation.ts blob 86758f0a48ddd3b4a5efbe11266d1d10f61abf75; content/listening-dictation-verified-replay.json blob 9726d65f85c78060e750dd6d732be408585e96c6. All 8 existing active transcript strings equal their actual versioned audio manifest source exactly. All 8 matching SHA-level Owner audio QA PASS and release clearances APPROVED in register; no rerecord/repermission. File/actual runtime integrity not re-tested here. 33/41 existing cases retained, outside review. Reuse previous Listening Dictation R2 academic design, not new scored activities, not new renderer. Current total 41 Listening, 265 canonical lessons, 1678 scored activities, 60 Units; keep original ID, questions, answer, audio, transcript, authorizations, Mastery and learner data. No expansion of AI. Target 41/41 post-submission optional Fill the gaps when QA passes.

## 2. Instructional contract, media and implementation boundary
- Optional listening-to-spelling practice **after** authorized scored Listening submission/transcript reveal. Literal exact word match (case insensitive with existing normalization), not a new comprehension score, no CEFR/production claim, no persisted attempts or Mastery. Learner can choose Light (fewer gaps) or Extra practice (all gaps). Check, reveal correct word after checking, retry and replay; no mandatory practice completion. Preserve existing assessment access controls; do not expose transcript/spelling before valid post-submit reveal. If source/audio unavailable or mismatched fail closed (no practice from unverified media, no credit). Maintain visible speaker tags and punctuation; gap only complete spoken word, not the label, proper personal/country name, contraction or number requiring answer normalization. Day name Saturday is an ordinary curriculum vocabulary item; case-insensitive.
- Selected from actual transcript with meaningful distribution across turns/paragraphs, not a quota. Every gap is one exact word; Extra is the full set, Light strict subset, same order; restore all gap markers to recover exact source. A1 4/6–7; A2 5/9; B1 5/10; B2 6/11. For 108 sec B2 long-form, use Light first with existing controls (replay, seek ± in full recording) and optional Extra, no guessed sentence times or reading-as-listening. Meaningful contextual decoding, not vocabulary-only recall. Audio previously accepted, no new asset.
- Engineering: current runtime wholeTrackExtensions uses exact asset URL, SHA, measured duration per manifest, sourceLength and stableRank (FNV-1a UTF-16 code units) source fingerprint, sorted [offset,length,isLight] metadata. IDs G01 etc internal. Each target must be exact regex-compatible whole word with no overlap or line-boundary crossing. Source length/fingerprint actual JS string. Existing 33 registrations unchanged. New media has no verified **Dictation** replay registry records in the checked file; whole-track playback and existing seek first; reuse a genuinely verified existing exact asset+transcript mapping only where proven, never invent per-cue boundaries. Native karaoke/source metadata is not itself proof of verified replay ranges. No separate interactive model, no new schema/API or paid service. Do not reveal answers in a learner's pre-submit UI. Actual browser/media/range QA and release are outside this review; integration starts only after Pronunciation LIVE verified. 

## 3. Inventory

| Lesson | Level | Title | Light | Extra | Duration |
|---|---|---|---:|---:|---:|
| LIS-A1-07 | A1 | Meeting a new club partner | 4 | 6 | 17.952s |
| LIS-A1-08 | A1 | A club afternoon | 4 | 7 | 22.896s |
| LIS-A2-08 | A2 | A different week | 5 | 9 | 28.152s |
| LIS-A2-09 | A2 | The rain at the park | 5 | 9 | 31.176s |
| LIS-A2-10 | A2 | Checking a shop receipt | 5 | 9 | 31.248s |
| LIS-A2-11 | A2 | Have you tried it yet? | 5 | 9 | 23.856s |
| LIS-B1-09 | B1 | Relay a changed plan | 5 | 10 | 62.112s |
| LIS-B2-05 | B2 | Follow an explanation and turn notes into meaning | 6 | 11 | 107.976s |
| Total | | **8** | **39** | **70** | |

## 4. New proposed gap sets, exact source and answer anchors
The following transcript is **the original canonical source, with word placeholders only**, and is reviewer-only. It is already authorized for the existing post-assessment flow. Do not change, republish, or expose in learner-facing UI before valid submission. Replacing [Gxx] with answer restores source verbatim. Offsets 0-based (UTF-16, source string). 

### LIS-A1-07 — Meeting a new club partner
Original MP3: `/foundation-audio/LIS-A1-07-v1.mp3` · 17.952 s · SHA-256 `45af210e2f78a08e4c233a8d39c4698123e5b38c7ba096042a021ff1fb82a05f` · Owner clearance PASS 2026-12-15. Source length 255; FNV-1a 2747529422. Light: G01, G03, G04, G05; Extra: all 6.

**Exact source with proposed Extra gaps**

```text
A: Hi! I'm Nora. What's your [G01]?
B: Hello, I'm Ben.
A: Nice to [G02] you, Ben. Where are you from?
B: I'm from Canada. And you?
A: I'm from Australia. Do you like [G03]?
B: Yes, I do. I play the [G04].
A: I like [G05]. See you at the [G06]!
B: See you!
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | name | 29 | 4 | Yes |
| G02 | meet | 65 | 4 | No |
| G03 | music | 164 | 5 | Yes |
| G04 | guitar | 196 | 6 | Yes |
| G05 | drawing | 214 | 7 | Yes |
| G06 | club | 238 | 4 | No |

### LIS-A1-08 — A club afternoon
Original MP3: `/foundation-audio/LIS-A1-08-v1.mp3` · 22.896 s · SHA-256 `244ac2ad317c2ed53e027f047e2c48fc9c66f12fe467a36885dbaac3cd228360` · Owner clearance PASS 2026-12-15. Source length 328; FNV-1a 2717746318. Light: G01, G02, G04, G07; Extra: all 7.

**Exact source with proposed Extra gaps**

```text
A: Are you free on Friday [G01]?
B: No, I can't come on Friday. I'm free on [G02].
A: Do you want to go to the dance club?
B: I like [G03], but I can't dance very well. Can we try the [G04] club?
A: Good idea! I like [G05]. The club [G06] at two.
B: Let's [G07] at half past one.
A: OK. See you on Saturday!
B: See you!
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | afternoon | 26 | 9 | Yes |
| G02 | Saturday | 80 | 8 | Yes |
| G03 | dancing | 140 | 7 | No |
| G04 | art | 193 | 3 | Yes |
| G05 | drawing | 224 | 7 | No |
| G06 | starts | 242 | 6 | No |
| G07 | meet | 266 | 4 | Yes |

### LIS-A2-08 — A different week
Original MP3: `/foundation-audio/LIS-A2-08-v1.mp3` · 28.152 s · SHA-256 `a2f633e4d215f5ca97480a0727bfa54b9adf3b59869b7732334a1e81024f064d` · Owner clearance PASS 2026-12-15. Source length 481; FNV-1a 434246970. Light: G01, G02, G05, G06, G09; Extra: all 9.

**Exact source with proposed Extra gaps**

```text
A: You [G01] have lunch in the school cafe, don't you?
B: Yes, but this week I'm bringing [G02] from home. The cafe is closed for [G03].
A: What about your [G04] lessons? Are you still going on Tuesdays?
B: Usually I go on Tuesdays, but my teacher is [G05] this week. I'm [G06] at home instead.
A: What are you doing now?
B: I'm [G07] for my sister. We're going to the [G08] together.
A: Will you go back to the cafe next week?
B: Yes, if the repairs are [G09].
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | usually | 7 | 7 | Yes |
| G02 | sandwiches | 92 | 10 | Yes |
| G03 | repairs | 137 | 7 | No |
| G04 | piano | 165 | 5 | No |
| G05 | away | 260 | 4 | Yes |
| G06 | practising | 280 | 10 | Yes |
| G07 | waiting | 342 | 7 | No |
| G08 | library | 384 | 7 | No |
| G09 | finished | 472 | 8 | Yes |

### LIS-A2-09 — The rain at the park
Original MP3: `/foundation-audio/LIS-A2-09-v1.mp3` · 31.176 s · SHA-256 `bcf745f04aab67e32662bb62bbb906c3c9cef3ef7125ab163e94451b095d4cb2` · Owner clearance PASS 2026-12-15. Source length 488; FNV-1a 540733238. Light: G01, G04, G05, G08, G09; Extra: all 9.

**Exact source with proposed Extra gaps**

```text
Last Sunday, my cousin and I went to the park for a [G01]. We were [G02] our food on a table when it started to rain. We [G03] put everything back in our bags and ran to a small [G04]. While we were [G05] there, we met a woman who was [G06] her dog. She told us there was a cafe near the [G07]. The rain [G08] twenty minutes later. We walked to the cafe, bought hot drinks and ate our sandwiches outside. We didn't have the picnic we had planned, but we [G09] the afternoon.
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | picnic | 52 | 6 | Yes |
| G02 | putting | 68 | 7 | No |
| G03 | quickly | 124 | 7 | No |
| G04 | shelter | 183 | 7 | Yes |
| G05 | waiting | 206 | 7 | Yes |
| G06 | walking | 244 | 7 | No |
| G07 | lake | 299 | 4 | No |
| G08 | stopped | 314 | 7 | Yes |
| G09 | enjoyed | 466 | 7 | Yes |

### LIS-A2-10 — Checking a shop receipt
Original MP3: `/foundation-audio/LIS-A2-10-v1.mp3` · 31.248 s · SHA-256 `1600bb2df9aee2cfb726d6c519842e87cc18f30cc6c898dea38bdc3aabf1983d` · Owner clearance PASS 2026-12-15. Source length 462; FNV-1a 1311348936. Light: G01, G03, G07, G08, G09; Extra: all 9.

**Exact source with proposed Extra gaps**

```text
A: Excuse me. Could you check my [G01], please?
B: Of course. Is something [G02]?
A: I bought two water [G03] at four pounds each, but the receipt says three.
B: Let me see. You're right. It [G04] twelve pounds for the bottles.
A: And I bought one [G05] case for five pounds.
B: Yes, that's [G06]. The [G07] should be thirteen pounds, not seventeen.
A: Can you give me back the [G08]?
B: Certainly. I'll [G09] four pounds to your card.
A: Thank you.
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | receipt | 33 | 7 | Yes |
| G02 | wrong | 77 | 5 | No |
| G03 | bottles | 106 | 7 | Yes |
| G04 | shows | 195 | 5 | No |
| G05 | pencil | 252 | 6 | No |
| G06 | correct | 296 | 7 | No |
| G07 | total | 309 | 5 | Yes |
| G08 | difference | 385 | 10 | Yes |
| G09 | refund | 416 | 6 | Yes |

### LIS-A2-11 — Have you tried it yet?
Original MP3: `/foundation-audio/LIS-A2-11-v1.mp3` · 23.856 s · SHA-256 `b30dcb4eecdcbff13f676d34c4efab1593ef5dc383043e4dfe0b3fa40762bf59` · Owner clearance PASS 2026-12-15. Source length 425; FNV-1a 4166320580. Light: G01, G02, G04, G06, G07; Extra: all 9.

**Exact source with proposed Extra gaps**

```text
A: Have you [G01] taken a cooking class?
B: Yes, I have. I took one last [G02] with my aunt.
A: What did you [G03] to make?
B: We made [G04]. I've made it three [G05] at home since then.
A: Have you [G06] making soup yet?
B: Not yet. I've bought the [G07], but I haven't made the soup.
A: There's a [G08] soup class on Sunday. Would you like to go?
B: Yes, please. I've already [G09] the bus times, so I can get there.
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | ever | 12 | 4 | Yes |
| G02 | summer | 72 | 6 | Yes |
| G03 | learn | 109 | 5 | No |
| G04 | bread | 135 | 5 | Yes |
| G05 | times | 161 | 5 | No |
| G06 | tried | 199 | 5 | Yes |
| G07 | vegetables | 250 | 10 | Yes |
| G08 | short | 304 | 5 | No |
| G09 | checked | 383 | 7 | No |

### LIS-B1-09 — Relay a changed plan
Original MP3: `/foundation-audio/LIS-B1-09-v1.mp3` · 62.112 s · SHA-256 `d0c11c72030978ce4e89f08f4f1413cf189c33e53ff7759492b385d4ab11a268` · Owner clearance PASS 2026-12-16. Source length 1066; FNV-1a 494565576. Light: G01, G02, G06, G08, G10; Extra: all 10.

**Exact source with proposed Extra gaps**

```text
A: We need to tell the [G01] where to meet for the book swap on Saturday. I'd like to use the [G02] because there's plenty of room for people to look through the books.
B: I'd prefer the hall. The forecast says there may be [G03], and we don't have covers for all the tables.
A: The hall could be [G04], though. The dance class [G05] there at ten. We planned to open the swap at half past ten.
B: We can ask the volunteers to meet at ten fifteen and open at eleven [G06]. That gives us forty-five minutes to set up.
A: All right, let's use the hall and open at eleven. But can we keep a small table near the [G07] for people who only want to drop off books?
B: Good idea, as long as it doesn't block the door. I'll ask the [G08] this afternoon. We don't know yet whether we can put a table there.
A: Please let me know before I send the [G09] message. I'll tell everyone about the new meeting time now, but I'll leave out the drop-off table until you've checked.
B: Fine. And remind the volunteers to bring [G10]. We have enough boxes already.
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | volunteers | 23 | 10 | Yes |
| G02 | garden | 99 | 6 | Yes |
| G03 | showers | 230 | 7 | No |
| G04 | crowded | 305 | 7 | No |
| G05 | finishes | 338 | 8 | No |
| G06 | instead | 478 | 7 | Yes |
| G07 | entrance | 623 | 8 | No |
| G08 | caretaker | 741 | 9 | Yes |
| G09 | final | 859 | 5 | No |
| G10 | labels | 1029 | 6 | Yes |

### LIS-B2-05 — Follow an explanation and turn notes into meaning
Original MP3: `/foundation-audio/LIS-B2-05-v1.mp3` · 107.976 s · SHA-256 `2e77b11888893f5d4e0d84c50e725a133e4973fed0887ff58fabb35e4ed7c577` · Owner clearance PASS 2026-12-17. Source length 1640; FNV-1a 615169364. Light: G02, G04, G05, G06, G08, G11; Extra: all 11.

**Exact source with proposed Extra gaps**

```text
At a map-reading workshop, I use two drawings of an [G01] park. Both are based on the same layout, and both fit on a sheet of the same size. The first helps visitors walk from the east entrance to a small gallery. It marks the [G02] where paths divide and the footbridge that visitors need to cross. Benches and flower beds are left out.

The second drawing is for visitors who want somewhere to rest. It shows the entrances, benches and [G03] seats, but it doesn't mark every minor junction. The difference between these drawings is not simply the [G04] of information. It's the kind of information each visitor needs.

I also show a deliberately [G05] sketch of the route to the gallery. In this version, a curved section of the path is shown as a straight line. The order is still clear: first the fork in the path, then the bridge, and finally the gallery. This makes the sketch useful for remembering the [G06] of landmarks, not for [G07] the distance between them.

Of course, selecting details doesn't give a mapmaker permission to be [G08]. If the walking map tells visitors to cross a bridge that is closed, it fails at an important part of its job. Similarly, a seating map that shows a bench which has been removed gives [G09] information. On the other hand, a bench missing from the walking map does not establish that there is no bench in the park.

So when you compare maps, don't begin by [G10] the details. Ask what job each map is meant to do, whether it shows the information needed for that job, and whether that information is correct. A map can be [G11] and still be accurate.
```

| Gap | Exact answer | Offset | Length | Light? |
|---|---|---:|---:|---|
| G01 | imaginary | 52 | 9 | No |
| G02 | junctions | 231 | 9 | Yes |
| G03 | sheltered | 446 | 9 | No |
| G04 | amount | 561 | 6 | Yes |
| G05 | simplified | 661 | 10 | Yes |
| G06 | sequence | 928 | 8 | Yes |
| G07 | estimating | 959 | 10 | No |
| G08 | inaccurate | 1068 | 10 | Yes |
| G09 | misleading | 1263 | 10 | No |
| G10 | counting | 1440 | 8 | No |
| G11 | selective | 1608 | 9 | Yes |

## 5. Independent review — Q1–Q5
Q1: Academic usefulness and level of optional post-submit listening-to-spelling practice, not proficiency evidence. Does the selection fit actual goals and stage of these eight lessons?
Q2: Review ALL 70 exact words, keys and context; ensure suitable target, complete word, punctuation/labels preserved, unique literal answer, no excessive ambiguity or proper name burden. If correcting, specify exact lesson ID and gap ID, replacement word and occurrence/context or removal; do NOT rewrite original text.
Q3: Review Light subset of Extra, density and distribution by level and duration. Is B2 roughly 108 sec whole-track with 6/11 gaps sensible; what minimal useful scaffolding, if any? No unverified timestamps.
Q4: Assessment boundary: post-submit authorization, source/hash drift, literal check and feedback, no scoring/Mastery/persistence or transcript leakage. Do not create a new policy from this batch; verify alignment with baseline.
Q5: Exact rollout eligibility of 8 lessons after required corrections, if any. Existing 33 unchanged. No new audio generation, no requirement to re-approve previously accepted originals. 
Return PACKET_ID, BASELINE_SOURCES_VERIFIED, Q1–Q5 verdicts, per-lesson PASS/REQUIRED_CHANGE/HOLD, overall ACADEMIC PASS / PASS WITH REQUIRED CHANGES / FAIL / INSUFFICIENT EVIDENCE, MUST_FIX exact edits or NONE, OPTIONAL suggestions separately, eligibility and exact scope. Audio quality/timing, runtime QA, actual file playback and release OUT OF SCOPE / NOT TESTED. If baseline insufficient, name it. Review only this new batch, not old 33 or Pronunciation.
