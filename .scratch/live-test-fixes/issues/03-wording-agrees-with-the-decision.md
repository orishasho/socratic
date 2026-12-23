# 03: The Tutor's wording agrees with the code's decision

**What to build:** A Student never hears that an Invalid Step is right, or that a Valid Step is doubtful. The Guardrail rejects a draft that contradicts the Teaching Decision, and it goes through a Repair like any other rejected draft.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] A draft that approves an Invalid Step is rejected
- [x] A draft that doubts a Valid Step is rejected, for Progress, a Detour and a solved Problem
- [x] Praising part of an Invalid Step truthfully is allowed, and so is asking the Student to check the Solution by substitution
- [x] The check is one yes/no question to the small model, only for replies to a Step. It runs at the same time as the LLM leak check, so it adds little waiting time
- [x] The feedback for the Repair says what the code decided. After two failed Repairs, the Student gets a safe reply that fits the decision
- [x] A set of labelled drafts measures missed contradictions and false alarms, like the one for the leak check. It includes both replies below
- [x] A new metric counts contradictions in first drafts and in delivered replies
- [x] Tests are written first, at the Tutor turn with a scripted model. A quick eval before and after compares safe replies and the time per turn, and the build log has an entry
- [x] The glossary's Guardrail entry mentions the new check

## Comments

- Seen live with the struggling Student, Problem `3(x-2)=x+4`, on Haiku 5.5. The code had judged both Steps correctly.
- Invalid Step `3x+6=x+4`: "עכשיו פתיחת הסוגריים תואמת את המשוואה המקורית. איזה איבר תעבירו לאיזה אגף…"
- Valid Step `3x=x+10`: "כדאי לבדוק שוב: מה הסימן של ה-6 כשהוא עובר מאגף שמאל לאגף ימין…"
- A word search of the saved eval runs found no other clear case, in 450 Invalid Steps and 934 with Progress. That isn't proof, but it is probably rare.
- Fits ADR 0001: code decides whether the Step is right, and the model only checks the wording.
- The eval makes paid model calls. Agree on the cost first if it goes beyond quick evals on Haiku.
- Done: the glossary calls it a Contradiction. A Reveal isn't checked, because it is about another Step. The metric for delivered replies comes from the judge command, so it is empty until a run is judged.
