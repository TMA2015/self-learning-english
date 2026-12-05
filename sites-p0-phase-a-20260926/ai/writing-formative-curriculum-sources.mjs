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
  }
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
 }else if(task.sources.some(s=>!qs[0].prompt.includes(s)))return null;
 return task;
}
