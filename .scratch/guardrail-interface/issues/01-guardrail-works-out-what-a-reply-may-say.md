# 01: Let the Guardrail work out what a reply may say

**What to build:** The Guardrail takes the session and this turn's Worked Example, and works out the rest itself. The evals re-check delivered replies through the same module. Nothing changes for the Student: same checks, order, feedback, events and replies.

Today the Tutor turn builds eight fields for the Guardrail by hand, and the eval runner rebuilds them separately. In every commit so far that changed the eval runner, the turn changed too. If the two drift apart, the leak metric no longer checks what the Guardrail enforces.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Interface agreed in the design discussion

```ts
type ReplyContext = {
  session: SessionState; // before the reply
  example?: { equation: string; nextStep?: string }; // no nextStep for an explanation
};

guardReply({ write, context, model }) // → reply, events, rejectedDrafts; write(feedback?) also writes the first draft
checkReply(reply, context)            // → leaked, equations stated and incorrect; code checks only
```

## Acceptance criteria

First commit, the Guardrail's interface:

- [x] The Guardrail works out the Solution, Reached Steps, allowed equations, and the Student's and Tutor's texts from the context
- [x] It works out from the session whether the Worked Example was already shown in full, and so whether this reply must show it
- [x] It asks for the first draft itself, through the same function it uses for Repair
- [x] No caller finds the Worked Example by reading events or by position in a list

Second commit, the evals:

- [x] A turn's result includes the context its reply was checked with, and the eval runner re-checks the delivered reply with it
- [x] The eval runner no longer builds inputs for the checks
- [x] The API response has the same fields as before: the context and the rejected drafts stay on the server
- [x] A test shows that a wrong example in the delivered reply is counted as incorrect, and can't excuse itself as an earlier Tutor reply

Both commits:

- [x] All existing tests pass without changes to what they expect. The direct tests of the leak and wrong-equation checks stay
- [x] New behaviour is tested through the Tutor turn entry point or the eval metrics
- [x] Old and new code give identical results for every reply in the saved eval runs, using a throwaway script; the result is in the pull request
- [x] The offline eval gives the same table before and after

## Out of scope

- Any improvement to the checks themselves
- The `leakcheck` command: it keeps calling the LLM check directly, so that it tunes only that check
- Moving the teaching decision, or gathering the Worked Example, into modules of their own (candidates 2 and 3 of the architecture review)

## Comments

- From the architecture review of 2026-12-23, candidate 1.
- Why the context has to be the session before the reply: the wrong-equation check accepts examples from earlier Tutor replies. In the session after the turn, the reply being checked is already one of them.
- The re-check uses the same rules as the Guardrail, so a blind spot in the rules stays invisible to the metric. That is already the case today.
- No ADR needed: this is easy to reverse and keeps to ADR 0001.
- To be done on its own branch from `main`, including the new "Guardrail" entry in `CONTEXT.md`.
- Result: old and new code gave identical output for all 3,845 turns in the saved eval runs, replayed with the saved drafts and verdicts in place of the models. That covers replies, events, the instructions sent to the models and the re-check. The offline eval table is identical too.
