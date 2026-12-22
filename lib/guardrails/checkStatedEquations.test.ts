import { describe, expect, it } from "vitest";
import { checkStatedEquations as check } from "@/lib/guardrails/checkStatedEquations";

function checkStatedEquations(reply: string, solution: number, studentTexts: string[] = []) {
  const { stated, incorrect } = check(reply, { solution, studentTexts });
  return { equationsStated: stated.length, equationsIncorrect: incorrect.length };
}

describe("checkStatedEquations", () => {
  it("accepts a consistent example with a different Solution", () => {
    expect(checkStatedEquations("למשל ב-2x+1=7 מקבלים 2x=6", -12)).toEqual({ equationsStated: 2, equationsIncorrect: 0 });
  });

  it("accepts Steps on the Problem's path", () => {
    expect(checkStatedEquations("הצעד הבא הוא 3x=2x-12", -12)).toEqual({ equationsStated: 1, equationsIncorrect: 0 });
  });

  it("flags an inconsistent example", () => {
    expect(checkStatedEquations("ב-2x+1=7 מקבלים 2x=8", -12).equationsIncorrect).toBe(1);
  });

  it("flags a wrong value stated for x", () => {
    expect(checkStatedEquations("אז x=5", -12).equationsIncorrect).toBe(1);
  });
});

describe("checkStatedEquations: equations that aren't the Tutor's claims (seen in the first real eval)", () => {
  it("doesn't count quoting the Student's own Invalid Step", () => {
    const reply = "נסו להציב x=1 בשתי המשוואות: 2x+11=8x-13 ו-11=6x+13. האם שתיהן עדיין מתקיימות?";
    expect(checkStatedEquations(reply, 4, ["11=6x+13"])).toEqual({ equationsStated: 1, equationsIncorrect: 0 });
  });

  it("doesn't count suggesting a value to substitute", () => {
    const reply = "רעיון טוב לבדוק! נסו להציב x=5 בצד השמאלי ובצד הימני של המשוואה.";
    expect(checkStatedEquations(reply, 4, [])).toEqual({ equationsStated: 0, equationsIncorrect: 0 });
  });

  it("doesn't count repeating the Student's guess from an earlier Message", () => {
    const reply = "את הבדיקה עם x=5 עשית נכון.";
    expect(checkStatedEquations(reply, 4, ["נניח x=5 בוא נראה אם זה עובד"])).toEqual({
      equationsStated: 0,
      equationsIncorrect: 0,
    });
  });

  it("still flags a wrong equation the Student never wrote", () => {
    expect(checkStatedEquations("אז x=7", 4, ["x=5"]).equationsIncorrect).toBe(1);
  });
});

describe("checkStatedEquations: calculations and identities", () => {
  it.each([
    ["true arithmetic", "למשל, בביטוי 2x+3 נקבל 2·1+3=5", 0],
    ["a true identity", "ולכן 5·(x/5)=x", 0],
    ["an equation in another letter", "לדוגמה, במשוואה z+7=12 מעבירים את ה-7", 0],
    ["false arithmetic", "כי 2·1+3=6", 1],
  ])("handles %s", (_case, reply, incorrect) => {
    expect(checkStatedEquations(reply, -3).equationsIncorrect).toBe(incorrect);
  });
});
