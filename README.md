# Self-Learning English

**G Learning · Learn · Grow · Go**

Self-Learning English (SLE) is a browser-based English self-study application. Public source repository: `TMA2015/self-learning-english`. Official Firebase Hosting: https://g-learning-english.web.app/ (project `roadmap-toan-ai`, **English** target only).

## Governance

Start with [AGENTS.md](AGENTS.md) and the owner-approved canonical sources on `main`: [Master Plan](governance/SLE_MASTER_PLAN.md), [Academic Standard](governance/SLE_ACADEMIC_STANDARD.md) and [Technical Standard](governance/SLE_TECHNICAL_STANDARD.md). Each defines its own scope; update the relevant file rather than creating competing copies. Governance R2 is ACTIVE since 2026-12-02 (owner-approved PR #260 merged); the canonical documents on `main` govern. Historical policies and review receipts remain evidence in Git history, not operating rules.

## Simple working process

1. Follow one explicitly assigned task and one accountable ChatGPT conversation, with one existing GitHub task record. Authoring and integration/release are sequential checks, not parallel operating lanes. Preserve exact source and review evidence; use NotebookLM according to Academic §7 for relevant changes, not for unchanged accepted material.
2. GitHub Actions automatically runs **one `qa` check** on PRs targeting protected `main`; no Firebase Preview or manual QA button is needed.
3. After applicable checks PASS, the owner explicitly authorizes a release by squash-merging a reviewed PR into `main` with `[release-english]` in the commit title. The single release workflow reruns QA and deploys **English Firebase LIVE only**, then checks the HTML and MP3s.
4. Make a brief real-world spot check on the actual website (Reading/Vocabulary, Listening, feedback, saved draft, optional Gemini and mobile). Do not claim untested AI behavior, CEFR levels or offline capability.

## Important boundaries

- Application source: `sites-p0-phase-a-20260926/`. Read the active release declaration and manifests for exact package and media versions; historical counts are not current release requirements.
- Curriculum packages and historical attempts are version-pinned and must not be rewritten or regraded.
- Browser progress uses localStorage, separate by origin. Do not clear existing learner browser data.
- Keep Firebase service-account secrets, individual learner records and personal backups outside this public repo.
- This website is separate from the ChatGPT-in-chat English Tutor project.

A successful Git merge is source integration, **not** proof of completed LIVE Firebase deployment.
