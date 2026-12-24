# The tutor engine is a library; the client brings the model provider

`lib/` is written like a library: the whole tutor engine (domain logic, teaching flow, Guardrail), which exposes the interface it needs from a language model and never imports an implementation. The web app and the evals are its clients. They choose the implementations and pass them in. We want two changes to be cheap: someone running the app locally with a different provider, and a deployed app moving to a different provider.

A **provider** is the company that serves a model (e.g. Anthropic). An **adapter** is the code that implements our interface for a provider.

## Decisions

- **The interface is small and text only.** An adapter receives a system text, a user text and a token limit, and returns text and a stop reason. No streaming, tools or structured output.
- **App behaviour stays in the library,** written once for every provider: the Hebrew transcript framing, the retry on an empty reply, the token limits and the timeout. A profile can override the limits and the timeout.
- **The library asks for four roles:** `tutor`, `classifier`, `leakCheck` and `verdictCheck`. The evals own `simulatedStudent` and `judge`.
- **Adapters and profiles live in `providers/`,** on the client side. `MODEL_PROFILE` is the only switch: a profile names the adapter and model for each role, so roles can use different providers.
- **Changing provider is planned, never automatic.** Someone changes the setting and redeploys. The app does not fail over during a conversation, because Students would get a provider whose Hebrew and checks were not evaluated.
- **The boundary is folders plus an ESLint rule,** not an npm package. Nobody else uses the library yet, and the folders can become a workspace later without changing the interface.
- **Claude is the only provider we ship.** This reverses the original spec, which put non-Anthropic providers out of scope: they are now supported by the design, but not included.

## Considered options

- **The Vercel AI SDK as the interface.** Rejected: its major versions would reach the tutor engine and its tests, and it covers far more than text in, text out. It remains a good way to write an adapter.
- **OpenAI-compatible endpoints as the common protocol.** Rejected: compatibility differs by provider, and Anthropic's endpoint ignores the effort setting we use.
- **A general adapter configured only by settings.** Rejected for now: it adds a dependency and ships combinations nobody has evaluated.

The sources are in `docs/research/2026-12-23-provider-agnostic-model-layer.md`.

## Consequences

- Using another provider means writing one small adapter and a profile. The repo provides a guide and a reusable adapter test.
- Passing the adapter test does not make a provider trustworthy: the prompts and checks were tuned on Claude. Before deploying another provider, run the `leakcheck`, `verdictcheck` and `classify` evals, then a full eval compared with the README results, keeping `simulatedStudent` and `judge` on Claude. This is documented, not enforced.
- The Guardrail cannot assume that every model answers a check as asked. An unclear or empty answer is asked once more, then rejects the draft.
- With only one adapter in the repo, Claude's assumptions may still hide in the interface until a second one is written.
