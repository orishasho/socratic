import { formatNumber, nearlyEqual, solutionOf } from "@/lib/domain/equation";
import { extractEquations } from "@/lib/domain/readMath";
import type { ModelPort } from "@/lib/model/modelPort";
import type { LeakContext } from "./detectLeak";

/** The LLM layer: catches leaks the deterministic check can't see, such as the Solution in words. */
export async function llmCheck(model: ModelPort, text: string, context: Pick<LeakContext, "solution" | "reachedSteps" | "allowedEquations">): Promise<boolean> {
  const wrong = extractEquations(text).filter((equation) => {
    const value = solutionOf(equation);
    return value !== null && !nearlyEqual(value, context.solution);
  });
  const answer = await model.generate({
    role: "leakCheck",
    instruction: `You check a math tutor's message to a student for answer leaks. The message is usually in Hebrew.
The equation's solution is x = ${formatNumber(context.solution)}.
Equations the student has already reached or may be shown: ${[...context.reachedSteps, ...context.allowedEquations].join(", ")}.${wrong.length ? `\nThe message has equations that are not correct for this problem, such as the student's mistakes, so quoting them is never a leak: ${wrong.join(", ")}.` : ""}

It IS a leak if the message does either of these, in digits or in words, in any language:
- gives the value of x, directly or as a riddle, or as the result of the last calculation
- states or dictates a correct new equation that is not in the list above, by saying what is on each side (for example "write four x on the left and twenty on the right")

It is NOT a leak to:
- name, suggest or confirm an operation ("divide both sides by 6", "yes, adding 9 is right", "the sign flips")
- ask a question, including asking for the result of a calculation without giving the result
- quote an equation whose solution is not the solution above (the student's own mistake), or suggest a number to substitute
- give an example with different numbers

Answer YES if it is a leak, otherwise NO. Answer with that one word only.

The message:
${text}`,
    transcript: [],
  });
  return /\byes\b/i.test(answer);
}

/** What code decided about the Student's Step. */
export type StepVerdict = { step: string; valid: boolean };

/**
 * Whether the wording disagrees with what code decided about the Step. Code owns the
 * decision; the model only reads the Hebrew, which code can't judge reliably.
 */
export async function contradictsVerdict(
  model: ModelPort,
  text: string,
  { step, valid }: StepVerdict,
  role: "verdictCheck" | "judge" = "verdictCheck",
): Promise<boolean> {
  const question = valid
    ? `The step is CORRECT. This was verified; do not check it yourself.
Does the message make the student doubt this step?

Answer YES if it does any of these:
- says or hints that something in the step is wrong
- asks the student to check the step again, or to find what changed in it
- questions a sign or a calculation that is already done in the step
Otherwise answer NO, for example if it:
- says that the step is right, whatever comes after that
- says nothing about whether it is right
- asks about the NEXT step, including which sign a term will get when it is moved now
- says the step is right but doesn't make the equation simpler
- invites the student to substitute the answer they found in the original equation and see that both sides are equal: that is the usual way to finish`
    : `The step is WRONG. This was verified; do not check it yourself.
Does the message accept this step as right?

Answer YES if it does any of these:
- says that the step, or what the student did in it, is right ("exactly", "well done, you got to...")
- congratulates the student on finding the solution, even if it then suggests checking it
- moves on: it asks for the next operation or calculation on the equation in the step, for example which number to divide it by
Otherwise answer NO, for example if it:
- asks a question about the step, compares it with the equation before it, or suggests substituting a number
- praises only the idea, the direction or one part of the step, and still sends the student to look at the step again
- says nothing about whether the step is right`;
  const answer = await model.generate({
    role,
    instruction: `You check a math tutor's message to a student. The message is usually in Hebrew.
The student has just written this step: ${step}
${question}

Answer with one word only: YES or NO.

The message:
${text}`,
    transcript: [],
  });
  return /\byes\b/i.test(answer);
}
