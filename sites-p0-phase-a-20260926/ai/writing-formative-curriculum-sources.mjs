// Development-only exact projections from the immutable Curriculum 1.34.0 candidate.
// Not a provider authorization, learner route, or new rubric. C2 retains its existing adapter.
// These contracts deliberately exclude teaching examples, keys, model answers and other lessons.
const contracts = {
  "WRI-A1-01-Q5": {
    "lessonId": "WRI-A1-01",
    "level": "A1",
    "prompt": "Write a friendly self-introduction to a new classmate. Include your name or nickname, one school detail and one hobby. Aim for about 35–55 words. First plan your ideas, then write your own paragraph. Do not include an address, phone number or other private information.",
    "requirements": [
      "Include your name or nickname, one school detail and one hobby.",
      "First plan your ideas, then write your own paragraph."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A1-02-Q5": {
    "lessonId": "WRI-A1-02",
    "level": "A1",
    "prompt": "Write a friendly message inviting a classmate to an art-club activity. Say what you will do, give the day and time, and name a clear meeting place. Aim for about 35–55 words. Make a short plan before writing; do not include private home addresses or phone numbers.",
    "requirements": [
      "Say what you will do, give the day and time, and name a clear meeting place."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A1-03-Q5": {
    "lessonId": "WRI-A1-03",
    "level": "A1",
    "prompt": "Write one paragraph about EITHER a familiar person at school OR a place at school (real or imaginary). If you choose a person, explain who they are, what they do and why you like or appreciate them. If you choose a place, explain where it is, describe two features and say why you like it. Aim for about 40–60 words. Brainstorm three facts, make a short plan, then self-check your own paragraph. Do not include a private address, phone number or other personal contact details.",
    "requirements": [
      "If you choose a person, explain who they are, what they do and why you like or appreciate them.",
      "If you choose a place, explain where it is, describe two features and say why you like it."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A1-04-Q5": {
    "lessonId": "WRI-A1-04",
    "level": "A1",
    "prompt": "Write one paragraph about a typical SCHOOL DAY (real or imaginary). Include what you do before school, one thing you do at school, one activity after school, and a short ending. Aim for about 45–65 words. First brainstorm four relevant details and order them by time. Check the present simple and any frequency word. Do not include your address or other private details.",
    "requirements": [
      "Include what you do before school, one thing you do at school, one activity after school, and a short ending."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A2-01-Q3": {
    "lessonId": "WRI-A2-01",
    "level": "A2",
    "prompt": "Your friend Sam wants to visit a community garden with you. Write an email: suggest a day and time, explain how to get there, and say what you can do together. Write about 80–110 words.",
    "requirements": [
      "suggest a day and time, explain how to get there, and say what you can do together."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A2-01-Q7": {
    "lessonId": "WRI-A2-01",
    "level": "A2",
    "prompt": "Your friend Alex has joined your school book club but missed the first meeting. Write an EMAIL to Alex (about 80–110 words). Give a fictional day, time and place for the next meeting; explain what Alex should bring; and suggest ONE way to prepare. Use a friendly greeting and closing. Sign with a first name only. Do not include real personal contact details.",
    "requirements": [
      "Give a fictional day, time and place for the next meeting; explain what Alex should bring; and suggest ONE way to prepare.",
      "Use a friendly greeting and closing."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A2-02-Q5": {
    "lessonId": "WRI-A2-02",
    "level": "A2",
    "prompt": "Write an email to a friend about a school event different from the science-fair model, such as a fictional sports day or music performance. Explain when and where it happened, describe one activity, and say what you enjoyed and why. Aim for about 70–100 words. Before writing, note three relevant ideas; then draft and self-check. Do not include personal contact details.",
    "requirements": [
      "Explain when and where it happened, describe one activity, and say what you enjoyed and why."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A2-03-Q5": {
    "lessonId": "WRI-A2-03",
    "level": "A2",
    "prompt": "Your friend Mia likes drawing and can attend an activity only on Tuesdays. Two options are available: Art Club meets on Tuesday from 3:30–4:30 and offers drawing; Sports Club meets on Thursday from 3:30–5:00 and offers ball games. Write Mia a friendly email recommending ONE club. Say which club you recommend, explain TWO reasons using the information provided, and end with a helpful suggestion. Aim for about 80–110 words. Make a brief plan and then write your own answer. You may use a comparison, but accuracy matters more than fancy words.",
    "requirements": [
      "Say which club you recommend, explain TWO reasons using the information provided, and end with a helpful suggestion."
    ],
    "sources": [
      "Your friend Mia likes drawing and can attend an activity only on Tuesdays.",
      "Two options are available: Art Club meets on Tuesday from 3:30–4:30 and offers drawing; Sports Club meets on Thursday from 3:30–5:00 and offers ball games."
    ],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A2-04-Q7": {
    "lessonId": "WRI-A2-04",
    "level": "A2",
    "prompt": "Your classmate Sam planned to meet you for Art Club at 4:00 outside Room 5. The teacher has moved the club to the library and it now starts at 4:30. Write Sam a friendly message. Explain the change, suggest a clear public meeting place and time before the club starts, and ask Sam to confirm. Aim for about 70–100 words. Do not include private phone numbers or home addresses.",
    "requirements": [
      "Explain the change, suggest a clear public meeting place and time before the club starts, and ask Sam to confirm."
    ],
    "sources": [
      "Your classmate Sam planned to meet you for Art Club at 4:00 outside Room 5. The teacher has moved the club to the library and it now starts at 4:30."
    ],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A2-05-Q8": {
    "lessonId": "WRI-A2-05",
    "level": "A2",
    "prompt": "Independent writing, distinct prompt: A friend named Maya wants information about your school's weekend birdwatching group. Write Maya a friendly message explaining WHAT the group does, WHEN it meets (Saturday, 9:00 a.m.), WHERE students meet (school garden gate), and WHAT to bring (a pencil). Ask if Maya would like to join. Aim for 70–100 words. Do not give private addresses, phone numbers or invented prices.",
    "requirements": [
      "explaining WHAT the group does, WHEN it meets (Saturday, 9:00 a.m.), WHERE students meet (school garden gate), and WHAT to bring (a pencil).",
      "Ask if Maya would like to join."
    ],
    "sources": [
      "A friend named Maya wants information about your school's weekend birdwatching group.",
      "WHEN it meets (Saturday, 9:00 a.m.), WHERE students meet (school garden gate), and WHAT to bring (a pencil)."
    ],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-A2-06-Q8": {
    "lessonId": "WRI-A2-06",
    "level": "A2",
    "prompt": "Independent writing: Your school library asks students how to make the library more welcoming at break time. Suggest TWO realistic changes, explain why each would help students, and finish with a friendly recommendation. Aim for 80–110 words. Use no invented survey data or private student details.",
    "requirements": [
      "Suggest TWO realistic changes, explain why each would help students, and finish with a friendly recommendation."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-B1-01-Q3": {
    "lessonId": "WRI-B1-01",
    "level": "B1",
    "prompt": "Do you think short daily practice is more useful than one long study session each week? Give your opinion and support it with at least one specific example. Write about 120–160 words.",
    "requirements": [
      "Give your opinion and support it with at least one specific example."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-B1-02-Q10": {
    "lessonId": "WRI-B1-02",
    "level": "B1",
    "prompt": "Should schools give students one homework-free evening each week? Give your opinion, at least one clear reason and one specific example. Write about 120–160 words.",
    "requirements": [
      "Give your opinion, at least one clear reason and one specific example."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-B1-03-Q9": {
    "lessonId": "WRI-B1-03",
    "level": "B1",
    "prompt": "Your friend Alex wants an after-school English course. Alex is free only on Tuesday and Thursday, wants speaking practice, and can spend up to £30. Course A meets Tuesday for 60 minutes, costs £20 and focuses on conversation. Course B meets Wednesday and Thursday for 90 minutes, costs £25 and focuses on exam reading and writing. Write Alex a recommendation comparing the two courses. Use the information given, explain at least two relevant differences, acknowledge one limitation if useful, and make a clear final recommendation. Aim for about 120–160 words.",
    "requirements": [
      "Use the information given, explain at least two relevant differences, acknowledge one limitation if useful, and make a clear final recommendation."
    ],
    "sources": [
      "Your friend Alex wants an after-school English course. Alex is free only on Tuesday and Thursday, wants speaking practice, and can spend up to £30. Course A meets Tuesday for 60 minutes, costs £20 and focuses on conversation. Course B meets Wednesday and Thursday for 90 minutes, costs £25 and focuses on exam reading and writing."
    ],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-B1-04-Q8": {
    "lessonId": "WRI-B1-04",
    "level": "B1",
    "prompt": "Independent writing: Your school wants to encourage more students to walk or cycle to school *where safe and practical*. Write a short opinion response describing TWO possible benefits, explain why each might matter, and provide ONE clearly hypothetical or personal example without claiming that all students can travel this way. Aim for 120–160 words. Acknowledge one reasonable limitation (for example, distance or safe routes).",
    "requirements": [
      "describing TWO possible benefits, explain why each might matter, and provide ONE clearly hypothetical or personal example without claiming that all students can travel this way.",
      "Acknowledge one reasonable limitation (for example, distance or safe routes)."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-B1-05-Q8": {
    "lessonId": "WRI-B1-05",
    "level": "B1",
    "prompt": "Independent writing: Some students think schools should organise an **optional lunchtime reading circle** once a week. Do you agree, partly agree, or disagree? Write an opinion response explaining TWO different reasons and one specific example, recognise one possible difficulty, and end with a consistent conclusion. Aim for 130–170 words. Do not invent survey results or claim participation must be compulsory.",
    "requirements": [
      "explaining TWO different reasons and one specific example, recognise one possible difficulty, and end with a consistent conclusion."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-B1-06-Q8": {
    "lessonId": "WRI-B1-06",
    "level": "B1",
    "prompt": "Independent writing: A community centre is considering a **weekend repair club for families**. Write a short, balanced recommendation about whether it should try a pilot session. Give two reasons, one realistic example, one limitation, and a conclusion. Use only connectors that express the intended relationship. Aim for 130–170 words. Do not invent formal statistics, prices or personal information.",
    "requirements": [
      "Give two reasons, one realistic example, one limitation, and a conclusion."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none"
  },
  "WRI-B1-07-Q8": {
    "lessonId": "WRI-B1-07",
    "level": "B1",
    "prompt": "Independent writing: Write a polite email to your headteacher suggesting a **quiet study space at lunchtime**. Explain who might benefit, give two practical features, suggest how students could share the room fairly and acknowledge one possible limitation. Aim for 130–170 words. Then add a separate 3-line revision note: (1) one task detail checked, (2) one idea improved, (3) one language correction. Do not add names, phone numbers or private information.",
    "requirements": [
      "Explain who might benefit, give two practical features, suggest how students could share the room fairly and acknowledge one possible limitation.",
      "Then add a separate 3-line revision note: (1) one task detail checked, (2) one idea improved, (3) one language correction."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "note"
  },
  "WRI-C1-01-Q1": {
    "lessonId": "WRI-C1-01",
    "level": "C1",
    "prompt": "Write a 230–320-word briefing for the Birchbank council, using the six notes in an order you defend. Present a clear decision question, report the limited temperature observations, compare the competing priorities, acknowledge sampling and safety/budget limits, and recommend an evidence-gathering next step. Use meaningful cross-paragraph reference, not a fixed number of linking expressions. Add a one-sentence explanation of your most important paragraph transition below the briefing.",
    "requirements": [
      "Present a clear decision question, report the limited temperature observations, compare the competing priorities, acknowledge sampling and safety/budget limits, and recommend an evidence-gathering next step.",
      "Use meaningful cross-paragraph reference, not a fixed number of linking expressions.",
      "Add a one-sentence explanation of your most important paragraph transition below the briefing."
    ],
    "sources": [
      "1. The Birchbank School recorded courtyard temperatures on six sunny afternoons, at two shaded benches and two exposed tables. At the recorded times, the shaded benches averaged roughly 3°C cooler than the exposed tables; measurement locations and times were limited.\n2. Some students proposed additional shade sails. Others worried that fixed structures might limit activities and require maintenance.\n3. The six-day comparison does not show year-round conditions or how students would choose to use the space after changes.\n4. The facilities team says the proposed structures would need a safety assessment and a maintenance budget; neither has been approved.\n5. The student council needs a recommendation about whether to investigate a reversible pilot rather than approve permanent construction immediately.\n6. A separate optional suggestion board received comments from 31 pupils, but the council cannot treat those comments as representative of all year groups."
    ],
    "sourceBoundary": {
      "start": "1. The Birchbank School",
      "end": "CORE-3 — Independent unscored Writing.",
      "includeStart": true
    },
    "revisionMode": "none"
  },
  "WRI-C1-02-Q1": {
    "lessonId": "WRI-C1-02",
    "level": "C1",
    "prompt": "Write a 260–340-word recommendation to the consortium board. Take any defensible position. State the decision and criteria; report the observed groups accurately; make the inferential warrant explicit; address the strongest access-related objection and its evidential limit; propose a feasible conditional response or explain why one is not justified; specify what evidence would change the decision. Then add a brief revision note identifying one claim or transition you strengthened and why. Do not invent causal findings, staffing approval or consensus.",
    "requirements": [
      "State the decision and criteria",
      "report the observed groups accurately",
      "make the inferential warrant explicit",
      "address the strongest access-related objection and its evidential limit",
      "propose a feasible conditional response or explain why one is not justified",
      "specify what evidence would change the decision.",
      "Then add a brief revision note identifying one claim or transition you strengthened and why."
    ],
    "sources": [
      "A school consortium is deciding whether to extend shared online revision workshops next term. The decision is about a limited extension, not a mandatory system-wide change.\nA — Trial coordinator: six schools offered eight optional online workshops. Among the 84 pupils who attended at least four, 68 submitted a practice assignment on time; among 76 registered pupils who attended fewer than four, 43 did. These groups were self-selected; prior attainment and available study time were not controlled. Attendance logs establish participation, not learning gains.\nB — Access officer: interviews with 14 non-attending pupils identified several scheduling conflicts and unreliable home connections. The interviews were voluntary and cannot estimate the prevalence of barriers. Two schools could provide supervised after-school access, but staffing is not yet secured.\nC — Finance note: a six-week extension with two supervised access sessions per school is within a provisional budget estimate if staffing is confirmed. A permanent rollout requires a separate decision. The consortium wants a fair participation measure and comparable learning evidence before deciding on further expansion."
    ],
    "sourceBoundary": {
      "start": "**CORE-3 — Independent Writing source bundle (fictional).**",
      "end": "**CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "note"
  },
  "WRI-C1-03-Q1": {
    "lessonId": "WRI-C1-03",
    "level": "C1",
    "prompt": "Write a 220–280-word comparative briefing for centre staff, organised by theme: observed use/completeness, provenance of the digest, access limitations and current operating rules. Then write a 70–100-word plain-language notice for prospective applicants, explaining what they can do now and what is still uncertain. Retain the distinct units (forms, contacts, people), source attribution where relevant, and the difference between submission and allocation. Add a brief source-fidelity revision note explaining one detail retained, one detail omitted or simplified in the notice and why neither choice changes the meaning. Do not invent a decision, measured prevalence, independent corroboration or guaranteed place.",
    "requirements": [
      "organised by theme: observed use/completeness, provenance of the digest, access limitations and current operating rules.",
      "explaining what they can do now and what is still uncertain.",
      "Retain the distinct units (forms, contacts, people), source attribution where relevant, and the difference between submission and allocation.",
      "Add a brief source-fidelity revision note explaining one detail retained, one detail omitted or simplified in the notice and why neither choice changes the meaning."
    ],
    "sources": [
      "A local cultural centre is considering an online application process for workshop places. Prepare a neutral information briefing, not an argument for a preferred policy.\nA — Pilot register: during the three-week pilot, 118 applications were submitted through the online form; 93 included all required fields on first submission. These counts refer to submitted forms, not unique applicants or all attempted applications. Staff recorded 14 follow-up contacts about incomplete submitted forms; some forms required more than one contact. The register cannot show how many potential applicants abandoned the form before submitting.\nB — Communications digest: the centre's digest calls the pilot “a success for 118 applicants” and quotes the register as its sole source. It also reports a suggestion, not a decision, that assisted applications might be offered at two sites next month. The digest has not been checked against a list of distinct applicants.\nC — Access team and service manager's joint note: in a small voluntary feedback session, participants identified unclear document-upload instructions and difficulty accessing the form on shared devices. The session cannot establish how common those barriers are. The manager confirms that the current paper application route remains open; an online submission does not secure a place until staff send a separate allocation confirmation. Assisted application sessions remain proposed, with staffing not yet agreed. The team plans to compare complete application and abandonment measures in a subsequent pilot; no date or expansion decision has been confirmed."
    ],
    "sourceBoundary": {
      "start": "**CORE-3 — Independent Writing source bundle (fictional).**",
      "end": "**CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "note"
  },
  "WRI-C1-04-Q1": {
    "lessonId": "WRI-C1-04",
    "level": "C1",
    "prompt": "Write a 300–390-word professional report for the operations manager, including a descriptive title, an executive summary of approximately 50–75 words within the overall range, purpose, evidence-based findings and limitations, and prioritised recommendations. Explain how the observed figures relate without claiming causation or user satisfaction. Include a feasible action owner, required approval, continued assistance and an evaluation measure. Distinguish the existing service from the proposed instruction-sheet test. After the report, add a brief revision note showing how one summary sentence was checked against the body and how one action was made more specific. Write your own prose; headings may be used but do not submit only a checklist. No outside facts required.",
    "requirements": [
      "including a descriptive title, an executive summary of approximately 50–75 words within the overall range, purpose, evidence-based findings and limitations, and prioritised recommendations.",
      "Explain how the observed figures relate without claiming causation or user satisfaction.",
      "Include a feasible action owner, required approval, continued assistance and an evaluation measure.",
      "Distinguish the existing service from the proposed instruction-sheet test.",
      "After the report, add a brief revision note showing how one summary sentence was checked against the body and how one action was made more specific."
    ],
    "sources": [
      "Topic: service quality at a community translation and information desk. The manager asks for a report on the first month of a new appointment arrangement, not a proposal for an entirely new service.\nA — Reception record: across four weeks, staff recorded 108 attended appointments and 16 occasions when visitors arrived with incomplete documents. In the previous four weeks, 92 appointments were attended and 12 incomplete-document occasions recorded. Staff used the same counting rules, but the mix of enquiry types differed. Repeat appointments are possible; the register does not identify unique users or measure satisfaction.\nB — Case coordinator's note: staff found that some visitors needed clarification of document instructions before an appointment. In six of the 16 recorded incomplete-document occasions, a staff member noted uncertainty about which supporting document was required; the other ten have no comparable reason recorded. The coordinator suggests testing clearer instructions, but the note does not establish why every case occurred.\nC — Operations manager's constraints: the current appointment service will remain open. A revised instruction sheet may be tested if the coordinator checks accuracy and the manager approves the draft; staff must keep the existing assistance route available. The supervisor could review incomplete-document occasions and clarification contacts after four weeks of the test. No additional staffing or permanent procedure change has been approved."
    ],
    "sourceBoundary": {
      "start": "**CORE-3 — Independent Writing source bundle (fictional).**",
      "end": "**CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "note"
  },
  "WRI-C1-05-Q1": {
    "lessonId": "WRI-C1-05",
    "level": "C1",
    "prompt": "Write a 320–420-word proposal to the centre board, including an executive summary of about 50–75 words within that range. Request a precise decision, compare the two options against accessibility and workload, and distinguish estimated hours from the available allocation. Propose an option within current resources or explain the separate approval that would be required for a different option; do not assume extra hours. Specify the scope, role responsibilities, dependencies, relative implementation sequence, a contingency if a prerequisite cannot be met, and a review plan including an appropriate proposed measure of understanding (not a fabricated result). Preserve the existing instructions and the separate later decision. Add a brief revision log outside the main word range explaining one resource or authority correction and one summary-to-plan consistency check. Use formal, readable language and headings where helpful.",
    "requirements": [
      "Request a precise decision, compare the two options against accessibility and workload, and distinguish estimated hours from the available allocation.",
      "Propose an option within current resources or explain the separate approval that would be required for a different option",
      "Specify the scope, role responsibilities, dependencies, relative implementation sequence, a contingency if a prerequisite cannot be met, and a review plan including an appropriate proposed measure of understanding (not a fabricated result).",
      "Preserve the existing instructions and the separate later decision.",
      "Add a brief revision log outside the main word range explaining one resource or authority correction and one summary-to-plan consistency check."
    ],
    "sources": [
      "A neighbourhood learning centre wants to trial a short orientation programme for new volunteers. The board is considering one four-week pilot, not permanent recruitment or a full training programme.\nA — Need and criteria: supervisors logged 15 requests for clarification of routine procedures over two weeks, but did not record unique volunteers or subsequent performance. A voluntary feedback session identified difficulty finding written instructions and arranging time to ask questions. The board wants accessible orientation, a manageable workload and evidence for a later decision.\nB — Option estimates from the training coordinator: Option A, four in-person group sessions, requires 12 coordinator hours and a room for every session; it offers live questions but attendance timing may be restrictive. Option B, a short written guide and two question sessions, requires eight coordinator hours and one room booking for each question session; it offers flexible reading but some volunteers may need additional clarification. Both estimates include preparation and follow-up; neither option's learning effectiveness has been tested. Ten coordinator hours are available for the pilot; any additional hours need separate approval. Existing printed instructions remain available during either pilot.\nC — Delivery and authority: the board may authorise a pilot within the ten hours, subject to confirmed room booking and coordinator availability. The coordinator can prepare the materials; the duty supervisor can record clarification contacts and gather optional feedback; the board decides after four weeks whether to repeat, modify or stop. A comparable measure of volunteers' understanding has not yet been designed. No room booking, pilot start date or extra hours have been approved."
    ],
    "sourceBoundary": {
      "start": "**CORE-3 — Independent Writing source bundle (fictional).**",
      "end": "**CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "note"
  },
  "WRI-C1-06-Q1": {
    "lessonId": "WRI-C1-06",
    "level": "C1",
    "prompt": "Write a 240–320-word reply to the partner and internal reviewer in the shared thread, acknowledging the need for advance notice and the reviewer's concern without claiming either intended criticism. Distinguish completed language review from approval of arrangements. Ask a focused clarification about the partner's meaning or information needs; propose a practical internal availability enquiry consistent with the decision note. Suggest a shared convention that explicitly identifies review status, approver and follow-up, while keeping external invitations unapproved. Then write a 45–75-word follow-up message for the programme manager stating the actual decision status and one unresolved issue. Add a brief revision note explaining how you reduced a possible interpersonal misunderstanding and made one operational boundary clearer. Do not invent consensus, approval, timetable or personal information. Use readable professional English; do not simply list the instructions.",
    "requirements": [
      "acknowledging the need for advance notice and the reviewer's concern without claiming either intended criticism.",
      "Distinguish completed language review from approval of arrangements.",
      "Ask a focused clarification about the partner's meaning or information needs; propose a practical internal availability enquiry consistent with the decision note.",
      "Suggest a shared convention that explicitly identifies review status, approver and follow-up, while keeping external invitations unapproved.",
      "stating the actual decision status and one unresolved issue.",
      "Add a brief revision note explaining how you reduced a possible interpersonal misunderstanding and made one operational boundary clearer."
    ],
    "sources": [
      "Topic: a joint volunteer mentoring programme. You are the network's coordination contact and have no authority to approve external invitations.\nA — Partner message in shared thread: “We may have been too optimistic about having the invitation ready. Would it be possible to get a more definite answer from your team? We usually interpret a completed review checklist as permission to circulate a document, so we told our volunteers to expect news soon. Our volunteers have limited availability and would benefit from advance notice.”\nB — Internal reviewer's message: “I marked the wording checklist complete because I had finished checking language. I did not approve the mentoring arrangements. The safeguarding coordinator must confirm supervision and contact arrangements before invitations go out. I am concerned the reference to a more definite answer could be read as criticism of my work; I am willing to clarify my checklist in the shared thread.”\nC — Coordinator's decision note: no invitations or registration link may be circulated yet. An internal availability enquiry without participant details or any promised date is permitted; it may ask volunteers which time windows could work. The safeguarding coordinator will review supervision arrangements, but the completion date is unknown. Partners may agree a shared checklist convention; only the programme manager can approve external invitations after the safeguard review."
    ],
    "sourceBoundary": {
      "start": "**CORE-3 — Independent Writing source bundle (fictional).**",
      "end": "**CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "note"
  },
  "WRI-C1-07-Q1": {
    "lessonId": "WRI-C1-07",
    "level": "C1",
    "prompt": "Write a 330–430-word decision briefing for the steering group, including a concise executive summary within that range. Explain the original and corrected evidence and the unchanged total, distinguish sessions from people and participation from learning, compare the coordinator's and supervisor's priorities fairly, and recommend a bounded next step or a justified postponement. Preserve the existing safety orientation and conditional staffing; propose relevant evaluation measures for understanding and access without inventing results. Add a short three-part revision log outside the main range: one evidence/inference repair, one organisation or audience repair, and one language repair, with before/after phrases from your own draft. Finish with two reflection sentences naming a strength you can support with a specific example from this task and a next learning action. Do not claim that this task establishes C1 proficiency.",
    "requirements": [
      "Explain the original and corrected evidence and the unchanged total, distinguish sessions from people and participation from learning, compare the coordinator's and supervisor's priorities fairly, and recommend a bounded next step or a justified postponement.",
      "Preserve the existing safety orientation and conditional staffing; propose relevant evaluation measures for understanding and access without inventing results.",
      "Add a short three-part revision log outside the main range: one evidence/inference repair, one organisation or audience repair, and one language repair, with before/after phrases from your own draft.",
      "Finish with two reflection sentences naming a strength you can support with a specific example from this task and a next learning action."
    ],
    "sources": [
      "Topic: a local makers' network is considering a second month of a shared tool-orientation programme. You are writing for its steering group, which has not approved continuation.\nA — Evaluation register: the first month recorded 74 completed orientation sessions. The initial summary described 51 as first-time sessions and 23 as follow-ups, implying wide reach among new members. The register counts completed sessions, not distinct people, and does not measure independent tool use or learning gains.\nB — Subsequent register review: seven sessions recorded as first-time were follow-ups. Corrected counts: 44 first-time and 30 follow-up sessions; total remains 74. The review does not establish how many distinct new members attended because some records use different session identifiers. An optional discussion with participants identified benefits of demonstrations and difficulty attending at fixed times; it does not establish prevalence.\nC — Service note: the coordinator favours a four-week continuation with flexible printed instructions and scheduled assistance, retaining the existing safety orientation. A supervisor cautions that printed instructions alone cannot verify practical understanding; supervised checks would be necessary. The centre can allocate six staff hours for additional assistance, but the rota has not been confirmed. A separate decision is needed for expansion beyond the pilot. The steering group wants evidence about independent understanding and access barriers rather than just session counts."
    ],
    "sourceBoundary": {
      "start": "**CORE-3 — Independent Writing source bundle (fictional).**",
      "end": "**CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "pair"
  },
  "WRI-B2-01-Q1": {
    "lessonId": "WRI-B2-01",
    "level": "B2",
    "prompt": "Write a 170–220 word formal email to the fictional Brookfield Youth Library committee. Using Sources A and B below, recommend whether it should test later Thursday opening. Include at least two precise facts, one evidence limitation, one conditional/appropriately qualified statement, and two measurable safeguards for a short trial. You may support or oppose a trial if your reasoning matches the texts. Do not claim guaranteed academic outcomes. Write your own email; no model answer is provided.",
    "requirements": [
      "Include at least two precise facts, one evidence limitation, one conditional/appropriately qualified statement, and two measurable safeguards for a short trial.",
      "Do not claim guaranteed academic outcomes."
    ],
    "sources": [
      "SOURCE A\nThe Brookfield Youth Library is considering a six-week trial of later opening on Thursdays. Its planning team currently knows that 46 of 72 respondents to a voluntary online poll preferred later hours. However, only families already signed up for library news received the link; the team has not measured preferences among students who rarely visit. Two volunteers are available on Thursday evenings, but the library has not tested whether the later shift would affect weekend staffing. A librarian argues that a limited pilot could reveal actual attendance patterns without requiring a permanent decision. The proposal says the library **might** extend Thursday hours if volunteers and safety arrangements are confirmed. It does not promise that the trial will begin next month.\n\nSOURCE B\nIn a separate note, the student advisory group supports testing later Thursday opening but raises a qualification: “A timetable that helps current visitors may still overlook students with long journeys home.” The group recommends recording the number of visitors by time band, collecting anonymous travel-time categories only when people choose to share them, and comparing staffing costs with the same period last term. Its note adds that a trial should keep one afternoon study room available, rather than making every service dependent on late opening. Some members believe later access would help examination preparation; others warn that exam results would not by themselves establish that opening hours caused any improvement. The group asks for a review meeting before any long-term commitment."
    ],
    "sourceBoundary": {
      "start": "CORE-3 — Read the exact paired Source texts before writing:",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-02-Q1": {
    "lessonId": "WRI-B2-02",
    "level": "B2",
    "prompt": "Write a 170–220 word notice for Riverton School’s family newsletter, using both source passages below. Clearly explain the status of the digital timetable project, give two findings from the short trial with correct numbers, identify one access concern, state what the school plans next and explain at least one non-digital feedback option. Use appropriate neutral register and do not invent a rollout date or outcome. Finish with a concise invitation to respond.",
    "requirements": [
      "Clearly explain the status of the digital timetable project, give two findings from the short trial with correct numbers, identify one access concern, state what the school plans next and explain at least one non-digital feedback option.",
      "Use appropriate neutral register and do not invent a rollout date or outcome.",
      "Finish with a concise invitation to respond."
    ],
    "sources": [
      "SOURCE A\nRiverton School is preparing a message about a proposed digital timetable. The draft for students reads: “Hey everyone! The new timetable app is super cool and will totally fix timetable confusion. Download it immediately!” Yet the committee has only completed a four-day voluntary trial with 24 students. Six students reported that the app was difficult to use on older phones, and three preferred a printed weekly schedule. The committee has not decided whether the app will become the primary timetable service. Its actual recommendation is to extend the trial, keep a printed alternative and gather feedback from students who did not volunteer for the first test. A communications teacher warns that the draft describes possible advantages as guaranteed results.\n\nSOURCE B\nA second draft is addressed to parents and carers: “The school is evaluating an optional digital timetable tool. In a four-day trial, 18 of 24 participating students found it helpful, while some reported access difficulties. No permanent change has been approved. The school will review compatibility with older devices and retain printed schedules during a longer trial. Families may provide feedback using the paper form available in the office, or through a voluntary online survey.” A teacher notes that this version is more suitable for external communication because it separates a limited result from future action, provides an alternative access route and avoids blaming students for not using the app. The note does not claim the online survey will represent every family."
    ],
    "sourceBoundary": {
      "start": "CORE-3 — Read the exact paired Source texts before writing:",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-03-Q1": {
    "lessonId": "WRI-B2-03",
    "level": "B2",
    "prompt": "Write a 180–230 word recommendation memo to the fictional Brookgate local council. Using the two reports below, explain the recorded crossing result and the shop feedback with their correct sample limits. Offer one fair counterargument and a specific plan for an extended pilot that tests both pedestrian safety and business access. You may recommend continuing, modifying or pausing the trial if your reasoning is consistent with the sources. Do not invent accident counts, proof of causation or the views of non-respondents.",
    "requirements": [
      "Using the two reports below, explain the recorded crossing result and the shop feedback with their correct sample limits.",
      "Offer one fair counterargument and a specific plan for an extended pilot that tests both pedestrian safety and business access.",
      "Do not invent accident counts, proof of causation or the views of non-respondents."
    ],
    "sources": [
      "SOURCE C\nThe Brookgate Safe Routes group trialled a traffic-free lane outside one primary school on four Friday mornings. Volunteers recorded 11 vehicle conflicts at the crossing over four comparison Fridays before the trial and six over four Fridays during the trial. The group describes a conflict as a moment when a volunteer saw a vehicle and pedestrian approach the same crossing space and one changed course abruptly. It argues that the reduction is encouraging, but it has not measured total pedestrian traffic, traffic diversions to nearby roads, or whether the comparison periods had similar weather and school events. It recommends a longer monitored pilot rather than a permanent restriction immediately.\n\nSOURCE D\nA local shop association notes that some deliveries were delayed during the four trial mornings. Its short survey includes replies from nine of the 27 shops contacted; six respondents reported inconvenience, while three noticed no change. The association asks for clearer delivery windows and checks on nearby roads before any extension. It does not claim that the trial increased accidents, and it does not deny that the volunteers recorded fewer conflicts at the crossing. A joint meeting proposes testing fixed delivery slots and collecting both pedestrian counts and vehicle movements on surrounding streets. The two groups disagree about practical priorities but both favour gathering better information before making a permanent decision."
    ],
    "sourceBoundary": {
      "start": "CORE-3 — Read the exact paired Source texts before writing:",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-04-Q1": {
    "lessonId": "WRI-B2-04",
    "level": "B2",
    "prompt": "Write 80–110 words for the student council. Summarise the evidence from both texts, identify one point of difference and state one important thing neither source can prove. Attribute each figure or preference to its source. This task has no exact-match answer, percentage score or automatic B2 judgement.",
    "requirements": [
      "Summarise the evidence from both texts, identify one point of difference and state one important thing neither source can prove.",
      "Attribute each figure or preference to its source."
    ],
    "sources": [
      "Text A — Bicycle parking trial: site count note.  \nFor four weeks, volunteers counted bicycles parked at the school's main entrance at 8:00 a.m. on each Wednesday. The average was 42 bicycles before a trial of additional parking stands and 65 during the trial. Volunteers used the same entrance and counting time, but did not record the weather, the number of students attending, or how the cyclists travelled to the school gate. The note says the counts increased while the trial was running. It does not claim that the stands alone caused the increase or that road accidents became less common.\n\nText B — Parent travel questionnaire: summary.  \nA parent association invited families to answer an optional online questionnaire about journeys to school. Ninety parents responded. Of those respondents, 54 selected “a safer crossing near the gate” as their top improvement, while 23 selected “more bicycle stands”; the others selected different ideas. This was a preference questionnaire, not a count of bicycles or a study of accidents. Families who did not answer might have different views. The association recommended examining crossing safety before making another large spending decision."
    ],
    "sourceBoundary": {
      "start": "Original source evidence:",
      "end": "Question format:",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-05-Q1": {
    "lessonId": "WRI-B2-05",
    "level": "B2",
    "prompt": "Write 90–120 words for a school newsletter: “Should the library pilot continue?” Combine one finding from each source, explain a limitation of at least one measure, and propose one practical next step. Do not assume every survey respondent used the library. No automatic quality grade.",
    "requirements": [
      "Combine one finding from each source, explain a limitation of at least one measure, and propose one practical next step.",
      "Do not assume every survey respondent used the library."
    ],
    "sources": [
      "Text A — Library service pilot log.  \nFor six weeks, the school library stayed open until 6 p.m. on Tuesdays and Thursdays. Staff recorded an average of 28 visits per extended afternoon, compared with 18 visits during the same weekday time slots in an earlier six-week period. These figures count visits rather than unique students. Staff frequently saw learners revising in small groups. The log does not record how many visitors would have studied elsewhere, whether grades changed, or whether the previous six weeks had the same examination timetable.\n\nText B — Student feedback form.  \nA student committee collected 120 voluntary responses after the pilot. Seventy-three students marked “later hours helped me find study time,” and 31 marked “getting home later can be difficult.” Respondents could select more than one statement, so the groups may overlap. Sixteen selected “no strong view” as one of their responses. Several comments recommended publishing the bus timetable beside the opening times. The form measured reported experience and concerns, not the number of distinct visitors to the library."
    ],
    "sourceBoundary": {
      "start": "Original source evidence:",
      "end": "CORE-3 — Compose",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-06-Q1": {
    "lessonId": "WRI-B2-06",
    "level": "B2",
    "prompt": "Write a five-line argument outline recommending whether to extend the quiet-room trial. Include (1) your position, (2) one measured observation, (3) one fair staffing counterargument, (4) a direct and feasible response, (5) one unanswered question. You may take either position if the evidence is used fairly. Do not score writing quality automatically.",
    "requirements": [
      "Include (1) your position, (2) one measured observation, (3) one fair staffing counterargument, (4) a direct and feasible response, (5) one unanswered question."
    ],
    "sources": [
      "For four weeks, one school trialled opening a supervised quiet study room at lunchtime, with 60 available seats. Daily entry counts ranged from 22 to 40; the counts did not identify repeat visitors. During the same month, recorded hallway noise complaints dropped from six to two, but other timetable changes occurred too. Ten staff members submitted comments; several thought the room was valuable, and some warned that reliable supervision would take time away from other duties. No comparison school or long-term outcomes were measured."
    ],
    "sourceBoundary": {
      "start": "Original source evidence:",
      "end": "CORE-3 — Compose",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-07-Q1": {
    "lessonId": "WRI-B2-07",
    "level": "B2",
    "prompt": "Write a 110–150-word recommendation to the head teacher on whether to continue testing structured peer feedback. Include (i) the observed 92% versus 86% submission result accurately, (ii) two limitations, (iii) a reasonable counterargument and (iv) the next evidence the school should collect. You may recommend continuing or pausing the experiment if your reasoning is defensible. No automated semantic score.",
    "requirements": [
      "Include (i) the observed 92% versus 86% submission result accurately, (ii) two limitations, (iii) a reasonable counterargument and (iv) the next evidence the school should collect."
    ],
    "sources": [
      "Eight classes tried two approaches for four weeks. Four classes offered optional, structured peer comments on first drafts; four continued with teacher comments alone. Classes were not assigned at random. In the peer-comment group, 92% of students submitted a second draft, compared with 86% in the other group. These percentages do not measure draft quality. Teachers reported that some peer comments were specific and useful but others were too general. The peer-comment classes also had slightly different assignment deadlines. The school wants to decide whether to run another pilot, not declare a proven academic improvement."
    ],
    "sourceBoundary": {
      "start": "Original source evidence:",
      "end": "CORE-3 — Compose",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-08-Q1": {
    "lessonId": "WRI-B2-08",
    "level": "B2",
    "prompt": "Write a 190–250-word report to the Westmere School Council. Include (i) the decision under consideration, (ii) at least one accurate bounded fact from each source, (iii) two limitations or implementation risks, (iv) one fair counterargument, and (v) a conditional recommendation with two measurements for a future trial. You may recommend proceeding, postponing or rejecting the trial if your evidence is fair. Do not add research or results not supplied. Submit your own text, not a checklist.",
    "requirements": [
      "Include (i) the decision under consideration, (ii) at least one accurate bounded fact from each source, (iii) two limitations or implementation risks, (iv) one fair counterargument, and (v) a conditional recommendation with two measurements for a future trial.",
      "Do not add research or results not supplied."
    ],
    "sources": [
      "Source A — Student council survey memorandum. The fictional Westmere School considers opening the covered sports court for supervised after-school activities twice a week. A voluntary online survey received 96 responses; 61 respondents preferred access after classes. The survey link was posted on the sports clubs' shared noticeboard, and year groups were not sampled evenly. Preferences of non-respondents are unknown.\n\nSource B — Facilities coordinator's note. In a three-day trial, the court was used by between 18 and 27 pupils each afternoon. The coordinator estimates that opening twice a week would require a trained supervisor and a final equipment check, but the staffing rota is not approved. One trial day coincided with cancellation of outdoor practice because of rain. The figures do not measure exercise improvement or longer-term attendance."
    ],
    "sourceBoundary": {
      "start": "Source A —",
      "end": "CORE-3 — Independent",
      "includeStart": true
    },
    "revisionMode": "none"
  },
  "WRI-B2-09-Q1": {
    "lessonId": "WRI-B2-09",
    "level": "B2",
    "prompt": "Write a 180–240-word revised recommendation for a school newsletter, followed by a brief three-point revision log (not counted in the main word range). Keep the evidence accurate, address the staffing counterargument, state what remains unknown and propose a feasible next step. You may retain the conclusion only if appropriately qualified. Do not present your draft as proof of a proficiency level.",
    "requirements": [
      "followed by a brief three-point revision log (not counted in the main word range).",
      "Keep the evidence accurate, address the staffing counterargument, state what remains unknown and propose a feasible next step.",
      "You may retain the conclusion only if appropriately qualified."
    ],
    "sources": [
      "Source A — Fictional school media club record. Over two weeks, 38 students attended at least one session explaining how to check the origin of a digital poster before sharing it. Twenty of these students completed an optional reflection form. The school did not measure later sharing behaviour or compare the students with a group that received no session.\n\nSource B — Teacher observation. Teachers reported that discussion was lively, but some students struggled to distinguish the poster's original publisher from an account that reposted it. The media club cannot add sessions next term unless an additional teacher volunteers."
    ],
    "sourceBoundary": {
      "start": "Source A —",
      "end": "Flawed draft to revise",
      "includeStart": true
    },
    "revisionMode": "baselineOnly",
    "baselineBoundary": {
      "start": "Flawed draft to revise (deliberately unreliable): “",
      "end": "”\n",
      "includeStart": false
    },
    "baselineText": "The media club has proved that misinformation will disappear from our school. Everybody learned to verify posters because thirty-eight students came to the sessions. Also, the workshops were fun. On the other hand, the club needs more teachers, but that does not matter because enthusiasm is enough. Therefore the school must make this programme compulsory immediately."
  },
  "WRI-B2-10-Q1": {
    "lessonId": "WRI-B2-10",
    "level": "B2",
    "prompt": "Write a 170–230-word neutral meeting brief for the school principal. Include the proposal, at least two distinguishable viewpoints, one sampling limitation, the consent/review safeguard, the exact limited decision, and all three action owners. End with what is not yet approved. Do not claim the form proves school-wide demand. Write coherent prose, not merely a bullet list.",
    "requirements": [
      "Include the proposal, at least two distinguishable viewpoints, one sampling limitation, the consent/review safeguard, the exact limited decision, and all three action owners.",
      "End with what is not yet approved.",
      "Do not claim the form proves school-wide demand."
    ],
    "sources": [
      "Source A — Notes from a student newspaper meeting. The Rivergate School newspaper may introduce a fortnightly student interview page. Maya supports a pilot because 19 students submitted potential interview topics via a voluntary form shared on the paper's social feed. Evan notes the form reached mainly current readers and suggests asking non-readers what they would find useful. Selin, the safeguarding lead, requires interview consent and a review process for quotations before publication. No policy or interview page has yet been approved.\n\nSource B — Chair's action log. The editorial team agreed only to design one unpublished sample interview page. Maya will draft neutral sample questions; Evan will propose a broader feedback route; Selin will provide an approval checklist. The sample page must not be published or include real student interviews until consent and editorial review arrangements have been confirmed. A decision about a recurring section will follow an audience test."
    ],
    "sourceBoundary": {
      "start": "CORE-3:",
      "end": "CORE-4:",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-11-Q1": {
    "lessonId": "WRI-B2-11",
    "level": "B2",
    "prompt": "Write 190–250 words to the centre's management committee recommending whether and how to continue digital notices. You may support digital-first, dual-format or a cautious pause, provided the reasoning is fair. Include: an accurate limitation of the 146 scans; one benefit and one access concern; a response to a plausible counterargument; a conditional next step with two distinct measures for a future trial; and a statement of what is not yet known. Do not add invented results or automatically infer user proficiency.",
    "requirements": [
      "Include: an accurate limitation of the 146 scans; one benefit and one access concern; a response to a plausible counterargument; a conditional next step with two distinct measures for a future trial; and a statement of what is not yet known.",
      "Do not add invented results"
    ],
    "sources": [
      "Source A — Municipal notice-board trial. Larchfield Community Centre tried a QR-code notice board for one month. The QR link was scanned 146 times, but the centre did not record unique users, reading completion or attendance at activities. Visitors could still ask staff for a printed timetable. Staff reported that updating a single digital schedule was convenient but correcting an incorrect event time required a second check of printed notices.\n\nSource B — Accessibility consultation note. In a short voluntary consultation, several older visitors and two young people without reliable mobile data said they preferred a clearly displayed paper timetable. Others valued being able to check changes on their phones. These comments are useful but not a representative survey. The centre has not estimated how many staff hours a dual-format system would require or measured whether it improves event participation."
    ],
    "sourceBoundary": {
      "start": "CORE-3:",
      "end": "CORE-4:",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B2-12-Q1": {
    "lessonId": "WRI-B2-12",
    "level": "B2",
    "prompt": "Write a 180–240-word recommendation to the Millbrook Community Archive committee. Recommend one available four-week pilot (two Saturday hands-on sessions or four weekday drop-in displays), not a combined programme. Explain your choice using accurate details from both sources; identify at least one limitation in the workshop feedback; address a fair objection or trade-off to your choice; include the supervision and non-handling safeguards; and propose at least two relevant measures plus a decision point at the end of the pilot. Use a formal but accessible register and coherent paragraphs. Do not claim the weekday format is proven effective or that all visitors prefer hands-on activities. Word range is planning guidance only.",
    "requirements": [
      "Recommend one available four-week pilot (two Saturday hands-on sessions or four weekday drop-in displays), not a combined programme.",
      "Explain your choice using accurate details from both sources; identify at least one limitation in the workshop feedback; address a fair objection or trade-off to your choice; include the supervision and non-handling safeguards; and propose at least two relevant measures plus a decision point at the end of the pilot.",
      "Use a formal but accessible register and coherent paragraphs.",
      "Do not claim the weekday format is proven effective or that all visitors prefer hands-on activities."
    ],
    "sources": [
      "Source A — Millbrook Community Archive workshop note. A Saturday workshop tested a small hands-on display in which visitors could handle reproduction objects and contribute questions to a public noticeboard. The team offered 40 places and recorded 32 attendees. Of the 18 attendees who voluntarily completed a feedback slip, 14 said they would like another hands-on activity. A teacher who observed the session said the handling activities prompted some thoughtful questions from younger visitors. The team did not count which attendees had visited the archive before, and it did not ask people who could not attend why they stayed away. There has been no weekday test.\n\nSource B — Access and staffing memo. The archive has funds for one four-week pilot, not a permanent programme. It could run a hands-on session on Saturdays using two trained volunteers, or run shorter weekday drop-in displays using one volunteer and printed question cards. The existing rota can support two Saturdays in the four-week period or four weekday drop-ins; it cannot support both formats together with current staff. The weekday format has not yet been tested with participants. Two parents have asked whether younger children could attend without handling fragile objects. Any programme must provide clear supervision rules and a non-handling way to take part. The coordinator wants to review staff time, participation and access feedback before recommending a longer programme."
    ],
    "sourceBoundary": {
      "start": "CORE-3: Original assessed source pair (fictional).",
      "end": "Four-part task model for learner:",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-A1-05-Q1": {
    "lessonId": "WRI-A1-05",
    "level": "A1",
    "prompt": "Write a friendly message of about 30–50 words to Alex inviting them to one Saturday activity. Say which event you choose, when and where it starts, and one thing Alex should bring or does not need to bring. Use fictional names; do not write a real address or phone number.",
    "requirements": [
      "Say which event you choose, when and where it starts, and one thing Alex should bring or does not need to bring."
    ],
    "sources": [
      "Our school garden is open this Saturday from 9:00 to 10:30 in the morning. Meet at the small gate near the gym. We will plant flowers and water vegetables. You do not need to bring tools; the club has them. Bring a bottle of water and wear comfortable shoes. New students can join. If it rains, meet in Room 6 and make plant labels instead. Tell Ms Mai by Friday if you plan to come."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-A1-05",
      "assetId": "TXT-REA-A1-05"
    },
    "audioBinding": {
      "lessonId": "LIS-A1-06",
      "assetId": "AUD-LIS-A1-06",
      "requiresSavedPlayback": true
    }
  },
  "WRI-A2-07-Q1": {
    "lessonId": "WRI-A2-07",
    "level": "A2",
    "prompt": "Write Mia a helpful reply of about 65–90 words. Recommend one event and explain two reasons from the written notice and her message. Include where and when to go and one important limitation or condition. Do not promise that a repair will succeed.",
    "requirements": [
      "Recommend one event and explain two reasons from the written notice and her message.",
      "Include where and when to go and one important limitation or condition.",
      "Do not promise that a repair will succeed."
    ],
    "sources": [
      "Riverside Clean-up — Saturday, 9:00–11:00 a.m. Meet at the footbridge. The team provides rubbish bags and gloves. Please wear closed shoes. If there is heavy rain, the clean-up will be cancelled. Young volunteers can join with a responsible adult.   Repair Café — Sunday, 2:00–4:00 p.m. Bring a small broken household item or bag to the Community Hall. Volunteer helpers can examine simple problems, including some broken zips. They cannot guarantee that every item can be repaired. A donation is welcome but is not required. Please stay with your item while a volunteer examines it.   Seed Swap — Sunday, 10:00–11:00 a.m. Meet at the community garden. Exchange spare seeds or ask for advice about growing plants in small spaces. Entry is free; if you have no seeds, you can still ask questions."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-A2-08",
      "assetId": "TXT-REA-A2-08"
    },
    "audioBinding": {
      "lessonId": "LIS-A2-07",
      "assetId": "AUD-LIS-A2-07",
      "requiresSavedPlayback": true
    }
  },
  "WRI-B1-08-Q1": {
    "lessonId": "WRI-B1-08",
    "level": "B1",
    "prompt": "Write a 130–170 word recommendation for the school council. Choose one eight-week room pilot. Summarise a useful point for each proposal, use at least one relevant fact from the written briefing and one distinct idea or qualification from the spoken comment, explain a limitation of your preferred proposal, and suggest one realistic way to evaluate the pilot. Your recommendation may differ from the speaker's position if it is well supported.",
    "requirements": [
      "Choose one eight-week room pilot.",
      "Summarise a useful point for each proposal, use at least one relevant fact from the written briefing and one distinct idea or qualification from the spoken comment, explain a limitation of your preferred proposal, and suggest one realistic way to evaluate the pilot."
    ],
    "sources": [
      "The school has enough staff funding to run one eight-week after-school room pilot. The council must select one plan and review its value before asking for a permanent space.   Proposal Q: Quiet Study Zone. The library annex could offer 20 desks on Tuesday and Thursday afternoons. A staff member would supervise independent study. This may help students who cannot work quietly at home. However, group presentations and lively collaboration would not be allowed in this room.   Proposal P: Project Studio. An unused classroom could open on three afternoons each week. Movable tables would support group projects and short presentations. However, supervising equipment and managing noise could cost more staff time.   In a recent questionnaire of 100 students, 62 selected an interest in quiet study and 51 selected an interest in group projects. Students could select both interests, so the figures must not be added together as if the two groups were separate. The questionnaire gives useful feedback but does not prove how many students would attend either room regularly."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-B1-07",
      "assetId": "TXT-REA-B1-07"
    },
    "audioBinding": {
      "lessonId": "LIS-B1-08",
      "assetId": "AUD-LIS-B1-08",
      "requiresSavedPlayback": true
    }
  },
  "WRI-A1-06-Q1": {
    "lessonId": "WRI-A1-06",
    "level": "A1",
    "prompt": "Write 25–40 words to a fictional helper at the Sports Day Snack Table. Ask politely for items shown on the menu, state the quantities and thank the helper. Do not use real personal details.",
    "requirements": [
      "Ask politely for items shown on the menu, state the quantities and thank the helper."
    ],
    "sources": [
      "Sports Day Snack Table — Saturday\n\na pear — $2\nan egg wrap — $3\ntwo bananas — $4 (price for both bananas together)\na yogurt — $1\n\nAll prices are for the full menu line. Students can choose one line or more. Please ask politely at the table."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-A1-06",
      "assetId": "TXT-REA-A1-06"
    }
  },
  "WRI-A2-08-Q1": {
    "lessonId": "WRI-A2-08",
    "level": "A2",
    "prompt": "Write 55–80 words to Harbour Market about the club's picnic order. Explain the difference between the cup packs on the receipt and the packs ordered/received; request a clear correction and finish politely. Do not include real personal information.",
    "requirements": [
      "Explain the difference between the cup packs on the receipt and the packs ordered/received; request a clear correction and finish politely."
    ],
    "sources": [
      "SOURCE 1 — HARBOUR MARKET: CLUB PICNIC RECEIPT\n\n1 carton of juice — $4 each — $4\n2 bags of rice — $3 each — $6\n3 packs of paper cups — $2 each — $6\nTOTAL PAID: $16\n\nSOURCE 2 — CUSTOMER MESSAGE\n\nHello. I ordered two packs of paper cups, and I received two, but my receipt lists three. We have some rice for the picnic, but we don't have any spare cup packs. We don't need much more juice. Could you check how many cup packs you charged us for, please? I think the total should be lower. Thank you."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-A2-09",
      "assetId": "TXT-REA-A2-09"
    }
  },
  "WRI-B1-09-Q1": {
    "lessonId": "WRI-B1-09",
    "level": "B1",
    "prompt": "Write 120–160 words to the fictional community library team. Recommend whether and how to offer reminders. Use the two written sources: include the exact September/October observation, one access concern, one reason the change does not prove causation, and a fair next step. Organise a clear Claim → Reason → Evidence → Limitation → Action paragraph. Do not invent research or include real personal information.",
    "requirements": [
      "Recommend whether and how to offer reminders.",
      "Use the two written sources: include the exact September/October observation, one access concern, one reason the change does not prove causation, and a fair next step.",
      "Organise a clear Claim → Reason → Evidence → Limitation → Action paragraph."
    ],
    "sources": [
      "SOURCE A — Student suggestion\n\nSome students forget their books when they are busy with other homework. A short reminder before the return date could help us plan. I recommend offering optional library reminders, but students should be able to choose email or a paper note. Not everyone has a phone. The library could ask readers which method they prefer.\n\nSOURCE B — Librarian's note\n\nIn September, 40 borrowed books were returned late. In October, after a trial email reminder was introduced, 25 books were returned late. The change looks encouraging. However, the library also extended its opening hours in October, and we did not record which readers opened the emails. These two months alone cannot show that the reminders caused the reduction. We should compare several more weeks, record which options readers choose, and keep a paper alternative."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-B1-08",
      "assetId": "TXT-REA-B1-08"
    }
  },
  "WRI-A1-07-Q1": {
    "lessonId": "WRI-A1-07",
    "level": "A1",
    "prompt": "Write 35–50 words to a fictional City Museum helper. Ask politely (1) where to return the audio guide and (2) what languages the guide offers. Include one correct instruction from the museum cards and thank the helper. Do not invent the missing answers or use real personal information.",
    "requirements": [
      "Ask politely (1) where to return the audio guide and (2) what languages the guide offers.",
      "Include one correct instruction from the museum cards and thank the helper.",
      "Do not invent the missing answers"
    ],
    "sources": [
      "SOURCE A — CITY MUSEUM AUDIO GUIDE CARD\n\nPick up a free audio guide at the Welcome Desk in Room 1.\nFirst, choose a tour on the screen. Then press the green Play button.\nKeep the guide inside the museum. Do not use it in the café.\nBring the guide back before 4:00 p.m.\n\nSOURCE B — VISITOR HELP CARD\n\nA helper is at the Welcome Desk in Room 1. Ask the helper about things you cannot find on the guide card, including the exact return place and which languages the guide offers."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-A1-07",
      "assetId": "TXT-REA-A1-07"
    }
  },
  "WRI-A2-09-Q1": {
    "lessonId": "WRI-A2-09",
    "level": "A2",
    "prompt": "Write 70–95 words to the fictional photo club organiser. Use the chat and update in REA-A2-10. Include one true experience (ever/never), one completed action at a stated past time, one just/already completed task, one not-yet-completed task, and a realistic next action with the supplied deadline. Be clear about who did what; do not invent facts or use real personal information.",
    "requirements": [
      "Include one true experience (ever/never), one completed action at a stated past time, one just/already completed task, one not-yet-completed task, and a realistic next action with the supplied deadline.",
      "Be clear about who did what"
    ],
    "sources": [
      "SOURCE A — PHOTO CLUB CHAT, THURSDAY AFTERNOON\n\nTara: I have never joined an organised club photo walk. I visited Green Park with my cousin last Sunday and took three photos. I've just uploaded those three photos to our shared folder. I haven't written the captions yet.\n\nSam: I've already made the exhibition poster. I made the title card on Monday. I've never tried photographing at night.\n\nSOURCE B — ORGANISER UPDATE, THURSDAY 4:00 P.M.\n\nWe have already checked the poster size. Tara's three photos are in the shared folder, but her captions have not arrived yet. Please send the captions by Friday at 5:00 p.m. The exhibition opens on Saturday."
    ],
    "sourceBoundary": null,
    "revisionMode": "none",
    "readingBinding": {
      "lessonId": "REA-A2-10",
      "assetId": "TXT-REA-A2-10"
    }
  },
  "WRI-A1-08-Q1": {
    "lessonId": "WRI-A1-08",
    "level": "A1",
    "prompt": "Write 35–50 words to a fictional new student. Use SOURCE A and SOURCE B: say when and where Monday Reading starts; say when and where Wednesday Art Club starts; explain that Art Club is different from Monday Art; and ask one polite question about a finishing time not given in the notices. Do not invent the answer or include real student names or contact details.",
    "requirements": [
      "Use SOURCE A and SOURCE B: say when and where Monday Reading starts; say when and where Wednesday Art Club starts; explain that Art Club is different from Monday Art; and ask one polite question about a finishing time not given in the notices.",
      "Do not invent the answer"
    ],
    "sources": [
      "SOURCE A — School morning timetable\n\nMONDAY\n8:00 a.m. — Maths — Room 2\n9:00 a.m. — Reading — Room 5\n10:15 a.m. — Art — Room 3\n\nWEDNESDAY\n8:00 a.m. — Science — Lab 1\n9:00 a.m. — Music — Room 4\n10:15 a.m. — PE — Playground\n\nAll times on this card are START times.\n\nSOURCE B — After-school club note\n\nArt Club meets on Wednesday at 3:30 p.m. in Room 3. You do not need to bring your own paint. Ask the teacher if you want to know when the club finishes. The club is separate from Monday's Art lesson."
    ],
    "sourceBoundary": {
      "start": "Assessed source material (read before drafting; reproduced verbatim from the paired Reading lesson):",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-A1-09-Q1": {
    "lessonId": "WRI-A1-09",
    "level": "A1",
    "prompt": "Write 35–50 words to a fictional visitor. Starting at the Brook Town bus stop, explain how to reach the park. Name River Street and the library, give the east-then-north route in order, and add one friendly sentence saying that the exact walking time is not shown. Do not invent street names, distances or real personal information.",
    "requirements": [
      "Name River Street and the library, give the east-then-north route in order, and add one friendly sentence saying that the exact walking time is not shown.",
      "Do not invent street names, distances"
    ],
    "sources": [
      "SOURCE A — Brook Town written map key\n\nAlong River Street, from WEST to EAST, these places appear in this order:\nBUS STOP → LIBRARY → BAKERY → CLINIC.\nThe park is immediately NORTH of the library.\nThe café is immediately SOUTH of the bakery.\nThe school is immediately NORTH of the clinic.\nOn this written map, EAST means RIGHT and NORTH means UP. The places on River Street are on the same straight road. No distances or travel times are shown.\n\nSOURCE B — Visitor help note\n\nTo reach the park from the bus stop, travel EAST along River Street until you reach the library. From the library, turn NORTH to the park. To reach the clinic from the bus stop, continue EAST past the library and the bakery. Ask a helper if you need the walking time: the map key does not provide it."
    ],
    "sourceBoundary": {
      "start": "Assessed source material (read before drafting; reproduced verbatim from the paired Reading lesson):",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-A2-10-Q1": {
    "lessonId": "WRI-A2-10",
    "level": "A2",
    "prompt": "Write 70–95 words for a fictional class newsletter about the garden open day. Include Noor’s arrival, the rain starting while Mia was carrying boxes, the move to the hall, the visitors arriving, and the planting activity. Give a clear time order and one accurate while/when sentence. Do not say the event was cancelled, invent a seedling total, or add real names or addresses.",
    "requirements": [
      "Include Noor’s arrival, the rain starting while Mia was carrying boxes, the move to the hall, the visitors arriving, and the planting activity.",
      "Give a clear time order and one accurate while/when sentence.",
      "Do not say the event was cancelled, invent a seedling total"
    ],
    "sources": [
      "SOURCE A — Noor’s open-day diary\n\nSATURDAY, 8:30 a.m. — I arrived at the community garden. Volunteers were putting up signs.\n9:00 a.m. — Rain started while Mia was carrying boxes to the outdoor tables.\n9:20 a.m. — We moved the tables into the hall.\n10:00 a.m. — The rain stopped, and our visitors arrived.\n11:00 a.m. — We planted seedlings with the visitors.\n12:10 p.m. — We packed away the tools.\n\nSOURCE B — Organiser’s note\n\nWe did NOT cancel the garden open day. After the rain began, we moved the tables indoors before the visitors arrived. The visitors came at 10:00 a.m., and the planting activity took place later. We did not count the number of seedlings planted."
    ],
    "sourceBoundary": {
      "start": "Assessed source material (read before drafting; reproduced verbatim from the paired Reading lesson):",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-A2-11-Q1": {
    "lessonId": "WRI-A2-11",
    "level": "A2",
    "prompt": "Write a 70–95 word reply to fictional Sam recommending an arts workshop. Compare the two options using exact days, prices and one duration fact. Explain why one fits Sam’s schedule and budget. Mention the camera-loan condition and give a practical next step. Do not invent course quality ratings, discounts or personal contact information.",
    "requirements": [
      "Compare the two options using exact days, prices and one duration fact.",
      "Explain why one fits Sam’s schedule and budget.",
      "Mention the camera-loan condition and give a practical next step."
    ],
    "sources": [
      "SOURCE A — Arts centre workshop notice\n\nWOOD CRAFT: Thursday, 4:00–5:00 p.m.; $6 per session; tools included; ages 11 and above.\nDIGITAL PHOTOGRAPHY: Saturday, 10:00–11:30 a.m.; $4 per session; bring a camera. A camera can be borrowed free if requested at least 48 hours before the session; ages 11 and above.\nThe notice does not rate the quality of either class. The centre does not offer the two classes at any other times.\n\nSOURCE B — Sam’s message\n\nI am 12. I can attend ONLY on Saturday mornings. I can spend no more than $5 per class, and I do not own a camera. I can contact the centre several days before a class if equipment can be borrowed. I would like to try a practical creative activity."
    ],
    "sourceBoundary": {
      "start": "Assessed source material (read before drafting; reproduced verbatim from the paired Reading lesson):",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B1-10-Q1": {
    "lessonId": "WRI-B1-10",
    "level": "B1",
    "prompt": "Write 120–160 words for a fictional exhibition team explaining what happened to the labels. Include Friday preparation, the envelope left at home, Saturday discovery, the phone call and the sister’s delivery, and the opening outcome. Show the order using suitable past forms (including at least one earlier-past relation and one while/when clause). You may mention Alex’s changed habit. Do not invent visitor complaints, rewrite who printed the labels, or include real addresses.",
    "requirements": [
      "Include Friday preparation, the envelope left at home, Saturday discovery, the phone call and the sister’s delivery, and the opening outcome.",
      "Show the order using suitable past forms (including at least one earlier-past relation and one while/when clause).",
      "Do not invent visitor complaints, rewrite who printed the labels"
    ],
    "sources": [
      "SOURCE A — Alex’s exhibition diary\n\nOn Friday afternoon, I printed the exhibition labels and put them in an envelope. That evening, I checked the guest list, but I left the envelope on the kitchen table.\nOn Saturday, I arrived at the community hall at 8:00 a.m. and discovered the labels were missing. I realised I had left the envelope at home. While I was calling my sister at 8:10, she found it on the kitchen table. She brought the envelope to the hall at 8:45. We put the labels beside the displays before visitors arrived at 9:00.\nWhen I was younger, I used to keep all exhibition materials in one folder. This year I had separated the labels from the other papers.\n\nSOURCE B — Organiser’s short report\n\nThe Saturday exhibition opened on time at 9:00 a.m. The labels were in place before the visitors came in. Alex printed the labels on Friday; his sister delivered the envelope on Saturday morning. The report does not say that Alex’s sister printed the labels or that visitors saw the temporary problem."
    ],
    "sourceBoundary": {
      "start": "Assessed source material (read before drafting; reproduced verbatim from the paired Reading lesson):",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B1-11-Q1": {
    "lessonId": "WRI-B1-11",
    "level": "B1",
    "prompt": "Write 120–160 words to a fictional school council before its Tuesday vote. Recommend which courtyard project should be prioritised for the next-Friday reading sessions, compare the other project fairly, and include the exact budget, prices and timing constraints. Write at least one cautious if-clause, explain why a result cannot yet be guaranteed, and propose a safety/feasibility next step. Do not claim that a vote, installation or caretaker approval has already happened.",
    "requirements": [
      "Recommend which courtyard project should be prioritised for the next-Friday reading sessions, compare the other project fairly, and include the exact budget, prices and timing constraints.",
      "Write at least one cautious if-clause, explain why a result cannot yet be guaranteed, and propose a safety/feasibility next step.",
      "Do not claim that a vote, installation or caretaker approval has already happened."
    ],
    "sources": [
      "SOURCE A — Student council project options\n\nThe school council has a maximum budget of $120 for ONE courtyard project this term.\nOPTION A — Portable shade sails: $110. School staff estimate installation could take two days AFTER safety approval. They may offer shade near outdoor reading seats, but installation depends on weather and staff availability.\nOPTION B — Small rainwater tank: $115. It might support garden watering in dry weeks. A licensed installer is required and cannot attend until next month. The tank does NOT provide shade.\nOutdoor reading sessions begin next Friday. Some students have requested shade for those sessions. Garden volunteers also say watering is difficult in dry months.\n\nSOURCE B — Chair’s decision note\n\nThe council will vote on Tuesday. No project has been approved yet. Before buying either option, the caretaker must confirm that the proposed site and equipment are safe. If staff approved the shade sails and conditions were suitable, installation might finish in time for Friday, but there is no guarantee. The tank cannot be installed this week and would not solve the immediate shade problem."
    ],
    "sourceBoundary": {
      "start": "Assessed source material (read before drafting; reproduced verbatim from the paired Reading lesson):",
      "end": "CORE-4 —",
      "includeStart": false
    },
    "revisionMode": "none"
  },
  "WRI-B1-12-Q1": {
    "lessonId": "WRI-B1-12",
    "level": "B1",
    "prompt": "Choose three or four phrases from the Word Bank. Write 3–4 original sentences recommending realistic changes for an after-school club that wants to use fewer disposable materials. Include one sentence explaining what information the club should collect before claiming success. This is a self-practice prompt, not an exact-match scored item; neither word count nor model generation establishes writing ability.",
    "requirements": [
      "Choose three or four phrases from the Word Bank.",
      "Write 3–4 original sentences recommending realistic changes for an after-school club that wants to use fewer disposable materials.",
      "Include one sentence explaining what information the club should collect before claiming success."
    ],
    "sources": [],
    "sourceBoundary": null,
    "revisionMode": "none",
    "wordBankBinding": {
      "lessonId": "VOC-B1-07"
    },
    "wordBank": [
      "reduce waste",
      "reusable container",
      "single-use packaging",
      "sort waste",
      "repair rather than replace",
      "save energy",
      "public transport",
      "cut down on",
      "have an impact on",
      "raise awareness of",
      "make a difference",
      "take practical steps",
      "conserve water",
      "long-term effect"
    ]
  }
};
// Private source identity only; not returned to caller or exposed as learner transcript.
const expectedAudioText = {
  "WRI-A1-05-Q1": "Good morning, everyone. The school music room is open for a short song workshop this Saturday. Please come to Music Room 2 at eleven o'clock. We will practise two easy songs. Bring a pencil. You do not need to bring an instrument because our school has drums and keyboards. The workshop ends at twelve o'clock. To join, write your name on the music list near the office by Friday.",
  "WRI-A2-07-Q1": "Hi! Can you help me choose something to do this weekend? The zip on my school bag is broken, and I'd rather repair the bag than buy a new one. I can only go out on Sunday afternoon, after two. My aunt can come with me. I'd like to be indoors because the weather might be rainy. I don't mind making a small donation, but I don't want to pay a fixed entry fee. Could you tell me which event would be useful? And please let me know if they can definitely fix the bag.",
  "WRI-B1-08-Q1": "I think the Quiet Study Zone is the more practical first pilot. Students have told me that a calm place after class would help them prepare for assessments, and the annex already has desks. Still, we must be careful about the questionnaire. It was sent just before exam week, when students might have been thinking more about silent study than they usually do. I also see the value of a Project Studio for teamwork. Because we can fund only one room, I'd begin with the quiet annex and ask students how often they actually use it. After four weeks, we could collect feedback from students who wanted a project room, too. Then the council would have better evidence before choosing any permanent plan."
};
export function curriculumWritingContractIds(){return Object.keys(contracts);}
export function curriculumWritingContract(id){return Object.hasOwn(contracts,id)?structuredClone(contracts[id]):null;}
export function resolveCurriculumWritingSource(packageSource,activityId){
 const task=curriculumWritingContract(activityId);
 if(!task)return null;
 const lessons=packageSource?.lessons;
 if(!Array.isArray(lessons))return null;
 const matches=lessons.filter(l=>l?.id===task.lessonId);
 if(matches.length!==1)return null;
 const l=matches[0];
 if(l.module!=='writing'||l.cefr_target!==task.level||!Array.isArray(l.activities))return null;
 const qs=l.activities.filter(q=>q?.id===activityId);
 if(qs.length!==1||qs[0].type!=='extended_response'||qs[0].prompt!==task.prompt)return null;
 if(task.sourceBoundary){
  const text=l.explanation?.en,{start,end,includeStart}=task.sourceBoundary;
  if(typeof text!=='string')return null;
  const a=text.indexOf(start),b=text.indexOf(end,a+start.length);
  if(a<0||b<0||text.indexOf(start,a+1)>=0||text.slice(a+(includeStart?0:start.length),b).trim()!==task.sources[0])return null;
 }else if(task.readingBinding){
  const {lessonId,assetId}=task.readingBinding, linked=lessons.filter(x=>x?.id===lessonId);
  if(linked.length!==1||linked[0].module!=='reading'||linked[0].cefr_target!==task.level)return null;
  const a=linked[0].reading_asset;
  if(a?.id!==assetId||a.display_to_learner!==true||a.body!==task.sources[0])return null;
 }else if(task.sources.some(s=>!qs[0].prompt.includes(s)))return null;
 if(task.audioBinding){
  const {lessonId,assetId}=task.audioBinding,linked=lessons.filter(x=>x?.id===lessonId);
  if(linked.length!==1||linked[0].module!=='listening'||linked[0].cefr_target!==task.level)return null;
  const a=linked[0].audio_asset,w=linked[0].reading_asset;
  if(a?.id!==assetId||a.source_text!==expectedAudioText[activityId]||a.requires_real_playback!==true||a.transcript_reveal!=='after_submission'||w?.id!==task.readingBinding.assetId||w.body!==task.sources[0])return null;
 }
 if(task.wordBankBinding){
  const linked=lessons.filter(x=>x?.id===task.wordBankBinding.lessonId);
  if(linked.length!==1||linked[0].module!=='vocabulary'||linked[0].cefr_target!==task.level||!Array.isArray(linked[0].examples))return null;
  const words=linked[0].examples.filter(x=>typeof x==='string'&&!x.startsWith('INDEPENDENT WORKED MODEL')).map(x=>x.split(' · ')[0]);
  if(JSON.stringify(words)!==JSON.stringify(task.wordBank))return null;
 }
 if(task.baselineBoundary){
  const text=l.explanation?.en,{start,end,includeStart}=task.baselineBoundary;
  if(typeof text!=='string')return null;
  const a=text.indexOf(start),b=text.indexOf(end,a+start.length);
  if(a<0||b<0||text.indexOf(start,a+1)>=0||text.slice(a+(includeStart?0:start.length),b).trim()!==task.baselineText)return null;
 }
 return task;
}
