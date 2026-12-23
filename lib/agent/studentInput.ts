import { isMath } from "@/lib/domain/mathText";
import type { StudentInput } from "@/lib/session";

/** What a Student may put after an equation without changing it: "x=4!", "x=4 :)". Not "?", which makes it a question. */
const CLOSING_PUNCTUATION = /(?:[\s!.,;]|[:;]-?\)+|\p{Extended_Pictographic}|\uFE0F)+$/u;

/**
 * Decides what the Student sent through the single field: only math is a Step,
 * anything else is a Message. The UI uses it for the button too, so the button
 * always says what will be sent.
 */
export function readStudentInput(text: string): StudentInput {
  const trimmed = text.trim();
  const math = trimmed.replace(CLOSING_PUNCTUATION, "");
  return isMath(math) ? { type: "step", text: math } : { type: "message", text: trimmed };
}
