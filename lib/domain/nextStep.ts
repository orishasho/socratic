import { coefficientsOf, formatLinear, formatNumber, isolatedValue, nearlyEqual, solutionOf } from "./equation";

export type Technique = "expand_brackets" | "clear_fractions" | "collect_terms" | "divide_by_coefficient";

function denominators(equation: string): number[] {
  return [...equation.matchAll(/\/\(?(\d+)/g)].map((m) => Number(m[1]));
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function lcm(values: number[]): number {
  return values.reduce((acc, v) => (acc * v) / gcd(acc, v), 1);
}

/** The technique the canonical solution path uses next, or null when solved. */
export function techniqueFor(equation: string): Technique | null {
  if (isolatedValue(equation) !== null) return null;
  if (denominators(equation).length > 0) return "clear_fractions";
  if (equation.includes("(")) return "expand_brackets";
  const { left, right } = coefficientsOf(equation);
  const xOnlyLeft = nearlyEqual(right.a, 0) && nearlyEqual(left.b, 0);
  const xOnlyRight = nearlyEqual(left.a, 0) && nearlyEqual(right.b, 0);
  const simpleSides = !/[+-]/.test(equation.replace(/(^|=)-/g, "$1"));
  if ((xOnlyLeft || xOnlyRight) && simpleSides) return "divide_by_coefficient";
  return "collect_terms";
}

/**
 * The next Step on the canonical solution path, computed in code so hints and
 * Reveals are always mathematically correct. Null when already solved.
 */
export function nextStep(equation: string): string | null {
  const technique = techniqueFor(equation);
  if (technique === null) return null;
  const { left, right } = coefficientsOf(equation);
  switch (technique) {
    case "clear_fractions": {
      const m = lcm(denominators(equation));
      return `${formatLinear({ a: left.a * m, b: left.b * m })}=${formatLinear({ a: right.a * m, b: right.b * m })}`;
    }
    case "expand_brackets":
      return `${formatLinear(left)}=${formatLinear(right)}`;
    case "collect_terms":
      return `${formatLinear({ a: left.a - right.a, b: 0 })}=${formatNumber(right.b - left.b)}`;
    case "divide_by_coefficient": {
      const a = nearlyEqual(left.a, 0) ? right.a : left.a;
      const d = nearlyEqual(left.a, 0) ? left.b : right.b;
      return `x=${formatNumber(d / a)}`;
    }
  }
}

/**
 * An equation with the same shape and technique but different numbers, for a
 * worked example at level 3 of the Hint Ladder. Prefers integer Solutions.
 * Null when no variation exists: never the original, which would reveal its next Step.
 */
export function similarEquation(equation: string): string | null {
  const literals = [...equation.matchAll(/\d+/g)];
  const technique = techniqueFor(equation);
  const original = solutionOf(equation);
  let fallback: string | null = null;
  for (let attempt = 1; attempt < 400; attempt++) {
    let i = 0;
    const candidate = equation.replace(/\d+/g, (n) => {
      const offset = 1 + ((attempt * (i + 3) * 7 + i * 5) % 5);
      i++;
      return String(Number(n) + offset);
    });
    if (candidate === equation || literals.length === 0) break;
    const value = solutionOf(candidate);
    if (value === null || techniqueFor(candidate) !== technique || value === original) continue;
    if (Number.isInteger(value)) return candidate;
    fallback ??= candidate;
  }
  return fallback;
}
