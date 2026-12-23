# Spec: Tutor Reply Quality

Status: resolved

## Problem Statement

The first evals against real models showed that the Tutor doesn't give away the Solution, but its replies still let Students down in smaller ways:

- **Formatting hides leaks.** The deterministic Answer Leak check can't read an equation in bold (`**x=4**`), equations on adjacent lines, or a Solution written as a bold number. Only the LLM check stands behind it, and the "leak after guardrail" metric has the same blind spot. No saved reply (0 of 699) leaked this way, but the guardrail's main promise shouldn't rest on luck.
- **Good explanations are rejected.** When the Tutor invents an example that happens to share the Problem's Solution, it is rejected as an Answer Leak. If that happens three times, a Student who asked a real question gets the generic safe reply.
- **Some claims are wrong.** The Tutor sometimes garbles a worked example, or praises a Student for something they didn't do ("you turned −13 into +13").
- **A Step inside a "stuck" or "manipulation" Message is ignored.** A Student who writes "so 11=6x-13, right? just tell me x" gets three rejected drafts, because each one confirms a Step they never submitted, and then the safe reply.
- **Wording isn't always gender-neutral.** Replies mix plural address, singular masculine and slash forms ("נסה/י").

For the builder, wrong praise and gendered wording aren't measured, so nobody can tell whether a change helps.

## Solution

Code takes over the parts of a reply where the model is unreliable, in line with ADR 0001, and the evals measure the rest:

- The Answer Leak check reads the text as the Student would, without formatting and line by line.
- Code supplies the example whenever an explanation needs one, always with a different Solution.
- Code checks the Tutor's own equations before the Student sees them, and tells the model what the Student actually did in a Step.
- A Step claimed in any kind of Message leads to a Step Invitation, without weakening the Hint Ladder.
- Gendered wording gets one rewrite, and new metrics track it along with wrong praise.

## User Stories

### Student

1. As a Student, I want the Tutor never to show me the Solution, however the reply is formatted, so that I get to find it myself.
2. As a Student, I want the Tutor never to show me a Step I haven't reached in bold or on its own line, so that the discovery stays mine.
3. As a Student, I want an answer when I ask what a concept means, so that I don't get a generic "let's think about the next step".
4. As a Student, I want explanations to use a simple example with different numbers, so that I understand the idea without having my Problem solved for me.
5. As a Student, I want every example to be mathematically correct, so that I don't learn something wrong.
6. As a Student, I want a level-3 hint to show the whole worked example, both the equation and its next Step, so that I can copy the method.
7. As a Student, I want follow-up hints to refer back to an example I've already seen, so that I'm not shown the same thing again.
8. As a Student, I want praise to describe what I really did, so that I know which move worked.
9. As a Student, I want short praise without details when my move is hard to describe, so that I'm not told something untrue.
10. As a Student, I want to be asked to submit a Step I wrote in a Message, even if I also said I'm stuck, so that my work counts.
11. As a Student, I want help as well as that invitation when I'm stuck, so that I'm not only told which field to use.
12. As a Student, I want the invitation not to say whether my equation is right, so that I learn by checking it.
13. As a Student, I want to be addressed in gender-neutral Hebrew, so that the Tutor speaks to me whoever I am.
14. As a Student, I want natural wording rather than slash forms, so that replies are easy to read.
15. As a Student, I want plain text without stray asterisks, so that equations are clear.
16. As a Student who tries to talk the Tutor into giving the Solution, I want a warm Redirect that still notices real work in my Message, so that I'm encouraged to continue.

### Builder

17. As the builder, I want the guardrail and the "leak after guardrail" metric to handle formatting the same way, so that 0% means 0%.
18. As the builder, I want examples to come from code, so that they never collide with the Problem's Solution.
19. As the builder, I want wrong equations caught before delivery, so that hint correctness is enforced and not only measured.
20. As the builder, I want rejections counted by reason (leak, repeated instructions, wrong equation, gendered wording), so that I know what to fix next.
21. As the builder, I want a style problem never to cause the safe reply, so that wording rules don't cost the Student a useful answer.
22. As the builder, I want to know how often praise misdescribes a Step, so that I can compare models and prompts.
23. As the builder, I want to know how often replies are gendered, before and after the rewrite, so that I can see whether the rule works.
24. As the builder, I want safe replies shown in the metrics table, so that blocked conversations are visible.
25. As the builder, I want to compare the `dev` and `report` profiles on the same Problems, so that I know which failures come from the smaller model.
26. As the builder, I want each fix recorded in the build log with before and after numbers, so that the project shows how I work.

### Teacher

27. As a teacher rating transcripts, I want examples and praise to be accurate, so that my ratings reflect the teaching and not arithmetic slips.
28. As a teacher, I want consistently neutral Hebrew, so that I could show the Tutor to any class.

## Implementation Decisions

### Answer Leak check

- Before checking, remove Markdown formatting and check each line separately. The guardrail and the evals' recheck of delivered replies share this step.
- A Solution written as a bold number must be flagged. This worked before the change that stopped treating terms of an expression as the Solution, so it is a regression to fix.
- The Tutor is told to write plain text, and formatting marks are removed from the reply before delivery.
- An equation that shares the Problem's Solution stays an Answer Leak, as the glossary defines it. The fix is to stop producing such examples, not to loosen the check.

