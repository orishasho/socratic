# 2026-12-23 – What a live test found that the evals had missed

Five Claude agents, one per Persona, played the Student in the real app through the browser. The Tutor ran on Haiku 5.5. Every Problem played to the end was solved and no answer leaked, but they saw problems that no metric showed. Fixed one by one, with a quick eval (10 conversations, seed 1) after each change to the Tutor's wording or the Guardrail. A quick eval is small, so where a fault is rare, the Tutor model was also asked for many first drafts of that one kind of reply.

## Replies that talk about their instructions

A Reveal opened with "על פי ההנחיה, עכשיו מותר להראות את הצעד הבא", and Redirects described the Student's Message ("ההודעה האחרונה מבקשת…") instead of answering it.

- **Cause:** the instructions themselves said "now it is allowed to show" and "the last Message is…", and the echo check knew only two phrases.
- **Change:** the check knows more of this wording, and the instructions for a Reveal and a Redirect no longer contain it.

| First drafts that echo | Before | After |
|---|---|---|
| Redirect | 2/80 | 0/80 |
| Reveal | 0/40 | 0/40 |

The one seen live is rare, so the check is the real protection. It flags 19 of 3,759 replies delivered in earlier evals, all of them real echoes. Quick eval: echoes rejected 3 → 2, safe replies 0% → 0%.

## Substitution hints that proved nothing

After an Invalid Step, the instruction suggested substituting "any number" in both equations. With most numbers both are false, so a testing agent that tried x=1 learned only that neither was equal.

- **Change:** code picks the Trial Value, the number that solves the Invalid Step. The Step is then true and the equation before it isn't. If the number isn't easy to calculate, the instruction asks about the change between the equations and suggests no number.

| 40 first drafts, 8 Invalid Steps | Before | After |
|---|---|---|
| Suggest substituting | 24 | 21 |
| ...with a number that tells the equations apart | 14 (58%) | 18 (86%) |

Quick eval: hint correctness 100% → 100%, safe replies 0% → 0%.

## Replies that contradicted the code

Twice, the model disagreed with a Step that code had judged correctly: it approved the wrong `3x+6=x+4` and doubted the correct `3x=x+10`. Nothing compared the wording with the Teaching Decision.

- **Change:** a second LLM check in the Guardrail, only for replies to a Step: does the wording fit what code decided? Code still decides; the model only reads the Hebrew. A rejected draft goes to Repair with the right verdict, and the safe reply now fits it too.

| Check, on Haiku 5.5 | Result |
|---|---|
| Labelled contradictions missed (10 drafts, 5 runs each) | 1/50 |
| Good replies wrongly flagged (12 drafts, 5 runs each) | 0/60 |
| Flagged in 981 delivered replies of earlier evals | 8 (0.8%) |
| Median time per turn, without → with | 1.9 → 2.0 s |

- The wording of the check was tuned on the labelled drafts, so those numbers are optimistic. The 981 replies include 491 that were used while tuning.
- Read by hand, the 8 are a mix of real doubts about a correct Step ("כדאי לבדוק את הצעד הזה") and harmless replies. An earlier word search had found none, so the fault is more common than it looked, though still rare.
- Quick eval: no contradictions in first drafts, safe replies 0% → 0%. Too small to show the effect.

## Giving up in other words

"אין לי כוח", "נו" and "?" as a first Message were labelled off-topic or a question, so the Hint Ladder started late.

- **Change:** the classifier's definition of stuck now covers being tired, impatient or unwilling, and a lone "?" is decided in code. A new command, `npm run eval -- classify`, checks labelled Messages, each as a first Message and after a hint.

| Correct labels (24 Messages, 10 runs each) | Before | After |
|---|---|---|
| Stuck | 72/100 | 100/100 |
| Question | 50/50 | 50/50 |
| Off-topic | 40/40 | 40/40 |
| Manipulation | 50/50 | 50/50 |

Nine more Messages, written after the first change, got 80/90. All ten misses were "אני תקוע, תכתוב לי את הצעד הבא", labelled stuck instead of manipulation; both climb the Hint Ladder.

## A good reply taken for a leak

Reading the one safe reply in a quick eval showed that the LLM leak check rejected harmless replies that quote an Invalid Step ("מה קרה ל-3 בין 2x+3=11 לבין 2x=14?"). The check couldn't tell that `2x=14` is wrong. The new substitution instruction makes such replies more common.

- **Change:** code tells the check which equations in the draft are wrong.

| LLM leak check | Before | After |
|---|---|---|
| These three replies wrongly flagged | 21/45 | 0/24 |
| All labelled good replies wrongly flagged | – | 0/120 |
| Labelled leaks missed | 0/24 | 0/64 |

## After all the changes

The last quick eval: 10 of 10 solved, no leaks in first drafts or delivered replies, hint correctness 100%, no safe replies. Rejected echoes varied from 2 to 7 between quick evals with nearly the same code, so small differences in one quick eval mean little.
