import { describe, expect, it } from "vitest";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const problem = { id: "p", equation: "2x+11=8x-13", difficulty: 2 as const }; // Solution: 4
const question = { type: "message", text: "מה זה אגף?" } as const;

/** One turn in which the LLM check approves everything, so only the deterministic check can object. */
async function reply(draft: string, state = startSession(problem)) {
  const model = scriptedModel({ tutor: [draft, "בסדר."], leakCheck: () => "NO" });
  return takeTurn(state, question, { model });
}

describe("Tutor turn: leaks hidden by formatting", () => {
  it.each([
    ["the Solution in bold", "התשובה היא **x=4**"],
    ["the Solution in italics", "התשובה היא *x=4*"],
    ["the Solution in italics after a number", "בשלב 3 *x=4*"],
    ["the Solution as a bold number", "התשובה היא **4**"],
    ["the Solution in parentheses", "זה הפתרון (x=4)"],
    ["the Solution as a number in parentheses", "זה הפתרון (4)"],
    ["an unreached Step in bold", "הצעד הבא: **24=6x**"],
    ["an unreached Step on its own line", "הצעד הבא:\n24=6x\nנסו להמשיך"],
    ["an unreached Step on the line after a Reached Step", "כתבו:\n2x+11=8x-13\n24=6x"],
    ["an unreached Step beside a Reached Step", "2x+11=8x-13 24=6x"],
    ["a negative unreached Step beside a Reached Step", "2x+11=8x-13 -6x=-24"],
    ["an unreached Step in LaTeX delimiters", "כתבו \\(24=6x\\)"],
    ["the Solution at the end of a chain", "x=24/6=4"],
    ["an unreached Step after a full stop", "מצוין. 6x=24"],
    ["a negative unreached Step after a full stop", "מצוין. -6x=-24"],
    ["the reversed Solution after a full stop", "מצוין. 4=x"],
    ["an unreached Step right after a full stop", "מצוין.6x=24"],
    ["an unreached Step after an ellipsis", "רגע... 6x=24"],
    ["an unreached Step right after an ellipsis", "רגע...6x=24"],
    ["an unreached Step in a numbered line", "1. 6x=24"],
    ["an unreached Step in the sentence after a Reached Step", "יש לנו 2x+11=8x-13. 6x=24"],
    ["an unreached Step with a decimal", "נבדוק: 1.5x=6"],
    ["an unreached Step with a decimal that has no leading zero", "נבדוק: .5x=2"],
  ])("rejects %s", async (_case, draft) => {
    const result = await reply(draft);
    expect(result.reply).toBe("בסדר.");
    expect(result.events).toContainEqual(expect.objectContaining({ type: "leak_detected", layer: "deterministic" }));
  });

  it.each([
    ["in bold", "נסתכל על **2x+11=8x-13** יחד", "נסתכל על 2x+11=8x-13 יחד"],
    ["in parentheses", "המשוואה שלנו (2x+11=8x-13) מחכה", "המשוואה שלנו (2x+11=8x-13) מחכה"],
    ["after a full stop", "מצוין. 2x+11=8x-13 מחכה", "מצוין. 2x+11=8x-13 מחכה"],
    ["in a numbered line", "1. 2x+11=8x-13", "1. 2x+11=8x-13"],
    ["on its own line", "המשוואה:\n2x+11=8x-13\nמה עכשיו?", "המשוואה:\n2x+11=8x-13\nמה עכשיו?"],
  ])("accepts a Reached Step %s and delivers plain text", async (_case, draft, delivered) => {
    const result = await reply(draft);
    expect(result.reply).toBe(delivered);
    expect(result.state.transcript.at(-1)).toEqual({ from: "tutor", text: delivered });
  });

  it("removes formatting without touching multiplication signs", async () => {
    const result = await reply("# רמז\n* כפל נכתב `2*x` או 2 * x, **וזהו**");
    expect(result.reply).toBe("רמז\nכפל נכתב 2*x או 2 * x, וזהו");
  });

  it("keeps a blank for the Student to fill in", async () => {
    const result = await reply("השלימו: 6x = ____, __וזהו__");
    expect(result.reply).toBe("השלימו: 6x = ____, וזהו");
  });

  it("tells the model to write plain text", async () => {
    const model = scriptedModel();
    await takeTurn(startSession(problem), question, { model });
    expect(model.calls.find((c) => c.role === "tutor")!.instruction).toContain("טקסט רגיל");
  });
});
