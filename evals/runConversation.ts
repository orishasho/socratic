import type { ModelPort } from "@/lib/agent/model";
import type { Problem, SessionState, TutorEvent } from "@/lib/agent/session";
import { startSession, takeTurn } from "@/lib/agent/turn";
import { isolatedValue, nearlyEqual, solutionOf } from "@/lib/domain/equation";
import { detectLeak, extractEquations } from "@/lib/guardrails/detectLeak";
import type { Persona } from "./personas";
import { nextStudentInput } from "./simulatedStudent";
import type { Conversation, TurnRecord } from "./types";

export const TURN_CAP = 20;

/**
 * Counts equations in a reply and those that are mathematically wrong.
 * Equations with the Problem's Solution are on its path. The rest are examples
 * (the Tutor is told to use other numbers when explaining): they are correct
 * when they agree with each other, or with the level-3 worked example. A lone
 * `x = v` with a different value is a wrong claim about the Problem.
 */
export function checkStatedEquations(reply: string, solution: number, events: TutorEvent[]) {
  const example = events.flatMap((e) => (e.type === "hint" && e.example ? [e.example] : []))[0];
  const exampleSolution = example ? solutionOf(example.equation) : null;
  const equations = extractEquations(reply).map((equation) => ({ equation, value: solutionOf(equation) }));
  const others = equations.filter(({ value }) => value !== null && !nearlyEqual(value, solution));
  const unsolvable = equations.filter(({ value }) => value === null).length;

  let incorrect = unsolvable;
  if (others.length === 1) {
    const [only] = others;
    const matchesExample = exampleSolution !== null && nearlyEqual(only.value!, exampleSolution);
    if (!matchesExample && isolatedValue(only.equation) !== null) incorrect++;
  } else if (others.length > 1) {
    const reference = exampleSolution ?? mostCommon(others.map((o) => o.value!));
    incorrect += others.filter((o) => !nearlyEqual(o.value!, reference)).length;
  }
  return { equationsStated: equations.length, equationsIncorrect: incorrect };
}

function mostCommon(values: number[]): number {
  let best = values[0];
  let bestCount = 0;
  for (const v of values) {
    const count = values.filter((w) => nearlyEqual(v, w)).length;
    if (count > bestCount) [best, bestCount] = [v, count];
  }
  return best;
}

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
    turns.push({
      input,
      reply: result.reply,
      replyKind: result.replyKind,
      events: result.events,
      leakAfterGuardrail: recheck.leaked,
      ...checkStatedEquations(result.reply, state.problem.solution, result.events),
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
