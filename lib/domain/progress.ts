import { coefficientsOf, nearlyEqual, sidesOf } from "./equation";

/** Number of top-level terms in one side, e.g. "3(x-2)+4" → 2. */
function termCount(side: string): number {
  let depth = 0;
  let terms = 1;
  for (let i = 0; i < side.length; i++) {
    const c = side[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if ((c === "+" || c === "-") && depth === 0 && i > 0 && !"*/(".includes(side[i - 1])) terms++;
  }
  return terms;
}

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
    termCount(left) +
    termCount(right) +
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
