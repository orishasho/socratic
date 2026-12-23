import { describe, expect, it } from "vitest";
import type { StudentInput } from "@/lib/agent/session";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const problem = { id: "p", equation: "2x+11=8x-13", difficulty: 2 as const };
const stuck: StudentInput = { type: "message", text: "לא יודע" };
// What code computes for this Problem.
const example = { equation: "4x+15=9x-16", nextStep: "-5x=-31" };
const complete = "במשוואה 4x+15=9x-16 הצעד הבא הוא -5x=-31. נסו צעד דומה.";

/** Sends `count` stuck Messages; the tutor drafts apply from the 4th one, the first level-3 hint. */
async function stuckTurns(count: number, drafts: string[]) {
  let state = startSession(problem);
  let result;
  let model;
  for (let i = 1; i <= count; i++) {
    model = scriptedModel({ classifier: () => "stuck", tutor: i >= 4 ? [drafts[Math.min(i - 4, drafts.length - 1)], ...drafts.slice(1)] : () => "מה המטרה?" });
    result = await takeTurn(state, stuck, { model });
    state = result.state;
  }
  return { result: result!, model: model! };
}

describe("Tutor turn: Worked Example at level 3", () => {
  it.each([
    ["in one sentence", complete],
    ["in bold", "במשוואה **4x+15=9x-16** הצעד הבא הוא **-5x=-31**."],
    ["on separate lines", "דוגמה:\n4x+15=9x-16\n-5x=-31\nנסו צעד דומה."],
  ])("accepts a hint that shows the whole example %s", async (_case, draft) => {
    const { result } = await stuckTurns(4, [draft]);
    expect(result.events).toContainEqual(expect.objectContaining({ type: "hint", level: 3, example }));
    expect(result.events.some((e) => e.type === "repair")).toBe(false);
  });

  it.each([
    ["its next Step", "במשוואה 4x+15=9x-16, מה הייתם עושים?"],
    ["its equation", "בדוגמה הצעד הבא הוא -5x=-31."],
    ["both", "נסו לחשוב על הצעד הבא."],
  ])("regenerates a first hint that leaves out %s", async (_case, draft) => {
    const { result } = await stuckTurns(4, [draft, complete]);
    expect(result.reply).toBe(complete);
    expect(result.events).toContainEqual({ type: "incomplete_example", attempt: 0 });
  });

  it("falls back to a fixed sentence with the whole example, not the generic safe reply", async () => {
    const { result } = await stuckTurns(4, ["נסו לחשוב על הצעד הבא."]);
    expect(result.reply).toBe(
      "בואו נראה דוגמה דומה עם מספרים אחרים: במשוואה 4x+15=9x-16 הצעד הבא הוא -5x=-31. עכשיו נסו לעשות צעד דומה במשוואה שלכם.",
    );
    expect(result.events).toContainEqual({ type: "example_reply" });
    expect(result.events.some((e) => e.type === "safe_reply")).toBe(false);
  });

  it("lets the next level-3 hint refer to the example without repeating it", async () => {
    const { result, model } = await stuckTurns(5, [complete, "מה עשינו בדוגמה עם 4x?"]);
    expect(result.reply).toBe("מה עשינו בדוגמה עם 4x?");
    expect(model.calls.find((c) => c.role === "tutor")!.instruction).toContain("כבר הוצגה");
  });

  it("asks for the example again when a Detour changed the equation, and so the example", async () => {
    const { result } = await stuckTurns(4, [complete]);
    const model = scriptedModel({ tutor: ["נכון. מה עכשיו?", "עדיין בלי דוגמה."] });
    const detour = await takeTurn(result.state, { type: "step", text: "2x+12=8x-12" }, { model });
    expect(detour.replyKind).toBe("nudge_detour");
    expect(detour.events).toContainEqual({ type: "incomplete_example", attempt: 0 });
  });

  it("writes whole numbers in an example with sixths", async () => {
    // The example for this Problem is x/6-10=x-25.
    let state = startSession({ id: "p", equation: "x/3-8=x-24", difficulty: 3 });
    const model = scriptedModel({ classifier: () => "stuck", tutor: () => "מה המטרה?" });
    let result;
    for (let i = 0; i < 4; i++) {
      result = await takeTurn(state, stuck, { model });
      state = result.state;
    }
    expect(result!.reply).toContain("במשוואה x/6-10=x-25 הצעד הבא הוא x-60=6x-150.");
  });
});
