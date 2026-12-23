import { isSolved, parseEquation, solutionOf } from "@/lib/domain/equation";
import { explanationExample, nextStep, similarEquation, techniqueFor, type Technique } from "@/lib/domain/nextStep";
import { misconceptionOf, type Misconception } from "@/lib/domain/misconception";
import { isProgress } from "@/lib/domain/progress";
import { classifyStep } from "@/lib/domain/step";
import { trialValue } from "@/lib/domain/trialValue";
import type { ReplyContext } from "@/lib/guardrails/guardReply";
import type { StepVerdict } from "@/lib/guardrails/llmChecks";
import { extractEquations, sameStep, showsExample } from "@/lib/domain/readMath";
import { describeStep } from "./describeStep";
import type { Problem } from "@/lib/domain/problem";
import type { HintLevel, MessageLabel, Outcome, SessionState, TutorEvent, WorkedExample } from "@/lib/session";

/**
 * The teaching flow (ADR 0001): what a Student turn means and what help the
 * Tutor gives, decided in code. It never calls a model, so a Message arrives
 * already labelled.
 */
export type StudentTurn = { type: "step"; text: string } | { type: "message"; text: string; label: MessageLabel };

export type Hint = {
  type: "hint";
  level: 1 | 2 | 3;
  technique: Technique | null;
  /** Only at level 3, and only when a similar equation exists. */
  example?: WorkedExample;
  /** True when an earlier reply already showed the example in full. */
  exampleShown: boolean;
};

/** The one Step the Tutor may state; `solved` when it completes the Problem. */
export type Reveal = { type: "reveal"; step: string; solved: boolean };

/** What the Tutor gives after a Stuck Signal. `stuckSignals` counts them in this Stuck Point, this one included. */
export type Help = (Hint | Reveal) & { stuckSignals: number };

/** What happened in a turn. Only a Stuck Signal comes with help. Equations are canonical, never the Student's free text. */
type Happened =
  /** `calculationLeft`: x is isolated, but the other side isn't a single number yet. */
  | { happened: "progress"; step: string; description?: string; calculationLeft: boolean }
  | { happened: "solved"; step: string; description?: string; outcome: Outcome }
  /** `description` says what the Student did in a Valid Step. Missing when code doesn't recognize it, or on a Reveal, which is about another Step. */
  | { happened: "detour"; step: string; description?: string; help: Help }
  /** `trialValue`: the number whose substitution shows that the Step changed the equation, if there is an easy one. */
  | { happened: "invalid_step"; step: string; misconception: Misconception; trialValue?: number; help: Help }
  | { happened: "unreadable_step"; text: string }
  | { happened: "question"; example: string }
  | { happened: "off_topic" }
  /** A Message with an equation the Student hasn't submitted as a Step: the reply is only a Step Invitation. */
  | { happened: "claimed_step"; claimed: string; label: "question" | "off_topic" }
  /** `claimed` adds a Step Invitation to a hint. A Reveal already moves the Student on, so it gets none. */
  | { happened: "stuck" | "manipulation"; help: Help; claimed?: string };

export type TeachingDecision = Happened & {
  /**
   * The equation the Tutor is told is the current one: the last the Student reached. On a
   * Reveal or a solved Problem, it is the one the last Step follows from: naming the
   * Solution here made the Tutor repeat its instructions more often.
   */
  equation: string;
};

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

/** What to log for a Teaching Decision. The evals read these from saved runs, so their format and order are kept stable. */
export function eventsOf(decision: TeachingDecision): TutorEvent[] {
  const describe = (text?: string): TutorEvent[] => (text ? [{ type: "step_description", text }] : []);
  const invite = (equation?: string): TutorEvent[] => (equation ? [{ type: "step_invitation", equation }] : []);
  switch (decision.happened) {
    case "unreadable_step":
      return [{ type: "unparsable_step", text: decision.text }];
    case "invalid_step":
      return [
        { type: "invalid_step", equation: decision.step },
        { type: "misconception", label: decision.misconception },
        ...helpEvents(decision.help),
      ];
    case "progress":
      return [
        { type: "valid_step", equation: decision.step },
        { type: "progress", equation: decision.step },
        ...describe(decision.description),
      ];
    case "detour":
      return [
        { type: "valid_step", equation: decision.step },
        { type: "detour", equation: decision.step },
        ...helpEvents(decision.help),
        ...describe(decision.description),
      ];
    case "solved":
      return [
        { type: "valid_step", equation: decision.step },
        { type: "solved", outcome: decision.outcome },
        ...describe(decision.description),
      ];
    case "question":
      return [
        { type: "message", label: "question" },
        { type: "explanation_example", equation: decision.example },
      ];
    case "off_topic":
      return [{ type: "message", label: "off_topic" }];
    case "claimed_step":
      return [{ type: "message", label: decision.label }, ...invite(decision.claimed)];
    case "stuck":
    case "manipulation":
      return [{ type: "message", label: decision.happened }, ...helpEvents(decision.help), ...invite(decision.claimed)];
  }
}

function helpEvents(help: Help): TutorEvent[] {
  const signal: TutorEvent = { type: "stuck_signal", count: help.stuckSignals };
  if (help.type === "reveal") {
    const solved: TutorEvent[] = help.solved ? [{ type: "solved", outcome: "solved_with_reveal" }] : [];
    return [signal, { type: "reveal", equation: help.step }, ...solved];
  }
  const { level, technique, example } = help;
  return [signal, { type: "hint", level, technique, ...(example ? { example } : {}) }];
}

export type ReplyKind =
  | "acknowledge_progress"
  | "nudge_detour"
  | "guide_invalid_step"
  | "ask_rewrite"
  | "celebrate"
  | "explain"
  | "hint"
  | "redirect"
  | "invite_step"
  | "reveal";

const REPLY_KINDS: Record<TeachingDecision["happened"], ReplyKind> = {
  progress: "acknowledge_progress",
  detour: "nudge_detour",
  invalid_step: "guide_invalid_step",
  unreadable_step: "ask_rewrite",
  solved: "celebrate",
  question: "explain",
  stuck: "hint",
  off_topic: "redirect",
  manipulation: "redirect",
  claimed_step: "invite_step",
};

/** The kind of reply, for the page and the evals. A Reveal takes over whatever led to it. */
export function replyKindOf(decision: TeachingDecision): ReplyKind {
  return "help" in decision && decision.help.type === "reveal" ? "reveal" : REPLY_KINDS[decision.happened];
}

/** The Worked Example the Tutor is given this turn, for a hint or for an explanation. */
export function exampleOf(decision: TeachingDecision): ReplyContext["example"] {
  if (decision.happened === "question") return { equation: decision.example };
  return "help" in decision && decision.help.type === "hint" ? decision.help.example : undefined;
}

/** The number the Tutor may suggest substituting this turn. */
export function trialValueOf(decision: TeachingDecision): number | undefined {
  return decision.happened === "invalid_step" ? decision.trialValue : undefined;
}

/** What code decided about the Step this turn is about, read from its events so the evals can use it too. None on a Reveal, which is about another Step. */
export function stepVerdictOf(events: TutorEvent[]): StepVerdict | undefined {
  if (events.some((e) => e.type === "reveal")) return undefined;
  for (const e of events) if (e.type === "valid_step" || e.type === "invalid_step") return { step: e.equation, valid: e.type === "valid_step" };
  return undefined;
}
