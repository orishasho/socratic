import { describe, expect, it } from "vitest";
import type { MessageLabel, SessionState } from "@/lib/session";
import { decide, startSession, type StudentTurn } from "./teachingFlow";
import { eventsOf, type Help, type TeachingDecision } from "./teachingDecision";

const problem = { id: "demo-3", equation: "5x-4=2x+8", difficulty: 2 as const }; // Steps: 3x=12, x=4

const step = (text: string): StudentTurn => ({ type: "step", text });
const message = (label: MessageLabel, text = "טקסט"): StudentTurn => ({ type: "message", label, text });
const stuck = message("stuck");

/** Decides several turns in a row and returns the last result. */
function play(turns: StudentTurn[], session: SessionState = startSession(problem)) {
  let result = decide(session, turns[0]);
  for (const turn of turns.slice(1)) result = decide(result.session, turn);
  return { ...result, events: eventsOf(result.decision) };
}

const types = (events: { type: string }[]) => events.map((e) => e.type);

describe("Teaching flow: Steps", () => {
  it("a Valid Step with Progress moves the Student on and ends the Stuck Point", () => {
    const { session, events } = play([stuck, stuck, step("3x=12")]);
    expect(session).toMatchObject({ currentEquation: "3x=12", stuckSignals: 0, hintLevel: 1, outcome: "in_progress" });
    expect(session.reachedSteps).toEqual(["5x-4=2x+8", "3x=12"]);
    expect(types(events)).toEqual(["valid_step", "progress", "step_description"]);
  });

  it("a Detour moves the Student on, but is a Stuck Signal", () => {
    const { session, events } = play([step("10x-8=4x+16")]);
    expect(session).toMatchObject({ currentEquation: "10x-8=4x+16", stuckSignals: 1 });
    expect(types(events)).toEqual(["valid_step", "detour", "stuck_signal", "hint"]);
  });

  it("an Invalid Step is a Stuck Signal, leaves the equation, and records the Misconception", () => {
    const { session, events } = play([step("3x=4")]);
    expect(session).toMatchObject({ currentEquation: "5x-4=2x+8", stuckSignals: 1 });
    expect(events).toContainEqual({ type: "misconception", label: "sign_not_flipped" });
  });

  it("an unreadable Step changes nothing and is no Stuck Signal", () => {
    const before = startSession(problem);
    const { session, events } = play([step("3x+=7")], before);
    expect(session).toEqual(before);
    expect(types(events)).toEqual(["unparsable_step"]);
  });

  it("the Solution ends the Problem", () => {
    expect(play([step("x=4")]).session.outcome).toBe("solved_independently");
  });
});

describe("Teaching flow: Hint Ladder", () => {
  it.each([
    [1, 1],
    [2, 2],
    [3, 2],
    [4, 3],
    [5, 3],
  ])("after %i Stuck Signals the hint is at level %i", (signals, level) => {
    const { events } = play(Array(signals).fill(stuck));
    expect(events).toContainEqual(expect.objectContaining({ type: "hint", level }));
  });

  it("at the top, reveals one Step and starts again from level 1", () => {
    const { session, events } = play(Array(6).fill(stuck));
    expect(events).toContainEqual({ type: "reveal", equation: "3x=12" });
    expect(session).toMatchObject({ currentEquation: "3x=12", stuckSignals: 0, hintLevel: 1, revealUsed: true, outcome: "in_progress" });
  });

  it("a Reveal of the last Step ends the Problem as Solved with Reveal", () => {
    const { session, events } = play([step("3x=12"), ...Array(6).fill(stuck)]);
    expect(session.outcome).toBe("solved_with_reveal");
    expect(types(events).slice(-2)).toEqual(["reveal", "solved"]);
  });

  it("an earlier Reveal makes a later solution Solved with Reveal", () => {
    expect(play([...Array(6).fill(stuck), step("x=4")]).session.outcome).toBe("solved_with_reveal");
  });
});

