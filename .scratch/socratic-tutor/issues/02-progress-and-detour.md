# 02: Progress and Detour

**What to build:** When a Student submits a Valid Step, the Tutor can tell whether it made Progress toward `x = value`. A Detour (valid but no closer, e.g. multiplying both sides by 2) is accepted as correct and followed by a question that nudges the Student back toward simplifying.

**Blocked by:** 01

**Status:** resolved

- [x] A simple structural Progress score decides Progress vs Detour (e.g. number of terms, whether x is on both sides)
- [x] A Valid Step with Progress gets a brief acknowledgement
- [x] A Detour is acknowledged as mathematically valid and followed by a guiding question
- [x] Progress and Detour are recorded as events
- [x] Tests through the turn entry point cover Progress and Detour; Progress score edge cases (brackets, fractions, rearranged sides) are tested directly

## Comments

- Checked against the code on 2026-12-23. All criteria are met.
