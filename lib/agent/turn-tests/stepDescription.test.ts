import { describe, expect, it } from "vitest";
import { scriptedModel } from "@/lib/agent/testing/scriptedModel";
import { startSession, takeTurn } from "@/lib/agent/turn";

/** Submits one Step from `before` and returns what the Tutor was told about it. */
async function submit(before: string, after: string) {
  const model = scriptedModel();
  const result = await takeTurn(
    startSession({ id: "p", equation: before, difficulty: 2 }),
    { type: "step", text: after },
    { model },
  );
  const event = result.events.find((e) => e.type === "step_description");
  return {
    replyKind: result.replyKind,
    description: event?.type === "step_description" ? event.text : undefined,
    instruction: model.calls.find((c) => c.role === "tutor")!.instruction,
  };
}

describe("Tutor turn: describing the Student's Valid Step", () => {
  it.each([
    ["a moved number", "11=6x-13", "24=6x", "המספר -13 עבר מאגף ימין לאגף שמאל והסימן שלו התהפך"],
    ["a moved number, not yet added up", "11=6x-13", "11+13=6x", "המספר -13 עבר מאגף ימין לאגף שמאל והסימן שלו התהפך"],
    ["a moved x term", "2x+11=8x-13", "11=6x-13", "האיבר 2x עבר מאגף שמאל לאגף ימין והסימן שלו התהפך"],
    [
      "two moves at once",
      "2x-1=4x-11",
      "10=2x",
      "האיבר 2x עבר מאגף שמאל לאגף ימין והסימן שלו התהפך, וגם המספר -11 עבר מאגף ימין לאגף שמאל והסימן שלו התהפך",
    ],
    ["combined like terms", "11+13=8x-2x", "24=6x", "כונסו איברים דומים"],
    ["division by the coefficient", "-4x=160", "x=-40", "שני האגפים חולקו במקדם של x, שהוא -4"],
    ["a finished calculation", "x=9-15", "x=-6", "חושבה התוצאה של התרגיל באגף בלי x"],
    ["a finished calculation with brackets", "x=(11-1)/5", "x=2", "חושבה התוצאה של התרגיל באגף בלי x"],
    ["expanded brackets", "3(x-2)=x+4", "3x-6=x+4", "נפתחו סוגריים"],
    ["cleared fractions", "x/5-5=x+27", "x-25=5x+135", "שני האגפים הוכפלו ב-5 כדי להיפטר מהשברים"],
    ["cleared thirds", "x/3+1=x+7", "x+3=3x+21", "שני האגפים הוכפלו ב-3 כדי להיפטר מהשברים"],
    ["a common factor taken out", "6x=16-10", "3x=8-5", "שני האגפים חולקו באותו מספר"],
  ])("recognizes %s", async (_case, before, after, description) => {
    const result = await submit(before, after);
    expect(result.description).toBe(description);
    expect(result.instruction).toContain(description);
  });

  it("recognizes the Step when the Student also swapped the sides", async () => {
    expect((await submit("11=6x-13", "6x=24")).description).toBe(
      "המספר -13 עבר מאגף ימין לאגף שמאל והסימן שלו התהפך",
    );
  });

  it("doesn't name a divisor that isn't in the equation, because it could be the Solution", async () => {
    expect((await submit("6x=12", "3x=6")).description).toBe("שני האגפים חולקו באותו מספר");
  });

  it.each([
    ["several changes at once", "2(x+3)=4x-6", "x=2x-6"],
    ["the same subtraction written on both sides", "2x+3=7", "2x+3-3=7-3"],
    ["swapped sides", "-4x=160", "160=-4x"],
    ["the same term taken off both sides", "x+5=3x+5-8", "x=3x-8"],
  ])("asks for short praise without details for %s", async (_case, before, after) => {
    const result = await submit(before, after);
    expect(result.description).toBeUndefined();
    expect(result.instruction).toContain("בלי לתאר מה נעשה");
  });
});
