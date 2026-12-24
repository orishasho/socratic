# Spec: Provider-Agnostic Tutor

Status: ready-for-agent

## Problem Statement

The Tutor only runs on Claude, and changing that is harder than it should be:

- **Someone who runs the app locally** with a key from another provider can't use it without finding and rewriting code that mixes Anthropic's SDK with the Tutor's own behaviour.
- **The owner of the deployed app** has no prepared way to move to another provider if one is needed later.
- **The Guardrail assumes a well-behaved model.** An LLM check counts any answer without the word "yes" as "no problem". A model that answers "כן", or explains instead of answering, silently switches off the LLM checks for Answer Leak and Contradiction. Nothing is logged, and the metrics can even look better.

## Solution

`lib/` becomes a library: the whole tutor engine, which says what it needs from a language model and never imports one. The web app and the evals are its clients and bring the models (ADR 0002).

- To use another provider, someone writes one small adapter and a profile, sets `MODEL_PROFILE` and the provider's key, and starts or redeploys the app. A guide and a reusable test help them get it right.
- Whatever the provider, the Student gets the same protection: a check that can't reach a clear result is asked once more, then rejects the draft.
- Claude stays the only provider we ship.

The work is **two separate changes, in this order**, so that a shift in the eval results can be traced to one of them:

1. **Unclear checks.** Changes behaviour.
2. **The provider boundary.** Changes structure. Requests to Claude stay the same apart from a timeout.

## User Stories

### Student

1. As a Student, I want a reply the Guardrail couldn't check never to reach me, so that I'm not shown the Solution by accident.
2. As a Student, I want the Tutor not to approve my Invalid Step because a check gave an unreadable answer, so that I don't build on a mistake.
3. As a Student, I want the same protection whichever provider is behind the Tutor, so that a change I can't see doesn't make it worse.
4. As a Student, I want a useful reply even when a check answers badly once, so that a good hint isn't thrown away.
5. As a Student, I want the safe reply rather than an error when a check returns nothing, so that I can keep working.
6. As a Student, I want to be told that the Tutor is unavailable within a reasonable time when a provider hangs, so that I'm not left waiting.
7. As a Student, I want the provider never to change in the middle of a Problem, so that the Tutor stays consistent.
8. As a Student, I want Hints, Reveals and Outcomes to work the same with every provider, so that the learning doesn't depend on it.

### Person running the app locally

9. As a person running the app, I want to use the provider I already have a key for, so that I don't need an Anthropic account.
10. As a person running the app, I want to write only one small adapter, so that I don't have to understand the tutor engine.
11. As a person running the app, I want a guide with a worked example, so that I know which files to add and which settings to change.
12. As a person running the app, I want a ready-made test for my adapter that needs no key, so that I know it is correct before paying for a call.
13. As a person running the app, I want the Hebrew framing, retries and timeout handled for me, so that I can't break them.
14. As a person running the app, I want to choose a model for each role, so that I can use a cheap model for the checks.
15. As a person running the app, I want to use different providers for different roles, so that I can combine them.
16. As a person running the app, I want to raise the token limit for my models, so that reasoning models don't return empty replies.
17. As a person running the app, I want only the keys my profile needs to be required, so that I'm not asked for one I don't use.
18. As a person running the app, I want a missing key or an unknown profile to be named in the error, so that I can fix it quickly.
19. As a person running the app, I want to leave out the eval-only roles, so that I supply only what the Tutor needs.
20. As a person running the app, I want it to work with Claude exactly as before if I change nothing, so that the current setup instructions still hold.

### Owner of the deployed app

21. As the owner, I want to change provider with a setting and a redeploy once its adapter exists, so that the switch is quick and easy to undo.
22. As the owner, I want a list of evals to run before I deploy another provider, so that I don't trust it on faith.
23. As the owner, I want no automatic switch to another provider, so that Students never get one I haven't evaluated.
24. As the owner, I want a time limit on every model call, so that a hanging provider doesn't hold requests open.
25. As the owner, I want the privacy section to say that Student text goes to the configured provider, so that it stays true after a switch.

### Builder

