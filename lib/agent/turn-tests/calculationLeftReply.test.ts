import { describe, expect, it } from "vitest";
import { CALCULATE_SAFE_REPLY, SOLVED_SAFE_REPLY } from "@/lib/guardrails/guardReply";
import type { MessageLabel, StudentInput } from "@/lib/agent/session";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const problem = { id: "p", equation: "2x+9=3x+15", difficulty: 2 as const }; // Solution: -6

const step = (text: string): StudentInput => ({ type: "step", text });
const message = (text: string): StudentInput => ({ type: "message", text });

/** Submits x=9-15, then plays the turns; the Tutor's drafts are for the last turn. */
async function afterIsolating(inputs: StudentInput[], options: { drafts?: string[]; label?: MessageLabel } = {}) {
  const quiet = scriptedModel({ classifier: () => options.label ?? "stuck", tutor: () => "בסדר." });
  let state = (await takeTurn(startSession(problem), step("x=9-15"), { model: quiet })).state;
  for (const input of inputs.slice(0, -1)) state = (await takeTurn(state, input, { model: quiet })).state;
  const model = scriptedModel({ classifier: () => options.label ?? "stuck", tutor: options.drafts ?? (() => "בסדר.") });
  const result = await takeTurn(state, inputs.at(-1)!, { model });
  return { ...result, instruction: model.calls.find((c) => c.role === "tutor")!.instruction };
}

const stuck = message("לא יודע");

describe("Tutor turn: x is isolated but a calculation is left", () => {
  it.each(["אז x=-6", "התוצאה היא -6", "9-15=-6", "x=9-15=-6"])("rejects %j as an Answer Leak", async (leak) => {
    const result = await afterIsolating([stuck], { drafts: [leak, "כמה זה 9-15?"] });
    expect(result.reply).toBe("כמה זה 9-15?");
    expect(result.events).toContainEqual(expect.objectContaining({ type: "leak_detected", layer: "deterministic" }));
  });

  it("rejects the result in the reply to the Step itself", async () => {
    const model = scriptedModel({ tutor: ["יפה! כלומר x=-6", "יפה!"] });
    expect((await takeTurn(startSession(problem), step("x=9-15"), { model })).reply).toBe("יפה!");
  });

  it("lets the Tutor write the result once the Student submitted it", async () => {
    expect((await afterIsolating([step("x=-6")], { drafts: ["יפה, x=-6"] })).reply).toBe("יפה, x=-6");
  });

  it("asks for the calculation in the safe reply, not for isolating x", async () => {
    expect((await afterIsolating([stuck], { drafts: ["x=-6", "x=-6", "x=-6"] })).reply).toBe(CALCULATE_SAFE_REPLY);
    expect((await afterIsolating([step("x=-6")], { drafts: ["x=5", "x=5", "x=5"] })).reply).toBe(SOLVED_SAFE_REPLY);
  });

  it("invites the Student to submit the result written in a Message", async () => {
    const result = await afterIsolating([message("יצא לי x=-6")], { label: "question" });
    expect(result.events).toContainEqual({ type: "step_invitation", equation: "x=-6" });
  });

  it("doesn't invite the Step that was already submitted", async () => {
    const result = await afterIsolating([message("כתבתי x=9-15")], { label: "question" });
    expect(result.events.some((e) => e.type === "step_invitation")).toBe(false);
  });

  it("tells the Tutor that only the calculation is left", async () => {
    const model = scriptedModel();
    await takeTurn(startSession(problem), step("x=9-15"), { model });
    const { instruction } = model.calls.find((c) => c.role === "tutor")!;
    expect(instruction).toContain("נשאר רק לחשב");
    expect(instruction).not.toContain("-6");
  });

  it("hints at the calculation on every level, and the Worked Example has one left too", async () => {
    const hints = [];
    for (let n = 1; n <= 5; n++) hints.push(await afterIsolating(Array(n).fill(stuck)));
    const [level1, , level2, , level3] = hints;
    expect(level1.instruction).not.toContain("לבודד את x");
    expect(level2.instruction).toContain("לחשב את התרגיל באגף בלי x");
    const hint = level3.events.find((e) => e.type === "hint");
    expect(hint).toMatchObject({ level: 3, technique: "calculate", example: { equation: expect.stringMatching(/^x=\d+-\d+$/) } });
  });
});
