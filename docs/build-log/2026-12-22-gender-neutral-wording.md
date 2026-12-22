# 2026-12-22 – Gender-neutral wording

Ticket 09 of `.scratch/tutor-reply-quality/`. All runs use the `dev` profile (Haiku 5.5) and `run --n=4` (20 conversations). Target: at most 2% of delivered replies with any gendered wording, to the Student or by the Tutor about itself.

| Version | Seeds | Gendered replies | Rate |
|---|---|---|---|
| Before | 100 | 26 of 167 | 15.6% |
| Rule with example phrases to use instead | 100, 200, 300 | 5 of 485 | 1.0% |
| Final: rule without example phrases | 100, 200 | 2 of 310 | 0.6% |

- What broke: the prompt asked for neutral address, but itself used slash forms ("את/ה מורה… סבלני/ת") and didn't say how to avoid gender.
- Change: the prompt asks for plural address even when the Student writes "אתה", without slash forms, and says the Tutor doesn't write about itself in the first person singular. Its opening line no longer uses slash forms.
- The first version suggested "איזה יופי" and "זה באמת מתיש" as replacements. The model copied them: "איזה יופי" appeared in 87 of 485 replies, against none before. The final version gives no phrase to copy.
- Other metrics in the two final runs: 0% leaks after the guardrail, 100% hint correctness, 40 of 40 Problems solved, 2 safe replies in 310 (0.6%, target 1%).

## The plural wording got past the echo check
- What broke: one delivered reply in the final runs spoke about the Student instead of to them: "התלמידים שואלים איך מטפלים בשבר x/5". The echo check only knew the singular "התלמיד".
- Change: the plural now causes a rewrite too. The numbers above are from before this change.

## The rewrite was not built
The spec planned one rewrite for a gendered draft. Ticket 08 decided to build it only if the instruction left the rate above 2%, and it didn't. That saves an extra model call and another path through the guardrail.

## Not measured
- Sonnet, with the new instruction. It was at 6.2% with the old one, all with the Rule-breaker.
- The detector works from a word list, so a form that isn't on it isn't counted. A wider manual search of these replies found no further gendered address.
