# 01: Request handling moves to the web app

**What to build:** The access code check and the request schemas sit with the web app that uses them, so that `lib/` holds only the tutor engine. The API behaves exactly as before.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] The access code check and the request schemas, with their tests, are on the web app's side, in a folder that Next.js doesn't turn into a route. `lib/api` is gone
- [ ] Their tests still run as part of `npm test`; the number of tests doesn't drop
- [ ] The API gives the same responses as before: a wrong access code, a malformed request, a finished Problem, a normal turn
- [ ] The layout section of `CLAUDE.md` matches
- [ ] No re-exports are left at the old paths
- [ ] `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass
