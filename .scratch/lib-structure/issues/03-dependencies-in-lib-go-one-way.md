# 03: Dependencies in `lib` go one way

**What to build:** Each folder in `lib` can be understood without the ones above it: `agent` → `guardrails` → session types → `domain`, with `model` as a shared base.

Today `domain` takes the Problem type from `agent`, and `agent` and `guardrails` import each other.

**Blocked by:** 02

**Status:** ready-for-agent

## Acceptance criteria

- [ ] `domain` imports nothing from `agent`, `guardrails`, `model` or the session types
- [ ] `guardrails` imports nothing from `agent`
- [ ] The Problem and Difficulty Level types are in `domain`
- [ ] The session types, including the Guardrail's event type, are in `lib/session.ts`, which imports nothing from `agent` or `guardrails`
- [ ] Reading math from Hebrew text, and removing formatting from a reply, are in `domain`. Both are shared by the Guardrail and the teaching flow, directly or indirectly
- [ ] The check for gendered wording is in `evals`, its only user
- [ ] The quick-eval hook still notices changes to the two modules that moved from `guardrails` to `domain`

Every ticket in this feature:

- [ ] No behaviour change: `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
- [ ] An offline eval with the same seed gives the same results before and after
- [ ] The layout section and any paths in `CLAUDE.md` match the new structure
- [ ] No `index.ts` re-export files, and no re-exports left at old paths. The browser loads some domain modules that are deliberately free of the math library, and a re-export could pull it in
