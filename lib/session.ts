import type { Misconception } from "@/lib/domain/misconception";
import type { Technique } from "@/lib/domain/nextStep";
import type { Problem } from "@/lib/domain/problem";
import type { TranscriptEntry } from "@/lib/model/modelPort";

export type Outcome = "in_progress" | "solved_independently" | "solved_with_reveal" | "abandoned";

export type StudentInput = { type: "step"; text: string } | { type: "message"; text: string };

export type MessageLabel = "question" | "stuck" | "off_topic" | "manipulation";

/** Hint Ladder levels 1–3 are hints; reaching level 4 is a Reveal. */
export type HintLevel = 1 | 2 | 3 | 4;

export type WorkedExample = { equation: string; nextStep: string };

/** What code decided about the Student's Step. */
export type StepVerdict = { step: string; valid: boolean };

/** What the Guardrail did to a draft. */
export type GuardEvent =
  | { type: "instruction_echo"; attempt: number }
  | { type: "wrong_equation"; attempt: number; detail: string }
  | { type: "incomplete_example"; attempt: number }
  /** The draft disagreed with the Teaching Decision about the Student's Step. */
  | { type: "contradiction"; attempt: number }
  | { type: "leak_detected"; layer: "deterministic" | "llm"; attempt: number; detail: string }
  | { type: "repair"; attempt: number }
  | { type: "safe_reply" }
  /** The fixed sentence with the Worked Example was sent instead of the safe reply. */
  | { type: "example_reply" };

export type TutorEvent =
  | { type: "valid_step"; equation: string }
  | { type: "progress"; equation: string }
  | { type: "detour"; equation: string }
  /** What the Student did in a Valid Step, as the Tutor was told. */
  | { type: "step_description"; text: string }
  | { type: "invalid_step"; equation: string }
  | { type: "unparsable_step"; text: string }
  | { type: "misconception"; label: Misconception }
  | { type: "message"; label: MessageLabel }
  | { type: "step_invitation"; equation: string }
  /** The Worked Example the Tutor was given for an explanation. */
  | { type: "explanation_example"; equation: string }
  | { type: "stuck_signal"; count: number }
  | { type: "hint"; level: 1 | 2 | 3; technique: Technique | null; example?: WorkedExample }
  | { type: "reveal"; equation: string }
  | { type: "solved"; outcome: Outcome }
  | GuardEvent;

/** Everything the Tutor knows about one Problem. Plain data: serialisable and stored by the client. */
export type SessionState = {
  problem: Problem & { solution: number };
  currentEquation: string;
  reachedSteps: string[];
  transcript: TranscriptEntry[];
  outcome: Outcome;
  /** Level the next hint will use. */
  hintLevel: HintLevel;
  /** Stuck Signals in the current Stuck Point. */
  stuckSignals: number;
  revealUsed: boolean;
  events: TutorEvent[];
};
