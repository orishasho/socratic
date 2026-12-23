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
