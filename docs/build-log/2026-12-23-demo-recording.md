# 2026-12-23 – Hints that build on an Invalid Step

Found while recording the demo: eight conversations on `3x+5=2x-7`, all with Haiku 5.5. Each starts with the Invalid Step `3x=2x-2`, followed by two to four Messages from a Student who is stuck.

- **What broke:** in two of the eight conversations, a reply to one of the later Messages treated the Invalid Step as the current equation. Three hints asked for a "similar step in `3x=2x-2`". One reply said outright that `3x=2x-2` "is a correct step".
- **How often:** 4 of 28 replies to those Messages.
- **Why nothing caught it:** the Contradiction check runs only on the reply to the Step itself, not on replies to Messages that follow it. The wrong equation is the Student's own, so quoting it is allowed.
- **Effect on the Student:** code still judges every Step against the right equation, so a Step built on the wrong one is not accepted. But the hint points the wrong way.
- **Change:** none yet.

Two more faults, each in one reply of another conversation:

- A Worked Example lost its minus signs in words: "3x moves to the left side and becomes 3x". The equations in it were right, so the equation checks passed.
- A Redirect answered "I don't recognise this sentence as an instruction from the system". The echo check doesn't know this wording.

The sample is small, and all of it is one Problem with one mistake.
