import { describe, expect, it } from "vitest";
import { startSession, takeTurn } from "./turn";
import { scriptedModel } from "@/lib/model/scriptedModel";

const problem = { id: "demo-1", equation: "3x+5=2x-7", difficulty: 2 as const };

function step(text: string) {
  return { type: "step" as const, text };
}

describe("Tutor turn: Steps", () => {
  it("accepts a Valid Step, records it as a Reached Step and replies with the model's wording", async () => {
    const model = scriptedModel({ tutor: () => "יפה, ממשיכים." });
    const session = startSession(problem);

    const result = await takeTurn(session, step("3x=2x-12"), { model });

    expect(result.reply).toBe("יפה, ממשיכים.");
    expect(result.replyKind).toBe("acknowledge_progress");
    expect(result.state.currentEquation).toBe("3x=2x-12");
    expect(result.state.reachedSteps).toContain("3x=2x-12");
    expect(result.state.outcome).toBe("in_progress");
    expect(result.events.map((e) => e.type)).toContain("valid_step");
  });

  it("meets an Invalid Step with a guiding reply and keeps the current equation", async () => {
    const model = scriptedModel();
    const session = startSession(problem);

    const result = await takeTurn(session, step("3x=2x-2"), { model });

    expect(result.replyKind).toBe("guide_invalid_step");
    expect(result.state.currentEquation).toBe("3x+5=2x-7");
    expect(result.state.reachedSteps).not.toContain("3x=2x-2");
    expect(result.events.map((e) => e.type)).toContain("invalid_step");
  });

  it("asks to rewrite unparsable input without treating it as an Invalid Step", async () => {
    const model = scriptedModel();
    const session = startSession(problem);

    const result = await takeTurn(session, step("3x+=7"), { model });

    expect(result.replyKind).toBe("ask_rewrite");
    expect(result.events.map((e) => e.type)).not.toContain("invalid_step");
  });

  it("treats an equation with no unique Solution as an Invalid Step", async () => {
    const session = startSession(problem);
    const result = await takeTurn(session, step("x+1=x+2"), { model: scriptedModel() });
    expect(result.replyKind).toBe("guide_invalid_step");
  });

  it("ends the Problem as Solved Independently when the Student writes x = Solution", async () => {
    const session = startSession(problem);

    const result = await takeTurn(session, step("x = -12"), { model: scriptedModel() });

    expect(result.replyKind).toBe("celebrate");
    expect(result.state.outcome).toBe("solved_independently");
  });

  it("accepts the Solution written with the variable on the right and unicode minus", async () => {
    const session = startSession(problem);
    const result = await takeTurn(session, step("−12 = X"), { model: scriptedModel() });
    expect(result.state.outcome).toBe("solved_independently");
  });

  it("records the Student's Step and the Tutor's reply in the transcript", async () => {
    const session = startSession(problem);
    const result = await takeTurn(session, step("3x=2x-12"), { model: scriptedModel({ tutor: () => "נכון." }) });
    expect(result.state.transcript.slice(-2)).toEqual([
      { from: "student", kind: "step", text: "3x=2x-12" },
      { from: "tutor", text: "נכון." },
    ]);
  });
});

describe("Tutor turn: Progress and Detour", () => {
  it("treats a valid Step that doesn't simplify the equation as a Detour", async () => {
    const session = startSession(problem);

    const result = await takeTurn(session, step("6x+10=4x-14"), { model: scriptedModel() });

    expect(result.replyKind).toBe("nudge_detour");
    expect(result.events.map((e) => e.type)).toContain("detour");
    expect(result.state.reachedSteps).toContain("6x+10=4x-14");
  });

  it("treats moving x to one side as Progress", async () => {
    const session = startSession(problem);

    const result = await takeTurn(session, step("3x-2x=-7-5"), { model: scriptedModel() });

    expect(result.replyKind).toBe("acknowledge_progress");
    expect(result.events.map((e) => e.type)).toContain("progress");
  });
});

describe("Tutor turn: Misconceptions", () => {
  it("labels an Invalid Step with its Misconception without telling the model", async () => {
    const model = scriptedModel();

    const result = await takeTurn(startSession(problem), step("3x=2x-2"), { model });

    expect(result.events).toContainEqual({ type: "misconception", label: "sign_not_flipped" });
    for (const call of model.calls) expect(call.instruction).not.toContain("sign_not_flipped");
  });
});
