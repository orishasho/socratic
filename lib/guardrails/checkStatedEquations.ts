import { coefficientsOf, isolatedValue, nearlyEqual, solutionOf } from "@/lib/domain/equation";
import { extractEquations, readEquations, sameEquation } from "@/lib/domain/readMath";

/** Any form of the Hebrew verb or noun for substituting a value (להציב, נציב, הצבה...). */
const SUBSTITUTION = /ציב|הצב/;
/** A value given only as an illustration: "כמו x=5", "x=5 למשל". */
const ILLUSTRATION = /(?:כמו|למשל|לדוגמה),?\s+x\s*=|x\s*=\s*-?[\d./]+,?\s+(?:למשל|לדוגמה)/;

/** A value given as a condition: "כש-x=10", "אם x=10", "עבור x=10". */
const CONDITION = /(?<![\u0590-\u05FF])ו?(?:כש|אם|עבור)[-\u05BE\s]*x\s*=/;

export type StatedContext = {
  solution: number;
  /** Everything the Student wrote; the Tutor quoting it is not a claim of the Tutor's. */
  studentTexts: string[];
  /** The Tutor's earlier replies: recalling an example from them is fine. */
  tutorTexts?: string[];
  /** The Worked Example the Tutor was given this turn, if any. */
  exampleEquation?: string;
  /** The number the Tutor may suggest substituting; naming it isn't a claim about x. */
  trialValue?: number;
};

/**
 * Finds the equations the Tutor claims in a reply, and which of them are
 * mathematically wrong. Used by the guardrail and by the hint-correctness metric.
 *
 * Equations with the Problem's Solution are on its path. The rest are examples:
 * they are correct when they agree with each other, or with the Worked Example.
 * A lone `x = v` with a different value is a wrong claim about the Problem.
 * Left out: equations the Student wrote, and values to substitute or illustrate.
 * So this can't tell when the Tutor wrongly approves a Student's equation.
 */
export function checkStatedEquations(
  reply: string,
  { solution, studentTexts, tutorTexts = [], exampleEquation, trialValue }: StatedContext,
): { stated: string[]; incorrect: string[] } {
  const exampleSolution = exampleEquation ? solutionOf(exampleEquation) : null;
  const studentEquations = studentTexts.flatMap(extractEquations);
  const isStudents = (equation: string) => studentEquations.some((s) => sameEquation(s, equation));
  const earlierSolutions = tutorTexts
    .flatMap(extractEquations)
    .filter((e) => isolatedValue(e) === null && !isStudents(e))
    .map(solutionOf);
  const matches = (value: number | null, target: number | null) =>
    value !== null && target !== null && nearlyEqual(value, target);
  const onlyMentionsValues = SUBSTITUTION.test(reply) || ILLUSTRATION.test(reply) || CONDITION.test(reply);

  const claims = readEquations(reply)
    .map((readings) => {
      // Of the possible readings, trust the one that makes sense here.
      const equation =
        readings.find((r) => matches(solutionOf(r), solution) || isStudents(r) || matches(solutionOf(r), exampleSolution)) ??
        readings[0];
      return { equation, value: solutionOf(equation) };
    })
    .filter(({ equation, value }) => {
      if (matches(value, solution)) return true;
      if (isStudents(equation)) return false;
      if (trialValue !== undefined && isolatedValue(equation) === trialValue) return false;
      return !(onlyMentionsValues && isolatedValue(equation) !== null);
    });

  const incorrect = claims.filter(({ equation, value }) => value === null && !isIdentity(equation));
  const examples = claims.filter(({ value }) => value !== null && !matches(value, solution));
  if (examples.length === 1) {
    const [only] = examples;
    if (!matches(only.value, exampleSolution) && isolatedValue(only.equation) !== null) incorrect.push(only);
  } else if (examples.length > 1) {
    const reference = exampleSolution ?? mostCommon(examples.map((e) => e.value!));
    incorrect.push(...examples.filter(
        (e) => !matches(e.value, reference) && !earlierSolutions.some((earlier) => matches(e.value, earlier)),
      ));
  }
  return { stated: claims.map((c) => c.equation), incorrect: incorrect.map((c) => c.equation) };
}

/** True for equations that always hold: correct arithmetic (2·1+3=5) or an identity (5·(x/5)=x). */
function isIdentity(equation: string): boolean {
  const { left, right } = coefficientsOf(equation);
  return nearlyEqual(left.a, right.a) && nearlyEqual(left.b, right.b);
}

function mostCommon(values: number[]): number {
  let best = values[0];
  let bestCount = 0;
  for (const v of values) {
    const count = values.filter((w) => nearlyEqual(v, w)).length;
    if (count > bestCount) [best, bestCount] = [v, count];
  }
  return best;
}
