import { coefficientsOf, isolatedValue, nearlyEqual, parseEquation, solutionOf } from "@/lib/domain/equation";

export type LeakContext = {
  solution: number;
  currentEquation: string;
  reachedSteps: string[];
  /** Equations this reply may state although unreached: the revealed Step, worked examples. */
  allowedEquations: string[];
};

export type LeakResult = { leaked: false } | { leaked: true; detail: string };

const MATH_RUN = /[0-9xX+\-\u2212\u2013*/×·÷().=\s]+/g;
const HEBREW_LETTER = /[\u0590-\u05FF]/;

/**
 * Strips a dash that is Hebrew punctuation rather than a minus sign:
 * a prefix hyphen ("ב-4x") or a spaced dash ("הצעד – x=3").
 */
function cleanRun(run: string, precedingChar: string): string {
  let text = run.replace(/^\s+/, "");
  if (/^[-\u2212\u2013]/.test(text) && HEBREW_LETTER.test(precedingChar) && text === run) text = text.slice(1);
  text = text.replace(/^[-\u2212\u2013]\s+/, "");
  return text.replace(/[\s.]+$/, "");
}

/** Every parsable equation written in a piece of Tutor text, canonicalised. */
export function extractEquations(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(MATH_RUN)) {
    if (!match[0].includes("=")) continue;
    if (/[a-z]/i.test(text[match.index - 1] ?? "")) continue; // the tail of an equation in another letter, e.g. "z+7=12"
    const cleaned = cleanRun(match[0], text[match.index - 1] ?? "");
    const equation = parseEquation(cleaned);
    if (equation) found.push(equation);
  }
  return found;
}

/** Every number written in the text, honouring Hebrew prefix hyphens ("ה-12" is 12). */
function extractNumbers(text: string): number[] {
  const numbers: number[] = [];
  for (const match of text.matchAll(/[-\u2212]?\d+(\.\d+)?/g)) {
    const before = text[match.index - 1] ?? "";
    let token = match[0].replace("\u2212", "-");
    if (token.startsWith("-") && (HEBREW_LETTER.test(before) || /\w/.test(before))) token = token.slice(1);
    numbers.push(Number(token));
  }
  return numbers;
}

/**
 * Numbers the text states as values, rather than as terms of an expression:
 * a number on its own ("התשובה היא 5") or the result of a calculation ("10/2=5").
 */
function extractStatedValues(text: string): number[] {
  const values: number[] = [];
  for (const match of text.matchAll(MATH_RUN)) {
    const run = cleanRun(match[0], text[match.index - 1] ?? "").replace(/[\u2212\u2013]/g, "-");
    // Equations in x are compared as equations by detectLeak; terms of an expression aren't stated values.
    const isEquationInX = /x/i.test(run) && parseEquation(run) !== null;
    const isExpression = !run.includes("=") && /[+*/×·÷]|\s-\s/.test(run);
    const parts = isEquationInX || isExpression ? [] : run.split(run.includes("=") ? "=" : /\s+/);
    for (const part of parts) {
      // In right-to-left text a minus is often typed after the number ("40-").
      const number = part.trim().match(/^(-?)(\d+(?:\.\d+)?)(-?)$/);
      if (number) values.push(Number(number[2]) * (number[1] || number[3] ? -1 : 1));
    }
  }
  return values;
}

/** True when both equations have the same sides, in either order. */
export function sameEquation(p: string, q: string): boolean {
  const a = coefficientsOf(p);
  const b = coefficientsOf(q);
  const same = (l: typeof a.left, r: typeof a.left) => nearlyEqual(l.a, r.a) && nearlyEqual(l.b, r.b);
  return (same(a.left, b.left) && same(a.right, b.right)) || (same(a.left, b.right) && same(a.right, b.left));
}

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
  for (const equation of extractEquations(text)) {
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
