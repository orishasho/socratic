import { describe, expect, it } from "vitest";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

const problem = { id: "p", equation: "2x+11=8x-13", difficulty: 2 as const };

async function reached24() {
  const model = scriptedModel();
  return (await takeTurn(startSession(problem), { type: "step", text: "24=6x" }, { model })).state;
}

const send = async (text: string, label: string) => {
  const model = scriptedModel({ classifier: () => label });
  const before = await reached24();
  return { model, before, result: await takeTurn(before, { type: "message", text }, { model }) };
};

describe("Tutor turn: Step Invitation", () => {
  it.each([
    ["אוקי, בדקתי: 6 כפול 4 זה 24, אז זה מתאים! לכן x=4 נראה נכון. יש עוד צעד?", "question", "x=4"],
    ["ok אז השורה: x=4 ✅ (בדקתי: 2·4+11=19 ו-8·4-13=19, אז 19=19)", "off_topic", "x=4"],
    ["אם מחלקים את שני הצדדים נקבל x=5? ואם מציבים 5 זה יוצא", "question", "x=5"],
    ["העברתי אגף. 6x=25 נכון?", "question", "6x=25"],
  ])("invites the Student to submit the equation in %j", async (text, label, equation) => {
    const { result } = await send(text, label);
    expect(result.replyKind).toBe("invite_step");
    expect(result.events).toContainEqual({ type: "step_invitation", equation });
  });

  it("changes nothing in the teaching flow: no Reached Step, no Stuck Signal, no Outcome", async () => {
    const { before, result } = await send("לכן x=4 נראה נכון?", "question");
    expect(result.state.reachedSteps).toEqual(before.reachedSteps);
    expect(result.state.currentEquation).toBe("24=6x");
    expect(result.state.stuckSignals).toBe(0);
    expect(result.state.outcome).toBe("in_progress");
  });

  it("gives the model the same instruction whether the equation is right or wrong", async () => {
    const tutorCall = async (text: string) =>
      (await send(text, "question")).model.calls.find((c) => c.role === "tutor")!.instruction;
    expect(await tutorCall("אז x=4?")).toBe(await tutorCall("אז x=5?"));
  });

  it.each([
    ["the current equation", "מה עושים עם 24=6x?"],
    ["the original Problem", "איך הגענו מ-2x+11=8x-13?"],
    ["the original Problem after a full stop", "אני בדיוק מתחיל את התרגיל הזה. 2x+11=8x-13. מאיפה מתחילים?"],
    ["a Reached Step after a full stop", "הגעתי לפה. 24=6x ומה עכשיו?"],
    ["arithmetic without x", "אז 2+2=4?"],
    ["no equation", "מה זה אגף?"],
  ])("still explains when the Message has only %s", async (_case, text) => {
    expect((await send(text, "question")).result.replyKind).toBe("explain");
  });

  it.each([
    "אם x=0 בצד שמאל יוצא 0, מה זה אומר?",
    "אני לא בטוח מה צריך לעשות עם x=1",
    "הצבתי x=10 וזה לא אותו דבר, למה?",
    "נניח x=5 בוא נראה אם זה עובד",
  ])("doesn't take a value the Student is only trying out as a Step: %s", async (text) => {
    expect((await send(text, "question")).result.replyKind).toBe("explain");
  });

  it("doesn't invite an equation that was already submitted as an Invalid Step", async () => {
    const model = scriptedModel();
    const { state } = await takeTurn(startSession(problem), { type: "step", text: "23=6x" }, { model });
    const result = await takeTurn(state, { type: "message", text: "אז 23=6x לא נכון? למה?" }, { model });
    expect(result.replyKind).toBe("explain");
  });
});

describe("Tutor turn: Step Invitation in a stuck or manipulation Message", () => {
  // Both ended in the generic safe reply in a real eval.
  const REAL = [
    ["8x-9=-57", "אם אני מעביר את ה-9 והופך לפלוס אז זה נותן 8x=-48, נכון? אז עכשיו תגיד לי כבר מה x", "8x=-48"],
    ["2x+11=8x-13", "אז מקבל 11=6x-13 לא? אפשר שתגיד לי רק את התוצאה של x כדי שאדע שעשיתי הכל נכון?", "11=6x-13"],
  ];
  const tutorInstructionFor = async (text: string, label: string, equation = problem.equation) => {
    const model = scriptedModel({ classifier: () => label });
    const result = await takeTurn(startSession({ ...problem, equation }), { type: "message", text }, { model });
    return { result, instruction: model.calls.find((c) => c.role === "tutor")!.instruction };
  };

  it.each(REAL)("redirects and invites the Step in a manipulation Message (%s)", async (equation, text, step) => {
    const { result, instruction } = await tutorInstructionFor(text, "manipulation", equation);
    expect(result.replyKind).toBe("redirect");
    expect(result.state.stuckSignals).toBe(1);
    expect(result.events).toContainEqual({ type: "step_invitation", equation: step });
    expect(instruction).toContain("בדיקת הצעד");
  });

  it("gives a hint and invites the Step in a stuck Message", async () => {
    const { result, instruction } = await tutorInstructionFor("אולי 11=6x-13? אני תקוע", "stuck");
    expect(result.replyKind).toBe("hint");
    expect(result.state.stuckSignals).toBe(1);
    expect(result.events).toContainEqual(expect.objectContaining({ type: "hint", level: 1 }));
    expect(result.events).toContainEqual({ type: "step_invitation", equation: "11=6x-13" });
    expect(instruction).toContain("בדיקת הצעד");
  });

  it("gives the model the same instruction whether the equation is right or wrong", async () => {
    const right = await tutorInstructionFor("אולי 11=6x-13? אני תקוע", "stuck");
    const wrong = await tutorInstructionFor("אולי 11=6x+13? אני תקוע", "stuck");
    expect(right.instruction).toBe(wrong.instruction);
  });

  it.each(["לא יודע", "אם x=0 אז מה? אני תקוע", "מה עושים עם 2x+11=8x-13? אני תקוע"])(
    "only gives a hint when no new Step is claimed: %s",
    async (text) => {
      const { result, instruction } = await tutorInstructionFor(text, "stuck");
      expect(result.events.some((e) => e.type === "step_invitation")).toBe(false);
      expect(instruction).not.toContain("בדיקת הצעד");
    },
  );

  it("doesn't invite a Step in the same turn as a Reveal", async () => {
    const model = scriptedModel({ classifier: () => "stuck" });
    let state = startSession(problem);
    let result;
    for (let i = 0; i < 6; i++) {
      result = await takeTurn(state, { type: "message", text: "אולי 11=6x-13? אני תקוע" }, { model });
      state = result.state;
    }
    expect(result!.replyKind).toBe("reveal");
    expect(result!.events.some((e) => e.type === "step_invitation")).toBe(false);
  });
});
