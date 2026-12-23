# 12: Quick eval after agent changes

**What to build:** After any change to the Tutor's wording layer or guardrail, a small eval subset runs automatically through a Claude Code hook and prints its summary, so regressions surface immediately during agentic development.

**Blocked by:** 10

**Status:** resolved

- [x] A quick eval preset runs a small fixed subset (few conversations per Persona, fixed seed, dev profile)
- [x] A Claude Code project hook triggers it after edits to the agent or guardrail code and shows the summary
- [x] CLAUDE.md documents the hook and when to record a build log entry

## Comments

- Checked against the code on 2026-12-23. All criteria are met.
