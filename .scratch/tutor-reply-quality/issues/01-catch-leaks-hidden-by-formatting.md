# 01: Catch leaks hidden by formatting

**What to build:** A Tutor reply can't get the Solution or an unreached Step past the deterministic Answer Leak check by using bold or putting equations on adjacent lines. The guardrail and the evals' "leak after guardrail" metric read replies the same way, and the Student sees plain text without asterisks.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] A draft with the Solution as a bold equation (`**x=4**`) is rejected as an Answer Leak by the deterministic check
- [x] A draft with an unreached Step in bold, or on the line after a Reached Step, is rejected the same way
- [x] A draft with the Solution as a bold number (`**4**`) is rejected (this worked before commit `f806e8a`)
- [x] Reached Steps and allowed example equations in the same formats are still accepted
- [x] Bold marks are removed from the delivered reply, and the Tutor is told to write plain text
- [x] Multiplication signs inside equations survive the clean-up
- [x] The "leak after guardrail" recheck flags the same formats
- [x] Tests go through the Tutor turn entry point with a scripted model
