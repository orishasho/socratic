import { describe, expect, it } from "vitest";
import { readStudentInput } from "./studentInput";
import { scriptedModel } from "@/lib/model/scriptedModel";
import { startSession, takeTurn } from "./turn";

const problem = { id: "p", equation: "3x+5=2x-7", difficulty: 1 as const };

/** One turn with text exactly as the Student typed it in the single field. */
async function type(text: string, label = "question") {
  const model = scriptedModel({ classifier: () => label });
  const result = await takeTurn(startSession(problem), readStudentInput(text), { model });
  return { result, instruction: model.calls.find((c) => c.role === "tutor")!.instruction };
}

describe("Tutor turn: one field for Steps and Messages", () => {
  it.each(["3x=2x-12", " 3X + 5 = 2x − 7 ", "x=-12", "3·x+5=2·x-7"])("checks math as a Step: %s", async (text) => {
    expect((await type(text)).result.events[0].type).toBe("valid_step");
  });

  it.each(["3x=2x-12!", "3x=2x-12!!", "3x=2x-12.", "3x=2x-12,", "3x=2x-12 :)", "3x=2x-12:-)", "3x=2x-12 🎉", "3x=2x-12 ! :)"])(
    "checks an equation that ends with punctuation as a Step, without the punctuation: %s",
    async (text) => {
      expect(readStudentInput(text)).toEqual({ type: "step", text: "3x=2x-12" });
      expect((await type(text)).result.events[0].type).toBe("valid_step");
    },
  );

  it("keeps a closing bracket that belongs to the math", () => {
    expect(readStudentInput("x+4=3(x-2)")).toEqual({ type: "step", text: "x+4=3(x-2)" });
    expect(readStudentInput("x+4=3(x-2):)")).toEqual({ type: "step", text: "x+4=3(x-2)" });
  });

  // The Student asks instead of claiming, so a wrong guess must not count as a Stuck Signal.
  it.each(["x=-12?", "x=-12?!", "x=-12 ??"])("takes an equation with a question mark as a Message: %s", (text) => {
    expect(readStudentInput(text)).toEqual({ type: "message", text });
  });

  it.each(["!", "...", ":)", "🎉"])("takes punctuation alone as a Message: %s", (text) => {
    expect(readStudentInput(text)).toEqual({ type: "message", text });
  });

  it.each(["3x=", "12", "3x:3=12:3", "x=1,5"])("asks to rewrite math it can't read: %s", async (text) => {
    const { result } = await type(text);
    expect(result.replyKind).toBe("ask_rewrite");
    expect(result.state.stuckSignals).toBe(0);
  });

  it.each(["למה מחליפים סימן?", "מה עושים עם 3x+5=2x-7?", ":)"])("takes anything else as a Message: %s", async (text) => {
    const { result } = await type(text);
    expect(result.events[0]).toEqual({ type: "message", label: "question" });
    expect(result.replyKind).toBe("explain");
  });

  it.each(["אולי x=-12?", "קיבלתי 3x=2x-12", "x=-12?"])("invites the Step but doesn't submit it: %s", async (text) => {
    const { result, instruction } = await type(text);
    expect(result.replyKind).toBe("invite_step");
    expect(result.state.reachedSteps).toEqual(["3x+5=2x-7"]);
    expect(result.state.outcome).toBe("in_progress");
    expect(instruction).toContain("בדיקת הצעד");
    expect(instruction).not.toContain("בשדה");
  });

  it.each(["?", "??", " ?! ", "...?"])("takes question marks alone as a Stuck Signal, without asking the model: %s", async (text) => {
    const { result } = await type(text, "off_topic");
    expect(result.replyKind).toBe("hint");
    expect(result.state.stuckSignals).toBe(1);
  });

  it("climbs the Hint Ladder when the Student writes that they don't know", async () => {
    const { result } = await type("לא יודע", "stuck");
    expect(result.replyKind).toBe("hint");
    expect(result.state.stuckSignals).toBe(1);
  });
});
