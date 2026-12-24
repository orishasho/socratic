# 02: The evals own their own roles

**What to build:** The library knows only the Tutor's four model roles: `tutor`, `classifier`, `leakCheck` and `verdictCheck`. The evals add their own two on top: `simulatedStudent` and `judge`. The evals import from the library, never the other way round.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The library's role type has the Tutor's four roles and is defined with the model port, not with the model names. The evals define the other two
- [ ] A model that handles all six roles can be passed where the library needs four, without a cast
- [ ] The evals can still run the Contradiction check with the judge model, without the library mentioning `judge`
- [ ] The scripted model still serves the tests of the library and of the evals
- [ ] Until ticket 03 moves them, the profiles may still list all six roles. Nothing else in `lib/` mentions the eval-only ones
- [ ] Existing tests change in types or imports at most
- [ ] An offline eval with the same seed gives the same conversations before and after
- [ ] `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
