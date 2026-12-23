import { describe, expect, it } from "vitest";
import { generateProblem } from "./generator";
import { isMath } from "./mathText";
import { EXAMPLE_EQUATION } from "./practice";
import { DEMO_PROBLEMS } from "./demoProblems";
import { solutionOf } from "./solution";
import { classifyStep } from "./step";

describe("the example equation in the input field", () => {
  const problems = [
    ...DEMO_PROBLEMS,
    ...([1, 2, 3] as const).flatMap((level) => Array.from({ length: 300 }, (_, seed) => generateProblem(level, seed))),
  ];

  it("is an equation the app can read", () => {
    expect(isMath(EXAMPLE_EQUATION)).toBe(true);
    expect(solutionOf(EXAMPLE_EQUATION)).not.toBeNull();
  });

  it("is never a Valid Step of a Problem, so it gives nothing away", () => {
    expect(problems.filter((p) => classifyStep(EXAMPLE_EQUATION, solutionOf(p.equation)!).kind !== "invalid")).toEqual([]);
  });
});
