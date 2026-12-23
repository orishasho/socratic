# Build log

What evals and live tests revealed, what changed, and the numbers before and after. Newest first.

| Date | Entry | In short |
|---|---|---|
| 2026-12-23 | [Haiku and Sonnet measured again](2026-12-23-updated-results.md) | After the fixes, both models meet every target; gendered replies are at 0% |
| 2026-12-23 | [Hints that build on an Invalid Step](2026-12-23-demo-recording.md) | Open: a hint can treat the Student's wrong equation as the current one |
| 2026-12-23 | [What a live test found that the evals had missed](2026-12-23-live-test-findings.md) | No leaks, but replies that contradicted the code, hints that proved nothing, and Messages read wrongly |
| 2026-12-23 | [x=9-15 was accepted as the final answer](2026-12-23-unfinished-final-answer.md) | A Problem now ends only when x equals a single number |
| 2026-12-23 | [The current equation after Progress](2026-12-23-current-equation.md) | The Tutor was told the equation from before the Student's Step |
| 2026-12-23 | [Equations after a full stop](2026-12-23-equation-after-full-stop.md) | A full stop was read as a decimal point, which hid equations from the leak check |
| 2026-12-23 | [One field for Steps and Messages](2026-12-23-one-field.md) | "I don't know" typed in the wrong field got no hint |
| 2026-12-22 | [Gender-neutral wording](2026-12-22-gender-neutral-wording.md) | Gendered replies: 15.6% → 0.6% |
| 2026-12-22 | [Haiku and Sonnet on the same Problems](2026-12-22-haiku-vs-sonnet.md) | What comes from the smaller model, and what doesn't |
| 2026-12-22 | [Tutor reply quality](2026-12-22-tutor-reply-quality.md) | Hint correctness: 97.2% → 100% |
| 2026-12-22 | [First evals against real models](2026-12-22-first-real-evals.md) | The leak check rejected good teaching: 15.0% → 2.6% of first drafts |

## Writing an entry

One file per piece of work, named `YYYY-MM-DD-<topic>.md`, with a line in the table above. For each failure:

- **What broke:** what was seen, with a quote.
- **Change:** what was changed, and why.
- **Before and after:** the same metric on the same eval set, with the model and the sample size. A table if there are several.

Also say what is still open, and where the numbers are weak: small samples, or a check measured on the cases it was tuned on.
