import { describe, expect, it } from "vitest";
import { misconceptionOf } from "./misconception";

describe("misconceptionOf", () => {
  it.each([
    ["sign not flipped when moving a constant", "3x+5=2x-7", "3x=2x-2", "sign_not_flipped"],
    ["sign not flipped when moving x", "3x+5=2x-7", "5x+5=-7", "sign_not_flipped"],
    ["sign not flipped, then simplified further", "3x+5=2x-7", "x=-2", "sign_not_flipped"],
    ["operation applied to one side only", "2x+3=11", "2x=11", "one_side_only"],
    ["distributing to the first term only", "3(x-2)=x+4", "3x-2=x+4", "distribute_first_term_only"],
    ["dividing the wrong way", "3x=12", "x=1/4", "wrong_division"],
    ["subtracting instead of dividing", "3x=12", "x=9", "wrong_division"],
    ["something else", "3x+5=2x-7", "x=100", "unknown"],
  ])("%s", (_name, before, after, expected) => {
    expect(misconceptionOf(before, after)).toBe(expected);
  });
});
