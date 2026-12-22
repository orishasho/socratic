# 03: Examples supplied by code

**What to build:** When a Student asks a conceptual question, the Tutor explains with an example equation chosen by code. Its Solution always differs from the Problem's, so a good explanation is no longer rejected as an Answer Leak.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The instruction for explaining contains one simple example equation, and tells the model to use no other
- [ ] The example's Solution always differs from the Problem's, across all Difficulty Levels
- [ ] The example is on the turn's list of allowed equations
- [ ] An equation that shares the Problem's Solution is still an Answer Leak
- [ ] **Worked Example** is added to the glossary, as proposed in the spec
- [ ] Tests go through the Tutor turn entry point, including the real case that led to a safe reply (Problem `2x+11=8x-13`, example `x+3=7`)
