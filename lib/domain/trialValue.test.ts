import { describe, expect, it } from "vitest";
import { trialValue } from "./trialValue";

describe("trialValue: a number that shows an Invalid Step differs from the equation before it", () => {
  it.each([
    ["-x=-10", "x=-10", -10],
    ["3(x-2)=x+4", "3x+6=x+4", -1],
    ["2x+3=11", "2x=14", 7],
    ["3x+5=2x-7", "x=2", 2],
  ])("%s → %s: x=%d fits only the Step", (equation, step, value) => {
    expect(trialValue(equation, step)).toBe(value);
  });

  it.each([
    ["the Step's solution is a fraction", "3x=2x-7-5", "5x=-12"],
    ["the Step has no solution", "3x=2x-7", "3x=3x-7"],
    ["the number is too large to calculate by hand", "x/5-5=x+27", "x=-160"],
    ["it gives a fraction in the equation before", "x/2+4=x-1", "x=5"],
    ["the Step is valid", "2x+3=11", "2x=8"],
  ])("finds none when %s", (_, equation, step) => {
    expect(trialValue(equation, step)).toBeUndefined();
  });
});
