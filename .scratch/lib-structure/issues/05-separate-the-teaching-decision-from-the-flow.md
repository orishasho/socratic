# 05: The Teaching Decision is separate from the flow that makes it

**What to build:** Someone who wants to know what code can decide reads the Teaching Decision module. Someone who wants to know how it decides reads the teaching flow.

The Teaching Decision module holds the decision types and what is derived from a decision: the events, the kind of reply, the example, the Trial Value and the Step verdict. The teaching flow keeps only the logic that decides.

**Blocked by:** 03

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The decision types and everything derived from them are in the Teaching Decision module
- [ ] The teaching flow holds only starting a session and deciding, and neither module calls a model (ADR 0001)
- [ ] The format and order of the events are the same: the evals read them from saved runs

Every ticket in this feature:

- [ ] No behaviour change: `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
- [ ] An offline eval with the same seed gives the same results before and after
- [ ] The layout section and any paths in `CLAUDE.md` match the new structure
- [ ] No `index.ts` re-export files, and no re-exports left at old paths. The browser loads some domain modules that are deliberately free of the math library, and a re-export could pull it in
