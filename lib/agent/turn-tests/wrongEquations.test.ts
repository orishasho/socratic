import { describe, expect, it } from "vitest";
import { checkReply } from "@/lib/guardrails/guardReply";
import { SAFE_REPLY } from "@/lib/guardrails/safeReplies";
import type { StudentInput } from "@/lib/session";
import { scriptedModel } from "@/lib/model/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const problem = { id: "p", equation: "2x+11=8x-13", difficulty: 2 as const }; // Solution: 4
const question: StudentInput = { type: "message", text: "מה זה אגף?" };

async function reply(draft: string, input = question, state = startSession(problem)) {
  const model = scriptedModel({ tutor: [draft, "בסדר."] });
  return { model, result: await takeTurn(state, input, { model }) };
}

describe("Tutor turn: wrong equations", () => {
  it("regenerates a draft whose example doesn't add up, and names the equation in the feedback", async () => {
    const { model, result } = await reply("למשל, מ-2x+1=7 מקבלים 2x=6 ואז x=4.5");
    expect(result.reply).toBe("בסדר.");
    expect(result.events).toContainEqual({ type: "wrong_equation", attempt: 0, detail: "x=4.5" });
    expect(result.events.some((e) => e.type === "leak_detected")).toBe(false);
    expect(model.calls.filter((c) => c.role === "tutor")[1].instruction).toContain("x=4.5");
  });

  it.each([
    ["false arithmetic", "כי 2·3+1=8"],
    ["a wrong value for x", "אז x=7"],
  ])("regenerates a draft with %s", async (_case, draft) => {
    expect((await reply(draft)).result.reply).toBe("בסדר.");
  });

  it("shares the limit of 2 Repairs, then sends the safe reply", async () => {
    const model = scriptedModel({ tutor: () => "אז x=7" });
    const result = await takeTurn(startSession(problem), question, { model });
    expect(result.reply).toBe(SAFE_REPLY);
    expect(result.rejectedDrafts).toHaveLength(3);
  });

  it.each([
    ["a consistent example", "למשל, ב-2x+1=7 מקבלים 2x=6."],
    ["true arithmetic", "למשל, 2·3+1=7."],
    ["a value to substitute", "נסו להציב x=1 בשני האגפים."],
    ["a value after כש", "כש-x=10 מקבלים 5·10=50. מה עכשיו?"],
    ["a value after אם", "מה קורה באגף שמאל אם x=1?"],
    ["a value given only as an illustration", '"לבד" אומר שאין מספרים לידו, כמו x=5 למשל.'],
  ])("accepts %s", async (_case, draft) => {
    expect((await reply(draft)).result.reply).toBe(draft);
  });

  it("accepts recalling an example from an earlier reply", async () => {
    const start = startSession(problem);
    const state = { ...start, transcript: [{ from: "tutor" as const, text: "למשל, x/2+1=5 הופך ל-x+2=10." }] };
    const draft = "קודם ראינו ש-x/2+1=5 הופך ל-x+2=10. עכשיו, ב-3x+1=x+7 נעשה דבר דומה.";
    expect((await reply(draft, question, state)).result.reply).toBe(draft);
  });

  it("accepts quoting the Student's Invalid Step", async () => {
    const draft = "השוו בין 2x+11=8x-13 לבין 11=6x+13: מה השתנה?";
    const { result } = await reply(draft, { type: "step", text: "11=6x+13" });
    expect(result.reply).toBe(draft);
  });
});

describe("Tutor turn: re-checking the delivered reply for the evals", () => {
  // The Worked Example of this turn is 3x+1=x+7, so its Solution is 3. The Solution of x+2=10 is 8.
  const example = "x+2=10";

  it("counts a wrong example, even when the delivered reply contains it", async () => {
    const { result } = await reply(`למשל, ${example}.`);
    expect(result.reply).toContain(example);

    // It would be excused if this turn's reply counted as an earlier one.
    const check = checkReply(`ב-3x+1=x+7 יש x בשני האגפים, וגם ב-${example}.`, result.replyContext);

    expect(check.incorrect).toEqual([example]);
  });

  it("finds an Answer Leak", async () => {
    const { result } = await reply("בסדר.");
    expect(checkReply("אז x=4", result.replyContext).leaked).toBe(true);
    expect(checkReply(result.reply, result.replyContext).leaked).toBe(false);
  });
});

describe("Tutor turn: a Hebrew prefix right before a negative equation", () => {
  const stuck: StudentInput = { type: "message", text: "לא יודע" };

  // From a real eval: "מ-27=8x+136" means "from -27=8x+136".
  it("accepts a correct example written that way", async () => {
    const draft = "בדוגמה, מ-27=8x+136 מגיעים ל-8x=163.";
    const model = scriptedModel({ classifier: () => "stuck", tutor: () => draft });
    let state = startSession({ id: "p", equation: "-25=4x+135", difficulty: 2 });
    let result;
    for (let i = 0; i < 4; i++) {
      result = await takeTurn(state, stuck, { model });
      state = result.state;
    }
    expect(result!.reply).toBe(draft);
  });

  it("still catches an unreached Step written that way", async () => {
    const { result } = await reply("מגיעים ל-6x=-24");
    expect(result.events).toContainEqual(expect.objectContaining({ type: "leak_detected", layer: "deterministic" }));
  });
});
