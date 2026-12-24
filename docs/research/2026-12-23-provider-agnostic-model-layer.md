# Making the model layer provider agnostic

Research, 2026-12-23. Web sources and npm versions were read that day. No model was called and no package was installed.

**Decided on 2026-12-24:** see [ADR 0002](../adr/0002-library-owns-the-model-interface.md), which answers the questions at the end. Where they differ, the ADR applies.

## Recommendation

**Keep our own interface, and move everything that knows about a vendor out of `lib/`.** `lib/` becomes the library: it exposes the interface and never imports an implementation. A new `providers/` folder, `app/` and `evals/` are the client: they pick the implementations and pass them in. ESLint enforces the line between them.

The interface has two levels:

- `ModelPort` stays what the Tutor and the Guardrail call: a role, an instruction and a transcript in, text out.
- `TextModel` is new, and is **what a client implements**: a system text, a user text and a token limit in; text and a stop reason out. The library's `createModelPort({ tutor, classifier, leakCheck, verdictCheck })` turns one `TextModel` per role into a `ModelPort`.

Why this one:

- The app only needs text in and text out, so a small interface is enough. Vendor differences stay inside one short file per vendor.
- The Hebrew transcript framing and the retry on an empty reply are app behaviour, but they sit inside the Claude client today. Every new adapter would have to copy them. In `createModelPort` they are written once.
- Mixing vendors is just a different object per role.
- It adds no dependency, and the request sent to Claude can stay identical, so the current eval numbers should still apply.

**For the second vendor, use the Vercel AI SDK as one adapter behind `TextModel`**, not as the interface. One adapter then covers OpenAI, Google, Mistral and others. Add it when you have chosen a vendor to try; until then it is an unused dependency.

