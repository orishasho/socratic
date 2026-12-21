# Code owns the teaching flow; the model only writes the wording

Step validity, Progress, the Hint Ladder level, when a Reveal happens and the Outcome are all decided by a deterministic state machine in code, using a symbolic math check. The model is called only to phrase the Tutor's reply under explicit instructions ("give a level-2 hint toward the next Step; do not state it"). We chose this over letting the model run the flow from the prompt because a Reveal must never happen by accident, the behaviour must be unit-testable without an LLM, and eval failures must be traceable to either a decision bug (code) or a wording bug (model).

## Consequences

- Answer Leaks can only come from the wording layer, so the leak guardrail checks only model output.
- Changing the teaching flow (for example the ladder thresholds) is a code change with tests, not a prompt tweak.
