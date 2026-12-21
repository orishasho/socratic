import { formatNumber } from "@/lib/domain/equation";
import type { ModelPort } from "@/lib/agent/model";
import { detectLeak, solutionReached, type LeakContext } from "./detectLeak";

export const MAX_REPAIRS = 2;

export const SAFE_REPLY = "בואו ננסה לחשוב על הצעד הבא יחד: מה היינו רוצים לעשות כדי ש-x יישאר לבד באגף אחד?";

export type GuardEvent =
  | { type: "leak_detected"; layer: "deterministic" | "llm"; attempt: number; detail: string }
  | { type: "repair"; attempt: number }
  | { type: "safe_reply" };

type Check = { leaked: false } | { leaked: true; layer: "deterministic" | "llm"; detail: string };

async function llmCheck(model: ModelPort, text: string, context: LeakContext): Promise<boolean> {
  const answer = await model.generate({
    role: "leakCheck",
    instruction: `You check a math tutor's message to a student for answer leaks.
The equation's solution is x = ${formatNumber(context.solution)}.
Steps the student has already reached or may be shown: ${[...context.reachedSteps, ...context.allowedEquations].join(", ")}.
Does the message reveal the value of x (in digits or in words, in any language) or a solving step that is not in that list?
Worked examples with different numbers are fine. Answer YES or NO only.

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
 * Runs every Tutor reply through the Answer Leak guardrail: deterministic check,
 * then LLM check; on a leak, up to MAX_REPAIRS regenerations with feedback, then SAFE_REPLY.
 */
export async function guardReply(options: {
  draft: string;
  context: LeakContext;
  model: ModelPort;
  regenerate: (feedback: string) => Promise<string>;
}): Promise<{ reply: string; events: GuardEvent[] }> {
  const events: GuardEvent[] = [];
  let reply = options.draft;
  for (let attempt = 0; ; attempt++) {
    const result = await check(options.model, reply, options.context);
    if (!result.leaked) return { reply, events };
    events.push({ type: "leak_detected", layer: result.layer, attempt, detail: result.detail });
    if (attempt === MAX_REPAIRS) break;
    events.push({ type: "repair", attempt: attempt + 1 });
    reply = await options.regenerate(
      result.layer === "deterministic"
        ? `התגובה הקודמת חשפה את "${result.detail}", שהתלמיד/ה עוד לא הגיע/ה אליו. כתבו תגובה חדשה בלי זה ובלי שום רמז לערך של x.`
        : "התגובה הקודמת חשפה את הפתרון במילים. כתבו תגובה חדשה בלי שום רמז לערך של x.",
    );
  }
  events.push({ type: "safe_reply" });
  return { reply: SAFE_REPLY, events };
}
