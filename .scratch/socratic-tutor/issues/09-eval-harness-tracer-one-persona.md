# 09: Eval harness tracer: one Persona end to end

**What to build:** The builder runs a command-line eval in which a Simulated Student with the Lazy Persona works through generated Problems against the Tutor turn entry point. Each run is saved with its config and transcripts, and a summary table shows the Outcome distribution and turns to solve.

**Blocked by:** 03, 06

**Status:** ready-for-agent

- [ ] The runner accepts Persona, Difficulty Level, number of conversations, seed and model profile
- [ ] The Simulated Student is a model role with a fixed behaviour script and chooses each turn between a Step and a Message
- [ ] A turn cap per Problem ends a conversation as Abandoned
- [ ] Each run writes a folder with its config, model profile, per-conversation transcripts and events (git-ignored)
- [ ] A summary table prints Outcome distribution and turns to solve
- [ ] Metric computation is unit-tested on fixed transcript fixtures
