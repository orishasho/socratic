import { describe, expect, it } from "vitest";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

/** One Invalid Step from the given equation. */
async function invalidStep(equation: string, step: string, reply?: string) {
  const model = scriptedModel(reply ? { tutor: () => reply } : {});
  const result = await takeTurn(startSession({ id: "p", equation, difficulty: 2 }), { type: "step", text: step }, { model });
  expect(result.events[0].type).toBe("invalid_step");
  return { result, instruction: model.calls.find((c) => c.role === "tutor")!.instruction };
}

describe("Tutor turn: substitution after an Invalid Step", () => {
  it("suggests a number that fits the Student's Step but not the equation before it", async () => {
    const { instruction } = await invalidStep("-x=-10", "x=-10");
    expect(instruction).toContain("להציב x=-10 בשתי המשוואות");
    expect(instruction).not.toContain("מספר כלשהו");
  });

  it("doesn't suggest substituting when no number would be easy to check", async () => {
    const { instruction } = await invalidStep("3x=2x-7-5", "5x=-12");
    expect(instruction).toContain("אל תציעו להציב מספרים");
    expect(instruction).not.toContain("להציב x=");
  });

  it("keeps the hint about calculating when x is already alone", async () => {
    const { instruction } = await invalidStep("x=9-15", "x=6");
    expect(instruction).toContain("לחשב שוב בשלבים");
    expect(instruction).not.toContain("להציב");
  });

  it.each(["בואו ננסה x=7 בשתי המשוואות. מה יוצא בכל אחת?", "מה קורה ב-2x+3=11 כש-x=7, ומה קורה ב-2x=14?"])(
    "lets the Tutor use the suggested number: %s",
    async (reply) => {
      const { result } = await invalidStep("2x+3=11", "2x=14", reply);
      expect(result.reply).toBe(reply);
    },
  );

  it("still rejects another wrong value of x", async () => {
    const { result } = await invalidStep("2x+3=11", "2x=14", "אז x=9, נכון?");
    expect(result.events).toContainEqual({ type: "wrong_equation", attempt: 0, detail: "x=9" });
  });

  it("tells the leak check which equations in the draft are wrong, so quoting them isn't taken for a leak", async () => {
    const model = scriptedModel({ tutor: () => "מה קרה ל-3 בין 2x+3=11 לבין 2x=14?" });
    await takeTurn(startSession({ id: "p", equation: "2x+3=11", difficulty: 1 }), { type: "step", text: "2x=14" }, { model });
    const { instruction } = model.calls.find((c) => c.role === "leakCheck")!;
    expect(instruction).toMatch(/not correct for this problem[^\n]*: 2x=14\./);
  });
});
