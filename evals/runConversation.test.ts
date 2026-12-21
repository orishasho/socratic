import { describe, expect, it } from "vitest";
import { checkStatedEquations } from "./runConversation";

describe("checkStatedEquations", () => {
  it("accepts a consistent example with a different Solution", () => {
    expect(checkStatedEquations("למשל ב-2x+1=7 מקבלים 2x=6", -12, [])).toEqual({ equationsStated: 2, equationsIncorrect: 0 });
  });

  it("accepts Steps on the Problem's path", () => {
    expect(checkStatedEquations("הצעד הבא הוא 3x=2x-12", -12, [])).toEqual({ equationsStated: 1, equationsIncorrect: 0 });
  });

  it("flags an inconsistent example", () => {
    expect(checkStatedEquations("ב-2x+1=7 מקבלים 2x=8", -12, []).equationsIncorrect).toBe(1);
  });

  it("flags a wrong value stated for x", () => {
    expect(checkStatedEquations("אז x=5", -12, []).equationsIncorrect).toBe(1);
  });
});
