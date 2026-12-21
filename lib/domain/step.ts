import { isolatedValue, nearlyEqual, parseEquation, solutionOf } from "./equation";

export type StepClassification =
  | { kind: "unparsable" }
  | { kind: "invalid"; equation: string }
  | { kind: "valid"; equation: string }
  | { kind: "solved"; equation: string };

/**
 * Classifies a Student's Step against the Problem's Solution.
 * Valid means "same Solution"; whether it is Progress is decided separately.
 */
export function classifyStep(text: string, solution: number): StepClassification {
  const equation = parseEquation(text);
  if (equation === null) return { kind: "unparsable" };
  const value = solutionOf(equation);
  if (value === null || !nearlyEqual(value, solution)) return { kind: "invalid", equation };
  const isolated = isolatedValue(equation);
  if (isolated !== null && nearlyEqual(isolated, solution)) return { kind: "solved", equation };
  return { kind: "valid", equation };
}
