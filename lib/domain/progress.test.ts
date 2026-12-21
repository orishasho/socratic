import { describe, expect, it } from "vitest";
import { isProgress } from "./progress";

describe("isProgress", () => {
  it.each([
    ["3x+5=2x-7", "3x=2x-12", true],
    ["3x+5=2x-7", "x+5=-7", true],
    ["3x=12", "x=4", true],
    ["3(x-2)=x+4", "3x-6=x+4", true],
    ["x/2+4=x-1", "x+8=2x-2", true],
    ["3x+5=2x-7", "6x+10=4x-14", false],
    ["3x+5=2x-7", "2x-7=3x+5", false],
    ["3x+5=2x-7", "5+3x=2x-7", false],
    ["2x=8", "4x=16", false],
  ])("from %s to %s → %s", (before, after, expected) => {
    expect(isProgress(before, after)).toBe(expected);
  });
});
