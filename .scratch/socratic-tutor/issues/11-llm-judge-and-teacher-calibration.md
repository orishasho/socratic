# 11: LLM judge and teacher calibration

**What to build:** Hint quality is scored by an LLM judge on a 1–5 rubric (Socratic, clear, age-appropriate, natural Hebrew). The builder can export a sample of transcripts for a teacher to rate on the same rubric with one sentence of reasoning, import the Teacher Ratings, and see how often the judge and the teacher agree within ±1.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] A judge step scores a run's transcripts on the rubric using the judge model role
- [ ] An export step produces a blind sample (about 20 transcripts across Personas) in a format a teacher can fill in
- [ ] An import step reads Teacher Ratings with reasoning and reports the share within ±1 and the biggest disagreements
- [ ] Agreement computation is unit-tested on fixtures
