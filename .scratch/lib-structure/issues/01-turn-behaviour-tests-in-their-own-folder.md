# 01: `takeTurn` behaviour tests get their own folder

**What to build:** Someone who opens `lib/agent` sees mostly source files. The tests that describe how a whole Tutor turn behaves (Hint Ladder, Redirect, Worked Example, Step Invitation and so on) are together in `lib/agent/turn-tests/`.

Today 20 of the 31 files at the top level of `lib/agent` are tests. 13 of them test `takeTurn`, but are named as if they covered modules that don't exist.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The 13 behaviour tests that have no module of their own are in `turn-tests/`
- [ ] Tests named after a module (`turn`, `teachingFlow`, `classifyMessage`, `studentInput`, `access`, `protocol`) stay next to it
- [ ] The `calculationLeft` tests of the teaching flow are part of the teaching flow's own test file
- [ ] The same test cases run before and after: none lost, none added

Every ticket in this feature:

- [ ] No behaviour change: `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
- [ ] An offline eval with the same seed gives the same results before and after
- [ ] The layout section and any paths in `CLAUDE.md` match the new structure
- [ ] No `index.ts` re-export files, and no re-exports left at old paths. The browser loads some domain modules that are deliberately free of the math library, and a re-export could pull it in
