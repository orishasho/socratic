# 06: Anyone can add a provider by following a guide

**What to build:** Someone with a key from another provider can run the Tutor on it by following a guide: write an adapter, check it with a ready-made test, add a profile, set the key. They don't need to understand the tutor engine.

**Blocked by:** 04, 05

**Status:** ready-for-agent

## Acceptance criteria

- [ ] A reusable adapter test runs against fake provider responses, without a key or network. It covers: the system text, user text and token limit reach the provider; a normal reply; an empty reply that stopped because of its length; a refusal; a provider error; cancelling through the abort signal
- [ ] Claude's adapter passes it. An adapter that gets one of these wrong fails it
- [ ] The guide covers the adapter, the profile, the key and the test, with Claude's adapter as the worked example. It says that reasoning models may need higher token limits
- [ ] The guide lists what to run before deploying another provider: `leakcheck`, `verdictcheck` and `classify`, then a full eval compared with the README results, with `simulatedStudent` and `judge` kept on Claude. It says that this needs an Anthropic key and costs money
- [ ] The guide states the known limit: an LLM check counts any answer without the word "yes" as "no problem", so a model that ignores the answer format weakens the Guardrail silently
- [ ] The README's setup section links to the guide. Its privacy section says that what a Student types goes to the configured provider, Anthropic by default
- [ ] The example environment file explains that the key depends on the profile
- [ ] No adapter for another provider and no new dependency are added
- [ ] Following the guide with a made-up adapter works from start to finish; the made-up adapter isn't committed
- [ ] `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