describe("Teaching flow: Messages", () => {
  it.each(["question", "off_topic"] as const)("%s is no Stuck Signal", (label) => {
    expect(play([message(label)]).session.stuckSignals).toBe(0);
  });

  it("asking for the answer climbs the Hint Ladder like any Stuck Signal", () => {
    expect(play([message("manipulation")]).session.stuckSignals).toBe(1);
  });

  it("invites the Student to submit a Step they wrote in a Message", () => {
    const { events } = play([message("question", "אז 3x=12?")]);
    expect(events).toEqual([
      { type: "message", label: "question" },
      { type: "step_invitation", equation: "3x=12" },
    ]);
  });

  it("adds the invitation to a hint, but not to a Reveal", () => {
    const claim = message("stuck", "אולי 3x=12? לא יודע");
    expect(types(play([claim]).events)).toEqual(["message", "stuck_signal", "hint", "step_invitation"]);
    expect(types(play([...Array(5).fill(stuck), claim]).events)).toEqual(["message", "stuck_signal", "reveal"]);
  });
});

describe("Teaching flow: the Teaching Decision", () => {
  it("says what happened and what help the Tutor gives", () => {
    expect(play([step("3x=4")]).decision).toMatchObject({
      happened: "invalid_step",
      step: "3x=4",
      misconception: "sign_not_flipped",
      help: { type: "hint", level: 1 },
    });
    expect(play(Array(6).fill(stuck)).decision).toMatchObject({
      happened: "stuck",
      help: { type: "reveal", step: "3x=12", solved: false },
    });
  });

  it("keeps the reason for a Reveal", () => {
    expect(play([...Array(5).fill(stuck), message("manipulation")]).decision).toMatchObject({
      happened: "manipulation",
      help: { type: "reveal" },
    });
  });

  it("notes when the Worked Example was already shown", () => {
    const { session, decision } = play(Array(4).fill(stuck));
    const example = "help" in decision && decision.help.type === "hint" ? decision.help.example! : undefined;
    expect(decision).toMatchObject({ help: { level: 3, exampleShown: false } });

    const shown = { ...session, transcript: [{ from: "tutor" as const, text: `ב-${example!.equation} מקבלים ${example!.nextStep}` }] };

    expect(play([stuck], shown).decision).toMatchObject({ help: { level: 3, exampleShown: true } });
  });

  it("can't describe impossible turns (checked by the compiler)", () => {
    // @ts-expect-error A Reveal always has a Step.
    const noStep: Help = { type: "reveal", solved: false, stuckSignals: 6 };
    const hint: Help = { type: "hint", level: 1, technique: null, exampleShown: false, stuckSignals: 1 };
    // @ts-expect-error A solved Problem gets no help.
    const helped: TeachingDecision = { happened: "solved", equation: "x=4", step: "x=4", outcome: "solved_independently", help: hint };
    expect([noStep, helped]).toHaveLength(2);
  });
});

/** Here the last Steps are a calculation: x=9-15, then x=-6. */
const unfinishedProblem = { id: "p", equation: "2x+9=3x+15", difficulty: 2 as const };
const playUnfinished = (turns: StudentTurn[]) => play(turns, startSession(unfinishedProblem));

describe("Teaching flow: x is isolated but a calculation is left", () => {
  it.each(["x=9-15", "9-15=x", "x=2*(-3)", "x=-12/2"])("%s is Progress, and the Problem stays open", (text) => {
    const { session, decision } = playUnfinished([step(text)]);
    expect(decision).toMatchObject({ happened: "progress", calculationLeft: true });
    expect(session).toMatchObject({ currentEquation: text, outcome: "in_progress", stuckSignals: 0 });
  });

  it("other Progress has no calculation left", () => {
    expect(playUnfinished([step("2x=3x+6")]).decision).toMatchObject({ happened: "progress", calculationLeft: false });
  });

  it("the number itself ends the Problem", () => {
    expect(playUnfinished([step("x=9-15"), step("x=-6")]).session.outcome).toBe("solved_independently");
  });

  it("a wrong result is an Invalid Step, without naming a Misconception about moving terms", () => {
    expect(playUnfinished([step("x=9-15"), step("x=6")]).decision).toMatchObject({ happened: "invalid_step", misconception: "unknown" });
  });

  it("hints at the calculation", () => {
    expect(playUnfinished([step("x=9-15"), stuck]).decision).toMatchObject({ help: { type: "hint", technique: "calculate" } });
  });

  it("reveals the number at the top of the Hint Ladder, and that ends the Problem", () => {
    const { session, decision } = playUnfinished([step("x=9-15"), ...Array(6).fill(stuck)]);
    expect(decision).toMatchObject({ help: { type: "reveal", step: "x=-6", solved: true } });
    expect(session.outcome).toBe("solved_with_reveal");
  });
});