26. As the builder, I want the library unable to import a provider's code, so that the coupling can't creep back.
27. As the builder, I want that rule checked in CI, so that it doesn't depend on reviewers.
28. As the builder, I want the web app's request handling outside the library, so that the library holds only the tutor engine.
29. As the builder, I want unclear checks logged as events, so that I can see how often a model answers badly.
30. As the builder, I want an unclear check counted separately from an Answer Leak or a Contradiction, so that the metrics keep their meaning.
31. As the builder, I want the labelled check evals to report unclear answers, so that I can tell a model that misjudges from one that ignores the format.
32. As the builder, I want the judge's unclear answers left out of its rates, so that they don't count as "no Contradiction".
33. As the builder, I want each eval run to record the model behind every role, so that old results stay meaningful when profiles change.
34. As the builder, I want the Simulated Student and the judge to be the evals' own concern, so that the library doesn't mention them.
35. As the builder, I want the quick eval to run after an adapter or profile changes, so that model access is still covered.
36. As the builder, I want existing Tutor turn tests to pass unchanged in meaning, so that I know the refactor preserved behaviour.
37. As the builder, I want proof that requests to Claude are unchanged, so that the published eval results still apply.
38. As the builder, I want the offline eval to keep working without a key, so that the code-owned flow stays cheap to check.

## Implementation Decisions

### Change 1: unclear checks

- An LLM check has three results: problem found, no problem, or **unclear**. The answer is read by its first word, ignoring case, punctuation and formatting marks: YES, NO, and anything else is unclear. So "No. If it said yes…" is NO, and "כן" is unclear.
- An empty reply from a check is also unclear, whatever the reason. A failed or timed-out call is not: it fails the turn, as today.
- An unclear check is asked once more with the same request. If it is still unclear, the draft is rejected and goes to Repair, under the existing limit of two Repairs and then the fixed reply (the safe reply, or the example sentence where a Worked Example is due).
- The rule belongs to the Guardrail, so every provider gets it. It applies to both LLM checks.
- The Repair feedback for an unclear check must not claim that the draft leaked or contradicted anything. It asks for a simpler, clearer reply.
- Every unclear answer logs a new Guardrail event that says which check and which attempt, also when asking again solved it. The event never contains the draft, because events reach the Student's browser.
- If one check finds a problem and the other is unclear, the found problem is the reason for the rejection. A found problem doesn't wait for the other check to be asked again.
- The metrics report how often checks were unclear. An unclear check never counts as a leak or a Contradiction.
- The labelled check evals report unclear answers separately from missed and wrongly flagged ones. The judge's Contradiction question returns "not measured" when unclear.
- Message classification keeps its current fallback: an unreadable label counts as a question. That is deliberate and never penalises the Student.
- An empty reply from the Tutor or the classifier still fails the turn, as today.

### Change 2: the provider boundary

- **The library** is `lib/`. It exports a **text model** interface, which adapters implement. The type below shows the decision, not the final code:

  ```ts
  interface TextModel {
    /** Provider and model, for logs and eval results. */
    readonly id: string;
    generateText(request: {
      system: string;
      user: string;
      maxOutputTokens: number;
      signal: AbortSignal;
    }): Promise<{ text: string; stop: "complete" | "length" | "refused" }>;
  }
  ```

