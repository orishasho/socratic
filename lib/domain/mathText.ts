// Kept apart from equation.ts, which loads a math library: the browser uses isMath on every keystroke.

/** Also accepts ":" for division and a decimal comma: Students write them, though parseEquation can't read them. */
const MATH = /^[0-9x+\-*/().=:,]+$/;

/** Normalizes how Students type math: spaces, unicode minus, ×, ÷, capital X. */
export function normalizeMath(text: string): string {
  return text
    .trim()
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/X/g, "x")
    .replace(/\s+/g, "");
}

/** Whether the text is only math, readable or not ("3x=" counts), with no words or question marks. */
export function isMath(text: string): boolean {
  const normalized = normalizeMath(text);
  return MATH.test(normalized) && /[0-9x]/.test(normalized);
}

const ATOM = String.raw`[+\-\u2212(]*(?:\d+(?:[.,]\d+)?x?|x)\)*`;
const OPERATOR = String.raw`(?:\s*[=+\-\u2212*/×·÷]\s*|\u2013)`;
/** A number, term, expression or equation inside a sentence. An unfinished one ("11-3=?") counts too. */
const MATH_IN_TEXT = new RegExp(
  String.raw`(?<![a-z])${ATOM}(?:${OPERATOR}${ATOM}|(?=\()${ATOM})*(?:\s*=(?:\s*\?)?)?(?![a-z])`,
  "gi",
);
const HEBREW_LETTER = /[\u0590-\u05FF]/;

export type TextPart = { text: string; isMath: boolean };

/**
 * Splits a sentence into words and math, so the page can show the math left to right.
 * The hyphen of a Hebrew prefix ("ב-4x") belongs to the word. Joined, the parts are the text.
 */
export function splitMath(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let end = 0;
  const add = (from: number, to: number, isMath: boolean) => {
    if (to > from) parts.push({ text: text.slice(from, to), isMath });
  };
  for (const match of text.matchAll(MATH_IN_TEXT)) {
    let from = match.index;
    let to = from + match[0].length;
    if (/[-\u2212]/.test(text[from]) && HEBREW_LETTER.test(text[from - 1] ?? "")) from++;
    // Brackets around a part of the sentence stay with the sentence.
    const count = (c: string) => text.slice(from, to).split(c).length - 1;
    while (text[to - 1] === ")" && count(")") > count("(")) to--;
    while (text[from] === "(" && count("(") > count(")")) from++;
    add(end, from, false);
    add(from, to, true);
    end = to;
  }
  add(end, text.length, false);
  return parts;
}
