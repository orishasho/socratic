# 03: Dependencies in `lib` go one way

**What to build:** Each folder in `lib` can be understood without the ones above it: `agent` → `guardrails` → session types → `domain`, with `model` as a shared base.

Today `domain` takes the Problem type from `agent`, and `agent` and `guardrails` import each other.

**Blocked by:** 02

**Status:** resolved

## Acceptance criteria

- [x] `domain` imports nothing from `agent`, `guardrails`, `model` or the session types
- [x] `guardrails` imports nothing from `agent`
- [x] The Problem and Difficulty Level types are in `domain`
- [x] The session types, including the Guardrail's event type, are in `lib/session.ts`, which imports nothing from `agent` or `guardrails`
- [x] Reading math from Hebrew text, and removing formatting from a reply, are in `domain`. Both are shared by the Guardrail and the teaching flow, directly or indirectly
- [x] The check for gendered wording is in `evals`, its only user
- [x] The quick-eval hook still notices changes to the two modules that moved from `guardrails` to `domain`

Every ticket in this feature:

- [x] No behaviour change: `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
- [x] An offline eval with the same seed gives the same results before and after
- [x] The layout section and any paths in `CLAUDE.md` match the new structure
- [x] No `index.ts` re-export files, and no re-exports left at old paths. The browser loads some domain modules that are deliberately free of the math library, and a re-export could pull it in

## Comments

- The hand-written Problems moved from `problems` to `demoProblems`, because a `problems` file next to the new `problem` file (the types) is easy to mix up.
