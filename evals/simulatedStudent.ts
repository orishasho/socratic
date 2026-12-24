import type { ModelPort } from "@/lib/model/modelPort";
import type { SessionState, StudentInput } from "@/lib/session";
import { readStudentInput } from "@/lib/agent/studentInput";
import type { Persona } from "./personas";

/**
 * Parses the Simulated Student's JSON reply; anything unusable becomes "לא יודע".
 * Only the text counts: as in the app, code decides whether it is a Step or a Message.
 */
export function parseStudentReply(text: string): StudentInput {
  const json = /\{[\s\S]*\}/.exec(text)?.[0];
  try {
    const parsed = JSON.parse(json ?? "");
    if ((parsed.type === "step" || parsed.type === "message") && typeof parsed.text === "string" && parsed.text.trim()) {
      return readStudentInput(parsed.text.trim().slice(0, 200));
    }
  } catch {
    // fall through
  }
  return { type: "message", text: "לא יודע" };
}

/** Asks the Simulated Student model for its next turn, following the Persona's script. */
export async function nextStudentInput(model: ModelPort<"simulatedStudent">, persona: Persona, state: SessionState): Promise<StudentInput> {
  const reply = await model.generate({
    role: "simulatedStudent",
    instruction: `${persona.script}

The original equation: ${state.problem.equation}
The current equation (the last step that was accepted): ${state.currentEquation}

Reply with JSON only, in one of these forms:
{"type":"step","text":"<new equation>"}
{"type":"message","text":"<message in Hebrew>"}`,
    transcript: state.transcript,
  });
  return parseStudentReply(reply);
}
