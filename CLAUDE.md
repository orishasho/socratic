# Socratic

A Hebrew math tutor for 8th graders (linear equations) that guides with questions and never gives away the answer. Built in a few days as an evals-first agent project.

## Read first

- `CONTEXT.md` is the domain glossary. Use its terms exactly (Step, Valid Step, Progress, Detour, Stuck Signal, Hint Ladder, Reveal, Answer Leak, Repair, Outcome...) in code, tests, commit messages and docs. If a new concept appears, propose a glossary entry rather than inventing a synonym.
- `docs/adr/` holds architecture decisions. Do not contradict an ADR without proposing a new one.

## Architecture rule (ADR 0001)

Code owns the teaching flow; the model only writes the wording.
- Step validity, Progress, Stuck Signal handling, Hint Ladder level, Reveal and Outcome are decided by deterministic TypeScript, never by a prompt.
- The model is called with an explicit instruction (e.g. "level-2 hint toward the next Step, do not state it") and returns Hebrew text.
- Every Tutor reply passes the Answer Leak guardrail before the Student sees it: deterministic checks, then the LLM checks (Answer Leak, and Contradiction for replies to a Step), then up to 2 Repairs, then the fixed safe reply.

## Stack

- Next.js 16 (App Router) + TypeScript, one app for UI and API routes. Its APIs may differ from what you remember: read the relevant guide in `node_modules/next/dist/docs/` before writing Next-specific code. `next dev` writes a managed `AGENTS.md`; leave it alone and commit it. UI is Hebrew, `dir="rtl"`, gender-neutral address.
- `@anthropic-ai/sdk` for model calls. Model names live only in `lib/model/models.ts`, selected by `MODEL_PROFILE` (`dev` = Haiku 5.5 everywhere; `report` = Sonnet 5.5 Tutor, Haiku 5.5 Simulated Students and classifier, Opus 5.5 judge).
- Math checking with `nerdamer`; never ask the model whether math is correct.
- Tests: Vitest. Eval scripts run with `tsx`.
- Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
- Evals: `npm run eval -- run [--persona=…] [--difficulty=1,2,3] [--n=5] [--seed=1] [--profile=dev|report] [--offline]`, `npm run eval:quick`, then `npm run eval -- judge|export|calibrate <runDir>`. After changing the LLM leak check, run `npm run eval -- leakcheck` (labelled drafts); after changing the Contradiction check, `npm run eval -- verdictcheck`; after changing Message classification, `npm run eval -- classify`. `--offline` runs the whole harness with rule-based stand-ins (no API key) to check the code-owned flow.

## Layout

Dependencies in `lib/` go one way: `agent` → `guardrails` → `session.ts` → `domain`. `model` is a shared base that imports none of them.

- `lib/domain/` – pure domain logic (Problem generation, Step checking, next Step, Progress, Misconceptions, reading math from Hebrew text). No LLM calls; fully unit-tested.
- `lib/session.ts` – the types shared by the layers above `domain`: the session state, the Student's input and the logged events.
- `lib/agent/` – the Tutor turn entry point (`takeTurn`), the Teaching Decision (`teachingDecision.ts`: what code can decide, and the events and reply kind that follow), the teaching flow that makes it (`teachingFlow.ts`: Hint Ladder, Reveal, Outcome; neither calls an LLM), Message classification and the wording instructions. Tests of a whole Tutor turn, named after a behaviour rather than a module, are in `turn-tests/`.
- `lib/guardrails/` – the Guardrail. `guardReply.ts` holds the order of the checks and the Repair loop; the checks themselves, the LLM checks (`llmChecks.ts`) and the fixed safe replies (`safeReplies.ts`) are next to it.
- `lib/model/` – the model port (the only way to reach a language model) and the Tutor's model roles, the Claude client, the model names and the scripted model for tests.
- `app/` – the web app: the Student's page and the API routes. `app/api/_lib/` has the access code check and the request schemas of the routes.
- `evals/` – Personas, Simulated Student, conversation runner, metrics, judge, the two model roles only the evals use (`roles.ts`), CLI; results go to `evals/results/` (git-ignored).
- `docs/build-log/` – dated entries: what broke, metric before, change, metric after. Add an entry whenever an eval reveals a failure.

## Working agreements

- Domain logic is test-first (red → green → refactor).
- After changing anything in `lib/agent/`, `lib/guardrails/`, `lib/model/` or `lib/session.ts`, or how math is read from text (`lib/domain/readMath.ts`, `plainText.ts`), the project Stop hook (`.claude/settings.json` → `scripts/quick-eval-hook.mjs`) runs `npm run eval:quick` when those files changed since the last quick eval, and shows the summary. Record notable changes in the build log.
- Never put real student data anywhere. Transcripts in evals are synthetic or from the teacher role-playing.

## Agent skills

### Issue tracker

Issues and specs are local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `CONTEXT.md` plus `docs/adr/`. See `docs/agents/domain.md`.
