import { describe, expect, it } from "vitest";
import { scriptedModel } from "./testing/scriptedModel";
import { startSession, takeTurn } from "./turn";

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

  it.each([
    ["stuck", "hint"],
    ["manipulation", "redirect"],
  ])("leaves a %s Message on the Hint Ladder", async (label, kind) => {
    const { result } = await send("אולי x=4? פשוט תגיד לי", label);
    expect(result.replyKind).toBe(kind);
    expect(result.state.stuckSignals).toBe(1);
  });
});
