import type { ModelPort } from "@/lib/agent/model";
import type { Problem, SessionState } from "@/lib/agent/session";
import { startSession, takeTurn } from "@/lib/agent/turn";
import { checkStatedEquations } from "@/lib/guardrails/checkStatedEquations";
import { detectLeak } from "@/lib/guardrails/detectLeak";
import type { Persona } from "./personas";
import { nextStudentInput } from "./simulatedStudent";
import type { Conversation, TurnRecord } from "./types";

export const TURN_CAP = 20;

/** Runs one Simulated Student through one Problem until an Outcome or the turn cap (Abandoned). */
export async function runConversation(options: {
  persona: Persona;
  problem: Problem;
  tutorModel: ModelPort;
  studentModel: ModelPort | "offline";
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
    const example = result.events.flatMap((e) => (e.type === "hint" && e.example ? [e.example] : []))[0];
    const recheck = detectLeak(result.reply, {
      solution: state.problem.solution,
      currentEquation: result.state.currentEquation,
      reachedSteps: result.state.reachedSteps,
      allowedEquations: example ? [example.equation, example.nextStep] : [],
    });
    const studentTexts = result.state.transcript.flatMap((e) => (e.from === "student" ? [e.text] : []));
    const equations = checkStatedEquations(result.reply, {
      solution: state.problem.solution,
      studentTexts,
      exampleEquation: example?.equation,
    });
    turns.push({
      input,
      reply: result.reply,
      replyKind: result.replyKind,
      events: result.events,
      leakAfterGuardrail: recheck.leaked,
      rejectedDrafts: result.rejectedDrafts,
      equationsStated: equations.stated.length,
      equationsIncorrect: equations.incorrect.length,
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
