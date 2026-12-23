import { describe, expect, it } from "vitest";
import { solutionOf } from "@/lib/domain/equation";
import { generateProblem } from "@/lib/domain/generator";
import type { DifficultyLevel, Problem } from "@/lib/domain/problem";
import type { StudentInput } from "@/lib/session";
import { scriptedModel } from "@/lib/model/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const question: StudentInput = { type: "message", text: "מה זה אומר להוסיף 11 לשני האגפים?" };

async function ask(problem: Problem, tutor: string[] = ["בסדר."]) {
  const model = scriptedModel({ tutor });
  const result = await takeTurn(startSession(problem), question, { model });
  const event = result.events.find((e) => e.type === "explanation_example");
  const instructions = model.calls.filter((c) => c.role === "tutor").map((c) => c.instruction);
  return { result, instructions, example: event?.type === "explanation_example" ? event.equation : undefined };
}

describe("Tutor turn: the example in an explanation", () => {
  // In a real eval the Tutor explained with x+3=7, which has this Problem's Solution, and ended up with the safe reply.
  const problem: Problem = { id: "p", equation: "2x+11=8x-13", difficulty: 2 };

  it("gives the model one example, and tells it to use no other", async () => {
    const { example, instructions } = await ask(problem);
    expect(example).toBeDefined();
    expect(instructions[0]).toContain(example);
    expect(instructions[0]).toContain("רק בדוגמה הזאת");
  });

  it("accepts an explanation that solves the example", async () => {
    const { example } = await ask(problem);
    const draft = `למשל, במשוואה ${example} הפתרון הוא x=${solutionOf(example!)}.`;
    const { result } = await ask(problem, [draft]);
    expect(result.reply).toBe(draft);
  });

  it("still rejects an example that shares the Problem's Solution", async () => {
    const { result } = await ask(problem, ["למשל, במשוואה x+3=7 מוסיפים 2 לשני האגפים.", "בסדר."]);
    expect(result.events).toContainEqual(expect.objectContaining({ type: "leak_detected", detail: "x+3=7" }));
  });

  it("never picks an example with the Problem's Solution, at any Difficulty Level", async () => {
    for (const level of [1, 2, 3] as DifficultyLevel[]) {
      for (let seed = 1; seed <= 25; seed++) {
        const generated = generateProblem(level, seed);
        const { example } = await ask(generated);
        expect(example, generated.equation).toBeDefined();
        expect(solutionOf(example!), generated.equation).not.toBe(solutionOf(generated.equation));
      }
    }
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])("still rejects the bare Solution %i next to the example", async (x) => {
    for (const equation of [`5x+9=${5 * x + 9}`, `8x+9=6x+${2 * x + 9}`, `4(x+6)=${4 * x + 24}`, `x/2+20=x+${20 - x / 2}`]) {
      if (equation.match(/\d+/g)!.includes(String(x))) continue; // the Student can already see this number
      const { result } = await ask({ id: "p", equation, difficulty: 2 }, [`התשובה היא ${x}`, "בסדר."]);
      expect(result.reply, equation).toBe("בסדר.");
    }
  });

  it("shows the technique the Student needs now", async () => {
    expect((await ask({ id: "p", equation: "3(x-2)=x+4", difficulty: 3 })).example).toContain("(");
    expect((await ask({ id: "p", equation: "x/2+4=x-1", difficulty: 3 })).example).toContain("/");
  });
});
