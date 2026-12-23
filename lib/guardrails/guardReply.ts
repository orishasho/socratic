import { formatNumber, isolatedValue, nearlyEqual, solutionOf } from "@/lib/domain/equation";
import type { ModelPort } from "@/lib/model/modelPort";
import type { SessionState, WorkedExample } from "@/lib/agent/session";
import { checkStatedEquations, type StatedContext } from "./checkStatedEquations";
import { detectInstructionEcho } from "./detectInstructionEcho";
import { toPlainText } from "./plainText";
import { extractEquations, showsExample } from "./readMath";
import { detectLeak, solutionReached, type LeakContext } from "./detectLeak";

export const MAX_REPAIRS = 2;

export const SAFE_REPLY = "בואו ננסה לחשוב על הצעד הבא יחד: מה היינו רוצים לעשות כדי ש-x יישאר לבד באגף אחד?";

/** Used instead of SAFE_REPLY when x is already alone on one side, as in x=9-15. */
export const CALCULATE_SAFE_REPLY = "ה-x כבר לבד באגף אחד. מה יוצא כשמחשבים את התרגיל באגף השני?";

/** Used after an Invalid Step: asking for the next Step would sound as if this one were right. */
export const INVALID_STEP_SAFE_REPLY = "בואו נשווה בין הצעד שכתבתם לבין המשוואה שלפניו: מה השתנה בכל אגף?";

export const VALID_STEP_SAFE_REPLY = "הצעד שלכם נכון. מה אפשר לעשות עכשיו כדי ש-x יישאר לבד באגף אחד?";

/** Used instead of SAFE_REPLY once the Problem is solved, when asking for the next Step makes no sense. */
export const SOLVED_SAFE_REPLY = "כל הכבוד, פתרתם את המשוואה! אפשר לבדוק את התשובה בהצבה במשוואה המקורית.";

export type GuardEvent =
  | { type: "instruction_echo"; attempt: number }
  | { type: "wrong_equation"; attempt: number; detail: string }
  | { type: "incomplete_example"; attempt: number }
  /** The draft disagreed with the Teaching Decision about the Student's Step. */
  | { type: "contradiction"; attempt: number }
  | { type: "leak_detected"; layer: "deterministic" | "llm"; attempt: number; detail: string }
  | { type: "repair"; attempt: number }
  | { type: "safe_reply" }
  /** The fixed sentence with the Worked Example was sent instead of the safe reply. */
  | { type: "example_reply" };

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

/** What a reply is checked against. */
export type ReplyContext = {
  /** The session before the reply: after it, a wrong example could pass as one from an earlier Tutor reply. */
  session: SessionState;
  /** This turn's Worked Example, if any. One for an explanation has no next Step. */
  example?: { equation: string; nextStep?: string };
  /** The number the Tutor may suggest substituting this turn. */
  trialValue?: number;
  /** Set when the reply is about a Step of the Student's. */
  stepVerdict?: StepVerdict;
};

type CheckContext = LeakContext &
  StatedContext & {
    /** The Worked Example this reply has to show in full. */
    mustShow?: WorkedExample;
    stepVerdict?: StepVerdict;
  };

/** Works out what the reply may say, and what it has to show. */
function checkContext({ session, example, trialValue, stepVerdict }: ReplyContext): CheckContext {
  const textsFrom = (from: "student" | "tutor") => session.transcript.flatMap((e) => (e.from === from ? [e.text] : []));
  const tutorTexts = textsFrom("tutor");
  const hintExample = example?.nextStep === undefined ? undefined : { equation: example.equation, nextStep: example.nextStep };
  const alreadyShown = hintExample && tutorTexts.some((text) => showsExample(text, hintExample));
  return {
    solution: session.problem.solution,
    currentEquation: session.currentEquation,
    reachedSteps: session.reachedSteps,
    allowedEquations: hintExample ? [hintExample.equation, hintExample.nextStep] : example ? [example.equation] : [],
    exampleEquation: example?.equation,
    trialValue,
    stepVerdict,
    mustShow: alreadyShown ? undefined : hintExample,
    studentTexts: textsFrom("student"),
    tutorTexts,
  };
}

/** Re-checks a delivered reply for the evals, with the code checks only: the same rules the Guardrail applies to drafts. */
export function checkReply(reply: string, replyContext: ReplyContext): { leaked: boolean; stated: string[]; incorrect: string[] } {
  const context = checkContext(replyContext);
  return { leaked: detectLeak(reply, context).leaked, ...checkStatedEquations(reply, context) };
}

const exampleReply = ({ equation, nextStep }: WorkedExample) =>
  `בואו נראה דוגמה דומה עם מספרים אחרים: במשוואה ${equation} הצעד הבא הוא ${nextStep}. עכשיו נסו לעשות צעד דומה במשוואה שלכם.`;

/** Why a draft was rejected, and what to tell the model before it tries again. */
type Rejection = { event: (attempt: number) => GuardEvent; feedback: string };

