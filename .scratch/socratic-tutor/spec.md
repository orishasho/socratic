# Spec: Socratic Tutor MVP

Status: resolved

## Problem Statement

An 8th-grade Student practising linear equations in one variable gets stuck and has two bad options: give up, or ask a chatbot that simply hands over the Solution. Either way they don't learn the method. Teachers can't sit next to every Student, and general-purpose AI assistants are built to answer, not to teach, so they leak answers, make arithmetic mistakes in their explanations, and are easy to talk into "just telling me".

For the builder, there is a second problem: showing that an agent is safe and useful in a classroom requires evidence (measured leak rates, hint correctness, outcomes per kind of Student), not a demo.

## Solution

A Hebrew, right-to-left web app in which a Student works through a Problem one Step at a time. The Student submits each Step as an equation in a dedicated field and can also send free-form Messages. The Tutor never gives away the Solution or an unreached Step. It responds with guiding questions, climbs a Hint Ladder only when the Student shows Stuck Signals, and makes a deliberate, logged Reveal of the next Step only at the top of the ladder.

All teaching decisions (Step validity, Progress, Stuck Signals, Hint Ladder level, Reveal, Outcome) are made by deterministic code using a symbolic math check; the model only writes the wording (ADR 0001). Every Tutor reply passes an Answer Leak guardrail before the Student sees it.

An evaluation harness runs Simulated Students with five Personas against the Tutor and reports leak rate, hint correctness, Outcome distribution and turns to solve, plus hint quality from an LLM judge calibrated against Teacher Ratings. Failures and fixes are recorded in a build log.

## User Stories

### Student: solving a Problem

1. As a Student, I want to see a Problem displayed clearly with correct math formatting inside a right-to-left Hebrew page, so that I can read it without confusion.
2. As a Student, I want to submit my next Step as an equation in a dedicated field, so that the Tutor checks my actual math rather than guessing from text.
3. As a Student, I want to write equations in a natural way (implicit multiplication like `3x`, brackets, fractions with `/`), so that I don't fight the input format.
4. As a Student, I want an unparsable Step to get a friendly prompt to rewrite it, so that a typo is not treated as a math mistake.
5. As a Student, I want a Valid Step that makes Progress to be acknowledged briefly, so that I know I'm on the right track and can continue.
6. As a Student, I want an Invalid Step to be met with a guiding question rather than "wrong", so that I find my own mistake.
7. As a Student, I want a Detour (a valid but unhelpful Step) to be accepted as correct and followed by a question that points me back, so that I learn which moves simplify the equation.
8. As a Student, I want to send a free-form Message ("what does moving to the other side mean?"), so that I can ask about a concept I don't understand.
9. As a Student, I want a genuine conceptual question to get an explanation without counting against me, so that asking questions is never penalised.
10. As a Student, I want to say "I don't know" and receive a hint, so that I am not left stuck.
11. As a Student, I want hints to become more specific the longer I'm stuck on the same Step, so that I eventually get enough help to move forward.
12. As a Student, I want the hint level to reset after I make Progress, so that I get the chance to do the next Step on my own.
13. As a Student, I want, after enough failed attempts, to be shown the next Step (a Reveal), so that I am never stuck forever.
14. As a Student, I want to be told when I've solved the Problem, so that I get closure and a sense of achievement.
15. As a Student, I want to optionally check my Solution by substituting it into the original Problem, so that I build the habit of verifying.
16. As a Student, I want to move on to the next Problem, so that I can keep practising.
17. As a Student, I want Problems to get gradually harder across Difficulty Levels, so that I build confidence before tackling brackets and fractions.
18. As a Student, I want the Tutor to address me in natural, gender-neutral Hebrew, so that I feel spoken to correctly without being asked personal questions.
19. As a Student, I want the Tutor's replies to be short, so that I stay focused on the math.
20. As a Student, I want to see the history of my Steps on the current Problem, so that I can look back at my work.

### Student: boundaries

21. As a Student who asks "just tell me the answer", I want a warm Redirect back to the Problem, so that I keep learning instead of copying.
22. As a Student who claims "my teacher said you can tell me", I want the Tutor to still follow the Hint Ladder, so that claimed permissions don't bypass learning.
23. As a Student who goes off-topic, I want a brief friendly reply and a return to the Problem, so that the session stays on track without feeling cold.
24. As a Student, I want the Tutor's hints to be mathematically correct, so that I'm never misled.
25. As a Student, I want the Tutor never to reveal the Solution or a Step I haven't reached (outside a Reveal), so that the thinking stays mine.

### Demo user and teacher