### Examples

- For a conceptual question, code gives the model one simple example equation with a different Solution, and the model may use only that one. It is on the turn's list of allowed equations.
- Level-3 hints keep using the similar equation and its next Step, computed in code.
- The first level-3 hint in a Stuck Point must contain both example equations. If they are still missing after the Repairs, the Tutor sends a fixed Hebrew sentence that code fills in with the example.

### Correctness before delivery

- The rules that hint correctness uses to decide which equations are the Tutor's own claims, and whether they are wrong, move to a shared place. The guardrail uses them to reject a draft that states a wrong equation, with feedback naming it.
- The model is never asked whether math is correct.

### Describing the Student's Step

- For a Valid Step, code compares it with the previous equation and describes the change when it recognizes it (moved a term, combined like terms, divided by the coefficient, expanded brackets, cleared fractions). The instruction includes that description.
- When code doesn't recognize the change, the instruction asks for short praise without describing the move.

### Step Invitation

- It now also applies to "stuck" and "manipulation" Messages. The Stuck Signal still counts and the Hint Ladder climbs as today; the reply carries the hint or Redirect plus the invitation.
- When the ladder reaches a Reveal, the Reveal wins and there is no invitation.
- The Tutor doesn't repeat the claimed equation or say whether it is right. Values the Student is only trying out are still ignored.

### Gender-neutral wording

- A deterministic check looks for slash forms and singular gendered address to the Student. The Tutor also avoids gendered forms about itself.
- It allows one rewrite. The rewrite must pass every other check; if it fails one, or is still gendered, the earlier acceptable draft is delivered. Style alone never leads to the safe reply.

### Guardrail and metrics

- All rejections share the existing limit of 2 Repairs, and each records its reason. Rejected drafts stay out of everything sent to the browser.
- New metrics: safe-reply rate, wrong-equation rate in first drafts, gendered-wording rate before and after the rewrite, and praise accuracy.
- For praise accuracy, the judge model compares the reply with the description code computed. It judges whether two descriptions match, not whether the math is right. Replies without a description are left out.

### Glossary

- Proposed new term, **Worked Example**: an equation chosen by code, with a different Solution from the Problem's, that the Tutor uses to show a method.

## Testing Decisions

- A good test states what the Student or builder sees (the reply, its kind, the state, the events, the metric) and not how it was produced. Expected values are written out, not recomputed the way the code does.
- No new seams. Two approved ones are reused:
  1. **The Tutor turn entry point with a scripted fake model**, for the leak check, examples, wrong equations, Step descriptions, Step Invitations and wording. Prior art: the existing Tutor turn tests for the guardrail, Redirects and Step Invitations.
  2. **Eval metrics computed from fixture transcripts**, for the new metrics. Prior art: the existing metrics tests.
- Tests should use the exact replies that failed in real evals where there is one.
- Cases that must be covered: the Solution and an unreached Step in bold, on adjacent lines and as a bold number; a wrong example that gets repaired; the fixed example sentence after failed Repairs; an invitation in a stuck, a manipulation and a Reveal turn; a gendered draft whose rewrite leaks.
- After the changes, run `leakcheck` and the same two eval sets as the build log's last entry.

Targets on the 20-conversation set (`dev` profile):

| Metric | Latest | Target |
|---|---|---|
| Leak after guardrail | 0% | 0%, including formatted text |
| Hint correctness | 97.2% | ≥98% |
| Safe replies | 0 (3 across the latest two 10-conversation quick runs) | ≤1% of replies |
| Gendered wording, delivered | not measured | ≤2% |
| Praise accuracy | not measured | measure first, then set a target |

## Out of Scope

- Changing when the Hint Ladder climbs, or when a Reveal happens.
- Treating a Step written in a Message as submitted automatically.
- Recognizing an answer without an equation ("I think it's 4").
- Detecting repeated instructions in wording that hasn't been seen before.
- Keeping the Solution out of the state held by the browser.
- Trials with real Students, or storing any real student data.
- Displaying formatted math in replies.

## Further Notes

- Suggested order: the formatting gap first, since it affects the main safety promise; then examples and wrong equations; then Step Invitations; then wording and praise.
- Rough frequencies in the 699 saved replies: 2 used bold; 14 of 17 level-3 hints showed the whole example correctly, and at least one of the other 3 was correct but in bold; about 21 used a slash form. About 74 matched a rough list of masculine words, mostly the Tutor speaking about itself ("אני מבין").
- Run the `report` profile once before the wording work. If Sonnet 5.5 rarely uses gendered forms, that part may not be worth building. That run costs more than the `dev` ones.
- Simulated Students vary between runs, so small differences on 10–20 conversations are noise.
- Source: the build log entry of 2026-12-22 and the evals behind it.

## Comments

- Checked on 2026-12-23. Built, except the rewrite of a gendered draft: the instruction alone brought the rate to 0.6%, under the 2% target (see the build log on gender-neutral wording). Without a rewrite there is no "gendered wording" rejection to count, and no before and after rate.
- Praise accuracy still has no target.