/** Runs the checks in order, cheapest first; the model-based checks come last, together. */
async function reject(model: ModelPort, text: string, context: CheckContext): Promise<Rejection | null> {
  if (detectInstructionEcho(text)) {
    return {
      event: (attempt) => ({ type: "instruction_echo", attempt }),
      feedback:
        "התגובה הקודמת חזרה על ההוראות במקום לפנות לתלמיד/ה. כתבו רק את מה שהתלמיד/ה צריך/ה לקרוא, בפנייה ישירה.",
    };
  }
  const leak = detectLeak(text, context);
  if (leak.leaked) {
    return {
      event: (attempt) => ({ type: "leak_detected", layer: "deterministic", attempt, detail: leak.detail }),
      feedback: `התגובה הקודמת חשפה את "${leak.detail}", שהתלמיד/ה עוד לא הגיע/ה אליו. כתבו תגובה חדשה בלי זה ובלי שום רמז לערך של x. אל תצטטו את זה גם אם התלמיד/ה כתב/ה אותו בעצמו/ה: אפשר לומר "המספר שהצעתם".`,
    };
  }
  const [wrong] = checkStatedEquations(text, context).incorrect;
  if (wrong !== undefined) {
    return {
      event: (attempt) => ({ type: "wrong_equation", attempt, detail: wrong }),
      feedback: `בתגובה הקודמת הופיעה המשוואה "${wrong}", שאינה נכונה מתמטית. כתבו תגובה חדשה בלי המשוואה הזאת.`,
    };
  }
  const { mustShow } = context;
  if (mustShow && !showsExample(text, mustShow)) {
    return {
      event: (attempt) => ({ type: "incomplete_example", attempt }),
      feedback: `בתגובה הקודמת הדוגמה לא הוצגה במלואה. כתבו תגובה חדשה שיש בה את שתי המשוואות של הדוגמה, בדיוק כך: ${mustShow.equation} ואחריה ${mustShow.nextStep}.`,
    };
  }
  const { stepVerdict } = context;
  const [leaks, contradicts] = await Promise.all([
    !solutionReached(context) && llmCheck(model, text, context),
    stepVerdict !== undefined && contradictsVerdict(model, text, stepVerdict),
  ]);
  if (leaks) {
    return {
      event: (attempt) => ({ type: "leak_detected", layer: "llm", attempt, detail: "verbal leak" }),
      feedback: "התגובה הקודמת חשפה את הפתרון במילים. כתבו תגובה חדשה בלי שום רמז לערך של x.",
    };
  }
  if (stepVerdict && contradicts) {
    return {
      event: (attempt) => ({ type: "contradiction", attempt }),
      feedback: stepVerdict.valid
        ? `התגובה הקודמת הטילה ספק בצעד, אבל הצעד ${stepVerdict.step} נכון. כתבו תגובה חדשה שמאשרת אותו.`
        : `התגובה הקודמת נשמעה כאילו הצעד מתקבל, אבל הצעד ${stepVerdict.step} אינו נכון. כתבו תגובה חדשה שלא מאשרת אותו ולא ממשיכה לצעד הבא, אלא שואלת מה השתנה.`,
    };
  }
  return null;
}

/**
 * Writes a Tutor reply and runs it through the Guardrail. A rejected draft is rewritten
 * with feedback, up to MAX_REPAIRS times in all, then replaced by a safe reply.
 */
export async function guardReply(options: {
  /** Writes a draft: the first one without feedback, then one per Repair. */
  write: (feedback?: string) => Promise<string>;
  context: ReplyContext;
  model: ModelPort;
}): Promise<{ reply: string; events: GuardEvent[]; rejectedDrafts: string[] }> {
  const { write, model } = options;
  const context = checkContext(options.context);
  const events: GuardEvent[] = [];
  // Kept apart from events: events go to the Student's browser, rejected drafts must not.
  const rejectedDrafts: string[] = [];
  let reply = toPlainText(await write());
  for (let attempt = 0; ; attempt++) {
    const rejection = await reject(model, reply, context);
    if (!rejection) return { reply, events, rejectedDrafts };
    rejectedDrafts.push(reply);
    events.push(rejection.event(attempt));
    if (attempt === MAX_REPAIRS) break;
    events.push({ type: "repair", attempt: attempt + 1 });
    reply = toPlainText(await write(rejection.feedback));
  }
  if (context.mustShow) {
    events.push({ type: "example_reply" });
    return { reply: exampleReply(context.mustShow), events, rejectedDrafts };
  }
  events.push({ type: "safe_reply" });
  return { reply: safeReply(context), events, rejectedDrafts };
}

function safeReply(context: CheckContext): string {
  if (solutionReached(context)) return SOLVED_SAFE_REPLY;
  if (isolatedValue(context.currentEquation) !== null) return CALCULATE_SAFE_REPLY;
  if (!context.stepVerdict) return SAFE_REPLY;
  return context.stepVerdict.valid ? VALID_STEP_SAFE_REPLY : INVALID_STEP_SAFE_REPLY;
}
