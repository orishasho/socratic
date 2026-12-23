import { coefficientsOf, isolatedValue, isSolved, linearOf, nearlyEqual, sidesOf, termsOf, type Linear } from "./equation";
import { isProgress } from "./progress";

export type Side = "left" | "right";
export type MovedTerm = { term: string; isX: boolean; from: Side };

/** What a Student did between two equations with the same Solution. */
export type StepChange =
  | { type: "moved_terms"; moves: MovedTerm[] }
  | { type: "combined_terms" }
  /** x was already isolated, and the other side is now shorter. */
  | { type: "calculated" }
  | { type: "expanded_brackets" }
  /** `factor` is set only when it is written in the equation; another number could give away the Solution. */
  | { type: "cleared_fractions"; factor?: number }
  | { type: "divided_by_coefficient"; coefficient: number }
  | { type: "divided_by_common_factor"; factor?: number };

const count = (text: string, char: string) => text.split(char).length - 1;
const sameLinear = (p: Linear, q: Linear) => nearlyEqual(p.a, q.a) && nearlyEqual(p.b, q.b);
const isInteger = (n: number) => nearlyEqual(n, Math.round(n));

/** Recognizes the change from one equation to the next, or null when it isn't clear. The sides may also be swapped. */
export function stepChange(before: string, after: string): StepChange | null {
  const [left, right] = sidesOf(after);
  return recognize(before, after) ?? recognize(before, `${right}=${left}`);
}

function recognize(before: string, after: string): StepChange | null {
  const b = coefficientsOf(before);
  const a = coefficientsOf(after);
  if (sameLinear(b.left, a.left) && sameLinear(b.right, a.right)) {
    if (isolatedValue(before) !== null) return isProgress(before, after) || isSolved(after) ? { type: "calculated" } : null;
    if (count(after, "(") < count(before, "(")) return { type: "expanded_brackets" };
    return termTotal(after) < termTotal(before) ? { type: "combined_terms" } : null;
  }
  return scaling(before, after) ?? movedTerms(before, after);
}

function termTotal(equation: string): number {
  return sidesOf(equation).reduce((n, side) => n + termsOf(side).length, 0);
}

/** Both sides multiplied or divided by the same number. */
function scaling(before: string, after: string): StepChange | null {
  const b = coefficientsOf(before);
  const a = coefficientsOf(after);
  const from = [b.left.a, b.left.b, b.right.a, b.right.b];
  const to = [a.left.a, a.left.b, a.right.a, a.right.b];
  const i = from.findIndex((n) => !nearlyEqual(n, 0));
  if (i < 0 || nearlyEqual(to[i], 0)) return null;
  const ratio = to[i] / from[i];
  if (!from.every((n, j) => nearlyEqual(n * ratio, to[j]))) return null;

  const visible = (n: number) => (before.match(/\d+/g)?.includes(String(n)) ? n : undefined);
  if (ratio > 1 && isInteger(ratio) && before.includes("/") && !after.includes("/")) {
    return { type: "cleared_fractions", factor: visible(Math.round(ratio)) };
  }
  const divisor = 1 / ratio;
  if (!isInteger(divisor)) return null;
  if (sidesOf(after).includes("x")) return { type: "divided_by_coefficient", coefficient: Math.round(divisor) };
  return divisor > 1 ? { type: "divided_by_common_factor", factor: visible(Math.round(divisor)) } : null;
}

/** Terms written in `before` that are now on the other side with the opposite sign. */
function movedTerms(before: string, after: string): StepChange | null {
  if (count(before, "(") !== count(after, "(") || count(before, "/") !== count(after, "/")) return null;
  const b = coefficientsOf(before);
  const a = coefficientsOf(after);
  // Moving a term t takes t away from both sides.
  const taken = { a: b.left.a - a.left.a, b: b.left.b - a.left.b };
  if (!sameLinear(taken, { a: b.right.a - a.right.a, b: b.right.b - a.right.b })) return null;

  const parts = [
    { isX: true, linear: { a: taken.a, b: 0 } },
    { isX: false, linear: { a: 0, b: taken.b } },
  ].filter(({ linear }) => !sameLinear(linear, { a: 0, b: 0 }));
  const [left, right] = sidesOf(before);
  const [leftAfter, rightAfter] = sidesOf(after);
  const moves = parts.flatMap(({ isX, linear }): MovedTerm[] => {
    const matching = (side: string) => termsOf(side).filter((term) => sameLinear(linearOf(term)!, linear));
    // A term that is still written there was subtracted on both sides, not moved.
    const goneFrom = (side: string, sideAfter: string): string | undefined =>
      matching(sideAfter).length < matching(side).length ? matching(side)[0] : undefined;
    const inLeft = goneFrom(left, leftAfter);
    const inRight = goneFrom(right, rightAfter);
    if (inLeft !== undefined && inRight !== undefined) return []; // cancelled on both sides, not moved
    if (inLeft !== undefined) return [{ term: inLeft, isX, from: "left" }];
    return inRight === undefined ? [] : [{ term: inRight, isX, from: "right" }];
  });
  return moves.length > 0 && moves.length === parts.length ? { type: "moved_terms", moves } : null;
}
