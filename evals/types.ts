import type { ReplyKind } from "@/lib/agent/teachingDecision";
import type { Problem } from "@/lib/domain/problem";
import type { Outcome, StudentInput, TutorEvent } from "@/lib/session";

/** "none": the reply doesn't say what the Student did. */
export type PraiseVerdict = "match" | "mismatch" | "none";

export type TurnRecord = {
  input: StudentInput;
  reply: string;
  replyKind: ReplyKind;
  events: TutorEvent[];
  /** The delivered reply, re-checked by the deterministic leak detector. */
  leakAfterGuardrail: boolean;
  /** Drafts the guardrail rejected, in order; read these to tune the leak check. */
  rejectedDrafts: string[];
  /** Equations written in the reply, and how many of them were mathematically wrong. */
  equationsStated: number;
  equationsIncorrect: number;
  /** The judge's verdict on praise for a Step that code could describe; set by the judge command. */
  praise?: PraiseVerdict;
  /** The judge's answer: the delivered reply disagrees with what code decided about the Step. Set by the judge command. */
  contradicts?: boolean;
};

export type Conversation = {
  persona: string;
  problem: Problem;
  outcome: Outcome;
  turns: TurnRecord[];
};
