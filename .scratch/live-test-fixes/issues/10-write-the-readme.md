# 10: Write the README

**What to build:** An employer who reads only the README understands what Socratic does, how it is built, what the evals show and what was learned from failures.

**Blocked by:** 08 (Tidy the repo), 09 (Record the demo)

**Status:** ready-for-human

## Acceptance criteria

- [x] No empty sections, no placeholder comments and no "in development"
- [x] The top has one sentence on what it is, the status of the project's checks, and the GIF
- [x] What it does: includes a short conversation translated into English
- [x] Architecture: a diagram, and why code makes the teaching decisions
- [x] Evals: the Personas, the metrics and a results table. Each number has its model, sample size and date, and comes from the build log
- [x] What broke and what I changed: three or four stories with numbers before and after. The live test is one of them, because it found problems the evals had missed
- [x] Limits, stated openly: Simulated Students only, small samples, a judge not calibrated against a teacher, and a leak metric after the Guardrail that uses the same check as the Guardrail
- [x] How it was built: says plainly that Claude Code was used, and which decisions were the owner's
- [x] Privacy: no claim about transcripts written by a teacher, and it says that what a Student types is sent to the model provider
- [x] Every command was run and works as written
- [ ] The owner reads and approves the text before the repo is made public

## Comments

- The review found that the README's best material is already in the build log.
- Results from before tickets 01 to 07 must be dated, or measured again. A new run on the `report` profile costs money: agree on it first.
- Written. What is left is the owner's approval, above all of "How it was built", which speaks in their name.
- The results table is from 2026-12-22, before tickets 01 to 07, and says so.
