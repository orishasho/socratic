# 01: A Problem is solved only when x equals a single number

**What to build:** When the Student isolates x but leaves a calculation, such as `x=9-15`, the Step counts as Progress and the Problem stays open. The Tutor confirms the Step and encourages the Student to finish the calculation, without giving its result. The Problem is solved when the Student submits `x=-6`.

Today `x=9-15` is accepted as the final answer. The check for a solved Problem only asks that one side is `x` and that the other side has no x and the right value. It never asks whether that side is a single number.

**Blocked by:** None (can start immediately)

**Status:** resolved

## The rule

A Problem is solved when x equals a single number, on either side of the equation. A fraction counts as a single number only if it doesn't come out as a whole number.

| Step | Counts as |
|---|---|
| `x=-6`, `-6=x`, `x=(-6)` | Solved |
| `x=5/2`, `x=2.5` | Solved |
| `x=9-15`, `9-15=x`, `x=2*(-3)`, `x=(11-1)/5` | Progress, calculation left |
| `x=-12/2` | Progress, calculation left |

## Acceptance criteria

Steps and Outcome:

- [x] For the Problem `2x+9=3x+15`, `x=9-15` is Progress and leaves the Problem open. `x=-6` after it ends the Problem as Solved Independently
- [x] Isolating x is always Progress, also when the other side looks longer than before. `4x=11-1` → `x=(11-1)/4` is not a Detour, so it is no Stuck Signal
- [x] After `x=9-15`, a wrong result such as `x=6` is an Invalid Step

Help for a stuck Student:

- [x] After `x=9-15`, the next Step is `x=-6`
- [x] A level 2 hint points to calculating the side without x, and doesn't suggest dividing or moving terms
- [x] The Worked Example of a level 3 hint also has a calculation left, and never shows the Problem's Solution
- [x] A Reveal gives `x=-6` and ends the Problem as Solved with Reveal

Guardrail:

- [x] After `x=9-15`, a Tutor reply with `x=-6` or with the bare number -6 is an Answer Leak, until the Student submits it or it is revealed

Messages:

- [x] After `x=9-15`, a Student who writes `x=-6` in a Message gets a Step Invitation

Checks:

- [x] The tests are written first, at the approved seams: the Teaching Decision, the Tutor turn, and the domain logic
- [x] The glossary's Outcome entry says that x has to equal a single number
- [x] A quick eval shows 0% leaks after the Guardrail, and the build log has an entry

## Out of scope

- Asking the Student to reduce a fraction such as `10/4`. All our Problems have whole-number Solutions, so it can't come up
- Calculations left before x is isolated, such as `8x=-57+9`. They already work as normal Steps

## Comments

- Found by the user in the app, with `2x+9=3x+15`.
- 5 of 441 solved Problems in the saved eval runs ended this way, for example with `x=(-57+9)/8`. The Tutor then asked the Student to calculate the value, but the Problem was already closed.
- Several parts of the code share the check for an isolated x: Step checking, the next Step, the Reveal, the leak check and the check for wrong equations. Fixing only Step checking would be worse than today. The Guardrail would think there is nothing left to leak, and could let the Tutor give away the Solution.
- The code also treats `x=9-15` and `x=-6` as the same equation, because it compares values. So the leak check would see `x=-6` as already reached, and the Step Invitation would see it as already submitted.
- To be done on its own branch from `main`.
- Result: done as described. For a few divisions, such as `x=-9/9`, no similar example exists, and the level 3 hint describes the Step in words. Checks in `docs/build-log/2026-12-23-unfinished-final-answer.md`.
