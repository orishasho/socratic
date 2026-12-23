# 08: Tidy the repo for visitors

**What to build:** Someone who opens the repo for the first time finds a licence, no unused parts, and records that match the finished work.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] There is an MIT licence in the owner's name
- [x] `mathjs` is removed from the dependencies and from the project instructions, after checking that nothing uses it
- [x] The supported Node versions are stated in the package file and match what the tools need
- [x] The 12 tickets and the spec of the first version, and the spec for reply quality, are marked resolved. Each ticket is first checked against the code: a criterion that wasn't met stays open and says so
- [x] The throwaway mock-up of the working indicator is removed
- [x] The build log has an index, newest first, and its format note matches the entries
- [x] One eval run is committed as a sample, small enough to read, after checking that it holds only synthetic transcripts and no secrets
- [x] All project checks pass

## Comments

- The teacher calibration is an example of a criterion to check: the tooling exists, but no teacher has rated transcripts.
- Only the owner can do these on GitHub: make the repo public (after ticket 10), add topics, and delete merged branches.
- All 12 tickets meet their criteria. What the spec promised and doesn't hold is noted in the spec: no Teacher Ratings, and the target for Lazy Students.
- The sample is the latest quick eval, not the best one. Its README says what to look for, faults included.
