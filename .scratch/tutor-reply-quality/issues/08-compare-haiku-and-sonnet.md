# 08: Compare Haiku and Sonnet

**What to build:** The builder knows which remaining failures come from the smaller model, based on one `dev` and one `report` run on the same Problems.

**Blocked by:** 01–07

**Status:** resolved

- [x] The builder has approved the cost of the `report` run
- [x] Both profiles run with the same Personas, Difficulty Levels, n and seed
- [x] `leakcheck` is run for both profiles
- [x] The build log has a table comparing them with the spec's targets
- [x] Delivered replies that mention the Solution's number are read for leaks
- [x] The entry says whether ticket 09 is worth building; if not, that ticket is set to `wontfix`

## Answer

Ticket 09 is still worth building: 6.2% of Sonnet's replies have gendered wording (target 2%), almost all of it the Tutor speaking about itself. Start with the instruction line, measure, then decide on the rewrite. See `docs/build-log/2026-12-22-haiku-vs-sonnet.md`.
