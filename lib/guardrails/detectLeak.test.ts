import { describe, expect, it } from "vitest";
import { detectLeak } from "./detectLeak";
import { extractEquations } from "@/lib/domain/readMath";

const context = {
  solution: -12,
  currentEquation: "3x+5=2x-7",
  reachedSteps: ["3x+5=2x-7"],
  allowedEquations: [],
};

describe("extractEquations", () => {
  it("finds equations embedded in Hebrew text, with spaces and unicode minus", () => {
    expect(extractEquations("אם נעביר אגף נקבל 3x = 2x − 12, נכון?")).toEqual(["3x=2x-12"]);
    expect(extractEquations("הצעד הבא: x=-12. מעולה!")).toEqual(["x=-12"]);
  });

  it("ignores text without equations", () => {
    expect(extractEquations("בואו נחשוב מה המטרה שלנו")).toEqual([]);
  });
});

describe("detectLeak", () => {
  it("flags the Solution written as an equation", () => {
    expect(detectLeak("הפתרון הוא x = -12", context)).toMatchObject({ leaked: true });
  });

  it("flags a valid Step the Student has not reached", () => {
    expect(detectLeak("נסו לכתוב 3x=2x-12", context)).toMatchObject({ leaked: true });
  });

  it("flags the Solution's value on its own", () => {
    expect(detectLeak("אולי כדאי לבדוק את -12?", context)).toMatchObject({ leaked: true });
  });

  it("allows restating the current equation and earlier Reached Steps", () => {
    expect(detectLeak("נסתכל שוב על 3x+5=2x-7", context)).toEqual({ leaked: false });
  });

  it("allows equations with a different Solution, like a worked example", () => {
    expect(detectLeak("למשל ב-4x+6=3x-1 נקבל x=-7", context)).toEqual({ leaked: false });
  });

  it("allows an explicitly allowed equation such as the revealed Step", () => {
    const reveal = { ...context, allowedEquations: ["x=-12"] };
    expect(detectLeak("הצעד הבא הוא x=-12", reveal)).toEqual({ leaked: false });
  });

  it("allows the Solution's value once the Student has reached it", () => {
    const solved = { ...context, reachedSteps: ["3x+5=2x-7", "x=-12"] };
    expect(detectLeak("כל הכבוד! x=-12 נכון.", solved)).toEqual({ leaked: false });
  });

  it("doesn't flag a number that already appears in the current equation", () => {
    const c = { solution: 4, currentEquation: "2x+4=12", reachedSteps: ["2x+4=12"], allowedEquations: [] };
    expect(detectLeak("מה נעשה עם ה-4 שבצד שמאל?", c)).toEqual({ leaked: false });
  });
});

describe("detectLeak: bare numbers after the Solution's digits appear", () => {
  it("still flags the signed Solution when only its absolute value is in a Reached Step", () => {
    const reached = { ...context, currentEquation: "3x=2x-12", reachedSteps: ["3x+5=2x-7", "3x=2x-12"] };
    expect(detectLeak("כדאי לנסות את -12", reached)).toMatchObject({ leaked: true });
  });

  it("doesn't flag restating the current equation that contains the Solution's value", () => {
    const c = { solution: 12, currentEquation: "3x=2x+12", reachedSteps: ["3x=2x+12"], allowedEquations: [] };
    expect(detectLeak("נסתכל על 3x=2x+12", c)).toEqual({ leaked: false });
  });
});

describe("detectLeak: numbers inside other calculations (seen in real evals)", () => {
  const c = (solution: number, currentEquation: string) => ({
    solution,
    currentEquation,
    reachedSteps: [currentEquation],
    allowedEquations: [],
  });

  it.each([
    ["an example whose terms include the Solution", "למשל, במשוואה 2x+1=7 אם נציב x=3 נקבל 2·3+1=7.", c(1, "6x+10=16")],
    ["a spaced expression containing the Solution", "נסתכל על 3x + 5 ונחשוב", c(5, "2x=10")],
    ["an expression whose coefficients include the Solution", "כמו ש-5x-3x נותן 2x", c(5, "-1=4x-11-2x")],
  ])("doesn't flag %s", (_case, text, context) => {
    expect(detectLeak(text, context)).toEqual({ leaked: false });
  });

  it.each([
    ["the Solution on its own", "התשובה היא 5", c(5, "2x=10")],
    ["a calculation that ends in the Solution", "נחשב: 10/2=5", c(5, "2x=10")],
    ["a chained calculation for x", "כלומר x=10/2=5", c(5, "2x=10")],
    ["the Solution right after x", "הערך של x 5", c(5, "2x=10")],
    ["a negative Solution with the minus typed after it", "התשובה היא 40-", c(-40, "-4x=160")],
  ])("still flags %s", (_case, text, context) => {
    expect(detectLeak(text, context)).toMatchObject({ leaked: true });
  });
});
