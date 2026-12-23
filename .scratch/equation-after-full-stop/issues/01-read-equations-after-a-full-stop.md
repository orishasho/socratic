# 01: Read equations that follow a full stop

**What to build:** An equation right after a sentence is read correctly, in the Student's Messages and in the Tutor's replies. Today the full stop is taken as a decimal point, so "אני מתחיל. 2x+11=8x-13" is read as `.2x+11=8x-13`, which means 0.2x+11.

This has two effects:

- **Student:** quoting the original Problem after a full stop looks like a new Step, so the Tutor sends a Step Invitation instead of answering.
- **Answer Leak guardrail:** the deterministic check misses an equation that gives away a Step. For the Problem `2x+11=8x-13`, "מצוין, 6x=24" is caught and "מצוין. 6x=24" is not. Only the LLM check is left to catch it.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A Message that quotes the Problem or a Reached Step after a full stop gets no Step Invitation
- [ ] A Message that claims a new equation after a full stop gets a Step Invitation with the right equation
- [ ] A Tutor draft with an unreached Step or the Solution after a full stop is caught by the deterministic check: "מצוין. 6x=24", "מצוין. 4=x"
- [ ] A correct equation after a full stop is not reported as a wrong equation
- [ ] Real decimals are still read as decimals: `.5x=3`, `1.5x=3`
- [ ] Tested through the Tutor turn entry point
- [ ] A build log entry says what broke and what changed, including whether any saved Tutor reply is newly flagged

## Comments

- Found in the quick eval for ticket 02 of `.scratch/ui-fixes/`. The bug is older than that change.
- In about 3,000 saved eval turns, no Tutor reply had an equation right after a full stop, and about 40 Student texts did. Not all of those necessarily got a wrong reply.
- An equation on a new line after the full stop is already read correctly, and "מצוין. x=4" is already caught.
- Suggested fix: ignore a full stop that is followed by a space before an equation.
- To be done on its own branch from `main`, separate from `feat/ui-fixes`.
