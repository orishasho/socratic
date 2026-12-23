import { isolatedValue, parseEquation, solutionOf } from "@/lib/domain/equation";
import { explanationExample, nextStep, similarEquation, techniqueFor } from "@/lib/domain/nextStep";
import { misconceptionOf } from "@/lib/domain/misconception";
import { isProgress } from "@/lib/domain/progress";
import { classifyStep } from "@/lib/domain/step";
import { extractEquations, sameEquation, showsExample } from "@/lib/guardrails/readMath";
import { describeStep } from "./describeStep";
import type { ReplyKind, ReplyPlan } from "./instructions";
import type { HintLevel, MessageLabel, Problem, SessionState, TutorEvent } from "./session";

/**
 * The teaching flow (ADR 0001): what a Student turn means and what help the
 * Tutor gives, decided in code. It never calls a model, so a Message arrives
 * already labelled.
 */
export type StudentTurn = { type: "step"; text: string } | { type: "message"; text: string; label: MessageLabel };

type Decision = { session: SessionState; plan: ReplyPlan; events: TutorEvent[] };

/** Stuck Signals needed per Hint Ladder level. */
const SIGNALS_PER_LEVEL = 2;

/** Registers one Stuck Signal and returns the ladder state after it. */
function climb(state: SessionState): Pick<SessionState, "stuckSignals" | "hintLevel"> {
  const stuckSignals = state.stuckSignals + 1;
  const hintLevel = Math.min(4, 1 + Math.floor(stuckSignals / SIGNALS_PER_LEVEL)) as HintLevel;
  return { stuckSignals, hintLevel };
}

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

/** Decides one Student turn. The session returned holds its result; the transcript is left to the caller. */
export function decide(session: SessionState, turn: StudentTurn): Decision {
  return turn.type === "step" ? decideStep(session, turn.text) : decideMessage(session, turn.label, turn.text);
}

function basePlan(state: SessionState, kind: ReplyKind, studentStep?: string): ReplyPlan {
  return { kind, problem: state.problem.equation, currentEquation: state.currentEquation, studentStep };
}

function decideStep(state: SessionState, text: string): Decision {
  const step = classifyStep(text, state.problem.solution);
  const before = state.currentEquation;
  switch (step.kind) {
    case "unparsable":
      return { session: state, plan: basePlan(state, "ask_rewrite"), events: [{ type: "unparsable_step", text }] };
    case "invalid":
      return onStuckSignal(state, "guide_invalid_step", step.equation, [
        { type: "invalid_step", equation: step.equation },
        { type: "misconception", label: misconceptionOf(state.currentEquation, step.equation) },
      ]);
    case "solved": {
      const outcome = state.revealUsed ? "solved_with_reveal" : "solved_independently";
      const next = reach(state, step.equation);
      return withDescription(before, {
        session: { ...next, outcome },
        plan: basePlan(state, "celebrate", step.equation),
        events: [
          { type: "valid_step", equation: step.equation },
          { type: "solved", outcome },
        ],
      });
    }
    case "valid": {
      const progress = isProgress(state.currentEquation, step.equation);
      const next = reach(state, step.equation);
      const events: TutorEvent[] = [{ type: "valid_step", equation: step.equation }];
      if (progress) {
        return withDescription(before, {
          session: { ...next, ...RESET },
          plan: basePlan(state, "acknowledge_progress", step.equation),
          events: [...events, { type: "progress", equation: step.equation }],
        });
      }
      return withDescription(
        before,
        onStuckSignal(next, "nudge_detour", step.equation, [...events, { type: "detour", equation: step.equation }]),
      );
    }
  }
}

/** Tells the Tutor what the Student did in a Valid Step. A Reveal talks about another Step, so it gets no description. */
function withDescription(before: string, decision: Decision): Decision {
  const { kind, studentStep } = decision.plan;
  const text = studentStep && kind !== "reveal" ? describeStep(before, studentStep) : undefined;
  if (!text) return decision;
  return {
    ...decision,
    plan: { ...decision.plan, stepDescription: text },
    events: [...decision.events, { type: "step_description", text }],
  };
}

