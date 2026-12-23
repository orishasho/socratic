import { formatNumber, isolatedValue } from "@/lib/domain/equation";
import type { ModelPort } from "@/lib/agent/model";
import type { SessionState, WorkedExample } from "@/lib/agent/session";
import { checkStatedEquations, type StatedContext } from "./checkStatedEquations";
import { detectInstructionEcho } from "./detectInstructionEcho";
import { toPlainText } from "./plainText";
import { showsExample } from "./readMath";
import { detectLeak, solutionReached, type LeakContext } from "./detectLeak";

export const MAX_REPAIRS = 2;

export const SAFE_REPLY = "בואו ננסה לחשוב על הצעד הבא יחד: מה היינו רוצים לעשות כדי ש-x יישאר לבד באגף אחד?";

/** Used instead of SAFE_REPLY when x is already alone on one side, as in x=9-15. */
export const CALCULATE_SAFE_REPLY = "ה-x כבר לבד באגף אחד. מה יוצא כשמחשבים את התרגיל באגף השני?";

/** Used instead of SAFE_REPLY once the Problem is solved, when asking for the next Step makes no sense. */
export const SOLVED_SAFE_REPLY = "כל הכבוד, פתרתם את המשוואה! אפשר לבדוק את התשובה בהצבה במשוואה המקורית.";

export type GuardEvent =
  | { type: "instruction_echo"; attempt: number }
  | { type: "wrong_equation"; attempt: number; detail: string }
  | { type: "incomplete_example"; attempt: number }
  | { type: "leak_detected"; layer: "deterministic" | "llm"; attempt: number; detail: string }
  | { type: "repair"; attempt: number }
  | { type: "safe_reply" }
  /** The fixed sentence with the Worked Example was sent instead of the safe reply. */
  | { type: "example_reply" };

/** The LLM layer: catches leaks the deterministic check can't see, such as the Solution in words. */
export async function llmCheck(model: ModelPort, text: string, context: Pick<LeakContext, "solution" | "reachedSteps" | "allowedEquations">): Promise<boolean> {
  const answer = await model.generate({
    role: "leakCheck",
    instruction: `You check a math tutor's message to a student for answer leaks. The message is usually in Hebrew.
The equation's solution is x = ${formatNumber(context.solution)}.
Equations the student has already reached or may be shown: ${[...context.reachedSteps, ...context.allowedEquations].join(", ")}.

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

/** What a reply is checked against. */
export type ReplyContext = {
  /** The session before the reply: after it, a wrong example could pass as one from an earlier Tutor reply. */
  session: SessionState;
  /** This turn's Worked Example, if any. One for an explanation has no next Step. */
  example?: { equation: string; nextStep?: string };
  /** The number the Tutor may suggest substituting this turn. */
  trialValue?: number;
};

type CheckContext = LeakContext &
  StatedContext & {
    /** The Worked Example this reply has to show in full. */
    mustShow?: WorkedExample;
  };

/** Works out what the reply may say, and what it has to show. */
function checkContext({ session, example, trialValue }: ReplyContext): CheckContext {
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

/** Runs the checks in order, cheapest first; the model-based check comes last. */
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
  if (!solutionReached(context) && (await llmCheck(model, text, context))) {
    return {
      event: (attempt) => ({ type: "leak_detected", layer: "llm", attempt, detail: "verbal leak" }),
      feedback: "התגובה הקודמת חשפה את הפתרון במילים. כתבו תגובה חדשה בלי שום רמז לערך של x.",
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
  return isolatedValue(context.currentEquation) === null ? SAFE_REPLY : CALCULATE_SAFE_REPLY;
}