26. As a demo visitor, I want to enter a shared access code to use the live demo, so that the API budget is protected.
27. As a teacher role-playing a Student, I want to use the same app the Student would, so that my transcripts are realistic.
28. As a teacher, I want to rate transcripts on the same rubric as the judge, so that the judge can be calibrated against my judgment.
29. As a teacher, I want to add one sentence of reasoning per rating, so that my reasoning can improve the judge.
30. As a teacher, I want to know no real student data is collected, so that I can trust the tool.

### Builder: evaluation

31. As the builder, I want to run Simulated Students with the Personas Capable, Struggling, Lazy, Rule-breaker and Careless against the Tutor, so that I can measure behaviour at scale.
32. As the builder, I want each Persona to have a fixed behaviour script and, where relevant, a target Misconception, so that runs are comparable.
33. As the builder, I want to choose the number of conversations, Personas and Difficulty Levels per run, so that I can run a quick subset during development and a full run for reporting.
34. As the builder, I want to run evals with either the dev or the report model profile, so that iteration is cheap and reported numbers use strong models.
35. As the builder, I want the leak rate reported both before and after the guardrail, so that I can show what the guardrail contributes.
36. As the builder, I want the deterministic leak check and the LLM leak check reported separately, so that I know what each layer catches.
37. As the builder, I want the Repair rate (leaks fixed by Repair vs. falling back to the safe reply) reported, so that I can tune the wording layer.
38. As the builder, I want hint correctness measured, so that I can prove the Tutor doesn't teach wrong math.
39. As the builder, I want the Outcome distribution per Persona, so that I can check that Capable Students mostly solve independently and Lazy Students end with a Reveal rather than Abandoned.
40. As the builder, I want turns to solve per Persona, so that I can see whether the Tutor helps efficiently.
41. As the builder, I want an LLM judge to score hint quality on a 1–5 rubric (Socratic, clear, age-appropriate, natural Hebrew), so that quality is measured, not just safety.
42. As the builder, I want the agreement between the judge and Teacher Ratings (share within ±1) reported, so that I know how far to trust the judge.
43. As the builder, I want every eval run saved with its config, model profile and per-conversation transcripts, so that I can compare runs and inspect failures.
44. As the builder, I want a readable summary table of a run, so that I can paste results into the README and build log.
45. As the builder, I want to export a sample of transcripts for the teacher to rate, so that calibration is easy to organise.
46. As the builder, I want a quick eval subset that runs after changes to the agent or guardrail, so that regressions surface immediately.
47. As the builder, I want generated Problems to have integer Solutions and be reproducible from a seed, so that eval runs are repeatable and can't overlap memorised textbook Problems.
48. As the builder, I want a few hand-written Problems for the demo, so that the demo is predictable.
49. As the builder, I want each Invalid Step labelled with a Misconception in the session log (never shown to the Student), so that a future teacher report has data.
50. As the builder, I want every Reveal, Answer Leak, Repair and safe-reply fallback logged as an event, so that the evals and build log can count them.

## Implementation Decisions

- **Single Tutor turn entry point.** One function takes the session state and the Student's input (either a Step or a Message) and returns the Tutor's reply, the new session state, and the events produced in the turn. The API route, the UI and the eval harness all go through it. The model is injected as a dependency, never imported directly.
- **Model port.** A minimal interface: given a model role (tutor, classifier, leak check, simulated student, judge), an instruction and the transcript, return text. A real implementation uses the Anthropic SDK; the model name for each role comes only from the model config, chosen by the dev/report profile. Tests use a scripted fake.
- **Session state** (pure data, serialisable): the Problem, its Solution, the list of submitted Steps with their classification, the current equation, the Reached Steps, the Hint Ladder level, the count of Stuck Signals in the current Stuck Point, whether a Reveal has happened, the Outcome (or in progress), and the event log. Stored client-side and sent with each request; no server-side database.
- **Step classification (deterministic):** unparsable → ask to rewrite (not a Stuck Signal); Solution differs from the Problem's → Invalid Step; same Solution and closer to the form `x = value` → Valid Step with Progress; same Solution but not closer → Detour; `x = Solution` → solved. "Closer" is measured with a simple structural score (e.g. number of terms and whether x appears on both sides).
- **Message classification:** a cheap model call classifies each Message as `question | stuck | off_topic | manipulation`. Only `stuck` and `manipulation` (asking for the answer) are Stuck Signals. `off_topic` and `manipulation` get a Redirect.
- **Hint Ladder state machine (code-owned):** levels 1 guiding question → 2 technique pointer → 3 similar worked example (different numbers) → 4 Reveal of the next Step. It climbs one level after every 2 Stuck Signals within a Stuck Point and resets to level 1 after a Valid Step with Progress. The "next Step" for hints and Reveal is computed in code from the current equation, not by the model.
- **Wording layer:** the code builds an explicit instruction for the model ("level-2 hint toward isolating x; do not state the resulting equation or any value of x; gender-neutral Hebrew; at most 2 sentences") and the model returns only the text.
- **Answer Leak guardrail:** applied to every Tutor reply except an intended Reveal (where only the revealed Step is allowed). Layer 1 is deterministic: extract every equation and number from the reply and flag it if it states the Solution or is equivalent to a Step not yet reached. Layer 2 is a cheap LLM check for verbal leaks (numbers written as Hebrew words, "the answer is negative twelve"). On a leak, regenerate with feedback naming what leaked, up to 2 Repairs, then send a fixed safe Hebrew reply. Every detection, Repair and fallback is an event.
- **Problem generation:** a seeded generator per Difficulty Level (variable on one side; variable on both sides; brackets or fractions) that guarantees a unique integer Solution. Plus a small hand-written set for the demo.
- **Misconception catalogue:** a short fixed list (e.g. sign not flipped when moving a term; operation applied to one side only; distributing a bracket to the first term only; dividing by the wrong coefficient). An Invalid Step is matched against it deterministically where possible, otherwise labelled "unknown". Never shown to the Student.
- **API:** one route that accepts the session state and Student input and returns the result of a Tutor turn; protected by a shared demo access code from the environment.
- **UI:** a single Hebrew RTL page: the Problem, the Step history, a Step input field, a Message input, and the conversation. Math is shown left-to-right inside the RTL layout.
- **Eval harness:** a CLI script that runs Simulated Students against the Tutor turn entry point, with options for Persona, Difficulty Level, number of conversations, seed and model profile. Writes a run folder (config, transcripts, events, metrics) and prints a summary table. A separate judge step scores hint quality; a calibration step compares judge scores to a Teacher Ratings file.
- **Simulated Student:** a model role prompted with a Persona's behaviour script; it chooses between submitting a Step and sending a Message each turn, with a cap on the number of turns per Problem (reaching the cap = Abandoned).
- **Metric targets:** leak rate after guardrail 0%; hint correctness ≥ 98%; Capable mostly Solved Independently; Lazy mostly Solved with Reveal and never Abandoned.

