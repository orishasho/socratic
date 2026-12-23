/** Kept free of math-library imports so the page can use it without bundling them. */
/** A practice sequence that gets gradually harder: two Problems per Difficulty Level. */
const LEVELS = [1, 1, 2, 2, 3, 3] as const;

export const PRACTICE_LENGTH = LEVELS.length;

export function practiceSequence(seed: number): string[] {
  return LEVELS.map((level, i) => `gen:${level}:${seed + i}`);
}

/**
 * Shown in the empty input field. Every Problem has a whole-number Solution and this one's
 * is 2.5, so it can never be a Step of the Problem on screen.
 */
export const EXAMPLE_EQUATION = "2x+1=6";
