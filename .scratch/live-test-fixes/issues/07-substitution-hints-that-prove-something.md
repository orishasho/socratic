# 07: Substitution hints that prove something

**What to build:** When the Tutor suggests substituting a number after an Invalid Step, doing so really shows that the two equations differ. Today the instruction says "any number", and with most numbers both equations are false.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Code picks the number: one that solves the Student's Invalid Step, so it fits the Step but not the equation before it
- [ ] The number is suggested only when it is whole and small enough to calculate by hand. Otherwise the instruction doesn't suggest substituting, and asks about the change between the two equations
- [ ] The suggested number is never the Problem's Solution
- [ ] The Guardrail doesn't reject a reply for using the suggested number
- [ ] An Invalid Step after an isolated x with a calculation left keeps its own hint
- [ ] Tests are written first, on the Teaching Decision and on the instruction the Tutor model receives
- [ ] A quick eval before and after compares hint correctness and first drafts rejected, and the build log has an entry

## Comments

- Seen live: after `-x=-10` → `x=-10`, the Tutor suggested x=2. Both equations are false, so the Student learns nothing. With x=-10, the Step is true and the equation before it isn't.
- Also seen with x=1 for `3x=2x-7-5` → `5x=-12`, where the Step's solution isn't a whole number. The Student answered that neither was equal and that they didn't understand.
