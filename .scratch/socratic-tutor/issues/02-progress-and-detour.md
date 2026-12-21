# 02: Progress and Detour

**What to build:** When a Student submits a Valid Step, the Tutor can tell whether it made Progress toward `x = value`. A Detour (valid but no closer, e.g. multiplying both sides by 2) is accepted as correct and followed by a question that nudges the Student back toward simplifying.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] A simple structural Progress score decides Progress vs Detour (e.g. number of terms, whether x is on both sides)
- [ ] A Valid Step with Progress gets a brief acknowledgement
- [ ] A Detour is acknowledged as mathematically valid and followed by a guiding question
- [ ] Progress and Detour are recorded as events
- [ ] Tests through the turn entry point cover Progress and Detour; Progress score edge cases (brackets, fractions, rearranged sides) are tested directly
