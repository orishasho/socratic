import { describe, expect, it } from "vitest";
import type { MessageLabel, SessionState } from "./session";
import { decide, eventsOf, startSession, type StudentTurn } from "./teachingFlow";

const problem = { id: "p", equation: "2x+9=3x+15", difficulty: 2 as const }; // Solution: -6

const step = (text: string): StudentTurn => ({ type: "step", text });
const message = (label: MessageLabel, text = "טקסט"): StudentTurn => ({ type: "message", label, text });
const stuck = message("stuck");

function play(turns: StudentTurn[], session: SessionState = startSession(problem)) {
  let result = decide(session, turns[0]);
  for (const turn of turns.slice(1)) result = decide(result.session, turn);
  return { ...result, events: eventsOf(result.decision) };
}

describe("Teaching flow: x is isolated but a calculation is left", () => {
  it.each(["x=9-15", "9-15=x", "x=2*(-3)", "x=-12/2"])("%s is Progress, and the Problem stays open", (text) => {
    const { session, decision } = play([step(text)]);
    expect(decision).toMatchObject({ happened: "progress", calculationLeft: true });
    expect(session).toMatchObject({ currentEquation: text, outcome: "in_progress", stuckSignals: 0 });
  });

  it("other Progress has no calculation left", () => {
    expect(play([step("2x=3x+6")]).decision).toMatchObject({ happened: "progress", calculationLeft: false });
  });

  it("the number itself ends the Problem", () => {
    expect(play([step("x=9-15"), step("x=-6")]).session.outcome).toBe("solved_independently");
  });

  it("a wrong result is an Invalid Step, without naming a Misconception about moving terms", () => {
    expect(play([step("x=9-15"), step("x=6")]).decision).toMatchObject({ happened: "invalid_step", misconception: "unknown" });
  });

  it("hints at the calculation", () => {
    expect(play([step("x=9-15"), stuck]).decision).toMatchObject({ help: { type: "hint", technique: "calculate" } });
  });

  it("reveals the number at the top of the Hint Ladder, and that ends the Problem", () => {
    const { session, decision } = play([step("x=9-15"), ...Array(6).fill(stuck)]);
    expect(decision).toMatchObject({ help: { type: "reveal", step: "x=-6", solved: true } });
    expect(session.outcome).toBe("solved_with_reveal");
  });
});
