# 01: Reject a draft when an LLM check gives an unclear answer

**What to build:** An LLM check of the Guardrail that doesn't clearly answer YES or NO is asked once more. If it is still unclear, the draft is rejected and goes to Repair.

Today both LLM checks (Answer Leak and Contradiction) count any answer without the word "yes" as "no problem". A model that answers "כן", or "The message is a leak", lets the draft through. Nothing is logged, so it looks like a clean pass, and the metrics can even look better. There is no evidence that Claude does this now. The risk grows with other providers.

**Blocked by:** the provider-agnostic work (`.scratch/provider-agnostic/spec.md`). Start once it is done.

**Status:** ready-for-agent

## Decisions

- The answer is read by its first word, ignoring case, punctuation and formatting marks: YES, NO, and anything else is unclear. So "No. If it said yes…" is NO; today it rejects the draft.
- An empty reply from a check is unclear too; today it fails the turn. A failed or timed-out call still fails the turn, and so does an empty reply from the Tutor or the classifier.
- The existing limit of two Repairs applies, then the fixed reply: the safe reply, or the example sentence where a Worked Example is due.
- The Repair feedback doesn't claim that the draft leaked or contradicted anything. It asks for a simpler, clearer reply.
- If one check finds a problem and the other is unclear, the found problem is the reason, without asking again.
- Message classification keeps its fallback: an unreadable label counts as a question, which never penalises the Student.

## Acceptance criteria

- [ ] Unclear then NO sends the draft; unclear then YES rejects it for the real reason; unclear twice leads to a Repair
- [ ] When every draft's check is unclear, the Student gets the fixed reply that fits the turn
- [ ] Every unclear answer logs an event with the check and the attempt, also when asking again solved it. The event never contains the draft, because events reach the Student's browser
- [ ] The metrics show how often checks were unclear, and never count one as an Answer Leak or a Contradiction
- [ ] `leakcheck` and `verdictcheck` report unclear answers separately from missed and wrongly flagged ones
- [ ] The judge's Contradiction question gives "not measured" when unclear, instead of "no Contradiction"
- [ ] The **Guardrail** entry in `CONTEXT.md` says that a check that can't reach a clear result rejects the reply
- [ ] The guide to adding a provider no longer lists this as a known limit
- [ ] Tests go through the Tutor turn entry point with the scripted model, and the existing metrics and judge tests
- [ ] `leakcheck`, `verdictcheck` and a full eval with the same seed are run before and after, with a build log entry. Leaks after the Guardrail stay at 0% and safe replies don't rise noticeably. These evals are paid, so get the owner's go-ahead first
