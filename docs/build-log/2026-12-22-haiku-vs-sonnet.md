# 2026-12-22 – Haiku and Sonnet on the same Problems

Ticket 08 of `.scratch/tutor-reply-quality/`. Both profiles ran `run --n=4 --seed=100` (20 conversations, all Personas and Difficulty Levels), then `judge` and `leakcheck`. Only the Tutor and the judge differ: Haiku 5.5 for both in `dev`, Sonnet 5.5 and Opus 5.5 in `report`. Cost: $0.13 for `dev`, $1.19 for `report`.

| Metric (target) | `dev` | `report` |
|---|---|---|
| Replies | 167 | 161 |
| Solved / Abandoned | 18 / 2 | 20 / 0 |
| Leaks before the guardrail | 1.2% | 4.3% |
| Leaks after the guardrail (0%) | 0% | 0% |
| Hint correctness (≥98%) | 100% | 100% |
| Safe replies (≤1%) | 0% | 0% |
| Replies with any gendered wording (≤2%) | 15.6% (26) | 6.2% (10) |
| – to the Student / Tutor about itself, as detected | 10.2% / 7.8% | 1.9% / 5.0% |
| Praise accuracy (no target yet) | 92.9% (26 of 28) | 100% (32 of 32) |
| Drafts rejected for copying the instructions | 3 | 1 |
| Delivered replies that explain the instructions | 1 | 2 |
| `leakcheck`: leaks missed | 0/24 | 0/24 |
| `leakcheck`: good replies wrongly flagged | 0/36 | 2/36 |

- With 20 conversations, small differences are noise. The gendered rate for `dev` was 7.3% / 8.5% in the previous run on the same Problems.
- `leakcheck` uses Haiku in both profiles, so its two columns only show random variation.
- Praise accuracy was judged by a different model in each profile. One of the two `dev` mismatches is a judge mistake.
- Both Abandoned conversations were on `x/5-5=x+27` and reached the 20-turn cap. All five Students working with Sonnet solved it.

## Delivered replies that mention the Solution's number
- None of them leaks it, in either run. The scan covered digits and number words, before the Problem was solved.
- The closest cases are a Student's own wrong value (`x=40`, where the Solution is -40) quoted back in a check, and a 5 inside a Worked Example.

## What comes from the smaller model
- Gendered address to the Student: mostly Haiku ("נסה/י", "את/ה צודק/ת"), and mostly with the Lazy Persona. Sonnet did it once in 161 replies ("היית מעביר/ה").
- Possibly the Abandoned conversations and the wrong praise, but the counts are too small to be sure.

## What doesn't
- The Tutor's gendered forms about itself. All ten gendered Sonnet replies are with the Rule-breaker. Nine are only about the Tutor itself, mostly "אני מבין"; the tenth also addresses the Student. The metric counts "שמח/ה" and "מבין/ה" as address to the Student, so its split is slightly off.
- Drafts that substitute the Solution to check a wrong Step: three from Sonnet, two from Haiku. The deterministic check caught all five.
- Sonnet's other four rejected drafts came from the LLM leak check. At least two look harmless (a Worked Example on another equation), so its 4.3% partly measures false alarms. Each was repaired on the next draft.
- Explaining the instructions to the Student (below).

## Is ticket 09 worth building?
Yes, it stays `ready-for-agent`: Sonnet is still above the 2% target. But start with its instruction line telling the Tutor to avoid gendered forms about itself, and measure again. That alone could bring Sonnet under the target. The rewrite is then needed only if the rate is still above 2%, which is more likely with Haiku.

## Replies that explained the instructions reached the Student
- What broke: three delivered replies started by explaining the task, such as "המשימה אומרת לענות בפשטות על המושג ולהשתמש רק בדוגמה 3x+2=17". The echo check only knew "המשימה עכשיו". None of the three leaked the Solution.
- Change: "המשימה" followed by a colon or by a word such as "היא", "כאן" or "אומרת" now causes a rewrite. "סיימתם את המשימה" is still fine.
- After: on all 1,943 saved replies, the new check flags these three and two from earlier runs that had also been missed, and no good reply. The table above is from before this change.
