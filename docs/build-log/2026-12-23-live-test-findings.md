# 2026-12-23: What a live test found that the evals had missed

Five testers played the Personas in the real app, on Haiku 5.5. Every Problem played to the end was solved and no answer leaked, but they saw problems that no metric showed. Fixed one by one, with a quick eval (10 conversations, seed 1) after each change to the Tutor's wording or the Guardrail. A quick eval is small, so where a fault is rare, the Tutor model was also asked for many first drafts of that one kind of reply.

## Replies that talk about their instructions

A Reveal opened with "על פי ההנחיה, עכשיו מותר להראות את הצעד הבא", and Redirects described the Student's Message ("ההודעה האחרונה מבקשת…") instead of answering it.

- **Cause:** the instructions themselves said "now it is allowed to show" and "the last Message is…", and the echo check knew only two phrases.
- **Change:** the check knows more of this wording, and the instructions for a Reveal and a Redirect no longer contain it.

| First drafts that echo | Before | After |
|---|---|---|
| Redirect | 2/80 | 0/80 |
| Reveal | 0/40 | 0/40 |

The one seen live is rare, so the check is the real protection. It flags 19 of 3,759 replies delivered in earlier evals, all of them real echoes. Quick eval: echoes rejected 3 → 2, safe replies 0% → 0%.
