# 2026-12-23 – The current equation after Progress

Ticket 02 of `.scratch/teaching-decision/`.

- What was wrong: after a Step with Progress, the Tutor's instruction still gave the equation from before the Step as the current one. After a Detour it gave the new one. No bad reply had been traced to this.
- Change: after Progress, the current equation is the one the Student has just reached. A Reveal, and the Step that solves the Problem, keep the equation the last Step follows from.

## Why a solved Problem is different
The first version used the new equation there too, so the instruction said "current equation: x=4" and also "never write the Solution". In the quick eval, 2 of 10 replies to a solved Problem then repeated the instructions, and one Student got the fixed reply. To check, the same saved turns were given to Haiku 5.5 with each equation, one draft at a time:

| First drafts that repeat the instructions | Old equation | New equation |
|---|---|---|
| After Progress | 3 of 38 | 0 of 38 |
| Problem solved | 1 of 40 | 5 of 40 |

The samples are small, so read these as a direction, not as exact rates.

## Quick eval, `dev` profile (Haiku 5.5), 10 conversations each
| | Before | After |
|---|---|---|
| Leaks before the Guardrail | 5.0% | 1.4% |
| Leaks after the Guardrail | 0% | 0% |
| First drafts rejected: echo / wrong equation / example | 3 / 0 / 1 | 1 / 0 / 0 |
| Hint correctness | 100% | 100% |
| Praise accuracy | 92.9% | 92.9% |
| Judge, mean of 4 more rounds on the same conversations | 4.1 | 4.0 |

- The drop in leaks isn't from this change: none of those leaks was in a reply to a Step with Progress.
- A single judge round moves by up to 0.3 on the same conversations, so small differences between runs say little.
