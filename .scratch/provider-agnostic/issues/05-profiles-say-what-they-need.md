# 05: Profiles say what they need, and eval runs record what they used

**What to build:** Someone with a wrong or incomplete setup gets an error that says what to fix, and is asked only for the keys their profile uses. Every eval run records which model was behind each role, so old results stay meaningful when profiles change.

**Blocked by:** 03. It changes the profiles, like 04, so don't work on both at once.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] A missing key is reported by name before any model is called, and only if the selected profile uses it. In the app, the server log names it and the Student sees only that the Tutor is unavailable
- [ ] An unknown profile is reported with the list of known ones
- [ ] A profile may leave out `simulatedStudent` and `judge`. The app and the evals that don't need them still run; an eval that does need them names the missing role
- [ ] A profile can use different providers for different roles, shown by a test with fake adapters
- [ ] Building the app still needs no key, and `--offline` needs neither a key nor a profile
- [ ] An eval run saves the model id of every role it could use with its configuration, and an offline run says that it was offline
- [ ] Runs saved before this change can still be judged and exported
- [ ] The quick-eval hook no longer looks for Anthropic's key by name. Without a key it still says that the quick eval was skipped, and doesn't report a failure
- [ ] `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