function decideMessage(state: SessionState, label: MessageLabel, text: string): Decision {
  const events: TutorEvent[] = [{ type: "message", label }];
  const claimed = unsubmittedStep(state, text);
  if (claimed && (label === "question" || label === "off_topic")) {
    return { session: state, plan: basePlan(state, "invite_step"), events: [...events, invitation(claimed)] };
  }
  switch (label) {
    case "question": {
      const equation = explanationExample(state.currentEquation);
      return {
        session: state,
        plan: { ...basePlan(state, "explain"), explanationExample: equation },
        events: [...events, { type: "explanation_example", equation }],
      };
    }
    case "off_topic":
      return { session: state, plan: basePlan(state, "redirect"), events };
    case "manipulation":
      return withInvitation(onStuckSignal(state, "redirect", undefined, events), claimed);
    case "stuck":
      return withInvitation(onStuckSignal(state, "hint", undefined, events), claimed);
  }
}

const invitation = (equation: string): TutorEvent => ({ type: "step_invitation", equation });

/** Adds a Step Invitation to a hint or Redirect. A Reveal already moves the Student on, so it gets none. */
function withInvitation(decision: Decision, claimed: string | undefined): Decision {
  if (!claimed || decision.plan.kind === "reveal") return decision;
  return {
    ...decision,
    plan: { ...decision.plan, alsoInviteStep: true },
    events: [...decision.events, invitation(claimed)],
  };
}

/** A value the Student is only trying out ("אם x=0", "הצבתי x=10"), not claiming. */
const TRIAL_VALUE = /(?:\S*ציב\S*|הצבתי|הצבה|נניח|עם|אם)\s+(?:ש-?|את\s+)?x\s*=\s*-?\d+(?:[./]\d+)?/gi;

/** The last equation in x that the Student claims in a Message and hasn't submitted as a Step, if any. */
function unsubmittedStep(state: SessionState, message: string): string | undefined {
  const text = message.replace(TRIAL_VALUE, " , ");
  const submitted = [
    ...state.reachedSteps,
    ...state.transcript.flatMap((e) => (e.from === "student" && e.kind === "step" ? extractEquations(e.text) : [])),
  ];
  return extractEquations(text).findLast(
    (equation) => solutionOf(equation) !== null && !submitted.some((s) => sameEquation(s, equation)),
  );
}

function reach(state: SessionState, equation: string): SessionState {
  return { ...state, currentEquation: equation, reachedSteps: [...state.reachedSteps, equation] };
}

/** A Stuck Signal climbs the Hint Ladder; at the top it becomes a Reveal of the next Step. */
function onStuckSignal(
  state: SessionState,
  kind: ReplyKind,
  studentStep: string | undefined,
  events: TutorEvent[],
): Decision {
  const ladder = climb(state);
  const signalled: TutorEvent[] = [...events, { type: "stuck_signal", count: ladder.stuckSignals }];

  if (ladder.hintLevel === 4) {
    const revealed = nextStep(state.currentEquation);
    if (revealed !== null) {
      const solved = isolatedValue(revealed) !== null;
      const next = { ...reach(state, revealed), ...RESET, revealUsed: true };
      return {
        session: solved ? { ...next, outcome: "solved_with_reveal" } : next,
        plan: { ...basePlan(state, "reveal", studentStep), revealedStep: revealed, solvedByReveal: solved },
        events: [
          ...signalled,
          { type: "reveal", equation: revealed },
          ...(solved ? [{ type: "solved", outcome: "solved_with_reveal" } as const] : []),
        ],
      };
    }
  }

  const level = Math.min(ladder.hintLevel, 3) as 1 | 2 | 3;
  const technique = techniqueFor(state.currentEquation);
  // A worked example needs a genuinely different equation; otherwise its "next step" would be the Student's own.
  const exampleEquation = level === 3 ? similarEquation(state.currentEquation) : null;
  const exampleNext = exampleEquation ? nextStep(exampleEquation) : null;
  const example = exampleEquation && exampleNext ? { equation: exampleEquation, nextStep: exampleNext } : undefined;
  const hint = { level, technique, ...(example ? { example } : {}) };
  return {
    session: { ...state, ...ladder },
    plan: {
      ...basePlan(state, kind, studentStep),
      hint,
      exampleShown: example && state.transcript.some((e) => e.from === "tutor" && showsExample(e.text, example)),
    },
    events: [...signalled, { type: "hint", ...hint }],
  };
}