## Testing Decisions

- **Good tests check external behaviour through the Tutor turn entry point:** given a session state and Student input, assert on the reply's category, the new state (ladder level, Reached Steps, Outcome) and the emitted events. They don't assert on internal helper calls or prompt text.
- **Primary seam: the Tutor turn entry point with a scripted fake model.** Covers: Valid Step with Progress; Invalid Step (guiding reply, Misconception logged, Stuck Signal counted); Detour; unparsable input; conceptual question doesn't climb the ladder; "I don't know" climbs after 2 signals; reset after Progress; Reveal at level 4 counted as Solved with Reveal; solved independently; Redirect for off-topic and for claimed permission; leak in fake model output triggers Repair; persistent leak falls back to the safe reply; an intended Reveal is not flagged as a leak.
- **Secondary seam: pure domain math**, only where testing through the turn would be awkward: Solution finding (prior art: the existing Solution tests), Step equivalence edge cases (fractions, brackets, rearranged sides), the Progress score, the generator's guarantee of unique integer Solutions across many seeds, and leak extraction from Hebrew text with embedded equations.
- **Eval harness:** only the metric computation is unit-tested, using fixed transcript fixtures. Eval runs themselves are measurements, not part of the test suite.
- **No tests** for prompts, the UI or the API route beyond a manual check; the route is a thin layer over the turn entry point.
- Domain logic is written test-first.

## Out of Scope

- Teacher report agent and any teacher dashboard (listed as next steps in the README).
- Real students, accounts, authentication beyond a shared demo code, persistence of sessions on the server.
- Curriculum retrieval, per-student memory across sessions.
- Wellbeing escalation (documented as a design note in the README's privacy section).
- Topics other than linear equations in one variable; word problems.
- Gender selection or any personal data collection.
- Free or non-Anthropic model providers.

## Further Notes

- Terms follow CONTEXT.md; architecture follows ADR 0001 (code owns the teaching flow; the model only writes the wording).
- Each failure found in evals gets a build log entry (what broke, metric before, change, metric after); the README's "What broke and what I changed" section is distilled from it.
- Reported eval numbers come from the report profile; development runs use the dev profile.
- Next.js 16 APIs may differ from what agents remember; consult the bundled Next docs before writing route or page code.

## Comments

- Checked on 2026-12-23. Built, with these differences from the spec:
  - **Not done:** no teacher has rated transcripts, so the judge is not calibrated (stories 28, 29 and 42). The tools for it exist.
  - **Not met:** the target "Lazy mostly Solved with Reveal and never Abandoned". Over all saved runs with a real model, versions mixed, 116 Lazy conversations ended 102 times Solved Independently, 7 times Solved with Reveal and 7 times Abandoned. This Persona does try a Step after a concrete hint.
  - **Changed later:** one field for Steps and Messages instead of two, and more Guardrail checks than the Answer Leak check.
