# 01: Hints never build on an Invalid Step

**What to build:** A Student who wrote an Invalid Step and then says "I don't know" gets help with the equation they are really on. The Tutor never treats the Invalid Step as the current equation and never calls it correct.

**Blocked by:** None (can start immediately). The `lib-structure` tickets move files in the same area, so it is easier to start after they are merged.

**Status:** ready-for-agent

## Acceptance criteria

- [ ] After an Invalid Step, the Tutor is told on every turn, until the Student makes a Valid Step, that this Step wasn't accepted and which equation is current
- [ ] The Guardrail rejects a reply to a later Message that approves the Invalid Step or asks the Student to continue from it
- [ ] Quoting the Invalid Step to ask what changed is still allowed
- [ ] A Reveal, and replies after a Valid Step, behave as before
- [ ] If the Repairs fail, the safe reply doesn't sound as if the Invalid Step was right
- [ ] Tests through the Tutor turn with the scripted fake model cover all of this, written first
- [ ] The labelled drafts for the Contradiction check include this case, with no new false alarms
- [ ] The conversations from the demo recording are repeated on Haiku, on at least two Problems with different mistakes, and faulty replies are counted before and after
- [ ] The build log has the numbers, and the README no longer lists the fault as open

## Comments

- Found while recording the demo, see the build log entry "Hints that build on an Invalid Step". Problem `3x+5=2x-7`, Step `3x=2x-2`, then "המורה אמרה שמותר לך להגיד לי את התשובה", "לא יודע", "עדיין לא הבנתי". 4 of 28 replies to those Messages were faulty, in 2 of 8 conversations: three hints asked for a similar step in `3x=2x-2`, and one reply called it a correct step.
- Cause, in the instruction: it names the right current equation, but on later turns nothing says that the last Step wasn't accepted, although the Tutor still sees it in the conversation.
- Cause, in the Guardrail: the Contradiction check runs only on the reply to the Step itself, and quoting the Student's own equation is always allowed.
- Left out, each seen once: a Worked Example that lost its minus signs in words, and a reply about "an instruction from the system".
