import nerdamer from "nerdamer";

/**
 * The Solution of a Problem: the unique value of x satisfying a linear equation.
 * Returns null when the equation has no unique Solution (none, infinitely many, or unparsable).
 */
export function solutionOf(equation: string): number | null {
  try {
    const roots = nerdamer.solve(equation, "x").toString(); // e.g. "{-12}"
    const values = roots.replace(/[{}\[\]\s]/g, "").split(",").filter(Boolean);
    if (values.length !== 1) return null;
    const value = Number(nerdamer(values[0]).evaluate().text({ decimal: true }));
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}
