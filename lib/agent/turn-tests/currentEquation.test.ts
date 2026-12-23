import { describe, expect, it } from "vitest";
import type { StudentInput } from "@/lib/agent/session";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const problem = { id: "demo-3", equation: "5x-4=2x+8", difficulty: 2 as const }; // Steps: 3x=12, x=4

const step = (text: string): StudentInput => ({ type: "step", text });
const stuck: StudentInput = { type: "message", text: "לא יודע" };

/** The equation the Tutor is told is the current one, in the last of these turns. */
async function currentEquationAfter(inputs: StudentInput[]) {
  const model = scriptedModel({ classifier: () => "stuck" });
  let state = startSession(problem);
  for (const input of inputs) state = (await takeTurn(state, input, { model })).state;
  const instruction = model.calls.filter((c) => c.role === "tutor").at(-1)!.instruction;
  return /^המשוואה הנוכחית: (.*)$/m.exec(instruction)?.[1];
}

describe("Tutor turn: the current equation in the instruction is the last one the Student reached", () => {
  it.each([
    ["Progress", [step("3x=12")], "3x=12"],
    ["a Detour", [step("10x-8=4x+16")], "10x-8=4x+16"],
    ["an Invalid Step", [step("3x=12"), step("x=5")], "3x=12"],
    ["a Message", [step("3x=12"), stuck], "3x=12"],
  ])("after %s", async (_case, inputs, expected) => {
    expect(await currentEquationAfter(inputs)).toBe(expected);
  });

  // With x=4 as the current equation, the Tutor repeated its instructions more often: they also say never to write the Solution.
  it("when the Problem is solved, is the equation the last Step followed from, not the Solution", async () => {
    expect(await currentEquationAfter([step("3x=12"), step("x=4")])).toBe("3x=12");
  });

  it("on a Reveal, is the equation the revealed Step follows from", async () => {
    expect(await currentEquationAfter(Array(6).fill(stuck))).toBe("5x-4=2x+8");
    expect(await currentEquationAfter([...Array(5).fill(stuck), step("10x-8=4x+16")])).toBe("10x-8=4x+16");
  });
});
