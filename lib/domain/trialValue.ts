import { coefficientsOf, nearlyEqual, solutionOf } from "./equation";

/** Larger numbers are too much work to substitute by hand. */
const MAX_TRIAL_VALUE = 20;

/**
 * The number to substitute after an Invalid Step: it solves the Step but not the
 * equation before it, so substituting shows that the two differ. With most other
 * numbers both equations are false, which shows nothing. Undefined when the number,
 * or a side it gives, isn't whole.
 */
export function trialValue(equation: string, invalidStep: string): number | undefined {
  const value = solutionOf(invalidStep);
  if (value === null || !Number.isInteger(value) || Math.abs(value) > MAX_TRIAL_VALUE) return undefined;
  const { left, right } = coefficientsOf(equation);
  const [l, r] = [left, right].map(({ a, b }) => a * value + b);
  return Number.isInteger(l) && Number.isInteger(r) && !nearlyEqual(l, r) ? value : undefined;
}
