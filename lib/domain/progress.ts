import { coefficientsOf, nearlyEqual, sidesOf, termsOf } from "./equation";

/**
 * How far an equation is from the form x = value; lower is closer.
 * A simple structural score: terms, x or constants on both sides, brackets,
 * fractions, and a non-unit x coefficient each add distance.
 */
export function distanceToSolved(equation: string): number {
  const [left, right] = sidesOf(equation);
  const { left: l, right: r } = coefficientsOf(equation);
  const xBothSides = !nearlyEqual(l.a, 0) && !nearlyEqual(r.a, 0);
  const constantsBothSides = !nearlyEqual(l.b, 0) && !nearlyEqual(r.b, 0);
  const nonUnit = [l.a, r.a].some((a) => !nearlyEqual(a, 0) && !nearlyEqual(Math.abs(a), 1));
  const brackets = (equation.match(/\(/g) ?? []).length;
  const fractions = (equation.match(/\//g) ?? []).length;
  return (
    termsOf(left).length +
    termsOf(right).length +
    (xBothSides ? 2 : 0) +
    (constantsBothSides ? 1 : 0) +
    (nonUnit ? 1 : 0) +
    2 * brackets +
    2 * fractions
  );
}

/** A Valid Step makes Progress when it is strictly closer to x = value. */
export function isProgress(before: string, after: string): boolean {
  return distanceToSolved(after) < distanceToSolved(before);
}
