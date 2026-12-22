# 07: Accurate praise

**What to build:** When the Tutor acknowledges a Valid Step, it describes what the Student really did, or praises briefly without details. A new metric shows how often praise matches the Step.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Code recognizes these changes between two equations: moved a term, combined like terms, divided by the coefficient, expanded brackets, cleared fractions
- [x] The instruction for acknowledging a Step contains that description
- [x] When code doesn't recognize the change, the instruction asks for short praise without describing the move
- [x] The judge model compares the reply with code's description, and is not asked whether the math is right
- [x] The metrics report praise accuracy, leaving out replies without a description
- [x] The metric is tested on fixture transcripts, and Step descriptions through the Tutor turn entry point
