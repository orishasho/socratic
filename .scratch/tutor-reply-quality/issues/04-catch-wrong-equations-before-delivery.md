# 04: Catch wrong equations before delivery

**What to build:** A draft in which the Tutor states a mathematically wrong equation is regenerated before the Student sees it, using the same rules as the hint-correctness metric.

**Blocked by:** 01 (Catch leaks hidden by formatting)

**Status:** ready-for-agent

- [ ] The rules for which equations are the Tutor's own claims, and whether they are wrong, are shared by the guardrail and the metric
- [ ] A draft with a wrong equation is rejected, and the Repair feedback names it
- [ ] Quoting the Student's Invalid Step, suggesting a value to substitute, true arithmetic and consistent examples are not rejected
- [ ] The rejection has its own reason and shares the limit of 2 Repairs
- [ ] The model is never asked whether math is correct
- [ ] Tests include the garbled worked example from the real evals
