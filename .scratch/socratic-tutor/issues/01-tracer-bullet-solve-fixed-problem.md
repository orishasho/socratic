# 01: Tracer bullet: a Student solves a fixed Problem Step by Step

**What to build:** A Student opens the Hebrew RTL page, sees a hand-written Problem, submits Steps as equations and gets a short Tutor reply to each, until they reach the Solution. This establishes the single Tutor turn entry point (session state + Student input in, reply + new state + events out), the injected model port (real Anthropic implementation using the model config, and a scripted fake for tests), the API route, and the page. See the spec's Implementation Decisions and ADR 0001.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The Tutor turn entry point accepts a serialisable session state and a Step, and returns the reply, the new state and the turn's events
- [x] The model is reached only through the model port; model names come only from the model config and its dev/report profile
- [x] Steps are classified deterministically: unparsable (friendly request to rewrite, not counted as an Invalid Step), Invalid Step (Solution changes), Valid Step, and solved (`x = Solution`)
- [x] An Invalid Step gets a guiding question, never a verdict like "wrong"
- [x] Reaching `x = Solution` without a Reveal sets the Outcome to Solved Independently
- [x] Reached Steps are recorded in the session state
- [x] One API route runs a Tutor turn; session state lives on the client
- [x] The page shows the Problem (math left-to-right inside the RTL layout), the Step history, a Step input and the conversation, in gender-neutral Hebrew
- [x] Tests through the turn entry point with the scripted fake model cover Valid, Invalid, unparsable and solved
- [x] Tests, typecheck, lint and build pass; manually verified in the browser with a real model

## Comments

- Checked against the code on 2026-12-23. All criteria are met.
