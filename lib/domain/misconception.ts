import { coefficientsOf, formatLinear, isolatedValue, nearlyEqual, sidesOf, solutionOf, type Linear } from "./equation";
import { techniqueFor } from "./nextStep";

/** The fixed Misconception catalogue. Recorded for the teacher, never shown to the Student. */
export type Misconception =
  | "sign_not_flipped"
  | "one_side_only"
  | "distribute_first_term_only"
  | "wrong_division"
  | "unknown";

const eq = (l: Linear, r: Linear) => `${formatLinear(l)}=${formatLinear(r)}`;

/** True when the Student's equation has the same Solution as the faulty equation (and that differs from the true one). */
function followsFrom(faulty: string, after: string, trueSolution: number): boolean {
  const expected = solutionOf(faulty);
  const actual = solutionOf(after);
  return expected !== null && actual !== null && !nearlyEqual(expected, trueSolution) && nearlyEqual(expected, actual);
}

function distributedToFirstTermOnly(before: string): string | null {
  const match = /(\d*)\(x([+-]\d+)\)/.exec(before);
  if (!match) return null;
  const k = match[1] === "" ? 1 : Number(match[1]);
  return before.replace(match[0], `(${k}x${match[2]})`);
}

/**
 * Names the Misconception behind an Invalid Step, comparing it with the
 * equation it came from. Falls back to "unknown".
 */
export function misconceptionOf(before: string, after: string): Misconception {
  const solution = solutionOf(before);
  if (solution === null) return "unknown";

  // x is already isolated, so no term was moved and nothing was divided: it is a slip in the calculation.
  if (techniqueFor(before) === "calculate") return "unknown";

  const faultyDistribution = distributedToFirstTermOnly(before);
  if (faultyDistribution && followsFrom(faultyDistribution, after, solution)) return "distribute_first_term_only";

  const { left: l, right: r } = coefficientsOf(before);
  if (techniqueFor(before) === "divide_by_coefficient") {
    const a = nearlyEqual(l.a, 0) ? r.a : l.a;
    const d = nearlyEqual(l.a, 0) ? l.b : r.b;
    const value = isolatedValue(after);
    if (value !== null && [a / d, d - a, d * a].some((wrong) => nearlyEqual(wrong, value))) return "wrong_division";
  }

  const unflipped = [
    eq({ a: l.a, b: 0 }, { a: r.a, b: r.b + l.b }),
    eq({ a: l.a, b: l.b + r.b }, { a: r.a, b: 0 }),
    eq({ a: l.a + r.a, b: l.b }, { a: 0, b: r.b }),
    eq({ a: 0, b: l.b }, { a: r.a + l.a, b: r.b }),
    eq({ a: l.a + r.a, b: 0 }, { a: 0, b: r.b + l.b }),
    eq({ a: l.a - r.a, b: 0 }, { a: 0, b: r.b + l.b }),
    eq({ a: l.a + r.a, b: 0 }, { a: 0, b: r.b - l.b }),
  ];
  if (unflipped.some((faulty) => followsFrom(faulty, after, solution))) return "sign_not_flipped";

  const [beforeLeft, beforeRight] = sidesOf(before);
  const { left: al, right: ar } = coefficientsOf(after);
  const same = (p: Linear, q: Linear) => nearlyEqual(p.a, q.a) && nearlyEqual(p.b, q.b);
  if (beforeLeft && beforeRight && (same(al, l) !== same(ar, r))) return "one_side_only";

  return "unknown";
}
