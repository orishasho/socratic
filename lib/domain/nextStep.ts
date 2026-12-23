import { coefficientsOf, formatLinear, formatNumber, isolatedValue, isSolved, nearlyEqual, solutionOf } from "./equation";

export type Technique = "expand_brackets" | "clear_fractions" | "collect_terms" | "divide_by_coefficient" | "calculate";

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
  if (isSolved(equation)) return null;
  if (isolatedValue(equation) !== null) return "calculate";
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
    case "calculate":
      return `x=${formatNumber(isolatedValue(equation)!)}`;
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
  if (technique === "calculate") return similarCalculation(equation);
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

/**
 * A similar calculation, such as x=11-16 for x=9-15, with a whole result. The number that solves
 * `equation` isn't in it: with one Step left, the example is all the Student looks at.
 */
function similarCalculation(equation: string): string | null {
  const solution = String(Math.abs(isolatedValue(equation)!));
  for (let attempt = 1; attempt < 9 ** 3; attempt++) {
    let rest = attempt;
    const candidate = equation.replace(/\d+/g, (n) => {
      const offset = 1 + (rest % 9);
      rest = Math.floor(rest / 9);
      return String(Number(n) + offset);
    });
    const value = isolatedValue(candidate);
    if (value === null || !Number.isInteger(value) || techniqueFor(candidate) !== "calculate") continue;
    if (!`${candidate} ${value}`.match(/\d+/g)!.includes(solution)) return candidate;
  }
  return null;
}

/** Simple equations for explaining an idea, grouped by what they can show. */
const EXPLANATION_EXAMPLES = {
  clear_fractions: ["x/2+1=4", "x/3+2=7", "x/4-1=2"],
  expand_brackets: ["2(x+1)=8", "3(x+2)=21", "5(x-1)=30"],
  x_on_both_sides: ["3x+1=x+7", "4x+2=x+17", "5x-3=3x+11"],
  x_on_one_side: ["2x+1=7", "3x+2=17", "4x-3=25", "5x+1=36"],
};

/** The equation and every canonical Step to its Solution. */
function solutionPath(equation: string): string[] {
  const next = nextStep(equation);
  return next === null ? [equation] : [equation, ...solutionPath(next)];
}

/**
 * A simple Worked Example for explaining an idea while the Student is at
 * `equation`. Nothing in its solution shows the number that solves `equation`,
 * so explaining with it can't leak the Solution.
 */
export function explanationExample(equation: string): string {
  const technique = techniqueFor(equation);
  const { left, right } = coefficientsOf(equation);
  const kind =
    technique === "clear_fractions" || technique === "expand_brackets"
      ? technique
      : nearlyEqual(left.a, 0) || nearlyEqual(right.a, 0)
        ? "x_on_one_side"
        : "x_on_both_sides";
  const candidates = EXPLANATION_EXAMPLES[kind];
  const solution = String(Math.abs(solutionOf(equation) ?? NaN));
  const showsSolution = (example: string) => solutionPath(example).some((e) => e.match(/\d+/g)?.includes(solution));
  return (
    candidates.find((example) => !showsSolution(example)) ??
    candidates.find((example) => String(solutionOf(example)) !== solution)!
  );
}