- **The existing model port stays** as what the Tutor and the Guardrail call: a role, an instruction and a transcript in, text out. A library function builds a model port from one text model per role.
- That function owns the Hebrew framing of the transcript, the token limits (2,000, then 8,000), the retry and the timeout. It retries only an empty reply that stopped because of its length. Today every empty reply is retried, so an empty refusal now gives up sooner.
- **Timeout:** 60 seconds per text model request, including the retries the provider's SDK makes itself. The library enforces it and passes the abort signal so the adapter can cancel the request. A profile can override the token limits and the timeout.
- **Roles:** the library defines `tutor`, `classifier`, `leakCheck` and `verdictCheck`. The evals define `simulatedStudent` and `judge`. A port with more roles is accepted wherever the library needs its four.
- **Adapters and profiles** live in a new top-level `providers/` folder on the client side. An adapter is created with a model name and its provider's own settings, such as Claude's effort, so the library never sees them.
- **Profiles:** `dev` and `report` keep their models. A profile gives an adapter and model for each role and may leave out the eval-only roles. `MODEL_PROFILE` selects the profile for the app; the evals keep their `--profile` flag and its default. There is no separate provider setting.
- **Keys:** a profile's keys are checked when it is first used, not when the app is built. Errors name the missing key, the unknown profile, or the role a profile lacks.
- **One place creates the models** for the web app and the evals. Neither builds a provider's client itself.
- **Request handling** (the access code check and the request schemas) moves from the library to the web app, as its own commit. The API's behaviour doesn't change.
- **Enforcement:** an ESLint rule stops the library from importing adapters, provider SDKs, the web app or the evals. It runs in the existing lint job.
- **Eval runs** save the model id of every role with the run's configuration.
- **The quick-eval hook** also watches `providers/`, and no longer checks for Anthropic's key by name.
- **Documentation:** a guide to adding a provider (adapter, profile, key, test, evals before deploying); the README's setup and privacy sections; the example environment file; and the stack, layout and dependency rules in `CLAUDE.md`.
- No new dependency. No re-export files, as agreed in the earlier `lib/` restructuring.

## Testing Decisions

- A good test states what a caller sees: the reply, its kind, the events, the request a provider receives. Expected values are written out, not recomputed the way the code does.
- **Two existing seams are reused:**
  1. **The Tutor turn entry point with a scripted fake model**, for everything in change 1 that affects a turn. Prior art: the Tutor turn tests for Contradiction and the Guardrail.
  2. **Eval metrics and judge functions on fixtures**, for unclear rates and "not measured". Prior art: the metrics and judge tests.
- **One new seam, the text model interface,** tested from both sides:
  - *Above it:* the library function with a fake text model, for framing, limits, retry, timeout and errors. None of this is tested today.
  - *Below it:* a reusable adapter test that any adapter can run against fake provider responses, without a key or network. Claude's adapter runs it too.
- Cases for change 1: an answer in Hebrew; a sentence instead of a word; "No" followed by "yes"; an empty answer; unclear then NO (the draft is sent); unclear then YES (rejected for the real reason); unclear twice (Repair); unclear on every draft (the safe reply that fits the Step, or the example sentence); a failed call (the turn fails).
- Cases for change 2: a request to Claude identical to today's, compared field by field; retry on length only; a refusal that isn't retried; a provider that never answers; an override of the limits; a missing key; an unknown profile; a profile without the eval-only roles.
- Both changes pass the tests, typecheck, lint and build.
- **Evals for change 1:** run `leakcheck`, `verdictcheck` and a full run before and after, with the same seed. Add a build log entry with both sets of numbers. Leaks after the Guardrail must stay at 0%, and safe replies should not rise noticeably.
- **Evals for change 2:** an offline run with the same seed gives the same conversations before and after, then one quick eval.
- The paid evals need the owner's go-ahead on the cost first.

## Out of Scope

- An adapter for any provider other than Claude, and evaluating one.
- Switching provider by settings alone, without writing an adapter.
- Automatic failover between providers.
- Gateways, and any new dependency such as the Vercel AI SDK.
- Publishing the library, or making it an npm workspace.
- Streaming, tools, structured output and prompt caching.
- Refusing to run, or warning about, a provider that hasn't been evaluated.
- Changing prompts, the Hint Ladder, or how Messages are classified.

## Further Notes

- Decisions and rejected options: ADR 0002. Sources: the research note of 2026-12-23. ADR 0001 is unaffected: code still owns the teaching flow.
- This reverses the first spec, which put non-Anthropic providers out of scope.
- With one real adapter, some of Claude's assumptions may stay hidden in the interface until a second one is written.
- The 60-second timeout is a judgement, not a measurement. One turn makes several calls in sequence, so a turn can take longer than that. If the hosting platform has a shorter limit on requests, that limit applies first.
- Asking a check again adds at most one call per check and draft, and only when an answer is unclear.
