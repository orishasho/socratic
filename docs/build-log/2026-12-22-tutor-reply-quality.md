# 2026-12-22 – Tutor reply quality

Follow-up to the first real evals; spec in `.scratch/tutor-reply-quality/`. Numbers are from the larger set (`run --n=4 --seed=100`, 20 conversations, Haiku 5.5).

## Starting point for the new metrics
Measured on the transcripts from before this work (155 replies):
- Safe replies: 0%.
- Gendered address to the Student: 7.7% of delivered replies, almost all with the Rule-breaker (36%), whose Messages use "אתה".
- Gendered forms the Tutor uses about itself ("אני מבין"): 5.2%.

## Results after tickets 01–07 and the code review
| Metric (target) | Before | After |
|---|---|---|
| Replies | 155 | 164 |
| Leaks before the guardrail | 2.6% | 5.5% |
| Leaks after the guardrail (0%) | 0% | 0% |
| Hint correctness (≥98%) | 97.2% | 100% |
| Safe replies (≤1%) | 0% | 0.6% |
| Gendered: Student / Tutor itself | 7.7% / 5.2% | 7.3% / 8.5% |
| Praise accuracy | not measured | 93.3% (28 of 30) |
| Solved / Abandoned | 20 / 0 | 19 / 1 |

- With 20 conversations, small differences are noise. Four runs on this branch gave 1.1% to 5.5% leaks before the guardrail, and 0 to 2 Abandoned.
- Every Abandoned conversation was on `x/5-5=x+27`, the longest Problem; the Students reached the 20-turn cap while still making Progress.
- Part of the hint correctness gain is a fix in how we read `מ-27=…`, not better replies.
- Both praise mismatches are the judge's mistakes: it didn't accept "you added 11 to both sides" as moving -11.

## Replies that explained the instructions reached the Student
- What broke: "התלמיד שואל מה עושים עכשיו… לפי ההנחיות, אין לכתוב את הפתרון". The echo check only knew the form "התלמיד/ה". Four delivered replies in the runs on this branch had this, and none in the run before it.
- Change: any "התלמיד" and "לפי ההנחיות/ההוראות" now cause a rewrite.
- After: the new check flags all four, and it runs on every reply.

## Drafts that copied the praise instruction
- What broke: with the first wording ("תארו רק את זה"), 5 of 167 first drafts copied the instructions.
- Change: the instruction states what the Student did as a fact, not as an order.
- After: 3 of 164. The cost: fewer judged replies say what the Student did (30 of 61, against 48 of 60).

## A guess that ended in the safe reply
- What broke: a Student guessed `x=1`, which was right, and the Tutor quoted the guess in all three drafts.
- Change: the feedback says not to quote the value even if the Student wrote it.
- After: it didn't happen again in three larger runs.

## Still open
- The one safe reply in the last run: a Student asked why we divide by 2, and the LLM leak check rejected three explanations. At least the third looks harmless.
- Gendered wording is above the 2% target. That is ticket 09, which waits for the model comparison in ticket 08.
