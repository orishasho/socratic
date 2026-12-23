# 02: Tell the Tutor the equation the Student has reached

**What to build:** After a Step with Progress, the Tutor is told the Student's new equation as the current one. Today the instruction still gives the equation from before the Step.

After a Detour, the instruction already gives the new equation, so the two cases disagree. After Progress, the instruction names the new Step separately, but asks the Tutor to encourage the next Step while calling the old equation "current".

**Blocked by:** 01 (Give the Teaching Decision its own module)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] After Progress, the instruction gives the Student's new equation as the current one
- [ ] The Step that solves the Problem, and a Reveal, are each checked too. The choice for each is deliberate and has a test
- [ ] The tests are written first, on the instruction the Tutor model receives
- [ ] A quick eval before and after the change compares leaks before the Guardrail, rejected first drafts, hint correctness and praise accuracy
- [ ] The build log has an entry with both results

## Comments

- Found while designing ticket 01. No bad reply has been traced to it, so its effect is unknown.
- Kept apart from ticket 01 because it changes what the model is told, and ticket 01 has to prove that nothing changed.
- Praise accuracy needs the judge, so the eval makes paid model calls. Agree on the cost first if it goes beyond the quick eval on Haiku.
