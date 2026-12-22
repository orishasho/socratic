# 2026-12-22 – First evals against real models

All runs use the `dev` profile (Haiku 5.5 everywhere). "Quick set" is `eval:quick` (10 conversations, seed 1); "larger set" is `run --n=4 --seed=100` (20 conversations). Simulated Students vary between runs, so small differences are noise.

## The LLM leak check rejected good teaching
- What broke: the check treated almost any help as an Answer Leak. A Student wrote "divide by 6?" and all three drafts confirming the idea were rejected, so they got the fixed safe reply. To diagnose this, evals now save rejected drafts (kept out of the events and state sent to the browser).
- Metric before: larger set: 15.0% of first drafts rejected (6 deterministic, 19 LLM), 5 safe replies. On labelled drafts (`npm run eval -- leakcheck`): 0/24 leaks missed, 25/36 good replies wrongly flagged.
- Change: the prompt now spells out what is and isn't a leak, following the glossary. A first version missed a dictated Step ("write ten on the left, two x on the right") 5/5 times; the final wording covers it. The deterministic check no longer treats terms of other expressions as the Solution (`2·3+1=7` when x = 1).
- Metric after: larger set: 2.6% rejected (4 deterministic, 0 LLM), 0 safe replies. Labelled drafts: 0/48 leaks missed, 1/72 wrongly flagged. A manual scan of delivered replies mentioning the Solution's number found no leak.
- Caveat: the prompt was tuned on the same labelled drafts, and their leaks are hand-written, because no real verbal leak has been seen yet.

## An answer written as a Message went nowhere
- What broke: a Careless Student wrote "x=4" as a Message, was labelled off-topic, and took seven more turns to submit it as a Step.
- Metric before: 16 turns to solve in that conversation.
- Change: Step Invitation (see `CONTEXT.md`). Code finds an equation the Student claims in a question or off-topic Message, and the Tutor asks them to submit it, without saying if it is right. The first version also fired on values the Student was only trying out ("I tried x=10"); those are now ignored.
- Metric after: 8 invitations in the larger set with the first version, mostly unwanted; 3 with the final one. Careless mean turns to solve on the quick set: 11.5 → 7.0 (n=2).

## The Tutor repeated its instructions to the Student
- What broke: "אשרו בקצרה את הצעד הנכון, למשל..." was delivered as a reply.
- Metric before: 2 of 81 replies delivered on the quick set.
- Change: a deterministic check for instruction wording; the draft is regenerated and counted separately from leaks.
- Metric after: about 1% of first drafts still do it on the larger set, and those are regenerated. The check matches known wording, so a new phrasing could get through.

## Hint correctness counted the Student's mistakes against the Tutor
- What broke: all 5 "incorrect" equations were the Tutor quoting a Student's Invalid Step or suggesting a value to substitute.
- Metric before: 89.4% on the first quick run.
- Change: only the Tutor's own claims count; true arithmetic and identities are accepted.
- Metric after: 100% when the same transcripts are rescored; 97.2% on the larger set. (Corrected later: the "garbled worked example" we first reported there was right. `מ-27=8x+136` means "from −27=…", and our reader took the minus for a Hebrew hyphen.)

## Still open
- An example that happens to share the Problem's Solution (`x+3=7` when x = 4) is rejected as a leak; it caused one safe reply on the quick set.
- Haiku doesn't always use gender-neutral address.
- Hint correctness can't see wrong praise in words, such as approving a sign change the Student didn't make.
