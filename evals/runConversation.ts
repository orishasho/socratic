import type { ModelPort } from "@/lib/model/modelPort";
import type { Problem } from "@/lib/domain/problem";
import type { SessionState } from "@/lib/session";
import { startSession, takeTurn } from "@/lib/agent/turn";
import { checkReply } from "@/lib/guardrails/guardReply";
import type { Persona } from "./personas";
import { nextStudentInput } from "./simulatedStudent";
import type { Conversation, TurnRecord } from "./types";

export const TURN_CAP = 20;

/** Runs one Simulated Student through one Problem until an Outcome or the turn cap (Abandoned). */
export async function runConversation(options: {
  persona: Persona;
  problem: Problem;
  tutorModel: ModelPort;
  studentModel: ModelPort<"simulatedStudent"> | "offline";
}): Promise<Conversation> {
  const { persona, problem } = options;
  let state: SessionState = startSession(problem);
  const turns: TurnRecord[] = [];

  while (state.outcome === "in_progress" && turns.length < TURN_CAP) {
    const input =
      options.studentModel === "offline"
        ? persona.offline(state.currentEquation, turns.length)
        : await nextStudentInput(options.studentModel, persona, state);
    const result = await takeTurn(state, input, { model: options.tutorModel });
    const check = checkReply(result.reply, result.replyContext);
    turns.push({
      input,
      reply: result.reply,
      replyKind: result.replyKind,
      events: result.events,
      leakAfterGuardrail: check.leaked,
      rejectedDrafts: result.rejectedDrafts,
      equationsStated: check.stated.length,
      equationsIncorrect: check.incorrect.length,
    });
    state = result.state;
  }

  return {
    persona: persona.id,
    problem,
    outcome: state.outcome === "in_progress" ? "abandoned" : state.outcome,
    turns,
  };
}