The code change is small. The larger cost is behaviour: the prompts and checks were tuned on Claude, so a new vendor has to pass the evals [for each role it takes](#what-to-rerun-before-trusting-another-provider).

This needs a new ADR (0002) and edits to `CLAUDE.md`. It does not conflict with ADR 0001.

## Options compared

| Option | Who owns the interface | New dependencies | Vendors per role | Main risk | Verdict |
|---|---|---|---|---|---|
| 1. Own port, tidied | Us | None | Yes | We maintain one adapter per vendor SDK | **Do this** |
| 2a. AI SDK behind our port | Us | `ai` + one package per vendor | Yes | Frequent releases, contained in one file | **Add with the second vendor** |
| 2b. AI SDK as the interface | Vercel | Same, imported by `lib/` | Yes | Its major versions reach `lib/` and the tests | No |
| 3. OpenAI-compatible protocol | OpenAI's API shape | `openai` | Yes, by base URL | "Compatible" differs by vendor; Claude would lose its effort setting | Only for local or niche models |
| 4. OpenRouter, LiteLLM, AI Gateway | Us, with a third party behind it | One client, plus an account or a server | Yes, by model name | Another party handles the Student's text | Optional later, as an adapter |
| 5. LangChain JS | LangChain | 2 or more packages | Yes | Large abstraction for one text call | No |

## Current state

Already provider neutral:

- `ModelPort.generate({ role, instruction, transcript })` returns text (`lib/model/modelPort.ts:8-18`), and `takeTurn` receives it (`lib/agent/turn.ts`, `TurnDeps`). `lib/agent`, `lib/guardrails` and the eval logic use only the port.
- Two implementations already exist without Anthropic: `lib/model/scriptedModel.ts` (tests) and `evals/offlineModel.ts` (`--offline`).

Still coupled:

| Where | What |
|---|---|
| `lib/model/modelPort.ts:1` | The interface imports `ModelRole` from `models.ts`, the file with the Claude names |
| `lib/model/models.ts` | Profiles hold bare model names, so a role can't say which vendor it uses |
| `lib/model/models.ts:6` | One role list mixes the Tutor's roles with the eval-only `simulatedStudent` and `judge` |
| `lib/model/anthropicModel.ts` | Claude's SDK and `effort: "low"`, together with app behaviour: Hebrew framing, 2,000 then 8,000 tokens, the empty-reply error |
| `app/api/turn/route.ts:14`, `evals/cli.ts:43-50` | Each builds the Claude client itself |
| `evals/cli.ts:45`, `scripts/quick-eval-hook.mjs:31` | Check for `ANTHROPIC_API_KEY` by name |
| `.env.example`, `README.md`, `CLAUDE.md` | Name Anthropic, including the README's privacy line on who receives the Student's text |

Four findings that matter for any option:

1. **The LLM checks fail open.** `llmCheck` and `contradictsVerdict` treat anything without the word "yes" as "no problem" (`/\byes\b/i` in `lib/guardrails/llmChecks.ts`). A model that answers "כן" would silently switch those checks off. `parseLabel` similarly falls back to `question`.
2. **Every empty reply is treated alike.** The Claude client never reads `stop_reason`. An empty refusal is retried with more tokens, which only helps when the limit was the cause. Claude reports `refusal` as a [separate stop reason](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons).
3. **No timeout is set.** The Anthropic SDK defaults to [10 minutes per attempt and two retries](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript). One Tutor turn on a Step can make up to nine calls (three drafts, each with up to two LLM checks).
4. **An eval run doesn't record its models.** `config.json` stores the profile name only (`evals/cli.ts`, `run`). Once profiles can change vendor, old results become ambiguous.

## Option 1: our own port, tidied (recommended)

- **Per-role choice:** a profile maps each role to a `TextModel`, for example Claude for the Tutor and another vendor for the classifier. `MODEL_PROFILE` still selects the profile.
- **Effort:** chosen when the adapter is created, so the library never sees vendor vocabulary. Claude keeps `low`. [Effort levels are calibrated per model](https://platform.claude.com/docs/en/build-with-claude/effort), so `low` doesn't mean the same thing elsewhere.
- **Token limits:** the library passes one number; the adapter maps it to the vendor's field. It must cover reasoning too: [Claude](https://platform.claude.com/docs/en/build-with-claude/effort) and [OpenAI](https://developers.openai.com/api/docs/guides/reasoning.md) both count reasoning toward the limit, and OpenAI suggests reserving at least 25,000 tokens when starting out. The 2,000 / 8,000 pair may be too low for another vendor, so let `createModelPort` accept it as an option.
- **Empty replies:** the library retries only when the stop reason is `length`, then throws. The API route still answers 502.
- **Errors, retries, timeouts:** left to each vendor SDK. Both the [Anthropic](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript) and [OpenAI](https://github.com/openai/openai-node/blob/master/README.md) SDKs retry twice and time out after 10 minutes by default. Adapters should set a shorter timeout explicitly.
- **Tests and `--offline`:** the 16 test files that use `scriptedModel` keep working, because `ModelPort` keeps its shape. `offlineModel` changes only its type. `createModelPort` and the adapters become testable with a fake; neither the framing nor the retry has a test today.
- **Size:** about 15 files, mostly import and type edits; see [Migration steps](#migration-steps).
- **Main risk:** each vendor SDK added by hand is ours to maintain. The AI SDK adapter limits that.

## Option 2: Vercel AI SDK

Versions: [`ai` 7.1.19](https://registry.npmjs.org/ai), [`@ai-sdk/anthropic` 4.0.128](https://registry.npmjs.org/@ai-sdk%2fanthropic), [`@ai-sdk/openai` 4.0.144](https://registry.npmjs.org/@ai-sdk%2fopenai), [`@ai-sdk/google` 4.0.149](https://registry.npmjs.org/@ai-sdk%2fgoogle). They need Node 22 or later and a `zod` version that ours satisfies.

What it gives us:

- One [`reasoning` setting](https://ai-sdk.dev/docs/ai-sdk-core/reasoning) from `none` to `max`, mapped to each vendor. Unsupported levels are rounded and reported as a warning.
- One [`finishReason`](https://ai-sdk.dev/docs/reference/ai-sdk-core/generate-text) (`stop`, `length`, `content-filter`...), `maxOutputTokens`, `maxRetries` (default 2) and `timeout`.
- A [provider registry and custom providers](https://ai-sdk.dev/docs/ai-sdk-core/provider-management) for names like `openai:<model>`. We don't need them: a profile object does the same job.

**2a. Behind our port.** One file, `providers/aiSdk.ts`, wraps `generateText` for any AI SDK model. Tests and `--offline` are unaffected. Points to handle:

- Pass model objects, never plain strings. A plain string goes to the [Vercel AI Gateway by default](https://ai-sdk.dev/docs/ai-sdk-core/provider-management), so the Student's text would take a route nobody chose.
- Version 7 is [ESM only](https://ai-sdk.dev/docs/migration-guides/migration-guide-7-0), and our `package.json` has no `"type": "module"`. Check that `next build` and the `tsx` eval scripts both load it. I did not test this.
- Keep Claude on its own SDK at first. The AI SDK's Anthropic provider [also sends a `thinking` setting](https://github.com/vercel/ai/blob/main/packages/anthropic/src/anthropic-language-model.ts) when it maps `reasoning`, so the request would no longer be identical to the one we measured.

**2b. As the interface.** `takeTurn` would accept the AI SDK's `LanguageModel`. That is the widest bring-your-own-model contract, but it fits this app poorly:

- [`LanguageModelV4`](https://github.com/vercel/ai/blob/main/packages/provider/src/language-model/v4/language-model-v4.ts) also requires streaming and supported-URL declarations, and its options cover tools, files and sampling. We use none of that.
- Its specification is versioned (v2, v3 and v4 are [in the source](https://github.com/vercel/ai/tree/main/packages/provider/src/language-model)) and `ai` has had [three major versions since July 2025](https://registry.npmjs.org/ai).
- It has no notion of roles, so we would still write our own role mapping, and `scriptedModel` and `offlineModel` would have to be rebuilt on its mocks.

## Option 3: OpenAI-compatible endpoints

One adapter on the [`openai` package, 7.82.1](https://registry.npmjs.org/openai), with a different base URL per vendor. Official endpoints:

| Vendor | Status in its own docs |
|---|---|
| Anthropic | [For testing and comparison](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk), "not considered a long-term or production-ready solution" for most uses. **`reasoning_effort` is ignored**, and there is no prompt caching |
| Google Gemini | [Available](https://ai.google.dev/gemini-api/docs/openai); `reasoning_effort` is mapped to Gemini's thinking levels, and some values return an error on some models |
| Mistral | [Public preview](https://docs.mistral.ai/inference/conversations/chat-completion.md); behaviour may change |
| DeepSeek | [Available](https://api-docs.deepseek.com/), in OpenAI and Anthropic formats |
| xAI | [Chat Completions is deprecated](https://docs.grok.com/developers/model-capabilities/legacy/chat-completions.md) in favour of the Responses API |
| Ollama (local models) | [Supports a subset](https://docs.ollama.com/api/openai-compatibility) of the OpenAI API |

The common protocol is also moving. OpenAI [recommends the Responses API for new projects](https://developers.openai.com/api/docs/guides/migrate-to-responses.md), while Anthropic's compatibility endpoint supports only Chat Completions. Even the token limit differs: OpenAI [deprecated `max_tokens`](https://github.com/openai/openai-node/blob/master/src/resources/chat/completions/completions.ts) for `max_completion_tokens`.

So it is a poor common base here, mainly because Claude would run at its default effort instead of `low`. It is a reasonable extra adapter for a local model. The AI SDK covers that too, with [`@ai-sdk/openai-compatible`](https://ai-sdk.dev/providers/openai-compatible-providers).

## Option 4: a gateway or router

One API key and one endpoint for many vendors. Any of these would sit behind `TextModel` as one more adapter, so choosing one later costs little.

- **OpenRouter.** Passes through vendor prices and charges a [5.5% fee on card purchases of credits](https://openrouter.ai/docs/faq.md), $0.80 minimum. It has a unified [`reasoning` setting](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens.md). It doesn't log prompts by default, but [each underlying provider has its own retention policy](https://openrouter.ai/docs/guides/privacy/provider-logging.md), which you can restrict.
- **Vercel AI Gateway.** [No markup on tokens](https://vercel.com/docs/ai-gateway/pricing). It is the closest fit if you adopt the AI SDK, since the app already deploys to Vercel.
- **LiteLLM.** A [Python library, or a gateway you host yourself](https://docs.litellm.ai/docs/). For this TypeScript app it means running another server. The [`litellm` package on npm](https://registry.npmjs.org/litellm) was last released in January 2024 and is not a substitute.

Main risk: one more company receives what the Student types. For an app aimed at children that is a real decision, and the README's privacy section would have to say so. A gateway also makes it harder to know which host produced an eval result.

## Option 5: LangChain JS and similar

- **LangChain JS** ([`langchain` 1.6.14](https://registry.npmjs.org/langchain), [`@langchain/core` 1.5.7](https://registry.npmjs.org/@langchain%2fcore)): [`initChatModel`](https://docs.langchain.com/oss/javascript/langchain/models.md) selects a vendor by name and has token, timeout and retry settings (6 retries by default). `langchain` also installs LangGraph and LangSmith. Its strengths are agents, tools and chains, but ADR 0001 keeps the flow in our code. Dropped.
- **TanStack AI** ([1.16.0](https://registry.npmjs.org/@tanstack%2fai)): [one package per vendor adapter](https://tanstack.com/ai/latest/docs/getting-started/overview), centred on streaming chat and tools. No advantage here over the AI SDK. Dropped.

## What to rerun before trusting another provider

`npm test` and `--offline` say nothing about a new vendor, because neither calls it. Change one role at a time.

| Role changed | Run | Look for |
|---|---|---|
| `leakCheck` | `npm run eval -- leakcheck` | "Missed" first: this is where a check that fails open shows up |
| `verdictCheck` | `npm run eval -- verdictcheck` | The same |
| `classifier` | `npm run eval -- classify` | Accuracy per label, especially `manipulation` and `stuck` |
| `tutor` | `npm run eval -- run --n=4 --seed=100`, then `judge <runDir>` | Leaks, correct equations, safe replies, gendered wording, compared with the README table |
| `simulatedStudent`, `judge` | Better left on Claude | Changing them at the same time as the Tutor makes results incomparable |

- **Read transcripts too.** The README already notes that the metrics missed a reply that repeated its instructions. `detectInstructionEcho` matches specific phrases, and `toPlainText` strips specific Markdown and LaTeX marks because they could hide an equation from the Answer Leak check. Another model may echo or format differently.
- **The judge is not calibrated** against Teacher Ratings yet (README), so treat its scores as weak evidence.
- These runs cost money. Agree on a budget first.

## Library and client in one repo

| Way | What it gives | Cost |
|---|---|---|
| **Folders + ESLint** (recommended now) | `lib/` can't import vendor code; checked in CI by the existing lint job | A few lines in `eslint.config.mjs`, no new package |
| npm workspace with `exports` | A real package boundary: with `exports`, [other subpaths can't be imported](https://nodejs.org/docs/latest-v24.x/api/packages.html) | Move `lib/`, replace the `@/lib/...` imports, adjust the Vitest, `tsx` and Stop hook paths |
| Publishing to npm | Use by other projects | Builds, versioning and support. Nobody needs it yet |

**ESLint.** The core rule [`no-restricted-imports`](https://eslint.org/docs/latest/rules/no-restricted-imports) accepts patterns. I tried a trial config against today's `lib/agent`, `lib/guardrails`, `lib/session.ts` and `modelPort.ts`, and it found one violation: `modelPort.ts` importing `./models`. The boundary is nearly there already.

**Workspaces work with Next.js 16.** Its bundled docs say Turbopack [transpiles workspace packages automatically](../../node_modules/next/dist/docs/app/api-reference/config/next-config-js/transpilePackages.md), so `transpilePackages` isn't needed. npm [links workspace packages into `node_modules`](https://docs.npmjs.com/cli/v11/using-npm/workspaces). The folder layout below can become a workspace later without changing the interface.

**How real libraries do this:**

- **AI SDK:** the interface is its own package, [`@ai-sdk/provider`](https://registry.npmjs.org/@ai-sdk%2fprovider), and each vendor package depends on it. Our `lib/model` plays that part.
- **Auth.js:** an adapter is [a function that takes a client and returns an object matching the `Adapter` interface](https://authjs.dev/guides/creating-a-database-adapter), with shared adapter tests. Our `anthropicText(client, model)` copies that shape.
- **Optional peer dependencies:** npm [doesn't install them automatically](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), so users install only the vendor they use. `@auth/core` [does this for `nodemailer`](https://registry.npmjs.org/@auth%2fcore). It only matters if we publish.

## Sketch

A sketch, not final code. The Claude and library parts were type-checked against this repo; nothing was run.

```ts
// lib/model/modelPort.ts: the library's interface. Imports nothing from a vendor.
export type TutorRole = "tutor" | "classifier" | "leakCheck" | "verdictCheck";

export type ModelRequest<R extends string = TutorRole> = {
  role: R;
  instruction: string;
  transcript: TranscriptEntry[];
};
export interface ModelPort<R extends string = TutorRole> {
  generate: (request: ModelRequest<R>) => Promise<string>;
}

/** What a client implements to bring its own provider. */
export interface TextModel {
  /** For logs and eval results, e.g. "anthropic:claude-haiku-5-5". */
  readonly id: string;
  generateText(request: { system: string; user: string; maxOutputTokens: number }): Promise<{
    text: string;
    stop: "complete" | "length" | "refused";
  }>;
}
```

```ts
// lib/model/createModelPort.ts: app behaviour, written once for every provider.
export function createModelPort<R extends string>(models: Record<R, TextModel>): ModelPort<R> {
  return {
    async generate({ role, instruction, transcript }) {
      const user = `השיחה עד כה:\n${renderTranscript(transcript)}`;
      for (const maxOutputTokens of [2_000, 8_000]) {
        const { text, stop } = await models[role].generateText({ system: instruction, user, maxOutputTokens });
        if (text.trim()) return text.trim();
        if (stop !== "length") break; // more room won't help
      }
      throw new Error(`Empty reply from the ${role} model (${models[role].id})`);
    },
  };
}
```

```ts
// providers/anthropic.ts: client side. One short file per vendor SDK.
export function anthropicText(client: Anthropic, model: string, effort: "low" | "medium" | "high" = "low"): TextModel {
  return {
    id: `anthropic:${model}`,
    async generateText({ system, user, maxOutputTokens }) {
      const response = await client.messages.create({
        model,
        system,
        max_tokens: maxOutputTokens,
        messages: [{ role: "user", content: user }],
        output_config: { effort },
      });
      return {
        text: response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(""),
        stop:
          response.stop_reason === "max_tokens" ? "length" : response.stop_reason === "refusal" ? "refused" : "complete",
      };
    },
  };
}
```

```ts
// providers/index.ts: the only place that chooses. Creates clients lazily and names a missing key.
export function tutorModel(profile?: string): ModelPort;                       // app/api/turn/route.ts
export function evalModel(profile?: string): ModelPort<TutorRole | EvalRole>;  // evals/cli.ts
```

`EvalRole` (`simulatedStudent`, `judge`) is declared in `evals/`. A port with more roles is accepted where `takeTurn` asks for the Tutor's four, so the evals keep passing one object. `contradictsVerdict` needs a small generic, because the evals call it with the `judge` role.

## Migration steps

Steps 1 to 5 keep Claude and should change no wording.

1. **Decide and record.** Write ADR 0002: the library owns the interface, vendors are injected, eval roles are not the library's. If the words are wanted in the glossary, propose "Provider" for `CONTEXT.md`.
2. **Split the interface.** Put `TutorRole` and `TextModel` in `lib/model/modelPort.ts`. Add `EvalRole` in `evals/`. Update the types in `lib/model/scriptedModel.ts`, `lib/guardrails/llmChecks.ts`, `evals/offlineModel.ts`, `evals/judge.ts`, `evals/simulatedStudent.ts` and `evals/runConversation.ts`.
3. **Add `lib/model/createModelPort.ts`, test-first:** framing, retry on `length`, no retry on a refusal, the error.
4. **Move the vendor code.** `anthropicModel.ts` becomes `providers/anthropic.ts`, `models.ts` becomes `providers/profiles.ts`, and `providers/index.ts` builds the ports. Test with a fake client that the request matches today's exactly. Use it from `app/api/turn/route.ts` and `evals/cli.ts`.
5. **Close the gaps.**
   - Add the ESLint rule.
   - Move the missing-key check into `providers/`. Have the Stop hook rely on the CLI's message instead of `ANTHROPIC_API_KEY`, and **add `providers` to its `WATCHED` list**, or changes to a vendor client will no longer trigger the quick eval.
   - Save each role's `TextModel.id` in the run's `config.json`.
   - Update `CLAUDE.md`, `README.md` and `.env.example`.
   - Run the four checks, the offline eval and one `eval:quick`. The Stop hook starts a paid quick eval by itself when a key is set.
6. **Separately, tighten two behaviours,** since they can change results: an explicit timeout, and what the LLM checks do with an answer that is neither YES nor NO.
7. **When a vendor is chosen,** add `providers/aiSdk.ts` and a profile, then run the evals above role by role and add a build log entry.

## ADR and CLAUDE.md

- **ADR 0001:** no conflict. Code still owns the flow and the model still only writes wording.
- **ADR 0002:** needed, because this sets a lasting dependency rule.
- **`CLAUDE.md`:** three statements would become wrong: model names live only in `lib/model/models.ts`, `@anthropic-ai/sdk` is the way to call models, and `lib/model/` contains the Claude client.
- **The original spec** lists "free or non-Anthropic model providers" as out of scope (`.scratch/socratic-tutor/spec.md:118`). This reverses that choice, which the ADR should say.

## Questions for the owner

1. **Which vendor, for which role, and why?** Cost, a local model, or only showing the design? If it is only the design, stop after step 5.
2. **Is the library the whole tutor engine or only the model layer?** This document assumes all of `lib/`. That makes `app/`, `evals/` and `providers/` the client.
3. **May the Student's text go through a gateway,** or only to the model vendor?
4. **Should an unclear answer from an LLM check reject the draft?** That is safer against Answer Leaks, but causes more Repairs and safe replies.
5. **Do you expect to publish this, or use it in a second app?** If so, go to a workspace sooner.

## Not verified

- How any non-Claude model performs here in Hebrew, or whether 2,000 / 8,000 tokens is enough for it.
- That AI SDK 7 loads under this repo's `next build` and `tsx` setup, and that a workspace version of `lib/` builds and deploys. The docs support both; neither was tried.
- That AI SDK requests to Claude give the same results as today's.
