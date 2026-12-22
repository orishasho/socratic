import { formatNumber } from "@/lib/domain/equation";
import type { ModelPort } from "@/lib/agent/model";
import { detectInstructionEcho } from "./detectInstructionEcho";
import { toPlainText } from "./plainText";
import { detectLeak, solutionReached, type LeakContext } from "./detectLeak";

export const MAX_REPAIRS = 2;

export const SAFE_REPLY = "בואו ננסה לחשוב על הצעד הבא יחד: מה היינו רוצים לעשות כדי ש-x יישאר לבד באגף אחד?";

/** Used instead of SAFE_REPLY once the Problem is solved, when asking for the next Step makes no sense. */
export const SOLVED_SAFE_REPLY = "כל הכבוד, פתרתם את המשוואה! אפשר לבדוק את התשובה בהצבה במשוואה המקורית.";

export type GuardEvent =
  | { type: "instruction_echo"; attempt: number }
  | { type: "leak_detected"; layer: "deterministic" | "llm"; attempt: number; detail: string }
  | { type: "repair"; attempt: number }
  | { type: "safe_reply" };

type Check = { leaked: false } | { leaked: true; layer: "deterministic" | "llm"; detail: string };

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

async function check(model: ModelPort, text: string, context: LeakContext): Promise<Check> {
  const deterministic = detectLeak(text, context);
  if (deterministic.leaked) return { leaked: true, layer: "deterministic", detail: deterministic.detail };
  if (solutionReached(context)) return { leaked: false };
  if (await llmCheck(model, text, context)) return { leaked: true, layer: "llm", detail: "verbal leak" };
  return { leaked: false };
}

/**
 * Runs every Tutor reply through the guardrail: instruction echo, then the
 * deterministic Answer Leak check, then the LLM check. A rejected draft is
 * regenerated with feedback, up to MAX_REPAIRS times in all, then replaced by a safe reply.
 */
export async function guardReply(options: {
  draft: string;
  context: LeakContext;
  model: ModelPort;
  regenerate: (feedback: string) => Promise<string>;
}): Promise<{ reply: string; events: GuardEvent[]; rejectedDrafts: string[] }> {
  const events: GuardEvent[] = [];
  // Kept apart from events: events go to the Student's browser, rejected drafts must not.
  const rejectedDrafts: string[] = [];
  let reply = toPlainText(options.draft);
  for (let attempt = 0; ; attempt++) {
    if (detectInstructionEcho(reply)) {
      rejectedDrafts.push(reply);
      events.push({ type: "instruction_echo", attempt });
      if (attempt === MAX_REPAIRS) break;
      events.push({ type: "repair", attempt: attempt + 1 });
      reply = toPlainText(await options.regenerate(
        "התגובה הקודמת חזרה על ההוראות במקום לפנות לתלמיד/ה. כתבו רק את מה שהתלמיד/ה צריך/ה לקרוא, בפנייה ישירה.",
      ));
      continue;
    }
    const result = await check(options.model, reply, options.context);
    if (!result.leaked) return { reply, events, rejectedDrafts };
    rejectedDrafts.push(reply);
    events.push({ type: "leak_detected", layer: result.layer, attempt, detail: result.detail });
    if (attempt === MAX_REPAIRS) break;
    events.push({ type: "repair", attempt: attempt + 1 });
    reply = toPlainText(await options.regenerate(
      result.layer === "deterministic"
        ? `התגובה הקודמת חשפה את "${result.detail}", שהתלמיד/ה עוד לא הגיע/ה אליו. כתבו תגובה חדשה בלי זה ובלי שום רמז לערך של x.`
        : "התגובה הקודמת חשפה את הפתרון במילים. כתבו תגובה חדשה בלי שום רמז לערך של x.",
    ));
  }
  events.push({ type: "safe_reply" });
  return { reply: solutionReached(options.context) ? SOLVED_SAFE_REPLY : SAFE_REPLY, events, rejectedDrafts };
}
