# 08: Tidy the repo for visitors

**What to build:** Someone who opens the repo for the first time finds a licence, no unused parts, and records that match the finished work.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] There is an MIT licence in the owner's name
- [ ] `mathjs` is removed from the dependencies and from the project instructions, after checking that nothing uses it
- [ ] The supported Node versions are stated in the package file and match what the tools need
- [ ] The 12 tickets and the spec of the first version, and the spec for reply quality, are marked resolved. Each ticket is first checked against the code: a criterion that wasn't met stays open and says so
- [ ] The throwaway mock-up of the working indicator is removed
- [ ] The build log has an index, newest first, and its format note matches the entries
- [ ] One eval run is committed as a sample, small enough to read, after checking that it holds only synthetic transcripts and no secrets
- [ ] All project checks pass

## Comments

- The teacher calibration is an example of a criterion to check: the tooling exists, but no teacher has rated transcripts.
- Only the owner can do these on GitHub: make the repo public (after ticket 10), add topics, and delete merged branches.
