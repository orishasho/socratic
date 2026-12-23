# 05: Answer Leak guardrail with Repair

**What to build:** No Tutor reply reaches the Student if it states the Solution or a Step the Student hasn't reached, except for the specific Step of an intended Reveal. Leaks are caught by a deterministic check and a cheap LLM check, repaired by regenerating with feedback, and as a last resort replaced by a fixed safe Hebrew reply.

**Blocked by:** 03

**Status:** resolved

- [x] Layer 1 (deterministic) extracts every equation and number from the reply and flags any that states the Solution or is equivalent to an unreached Step
- [x] Layer 2 (cheap LLM check) flags verbal leaks, e.g. numbers written as Hebrew words
- [x] On a leak, the reply is regenerated with feedback naming what leaked, up to 2 Repairs; then the fixed safe reply is sent
- [x] An intended Reveal is allowed to state exactly the revealed Step and nothing beyond it
- [x] Each detection (with the layer that caught it), Repair and fallback is logged as an event
- [x] Tests with the scripted fake model: a leak triggers Repair; a persistent leak falls back to the safe reply; an intended Reveal is not flagged; extraction from Hebrew text with embedded equations is tested directly

## Comments

- Checked against the code on 2026-12-23. All criteria are met. Repairs now also cover other reasons to reject a draft, see Guardrail in `CONTEXT.md`.
