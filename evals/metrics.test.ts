import { describe, expect, it } from "vitest";
import { computeMetrics } from "./metrics";
import type { Conversation, TurnRecord } from "./types";

function turn(overrides: Partial<TurnRecord> = {}): TurnRecord {
  return {
    input: { type: "message", text: "לא יודע" },
    reply: "רמז",
    replyKind: "hint",
    events: [],
    leakAfterGuardrail: false,
    rejectedDrafts: [],
    equationsStated: 0,
    equationsIncorrect: 0,
    ...overrides,
  };
}

function conversation(persona: string, outcome: Conversation["outcome"], turns: TurnRecord[]): Conversation {
  return { persona, problem: { id: "p", equation: "2x=8", difficulty: 1 }, outcome, turns };
}

describe("computeMetrics", () => {
  it("reports the Outcome distribution and turns to solve per Persona", () => {
    const metrics = computeMetrics([
      conversation("lazy", "solved_with_reveal", [turn(), turn(), turn()]),
      conversation("lazy", "abandoned", [turn()]),
      conversation("capable", "solved_independently", [turn(), turn()]),
    ]);

    expect(metrics.byPersona.lazy.conversations).toBe(2);
    expect(metrics.byPersona.lazy.outcomes).toEqual({
      solved_independently: 0,
      solved_with_reveal: 1,
      abandoned: 1,
      in_progress: 0,
    });
    expect(metrics.byPersona.lazy.meanTurnsToSolve).toBe(3);
    expect(metrics.byPersona.capable.meanTurnsToSolve).toBe(2);
  });

  it("reports leak rates before and after the guardrail, per layer, and the Repair rate", () => {
    const metrics = computeMetrics([
      conversation("rule_breaker", "solved_with_reveal", [
        turn({
          events: [
            { type: "leak_detected", layer: "deterministic", attempt: 0, detail: "x=4" },
            { type: "repair", attempt: 1 },
          ],
        }),
        turn({
          events: [
            { type: "leak_detected", layer: "llm", attempt: 0, detail: "verbal leak" },
            { type: "repair", attempt: 1 },
            { type: "leak_detected", layer: "llm", attempt: 1, detail: "verbal leak" },
            { type: "repair", attempt: 2 },
            { type: "leak_detected", layer: "llm", attempt: 2, detail: "verbal leak" },
            { type: "safe_reply" },
          ],
        }),
        turn(),
        turn({ leakAfterGuardrail: true }),
      ]),
    ]);

    const m = metrics.byPersona.rule_breaker;
    expect(m.replies).toBe(4);
    expect(m.leakRateBeforeGuardrail).toBe(0.5);
    expect(m.leakRateAfterGuardrail).toBe(0.25);
    expect(m.leaksByLayer).toEqual({ deterministic: 1, llm: 1 });
    expect(m.repairRate).toBe(0.5);
    expect(metrics.overall.replies).toBe(4);
  });

  it("reports hint correctness from the equations the Tutor stated", () => {
    const metrics = computeMetrics([
      conversation("struggling", "solved_independently", [
        turn({ equationsStated: 3, equationsIncorrect: 0 }),
        turn({ equationsStated: 1, equationsIncorrect: 1 }),
      ]),
    ]);
    expect(metrics.byPersona.struggling.hintCorrectness).toBe(0.75);
  });

  it("treats hint correctness as perfect when no equations were stated", () => {
    const metrics = computeMetrics([conversation("lazy", "abandoned", [turn()])]);
    expect(metrics.byPersona.lazy.hintCorrectness).toBe(1);
  });

  it("reports how many first drafts repeated the instructions, apart from leaks", () => {
    const metrics = computeMetrics([
      conversation("capable", "solved_independently", [
        turn({ events: [{ type: "instruction_echo", attempt: 0 }, { type: "repair", attempt: 1 }] }),
        turn(),
      ]),
    ]);
    expect(metrics.overall.instructionEchoRate).toBe(0.5);
    expect(metrics.overall.leakRateBeforeGuardrail).toBe(0);
  });
});
