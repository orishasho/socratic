import { describe, expect, it } from "vitest";
import { solutionOf } from "./equation";
import { techniqueFor } from "./nextStep";
import { generateProblem, problemFromId } from "./generator";

describe("generateProblem", () => {
  it.each([1, 2, 3] as const)("gives every Difficulty Level %s Problem a unique integer Solution", (difficulty) => {
    for (let seed = 0; seed < 300; seed++) {
      const problem = generateProblem(difficulty, seed);
      const solution = solutionOf(problem.equation);
      expect(solution, problem.equation).not.toBeNull();
      expect(Number.isInteger(solution), problem.equation).toBe(true);
      expect(problem.difficulty).toBe(difficulty);
    }
  });

  it("is reproducible from a seed", () => {
    expect(generateProblem(2, 42)).toEqual(generateProblem(2, 42));
    expect(generateProblem(2, 42).equation).not.toBe(generateProblem(2, 43).equation);
  });

  it("matches the shape of each Difficulty Level", () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(generateProblem(1, seed).equation.split("=")[1]).not.toContain("x");
      const both = generateProblem(2, seed).equation.split("=");
      expect(both[0]).toContain("x");
      expect(both[1]).toContain("x");
      expect(["expand_brackets", "clear_fractions"]).toContain(techniqueFor(generateProblem(3, seed).equation));
    }
  });
});

describe("problemFromId", () => {
  it("rebuilds a generated Problem from its id", () => {
    const problem = generateProblem(3, 7);
    expect(problemFromId(problem.id)).toEqual(problem);
  });

  it("returns null for an unknown id", () => {
    expect(problemFromId("nope")).toBeNull();
  });
});
