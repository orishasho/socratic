import { coefficientsOf, isSolved, nearlyEqual, parseEquation } from "@/lib/domain/equation";
import { toPlainText } from "./plainText";

/** Reads the math in Hebrew text written by the Tutor or the Student. */

/**
 * Math characters on one line: equations on adjacent lines are separate. A dot before a space,
 * another dot or the end of the text is a full stop, not a decimal point, so it ends the run.
 */
const MATH_RUN = /(?:[0-9xX+\-\u2212\u2013*/×·÷()= \t\u00a0]|\.(?![\s.]|$))+/g;
/** A space between two factors or numbers, where a new expression may start. */
const GAP = /(?<=[0-9xX)])\s+(?=[0-9xX(])/;
const HEBREW_LETTER = /[\u0590-\u05FF]/;

/**
 * Strips a dash that is Hebrew punctuation rather than a minus sign:
 * a prefix hyphen ("ב-4x") or a spaced dash ("הצעד – x=3"), and a full stop
 * with no space after it ("מצוין.6x=24").
 */
function cleanRun(run: string, precedingChar: string): string {
  const afterSentence = HEBREW_LETTER.test(precedingChar) || precedingChar === ".";
  let text = (afterSentence ? run.replace(/^\./, "") : run).replace(/^\s+/, "");
  if (/^[-\u2212\u2013]/.test(text) && HEBREW_LETTER.test(precedingChar) && text === run) text = text.slice(1);
  text = text.replace(/^[-\u2212\u2013]\s+/, "");
  return text.replace(/[\s.]+$/, "");
}

/** Removes parentheses around a whole run, such as "(x=4)" or an unbalanced "(x=4". */
function unwrap(run: string): string {
  let text = run.trim();
  const count = (part: string, c: string) => part.split(c).length - 1;
  const leftSide = () => text.split("=")[0];
  while (text.startsWith("(") && count(leftSide(), "(") > count(leftSide(), ")")) text = text.slice(1).trimStart();
  while (text.endsWith(")") && count(text, ")") > count(text, "(")) text = text.slice(0, -1).trimEnd();
  return text;
}

/** Every stretch of math in a text, one per equation or expression, without punctuation or formatting. */
function mathRuns(text: string): { run: string; maybeNegative: boolean }[] {
  const plain = toPlainText(text);
  return [...plain.matchAll(MATH_RUN)].flatMap((match) => {
    const preceding = plain[match.index - 1] ?? "";
    if (match[0].includes("=") && /[a-z]/i.test(preceding)) return []; // the tail of an equation in another letter, e.g. "z+7=12"
    const run = cleanRun(match[0], preceding);
    // Two "=" can mean two equations side by side: "2x=6 x=3".
    const runs = run.split("=").length > 2 ? run.split(/(?<=[0-9xX)])\s+(?=[-\u2212]?[0-9xX(])/) : [run];
    const maybeNegative = HEBREW_LETTER.test(preceding) && /^[-\u2212\u2013]\S/.test(match[0]);
    return runs.map((r, i) => ({ run: unwrap(r), maybeNegative: maybeNegative && i === 0 }));
  });
}

/**
 * Every parsable equation written in a piece of text, canonicalised, with each
 * way to read it, most likely first. "מ-27=8x" can mean "from 27=8x" or "from -27=8x"; the first
 * reading takes the hyphen as Hebrew. A chain (a=b=c) gives one equation per pair.
 */
export function readEquations(text: string): string[][] {
  return mathRuns(text).flatMap(({ run, maybeNegative }) => {
    const sides = run.split("=");
    return sides.slice(1).flatMap((side, i) => {
      const equation = `${sides[i]}=${side}`;
      const readings = [equation];
      if (maybeNegative && i === 0) readings.push(`-${equation}`);
      // In "בשלב 3 x=4" the 3 belongs to the sentence, not to the equation.
      const [left, right] = [sides[i].split(GAP).at(-1)!, side.split(GAP)[0]];
      if (left !== sides[i] || right !== side) readings.push(`${left}=${right}`);
      const parsed = readings.flatMap((r) => parseEquation(r) ?? []);
      return parsed.length ? [parsed] : [];
    });
  });
}

/** Every equation in a text, taking a hyphen after a Hebrew letter as part of the Hebrew. */
export function extractEquations(text: string): string[] {
  return readEquations(text).map(([equation]) => equation);
}

/** Every number written in the text, honouring Hebrew prefix hyphens ("ה-12" is 12). */
export function extractNumbers(text: string): number[] {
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
export function extractStatedValues(text: string): number[] {
  const values: number[] = [];
  for (const run of mathRuns(text).map((r) => r.run.replace(/[\u2212\u2013]/g, "-"))) {
    // Equations in x are compared as equations by detectLeak; terms of an expression aren't stated values.
    const isEquationInX = /x/i.test(run) && parseEquation(run) !== null;
    const isExpression = !run.includes("=") && /[+*/×·÷]|\s-\s/.test(run);
    const parts = isEquationInX || isExpression ? [] : run.split(run.includes("=") ? "=" : /\s+/);
    for (const part of parts) {
      // In right-to-left text a minus is often typed after the number ("40-").
      const number = part.trim().match(/^\(?(-?)(\d+(?:\.\d+)?)(-?)\)?$/);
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

/** Like sameEquation, but x=9-15 and x=-6 are different Steps: the Student still has to calculate. */
export function sameStep(p: string, q: string): boolean {
  return isSolved(p) === isSolved(q) && sameEquation(p, q);
}

/** True when a text shows both equations of a Worked Example, in any format. */
export function showsExample(text: string, example: { equation: string; nextStep: string }): boolean {
  const written = readEquations(text);
  const showing = (target: string) => written.filter((readings) => readings.some((r) => sameStep(r, target)));
  const equation = showing(example.equation);
  const next = showing(example.nextStep);
  // For "10x=-61+10" and "10x=-51" one written equation matches both, so two are needed.
  return equation.length > 0 && next.length > 0 && new Set([...equation, ...next]).size >= 2;
}
