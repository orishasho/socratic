import type { ModelPort } from "@/lib/model/modelPort";
import type { GuardEvent, SessionState, WorkedExample } from "@/lib/session";
import { toPlainText } from "@/lib/domain/plainText";
import { showsExample } from "@/lib/domain/readMath";
import { checkStatedEquations, type StatedContext } from "./checkStatedEquations";
import { detectInstructionEcho } from "./detectInstructionEcho";
import { detectLeak, solutionReached, type LeakContext } from "./detectLeak";
import { contradictsVerdict, llmCheck, type StepVerdict } from "./llmChecks";
import { exampleReply, safeReply } from "./safeReplies";

export const MAX_REPAIRS = 2;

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
