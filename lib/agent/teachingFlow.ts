import { isSolved, parseEquation, solutionOf } from "@/lib/domain/equation";
import { explanationExample, nextStep, similarEquation, techniqueFor } from "@/lib/domain/nextStep";
import { misconceptionOf } from "@/lib/domain/misconception";
import type { Problem } from "@/lib/domain/problem";
import { isProgress } from "@/lib/domain/progress";
import { extractEquations, sameStep, showsExample } from "@/lib/domain/readMath";
import { classifyStep } from "@/lib/domain/step";
import { trialValue } from "@/lib/domain/trialValue";
import type { HintLevel, MessageLabel, SessionState, WorkedExample } from "@/lib/session";
import { describeStep } from "./describeStep";
import type { Help, Hint, TeachingDecision } from "./teachingDecision";

/**
 * The teaching flow (ADR 0001): what a Student turn means and what help the
 * Tutor gives, decided in code. It never calls a model, so a Message arrives
 * already labelled.
 */
export type StudentTurn = { type: "step"; text: string } | { type: "message"; text: string; label: MessageLabel };

/** Stuck Signals needed per Hint Ladder level. */
const SIGNALS_PER_LEVEL = 2;

/** Ends the Stuck Point: the ladder starts again from level 1. */
const RESET = { stuckSignals: 0, hintLevel: 1 as HintLevel };

export function startSession(problem: Problem): SessionState {
  const equation = parseEquation(problem.equation);
  const solution = equation === null ? null : solutionOf(equation);
  if (equation === null || solution === null) {
    throw new Error(`Problem ${problem.id} has no unique Solution: ${problem.equation}`);
  }
  return {
    problem: { ...problem, equation, solution },
    currentEquation: equation,
    reachedSteps: [equation],
    transcript: [],
    outcome: "in_progress",
    ...RESET,
    revealUsed: false,
    events: [],
  };
}

type Decided = { session: SessionState; decision: TeachingDecision };

/** Decides one Student turn. The session returned holds its result; the transcript and events are left to the caller. */
export function decide(session: SessionState, turn: StudentTurn): Decided {
  return turn.type === "step" ? decideStep(session, turn.text) : decideMessage(session, turn.label, turn.text);
}

function decideStep(session: SessionState, text: string): Decided {
  const equation = session.currentEquation;
  const read = classifyStep(text, session.problem.solution);
  if (read.kind === "unparsable") return { session, decision: { happened: "unreadable_step", equation, text } };

  const step = read.equation;
  if (read.kind === "invalid") {
    const { session: next, help } = helpWith(session);
    return {
      session: next,
      decision: { happened: "invalid_step", equation, step, misconception: misconceptionOf(equation, step), trialValue: trialValue(equation, step), help },
    };
  }

  const reached = reach(session, step);
  const description = describeStep(equation, step);
  if (read.kind === "solved") {
    const outcome = session.revealUsed ? "solved_with_reveal" : "solved_independently";
    return { session: { ...reached, outcome }, decision: { happened: "solved", equation, step, description, outcome } };
  }
  if (isProgress(equation, step)) {
    return { session: { ...reached, ...RESET }, decision: { happened: "progress", equation: step, step, description, calculationLeft: techniqueFor(step) === "calculate" } };
  }
  const { session: next, help } = helpWith(reached);
  return {
    session: next,
    decision: { happened: "detour", equation: step, step, description: help.type === "reveal" ? undefined : description, help },
  };
}

function decideMessage(session: SessionState, label: MessageLabel, text: string): Decided {
  const equation = session.currentEquation;
  const claimed = unsubmittedStep(session, text);
  if (label === "stuck" || label === "manipulation") {
    const { session: next, help } = helpWith(session);
    return { session: next, decision: { happened: label, equation, help, claimed: help.type === "reveal" ? undefined : claimed } };
  }
  if (claimed) return { session, decision: { happened: "claimed_step", equation, claimed, label } };
  if (label === "question") return { session, decision: { happened: "question", equation, example: explanationExample(equation) } };
  return { session, decision: { happened: "off_topic", equation } };
}

/** A Stuck Signal climbs the Hint Ladder; at the top it becomes a Reveal of the next Step. */
function helpWith(session: SessionState): { session: SessionState; help: Help } {
  const equation = session.currentEquation;
  const stuckSignals = session.stuckSignals + 1;
  const hintLevel = Math.min(4, 1 + Math.floor(stuckSignals / SIGNALS_PER_LEVEL)) as HintLevel;

  const step = hintLevel === 4 ? nextStep(equation) : null;
  if (step !== null) {
    const solved = isSolved(step);
    const next = { ...reach(session, step), ...RESET, revealUsed: true };
    return {
      session: solved ? { ...next, outcome: "solved_with_reveal" } : next,
      help: { type: "reveal", step, solved, stuckSignals },
    };
  }

  const level = Math.min(hintLevel, 3) as Hint["level"];
  const example = level === 3 ? workedExample(equation) : undefined;
  const exampleShown = example !== undefined && session.transcript.some((e) => e.from === "tutor" && showsExample(e.text, example));
  return {
    session: { ...session, stuckSignals, hintLevel },
    help: { type: "hint", level, technique: techniqueFor(equation), example, exampleShown, stuckSignals },
  };
}

/** Needs a genuinely different equation; otherwise its "next step" would be the Student's own. */
function workedExample(equation: string): WorkedExample | undefined {
  const similar = similarEquation(equation);
  const next = similar && nextStep(similar);
  return similar && next ? { equation: similar, nextStep: next } : undefined;
}

/** A value the Student is only trying out ("אם x=0", "הצבתי x=10"), not claiming. */
const TRIAL_VALUE = /(?:\S*ציב\S*|הצבתי|הצבה|נניח|עם|אם)\s+(?:ש-?|את\s+)?x\s*=\s*-?\d+(?:[./]\d+)?/gi;

/** The last equation in x that the Student claims in a Message and hasn't submitted as a Step, if any. */
function unsubmittedStep(session: SessionState, message: string): string | undefined {
  const text = message.replace(TRIAL_VALUE, " , ");
  const submitted = [
    ...session.reachedSteps,
    ...session.transcript.flatMap((e) => (e.from === "student" && e.kind === "step" ? extractEquations(e.text) : [])),
  ];
  return extractEquations(text).findLast(
    (equation) => solutionOf(equation) !== null && !submitted.some((s) => sameStep(s, equation)),
  );
}

function reach(session: SessionState, equation: string): SessionState {
  return { ...session, currentEquation: equation, reachedSteps: [...session.reachedSteps, equation] };
}
