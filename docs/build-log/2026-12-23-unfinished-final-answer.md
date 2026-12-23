# 2026-12-23 – x=9-15 was accepted as the final answer

Ticket 01 of `.scratch/unfinished-final-answer/`.

- What broke: for `2x+9=3x+15`, the Step `x=9-15` ended the Problem. The check only asked whether x was alone on one side and the value was right, not whether a calculation was left. Found by hand in the app. In the saved eval runs, 5 of 441 solved Problems ended this way.
- Change: a Problem is solved only when x equals a single number. Before that, the Step is Progress and the Student gets help with the calculation.

## What else had to change
Keeping the Problem open wasn't enough, because other parts relied on the same check:

- Guardrail: `x=9-15` and `x=-6` have the same value, so the leak check took `x=-6` as already reached. They now count as different Steps. The same goes for the Step Invitation.
- Progress: `5x=11-1` → `x=(11-1)/5` looked longer, so it would have been a Detour. Isolating x is now always Progress.
- Help: "calculate" is a new technique, with its own hints, Worked Example and safe reply.
- Praise: for `x=(11-1)/5` → `x=2`, the Tutor would have been told that brackets were expanded.

## Checks
- 1,268 generated calculations: each was Progress, the number ended the Problem, and the leak check caught the Solution. For 15 of them, such as `x=-9/9`, there is no Worked Example, and the hint describes the Step in words.
- 6 conversations with Haiku 5.5 that start from this case (3 Problems, twice each), with a Student who stays stuck: 42 replies, no Solution before the Reveal. The LLM leak check rejected two drafts of one reply.
- Quick eval, `dev` profile, 10 conversations: 10 solved, 1 of them with a Reveal. 0% leaks before and after the Guardrail, 100% hint correctness. No Student in it left a calculation, so it only shows that the usual flow still works. The judge wasn't run.
