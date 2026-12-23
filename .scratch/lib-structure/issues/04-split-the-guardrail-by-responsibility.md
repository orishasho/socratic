# 04: The Guardrail is split by responsibility

**What to build:** Someone who wants to know what the Guardrail does can read the order of the checks and the Repair loop in one short module. The LLM checks (Answer Leak and Contradiction) and the fixed safe replies are each in a module of their own.

**Blocked by:** 03

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The two LLM checks, with their prompts, are in one module
- [ ] The fixed safe replies, and the choice between them, are in one module
- [ ] `guardReply` keeps the order of the checks and the Repair loop
- [ ] Prompts, Repair feedback and Hebrew replies are the same, word for word
- [ ] The order of the checks and the limit of 2 Repairs are the same

Every ticket in this feature:

- [ ] No behaviour change: `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
- [ ] An offline eval with the same seed gives the same results before and after
- [ ] The layout section and any paths in `CLAUDE.md` match the new structure
- [ ] No `index.ts` re-export files, and no re-exports left at old paths. The browser loads some domain modules that are deliberately free of the math library, and a re-export could pull it in
