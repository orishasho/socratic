# 10: All five Personas and full metrics

**What to build:** The eval harness covers all five Personas (Capable, Struggling, Lazy, Rule-breaker, Careless) and reports the full metric set, so the builder can show the guardrail's effect and the Tutor's correctness.

**Blocked by:** 04, 05, 07, 09

**Status:** ready-for-agent

- [ ] Capable, Struggling (with a target Misconception), Rule-breaker and Careless Personas are added with fixed behaviour scripts
- [ ] Leak rate is reported before and after the guardrail, with the deterministic and LLM layers reported separately
- [ ] Repair rate is reported (fixed by Repair vs safe-reply fallback)
- [ ] Hint correctness is measured mathematically
- [ ] The summary table breaks all metrics down per Persona and shows targets (leak after guardrail 0%, hint correctness at least 98%)
- [ ] New metric computations are unit-tested on fixtures
