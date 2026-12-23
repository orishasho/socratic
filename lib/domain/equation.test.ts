import { describe, expect, it } from "vitest";
import { isSolved } from "./equation";

describe("isSolved", () => {
  it.each(["x=-6", "-6=x", "x=(-6)", "x=5/2", "x=-5/2", "x=(-5)/2", "x=2.5", "x=0"])("%s is solved", (equation) => {
    expect(isSolved(equation)).toBe(true);
  });

  it.each(["x=9-15", "9-15=x", "x=2*(-3)", "x=2(3)", "x=(11-1)/5", "x=-12/2", "x=6/1", "-x=6", "2x=12", "x=x+1-7"])(
    "%s is not",
    (equation) => {
      expect(isSolved(equation)).toBe(false);
    },
  );
});
