# 08: Compare Haiku and Sonnet

**What to build:** The builder knows which remaining failures come from the smaller model, based on one `dev` and one `report` run on the same Problems.

**Blocked by:** 01–07

**Status:** ready-for-human

- [ ] The builder has approved the cost of the `report` run
- [ ] Both profiles run with the same Personas, Difficulty Levels, n and seed
- [ ] `leakcheck` is run for both profiles
- [ ] The build log has a table comparing them with the spec's targets
- [ ] Delivered replies that mention the Solution's number are read for leaks
- [ ] The entry says whether ticket 09 is worth building; if not, that ticket is set to `wontfix`
