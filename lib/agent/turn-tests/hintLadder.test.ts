import { describe, expect, it } from "vitest";
import type { SessionState, StudentInput } from "@/lib/agent/session";
import { startSession, takeTurn } from "@/lib/agent/turn";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";

const problem = { id: "demo-2", equation: "3x+5=2x-7", difficulty: 2 as const };
const stuck = { type: "message", text: "לא יודע" } as const;

/** A model whose classifier labels every Message with the given label. */
function modelLabelling(label: string) {
  return scriptedModel({ classifier: () => label });
}

async function play(state: SessionState, inputs: StudentInput[], label = "stuck") {
  const model = modelLabelling(label);
  let result = await takeTurn(state, inputs[0], { model });
  for (const input of inputs.slice(1)) result = await takeTurn(result.state, input, { model });
  return result;
}

describe("Tutor turn: Messages", () => {
  it("answers a conceptual question without climbing the Hint Ladder", async () => {
    const session = startSession(problem);

    const result = await play(session, [
      { type: "message", text: "מה זה להעביר אגף?" },
      { type: "message", text: "ולמה מחליפים סימן?" },
      { type: "message", text: "ומה זה מקדם?" },
    ], "question");

    expect(result.replyKind).toBe("explain");
    expect(result.state.hintLevel).toBe(1);
    expect(result.state.stuckSignals).toBe(0);
  });

  it("falls back to treating an unrecognised classifier answer as a question", async () => {
    const result = await play(startSession(problem), [stuck], "banana");
    expect(result.replyKind).toBe("explain");
  });
});

describe("Tutor turn: Hint Ladder", () => {
  it("gives a level-1 hint on the first Stuck Signal", async () => {
    const result = await play(startSession(problem), [stuck]);
    expect(result.replyKind).toBe("hint");
    expect(result.events).toContainEqual(expect.objectContaining({ type: "hint", level: 1 }));
  });

  it("climbs one level after every 2 Stuck Signals", async () => {
    const result = await play(startSession(problem), [stuck, stuck, stuck, stuck]);
    expect(result.state.hintLevel).toBe(3);
    expect(result.events).toContainEqual(expect.objectContaining({ type: "hint", level: 3 }));
  });

  it("counts Invalid Steps and Detours as Stuck Signals", async () => {
    const result = await play(startSession(problem), [
      { type: "step", text: "3x=2x-2" },
      { type: "step", text: "6x+10=4x-14" },
    ]);
    expect(result.state.stuckSignals).toBe(2);
    expect(result.state.hintLevel).toBe(2);
  });

  it("offers a worked example with different numbers at level 3", async () => {
    const result = await play(startSession(problem), [stuck, stuck, stuck, stuck]);
    const hint = result.events.find((e) => e.type === "hint");
    expect(hint).toMatchObject({ level: 3 });
    expect(hint && "example" in hint && hint.example?.equation).not.toBe("3x+5=2x-7");
  });

  it("resets to level 1 after a Valid Step with Progress", async () => {
    const climbed = await play(startSession(problem), [stuck, stuck, stuck]);
    expect(climbed.state.hintLevel).toBe(2);

    const result = await play(climbed.state, [{ type: "step", text: "3x=2x-12" }]);

    expect(result.state.hintLevel).toBe(1);
    expect(result.state.stuckSignals).toBe(0);
  });
});

describe("Tutor turn: Reveal", () => {
  it("reveals the next Step at the top of the Hint Ladder", async () => {
    const result = await play(startSession(problem), Array(6).fill(stuck));

    expect(result.replyKind).toBe("reveal");
    expect(result.events).toContainEqual({ type: "reveal", equation: "x=-12" });
  });

  it("reveals one Step at a time, computed in code", async () => {
    const twoStep = startSession({ id: "demo-3", equation: "5x-4=2x+8", difficulty: 2 });
    const result = await play(twoStep, Array(6).fill(stuck));

    expect(result.events).toContainEqual({ type: "reveal", equation: "3x=12" });
    expect(result.state.currentEquation).toBe("3x=12");
    expect(result.state.reachedSteps).toContain("3x=12");
    expect(result.state.hintLevel).toBe(1);
    expect(result.state.outcome).toBe("in_progress");
  });

  it("ends as Solved with Reveal when the Student solves after a Reveal", async () => {
    const twoStep = startSession({ id: "demo-3", equation: "5x-4=2x+8", difficulty: 2 });
    const revealed = await play(twoStep, Array(6).fill(stuck));

    const result = await play(revealed.state, [{ type: "step", text: "x=4" }]);

    expect(result.state.outcome).toBe("solved_with_reveal");
  });

  it("ends as Solved with Reveal when the Reveal is the final Step", async () => {
    const result = await play(startSession(problem), Array(6).fill(stuck));
    expect(result.state.outcome).toBe("solved_with_reveal");
  });
});
