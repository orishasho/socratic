import nerdamer from "nerdamer";
import { normalizeMath } from "./mathText";
import { solutionOf } from "./solution";

/** A linear expression a·x + b. */
export type Linear = { a: number; b: number };

const EPSILON = 1e-9;
const ALLOWED = /^[0-9x+\-*/().=]+$/;

export function nearlyEqual(p: number, q: number): boolean {
  return Math.abs(p - q) < EPSILON;
}

/** The canonical form of an equation, or null when the text is not a single parsable equation in x. */
export function parseEquation(text: string): string | null {
  const normalized = normalizeMath(text);
  if (!normalized || !ALLOWED.test(normalized)) return null;
  const sides = normalized.split("=");
  if (sides.length !== 2 || !sides[0] || !sides[1]) return null;
  try {
    sides.forEach((side) => evaluate(side, 0));
  } catch {
    return null;
  }
  if (sides.some((side) => linearOf(side) === null)) return null;
  return normalized;
}

function evaluate(expression: string, x: number): number {
  return Number(nerdamer(expression, { x: String(x) }).evaluate().text({ decimal: true }));
}

/** Coefficients of a side that is linear in x, or null if it isn't linear. */
export function linearOf(expression: string): Linear | null {
  try {
    const f0 = evaluate(expression, 0);
    const f1 = evaluate(expression, 1);
    const f2 = evaluate(expression, 2);
    if (![f0, f1, f2].every(Number.isFinite)) return null;
    const a = f1 - f0;
    if (!nearlyEqual(f2 - f1, a)) return null;
    return { a: trimNoise(a), b: trimNoise(f0) };
  } catch {
    return null;
  }
}

/** Drops floating-point noise but keeps enough digits for 1/6 to become exactly 1 again when multiplied by 6. */
function trimNoise(n: number): number {
  return Math.round(n * 1e13) / 1e13;
}

function round(n: number): number {
  return Math.round(n * 1e9) / 1e9;
}

export function sidesOf(equation: string): [string, string] {
  const [left, right] = equation.split("=");
  return [left, right];
}

/** The top-level terms of one side, with their minus signs: "3(x-2)-4" → ["3(x-2)", "-4"]. */
export function termsOf(side: string): string[] {
  const terms: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < side.length; i++) {
    const c = side[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if ((c === "+" || c === "-") && depth === 0 && i > 0 && !"*/(".includes(side[i - 1])) {
      terms.push(side.slice(start, i));
      start = i;
    }
  }
  terms.push(side.slice(start));
  return terms.map((term) => term.replace(/^\+/, ""));
}

export function coefficientsOf(equation: string): { left: Linear; right: Linear } {
  const [left, right] = sidesOf(equation);
  return { left: linearOf(left)!, right: linearOf(right)! };
}

/** The value of the other side when one side is just `x`, otherwise null. A calculation may be left there: see isSolved. */
export function isolatedValue(equation: string): number | null {
  const [left, right] = sidesOf(equation);
  const constant = (side: string) => {
    const l = linearOf(side);
    return l && nearlyEqual(l.a, 0) && !side.includes("x") ? l.b : null;
  };
  if (left === "x") return constant(right);
  if (right === "x") return constant(left);
  return null;
}

const NUMBER = /^\(?[+-]?\d+(\.\d+)?\)?$/;
const FRACTION = /^\(?[+-]?\d+\)?\/\d+$/;

/**
 * True when x equals a single number: x=-6 or 5/2=x, but not x=9-15. A fraction
 * counts only if it doesn't come out as a whole number, so not x=-12/2.
 */
export function isSolved(equation: string): boolean {
  const value = isolatedValue(equation);
  if (value === null) return false;
  const [left, right] = sidesOf(equation);
  const side = left === "x" ? right : left;
  return NUMBER.test(side) || (FRACTION.test(side) && !nearlyEqual(value, Math.round(value)));
}

export { solutionOf };

/** Formats a·x + b compactly: "3x-7", "-x", "x", "5", "0". */
export function formatLinear({ a, b }: Linear): string {
  const coefficient = (n: number) => formatNumber(n);
  let out = "";
  if (!nearlyEqual(a, 0)) {
    out = nearlyEqual(a, 1) ? "x" : nearlyEqual(a, -1) ? "-x" : `${coefficient(a)}x`;
  }
  if (!nearlyEqual(b, 0) || out === "") {
    const n = formatNumber(b);
    out = out === "" ? n : b < 0 ? `${out}${n}` : `${out}+${n}`;
  }
  return out;
}

export function formatNumber(n: number): string {
  if (Number.isInteger(round(n))) return String(round(n));
  // Express non-integers as a reduced fraction where possible.
  for (let d = 2; d <= 100; d++) {
    const num = n * d;
    if (nearlyEqual(num, Math.round(num))) return `${Math.round(num)}/${d}`;
  }
  return String(round(n));
}
