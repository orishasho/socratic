import { describe, expect, it } from "vitest";
import { solutionOf } from "./solution";

describe("solutionOf", () => {
  it("solves a Problem with x on both sides", () => {
    expect(solutionOf("3x+5=2x-7")).toBe(-12);
  });

  it("solves a Problem with brackets and fractions", () => {
    expect(solutionOf("3*(x-2)=x/2+4")).toBe(4);
  });

  it("gives the same Solution for a Valid Step (Detour)", () => {
    expect(solutionOf("6x+10=4x-14")).toBe(solutionOf("3x+5=2x-7"));
  });

  it("returns null when there is no unique Solution", () => {
    expect(solutionOf("x+1=x+2")).toBeNull();
    expect(solutionOf("2x=2x")).toBeNull();
  });

  it("returns null for input that is not an equation", () => {
    expect(solutionOf("לא יודע")).toBeNull();
  });
});
