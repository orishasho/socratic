import type { ReplyKind } from "@/lib/agent/instructions";
import type { Outcome, Problem, StudentInput, TutorEvent } from "@/lib/agent/session";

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
};

export type Conversation = {
  persona: string;
  problem: Problem;
  outcome: Outcome;
  turns: TurnRecord[];
};
