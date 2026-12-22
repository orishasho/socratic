import { isolatedValue, nearlyEqual, solutionOf } from "@/lib/domain/equation";
import { extractNumbers, extractStatedValues, readEquations, sameEquation } from "./readMath";

export type LeakContext = {
  solution: number;
  currentEquation: string;
  reachedSteps: string[];
  /** Equations this reply may state although unreached: the revealed Step, worked examples. */
  allowedEquations: string[];
};

export type LeakResult = { leaked: false } | { leaked: true; detail: string };

/** True once a Reached Step isolates the Solution: nothing is left to leak. */
export function solutionReached(context: Pick<LeakContext, "reachedSteps" | "solution">): boolean {
  return context.reachedSteps.some((s) => {
    const v = isolatedValue(s);
    return v !== null && nearlyEqual(v, context.solution);
  });
}

/**
 * Deterministic layer of the Answer Leak guardrail: flags the Solution (as an
 * equation or a bare number) or any valid equation the Student hasn't reached.
 */
export function detectLeak(text: string, context: LeakContext): LeakResult {
  if (solutionReached(context)) return { leaked: false };

  const known = [...context.reachedSteps, ...context.allowedEquations];
  for (const equation of readEquations(text).flat()) {
    const value = solutionOf(equation);
    if (value === null || !nearlyEqual(value, context.solution)) continue;
    if (known.some((k) => sameEquation(k, equation))) continue;
    return { leaked: true, detail: equation };
  }

  // Numbers are compared signed, as written: "3x=2x-12" shows 12, not -12.
  const visibleNumbers = [context.currentEquation, ...known].flatMap((e) => extractNumbers(e));
  if (!visibleNumbers.some((n) => nearlyEqual(n, context.solution))) {
    const hit = extractStatedValues(text).find((n) => nearlyEqual(n, context.solution));
    if (hit !== undefined) return { leaked: true, detail: String(hit) };
  }
  return { leaked: false };
}
