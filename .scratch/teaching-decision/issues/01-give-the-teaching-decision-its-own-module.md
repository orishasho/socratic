# 01: Give the Teaching Decision its own module

**What to build:** One module decides everything about a Student turn: what happened, and what help the Tutor gives. It uses no model. The instruction for the Tutor and the logged events are both read from that one Teaching Decision. Nothing changes for the Student: same replies, instructions, events and Outcomes.

Today the turn's code mixes these decisions with the model calls. It writes most facts twice, once for the instruction and once for the events, and nothing checks that the two match. The type between them has 11 fields, 8 of them optional, so it allows combinations that make no sense, such as a Reveal with no Step.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Interface agreed in the design discussion

A sketch: names of fields may change, the structure may not.

```ts
decide(session, turn) // turn: a Step, or a Message with its label → { session, decision }

type Help =
  | { type: "hint"; level: 1 | 2 | 3; technique; example? }
  | { type: "reveal"; step: string; solved: boolean };

type Decision =
  | { happened: "progress" | "solved"; step; ... }            // no help possible
  | { happened: "invalid_step" | "detour"; step; help: Help } // always help
  | { happened: "stuck" | "manipulation"; help: Help; claimed? }
  | { happened: "question"; example }
  | ...                                                       // off topic, unreadable Step, Step Invitation
```

## Acceptance criteria

First commit, move the flow:

- [x] The teaching flow is in its own module in the agent folder, `teachingFlow.ts`. It is synchronous and takes no model
- [x] The Tutor turn labels a Message first, then passes the label to the decision
- [x] The whole Hint Ladder is in this module, including the Reveal at the top. `hintLadder.ts` is gone
- [x] The teaching rules have direct tests on the decision, with no scripted model

Second commit, the closed set of decisions:

- [x] A Teaching Decision says what happened, and carries help only for a Stuck Signal
- [x] A Reveal without a Step, and a hint on a solved Problem, don't compile
- [x] The instruction, the events and the reply kind are all read from the decision. `ReplyPlan` is gone
- [x] The equation the Tutor is told is current is one named field, with a comment pointing to ticket 02

Both commits:

- [x] All existing tests through the Tutor turn pass without changes to what they expect
- [x] Old and new code give identical results for every turn in the saved eval runs, including the instructions sent to the models and the order of events. Use a throwaway script; the result is in the pull request
- [x] The offline eval gives the same table before and after

## Out of scope

- Any change to the teaching rules, the wording of instructions, or the saved event format
- The "current equation" after Progress (ticket 02)
- Gathering the Worked Example into a module of its own (candidate 3 of the architecture review)

## Comments

- From the architecture review of 2026-12-23, candidate 2. It carries out ADR 0001 more fully and doesn't change it.
- The decision itself is an approved test seam from this ticket on, besides the Tutor turn entry point and the eval metrics.
- The module stays in the agent folder because it works on the session and reads equations out of Hebrew text with the Guardrail's helpers.
- To be done on its own branch from `main`, including the new "Teaching Decision" entry in `CONTEXT.md`.
- Result: old and new code gave identical output for all 3,845 turns in the saved eval runs, including instructions and the order of events. The saved turns only have Reveals after "I don't know", so 5,191 turns of seeded random conversations were compared as well, with 342 Reveals after every kind of Stuck Signal. Those are identical too, and so is the offline eval table.
