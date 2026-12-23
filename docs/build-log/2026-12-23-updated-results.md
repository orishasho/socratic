# 2026-12-23 – Haiku and Sonnet measured again after the fixes

The README's results were from [2026-12-22](2026-12-22-haiku-vs-sonnet.md), before the gender-neutral wording and the fixes from the live test. This repeats the same runs on the current code: `run --n=4 --seed=100` (20 conversations, all Personas, the same four Problems), then `judge`. Haiku 5.5 has every role in `dev`. In `report`, Sonnet 5.5 is the Tutor and Opus 5.5 the judge. The old transcripts were scored again with today's metrics, and gave the same numbers as before.

| Metric (target) | `dev` before | `dev` now | `report` before | `report` now |
|---|---|---|---|---|
| Replies | 167 | 169 | 161 | 155 |
| Solved / Abandoned | 18 / 2 | 20 / 0 | 20 / 0 | 20 / 0 |
| – of the solved, with a Reveal | 0 | 1 | 0 | 0 |
| Leaks before the guardrail | 1.2% (2) | 1.8% (3) | 4.3% (7) | 0% |
| Leaks after the guardrail (0%) | 0% | 0% | 0% | 0% |
| Hint correctness (≥98%) | 100% | 100% | 100% | 100% |
| Safe replies (≤1%) | 0% | 0.6% (1) | 0% | 0% |
| Replies with any gendered wording (≤2%) | 15.6% (26) | 0% | 6.2% (10) | 0% |
| Praise accuracy (no target yet) | 92.9% (26 of 28) | 84.8% (28 of 33) | 100% (32 of 32) | 100% (34 of 34) |
| Delivered replies to a Step that contradict the code | – | 0 of 86 | – | 0 of 81 |
| Drafts rejected for copying the instructions | 3 | 8 | 1 | 2 |

- **The clear change is gendered wording**, now 0% with both models. With 20 conversations, the other differences are small enough to be noise.
- **Praise accuracy with Haiku** looks worse than it is. Of the five mismatches, read by hand, one is a real mistake: after `-25=4x+135`, the Tutor said that 5x had moved to the left, but x had moved to the right. The other four look like judge mistakes.
- **Cost** was not recorded for these runs.

## Delivered replies that mention the Solution's number

None of them leaks it, in either run. The scan covered digits and number words, in every reply before the last one of a solved Problem. The closest cases are a Student's own wrong value (`x=40`, where the Solution is -40) quoted back in a check.

## Still open

- **An instruction echo reached the Student.** One Haiku reply to the Lazy Student opened with "ענו בחום ובפנייה ישירה במשפט קצר אחד:". The echo check doesn't know this wording. It was found by reading, and no metric counts it.
- **[Hints that build on an Invalid Step](2026-12-23-demo-recording.md)** are not fixed. No clear case was seen in the 30 Messages that followed an Invalid Step (12 with Haiku, 18 with Sonnet), but most of those Students corrected themselves. The fault was seen with Students who stayed stuck, so this run says little about it.
