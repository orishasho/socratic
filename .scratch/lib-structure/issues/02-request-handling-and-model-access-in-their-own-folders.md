# 02: Request handling and model access get their own folders

**What to build:** `lib/agent` holds only what the Tutor does in a turn. Checking the access code and validating requests are in `lib/api`. Everything about reaching a language model is in `lib/model`: the model port, the Claude client, the model names and the scripted model for tests.

**Blocked by:** 01

**Status:** ready-for-agent

## Acceptance criteria

- [ ] `lib/api` holds the access code check and the request schemas, with their tests
- [ ] `lib/model` holds the model port, the Claude client, the model names and the scripted model; `lib/config` is gone
- [ ] Model names still live in one file only
- [ ] The quick-eval hook also watches `lib/model`, so a change to the Claude client still triggers a quick eval

Every ticket in this feature:

- [ ] No behaviour change: `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
- [ ] An offline eval with the same seed gives the same results before and after
- [ ] The layout section and any paths in `CLAUDE.md` match the new structure
- [ ] No `index.ts` re-export files, and no re-exports left at old paths. The browser loads some domain modules that are deliberately free of the math library, and a re-export could pull it in
