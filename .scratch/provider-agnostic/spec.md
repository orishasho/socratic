# Spec: Provider-Agnostic Tutor

Status: ready-for-agent

## Problem Statement

The Tutor only runs on Claude, and changing that is harder than it should be:

- **Someone who runs the app locally** with a key from another provider can't use it without finding and rewriting code that mixes Anthropic's SDK with the Tutor's own behaviour.
- **The owner of the deployed app** has no prepared way to move to another provider if one is needed later.

## Solution

`lib/` becomes a library: the whole tutor engine, which says what it needs from a language model and never imports one. The web app and the evals are its clients and bring the models (ADR 0002).

- To use another provider, someone writes one small adapter and a profile, sets `MODEL_PROFILE` and the provider's key, and starts or redeploys the app. A guide and a reusable test help them get it right.
- Claude stays the only provider we ship.

The Tutor behaves as it does today: requests to Claude stay the same apart from a timeout.

## User Stories

### Student

1. As a Student, I want every reply to pass the same Guardrail whichever provider is behind the Tutor, so that a change I can't see doesn't remove a check.
2. As a Student, I want to be told that the Tutor is unavailable within a reasonable time when a provider hangs, so that I'm not left waiting.
3. As a Student, I want the provider never to change in the middle of a Problem, so that the Tutor stays consistent.
4. As a Student, I want Hints, Reveals and Outcomes to work the same with every provider, so that the learning doesn't depend on it.

### Person running the app locally

5. As a person running the app, I want to use the provider I already have a key for, so that I don't need an Anthropic account.
6. As a person running the app, I want to write only one small adapter, so that I don't have to understand the tutor engine.
7. As a person running the app, I want a guide with a worked example, so that I know which files to add and which settings to change.
8. As a person running the app, I want a ready-made test for my adapter that needs no key, so that I know it is correct before paying for a call.
9. As a person running the app, I want the Hebrew framing, retries and timeout handled for me, so that I can't break them.
10. As a person running the app, I want to choose a model for each role, so that I can use a cheap model for the checks.
11. As a person running the app, I want to use different providers for different roles, so that I can combine them.
12. As a person running the app, I want to raise the token limit for my models, so that reasoning models don't return empty replies.
13. As a person running the app, I want only the keys my profile needs to be required, so that I'm not asked for one I don't use.
14. As a person running the app, I want a missing key or an unknown profile to be named in the error, so that I can fix it quickly.
15. As a person running the app, I want to leave out the eval-only roles, so that I supply only what the Tutor needs.
16. As a person running the app, I want it to work with Claude exactly as before if I change nothing, so that the current setup instructions still hold.

### Owner of the deployed app

17. As the owner, I want to change provider with a setting and a redeploy once its adapter exists, so that the switch is quick and easy to undo.
18. As the owner, I want a list of evals to run before I deploy another provider, so that I don't trust it on faith.
19. As the owner, I want no automatic switch to another provider, so that Students never get one I haven't evaluated.
20. As the owner, I want a time limit on every model call, so that a hanging provider doesn't hold requests open.
21. As the owner, I want the privacy section to say that Student text goes to the configured provider, so that it stays true after a switch.

### Builder

22. As the builder, I want the library unable to import a provider's code, so that the coupling can't creep back.
23. As the builder, I want that rule checked in CI, so that it doesn't depend on reviewers.
24. As the builder, I want the web app's request handling outside the library, so that the library holds only the tutor engine.
25. As the builder, I want each eval run to record the model behind every role, so that old results stay meaningful when profiles change.
26. As the builder, I want the Simulated Student and the judge to be the evals' own concern, so that the library doesn't mention them.
27. As the builder, I want the quick eval to run after an adapter or profile changes, so that model access is still covered.
28. As the builder, I want existing Tutor turn tests to pass unchanged in meaning, so that I know the refactor preserved behaviour.
29. As the builder, I want proof that requests to Claude are unchanged, so that the published eval results still apply.
30. As the builder, I want the offline eval to keep working without a key, so that the code-owned flow stays cheap to check.

## Implementation Decisions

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

- **The existing model port stays** as what the Tutor and the Guardrail call: a role, an instruction and a transcript in, text out. How the Guardrail reads the answers doesn't change. A library function builds a model port from one text model per role.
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
- **Two existing seams are reused,** to show that behaviour is preserved:
  1. **The Tutor turn entry point with a scripted fake model**, through the existing Tutor turn tests, which should need type or import changes at most.
  2. **Eval metrics and judge functions on fixtures**, through the existing metrics and judge tests.
- **One new seam, the text model interface,** tested from both sides:
  - *Above it:* the library function with a fake text model, for framing, limits, retry, timeout and errors. None of this is tested today.
  - *Below it:* a reusable adapter test that any adapter can run against fake provider responses, without a key or network. Claude's adapter runs it too.
- Cases that must be covered: a request to Claude identical to today's, compared field by field; retry on length only; a refusal that isn't retried; a provider that never answers; an override of the limits; a missing key; an unknown profile; a profile without the eval-only roles.
- The tests, typecheck, lint and build pass.
- **Evals:** an offline run with the same seed gives the same conversations before and after, then one quick eval.
- The quick eval is paid, so it needs the owner's go-ahead first.

## Out of Scope

- An adapter for any provider other than Claude, and evaluating one.
- Switching provider by settings alone, without writing an adapter.
- Automatic failover between providers.
- Gateways, and any new dependency such as the Vercel AI SDK.
- Publishing the library, or making it an npm workspace.
- Streaming, tools, structured output and prompt caching.
- Refusing to run, or warning about, a provider that hasn't been evaluated.
- How the Guardrail reads an LLM check's answer, and what it does with an unclear one. This has [its own ticket](../unclear-checks/issues/01-reject-a-draft-when-a-check-is-unclear.md), to be done after this work.
- Changing prompts, the Hint Ladder, or how Messages are classified.

## Further Notes

- Decisions and rejected options: ADR 0002. Sources: the research note of 2026-12-23. ADR 0001 is unaffected: code still owns the teaching flow.
- This reverses the first spec, which put non-Anthropic providers out of scope.
- With one real adapter, some of Claude's assumptions may stay hidden in the interface until a second one is written.
- The 60-second timeout is a judgement, not a measurement. One turn makes several calls in sequence, so a turn can take longer than that. If the hosting platform has a shorter limit on requests, that limit applies first.
- **Known limit until the follow-up ticket is done:** an LLM check counts any answer without the word "yes" as "no problem", so a model that ignores the answer format weakens the Guardrail silently. The guide must say so, and ask people to run `leakcheck` and `verdictcheck` before deploying another provider.
