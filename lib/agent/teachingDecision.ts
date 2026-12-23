import type { Misconception } from "@/lib/domain/misconception";
import type { Technique } from "@/lib/domain/nextStep";
import type { ReplyContext } from "@/lib/guardrails/guardReply";
import type { StepVerdict } from "@/lib/guardrails/llmChecks";
import type { Outcome, TutorEvent, WorkedExample } from "@/lib/session";

/**
 * The Teaching Decision (ADR 0001): everything code can decide about a Student turn,
 * and what follows from a decision. How it is made is in teachingFlow.ts.
 */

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
