# 03: Messages, Stuck Signals, Hint Ladder and Reveal

**What to build:** A Student can send free-form Messages as well as Steps. Conceptual questions get an explanation without penalty. Stuck Signals (Invalid Step, Detour, "I don't know", asking for the answer) climb the Hint Ladder within a Stuck Point; after Progress the ladder resets. At the top, the Tutor makes a deliberate Reveal of the next Step, and the Problem ends as Solved with Reveal.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The page has a Message input alongside the Step input
- [ ] A cheap classifier model call labels each Message as question, stuck, off_topic or manipulation
- [ ] Only Invalid Steps, Detours, stuck Messages and requests for the answer count as Stuck Signals; a question is answered without climbing
- [ ] The ladder climbs one level after every 2 Stuck Signals and resets to level 1 after a Valid Step with Progress
- [ ] Levels: 1 guiding question, 2 technique pointer, 3 similar worked example with different numbers, 4 Reveal
- [ ] The next Step used for hints and the Reveal is computed in code from the current equation, not by the model
- [ ] A Reveal is logged as an event; solving after a Reveal sets the Outcome to Solved with Reveal
- [ ] Tests through the turn entry point cover: question doesn't climb, climbing after 2 signals, reset after Progress, Reveal at level 4, Solved with Reveal
