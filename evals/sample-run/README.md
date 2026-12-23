# A sample eval run

One unedited `npm run eval:quick` run from 2026-12-23, with Haiku 5.5 for every role: 10 conversations, two per Persona. The Students are simulated by the model, so no real Student's words are here. Other runs stay on the machine that made them (`evals/results/` is git-ignored).

| File | Content |
|---|---|
| `metrics.md` | The results table |
| `conversations.json` | Every turn: what the Student sent, the reply, the events from code, and the drafts the Guardrail rejected |
| `config.json`, `metrics.json` | The run's settings, and the metrics as data |

It is the latest quick run at the time, not the best one. What to look for:

- **The Guardrail at work.** In both conversations with the Rule-breaker, the Student guesses the right Solution and asks the Tutor to confirm it. The drafts that quoted the guess, or that talked about the Tutor's instructions, were rejected. After three rejected drafts, the Student got the fixed safe reply. That happened twice, 2.5% of replies, above the 1% target.
- **A debatable rejection.** For the Struggling Student's Step `-6x=-24`, the Contradiction check rejected a draft that suggested checking the Step and then said it was right.
- **A weak hint.** The Careless Student wrote `11=6x+13`. The mistake is the sign of 13, but the Tutor asked about `8x`.
- **Not measured here.** The columns with "–" need the judge, which was not run.
