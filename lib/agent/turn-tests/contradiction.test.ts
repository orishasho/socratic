import { describe, expect, it } from "vitest";
import { INVALID_STEP_SAFE_REPLY, SAFE_REPLY, SOLVED_SAFE_REPLY, VALID_STEP_SAFE_REPLY } from "@/lib/guardrails/guardReply";
import type { StudentInput } from "@/lib/agent/session";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const problem = { id: "p", equation: "3(x-2)=x+4", difficulty: 3 as const };
const APPROVES = "יפה, הצעד נכון. מה עכשיו?";
const DOUBTS = "כדאי לבדוק שוב את הצעד.";
const NEUTRAL = "מה השתנה בין שתי המשוואות?";

/** One turn whose drafts are given; the check answers YES to the drafts listed as contradicting. */
async function turn(input: StudentInput, drafts: string[], contradicting: string[], state = startSession(problem)) {
  const model = scriptedModel({
    tutor: drafts,
    verdictCheck: ({ instruction }) => (contradicting.some((c) => instruction.includes(c)) ? "YES" : "NO"),
  });
  const result = await takeTurn(state, input, { model });
  return { result, calls: model.calls, checks: model.calls.filter((c) => c.role === "verdictCheck") };
}
const step = (text: string): StudentInput => ({ type: "step", text });

describe("Tutor turn: the wording agrees with the Teaching Decision", () => {
  it("rejects a draft that approves an Invalid Step, and says so in the Repair", async () => {
    const { result, calls, checks } = await turn(step("3x+6=x+4"), [APPROVES, NEUTRAL], [APPROVES]);
    expect(result.reply).toBe(NEUTRAL);
    expect(result.events).toContainEqual({ type: "contradiction", attempt: 0 });
    expect(checks[0].instruction).toContain("3x+6=x+4");
    expect(checks[0].instruction).toContain("WRONG");
    expect(calls.filter((c) => c.role === "tutor")[1].instruction).toContain("3x+6=x+4 אינו נכון");
  });

  it.each([
    ["Progress", "3x-6=x+4"],
    ["a Detour", "3(x-2)+1=x+5"],
    ["a solved Problem", "x=5"],
  ])("rejects a draft that doubts a Valid Step: %s", async (_, text) => {
    const { result, calls, checks } = await turn(step(text), [DOUBTS, "כל הכבוד!"], [DOUBTS]);
    expect(result.reply).toBe("כל הכבוד!");
    expect(result.events).toContainEqual({ type: "contradiction", attempt: 0 });
    expect(checks[0].instruction).toContain("CORRECT");
    expect(calls.filter((c) => c.role === "tutor")[1].instruction).toContain(`${text} נכון`);
  });

  it("asks only about replies to a Step, once per draft", async () => {
    expect((await turn({ type: "message", text: "למה?" }, [NEUTRAL], [])).checks).toHaveLength(0);
    expect((await turn(step("3x=="), [NEUTRAL], [])).checks).toHaveLength(0);
    expect((await turn(step("3x-6=x+4"), [NEUTRAL], [])).checks).toHaveLength(1);
  });

  it("doesn't ask on a Reveal, which is about another Step", async () => {
    const stuck = { ...startSession(problem), stuckSignals: 5 };
    const { result, checks } = await turn(step("3x+6=x+4"), ["הנה הצעד הבא: 3x-6=x+4"], [], stuck);
    expect(result.replyKind).toBe("reveal");
    expect(checks).toHaveLength(0);
  });

  it("reports a leak first when a draft has both", async () => {
    const model = scriptedModel({ tutor: [APPROVES, NEUTRAL], leakCheck: ["YES", "NO"], verdictCheck: ["YES", "NO"] });
    const { events } = await takeTurn(startSession(problem), step("3x+6=x+4"), { model });
    expect(events.filter((e) => e.type === "leak_detected" || e.type === "contradiction")).toHaveLength(1);
    expect(events).toContainEqual({ type: "leak_detected", layer: "llm", attempt: 0, detail: "verbal leak" });
  });

  it.each([
    ["an Invalid Step", "3x+6=x+4", INVALID_STEP_SAFE_REPLY],
    ["Progress", "3x-6=x+4", VALID_STEP_SAFE_REPLY],
    ["a solved Problem", "x=5", SOLVED_SAFE_REPLY],
  ])("after two failed Repairs, sends a safe reply that fits %s", async (_, text, expected) => {
    const bad = [APPROVES, `${APPROVES} `, APPROVES];
    expect((await turn(step(text), bad, [APPROVES])).result.reply).toBe(expected);
  });

  it("keeps the general safe reply for a Message", async () => {
    const model = scriptedModel({ leakCheck: () => "YES" });
    expect((await takeTurn(startSession(problem), { type: "message", text: "למה?" }, { model })).reply).toBe(SAFE_REPLY);
  });
});
