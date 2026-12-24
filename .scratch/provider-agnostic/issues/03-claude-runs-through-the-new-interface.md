# 03: Claude runs through the new interface

**What to build:** The Tutor reaches Claude through a small text model interface that the library defines and an adapter implements. The web app and the evals choose the models and pass them in, and `lib/` no longer contains anything from Anthropic. Students and eval results see no difference.

**Blocked by:** 02

**Status:** ready-for-agent

The interface, as decided in the spec (the abort signal comes with ticket 04):

```ts
interface TextModel {
  /** Provider and model, for logs and eval results. */
  readonly id: string;
  generateText(request: { system: string; user: string; maxOutputTokens: number }): Promise<{
    text: string;
    stop: "complete" | "length" | "refused";
  }>;
}
```

## Acceptance criteria

- [ ] A library function builds a model port from one text model per role. It owns the Hebrew framing of the transcript, the token limits (2,000, then 8,000) and the retry
- [ ] Only an empty reply that stopped because of its length is retried. An empty refusal fails at once, and the error names the role and the model
- [ ] That function is written test-first, with a fake text model
- [ ] Claude's adapter and the profiles are in a new top-level `providers/` folder. The adapter is created with a model name and its effort, so the library never sees the effort setting
- [ ] `dev` and `report` keep their models and their effort. `MODEL_PROFILE` selects the profile for the app; the evals keep `--profile` and its default
- [ ] One place creates the models for both the web app and the evals. Building the app needs no key
- [ ] A test compares the whole request sent to Claude with today's, field by field, including the retry. It uses a fake transport, not the network
- [ ] An ESLint rule stops `lib/` from importing adapters, provider SDKs, the web app or the evals, by alias or relative path. Adding such an import makes `npm run lint` fail
- [ ] Tests in the new folder run as part of `npm test`
- [ ] The quick-eval hook also watches `providers/`
- [ ] `CLAUDE.md` matches: the stack, where model names live, the layout, the direction of dependencies and the files the hook watches
- [ ] An offline eval with the same seed gives the same conversations before and after
- [ ] `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
- [ ] One quick eval against Claude shows nothing unusual next to the last one. It is paid, so get the owner's go-ahead first. The quick-eval hook also starts one by itself after these changes when a key is set
