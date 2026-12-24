# 04: A slow provider can't hang a turn

**What to build:** When a provider doesn't answer within 60 seconds, the request is cancelled and the Student sees that the Tutor is unavailable, instead of waiting for up to 10 minutes per attempt.

**Blocked by:** 03

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Each text model request has a limit of 60 seconds, which includes the retries that the provider's SDK makes itself
- [ ] The library enforces the limit even if an adapter ignores it. It also passes an abort signal, and Claude's adapter uses it to cancel the request
- [ ] A timeout fails the turn the way other model errors do today. The error names the role and the model
- [ ] A larger second request, after a reply that stopped because of its length, gets its own 60 seconds
- [ ] A profile can override the timeout and the token limits. `dev` and `report` use the defaults
- [ ] Tests cover a model that never answers, one that answers in time, and an override, without really waiting
- [ ] Apart from the signal, the request to Claude is unchanged
- [ ] `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass

## Comments

- 60 seconds is a judgement, not a measurement. A turn makes several calls in sequence, so it can take longer than that.
