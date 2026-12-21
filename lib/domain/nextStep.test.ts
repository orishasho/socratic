import { describe, expect, it } from "vitest";
import { solutionOf } from "./equation";
import { nextStep, similarEquation, techniqueFor } from "./nextStep";

describe("nextStep", () => {
  it.each([
    ["3x+5=2x-7", "x=-12"],
    ["5x-4=2x+8", "3x=12"],
    ["3x=12", "x=4"],
    ["2x+3=11", "2x=8"],
    ["3(x-2)=x+4", "3x-6=x+4"],
    ["x/2+4=x-1", "x+8=2x-2"],
    ["12=3x", "x=4"],
  ])("%s → %s", (equation, expected) => {
    expect(nextStep(equation)).toBe(expected);
    expect(solutionOf(expected)).toBe(solutionOf(equation));
  });

  it("returns null when the equation is already solved", () => {
    expect(nextStep("x=4")).toBeNull();
  });
});

describe("techniqueFor", () => {
  it.each([
    ["3(x-2)=x+4", "expand_brackets"],
    ["x/2+4=x-1", "clear_fractions"],
    ["5x-4=2x+8", "collect_terms"],
    ["3x=12", "divide_by_coefficient"],
  ])("%s → %s", (equation, technique) => {
    expect(techniqueFor(equation)).toBe(technique);
  });
});

describe("similarEquation", () => {
  it("has the same shape and technique but different numbers and a unique Solution", () => {
    for (const equation of ["3x+5=2x-7", "5x-4=2x+8", "3x=12", "3(x-2)=x+4", "x/2+4=x-1"]) {
      const similar = similarEquation(equation);
      if (similar === null) throw new Error(`no variation for ${equation}`);
      expect(similar).not.toBe(equation);
      expect(solutionOf(similar)).not.toBeNull();
      expect(techniqueFor(similar)).toBe(techniqueFor(equation));
    }
  });
});

describe("similarEquation without a usable variation", () => {
  it("returns null instead of the original equation", () => {
    expect(similarEquation("x+x=x-x+x+x+x")).toBeNull();
  });
});
