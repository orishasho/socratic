import { isMath } from "@/lib/domain/mathText";
import type { StudentInput } from "./session";

/**
 * Decides what the Student sent through the single field: only math is a Step,
 * anything else is a Message. The UI uses it for the button too, so the button
 * always says what will be sent.
 */
export function readStudentInput(text: string): StudentInput {
  const trimmed = text.trim();
  return { type: isMath(trimmed) ? "step" : "message", text: trimmed };
}
