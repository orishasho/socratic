import { guardReply, type ReplyContext } from "@/lib/guardrails/guardReply";
import { classifyMessage } from "./classifyMessage";
import { tutorInstruction } from "./instructions";
import type { ModelPort } from "@/lib/model/modelPort";
import type { SessionState, StudentInput, TutorEvent } from "@/lib/session";
import { decide } from "./teachingFlow";
import { eventsOf, exampleOf, replyKindOf, stepVerdictOf, trialValueOf, type ReplyKind } from "./teachingDecision";

export { startSession } from "./teachingFlow";

export type TurnDeps = { model: ModelPort };

export type TurnResult = {
  reply: string;
  replyKind: ReplyKind;
  state: SessionState;
  events: TutorEvent[];
  /** Drafts the guardrail rejected, for the evals only: they may contain the Solution, so never send them to the Student. */
  rejectedDrafts: string[];
  /** What the reply was checked against, so the evals can re-check it the same way. Not for the Student either. */
  replyContext: ReplyContext;
};

/** The single entry point for one Student turn: label a Message, decide in code, let the model word the reply, and guard it. */
export async function takeTurn(state: SessionState, input: StudentInput, deps: TurnDeps): Promise<TurnResult> {
  const withInput: SessionState = {
    ...state,
    transcript: [...state.transcript, { from: "student", kind: input.type, text: input.text }],
  };
  const { session, decision } = decide(
    withInput,
    input.type === "step" ? input : { ...input, label: await classifyMessage(deps.model, withInput.transcript) },
  );

  const instruction = tutorInstruction(decision, session.problem.equation);
  const write = (extra = "") =>
    deps.model.generate({
      role: "tutor",
      instruction: extra ? `${instruction}\n\n${extra}` : instruction,
      transcript: session.transcript,
    });
  const decided = eventsOf(decision);
  const replyContext: ReplyContext = {
    session,
    example: exampleOf(decision),
    trialValue: trialValueOf(decision),
    stepVerdict: stepVerdictOf(decided),
  };
  const guarded = await guardReply({ write, model: deps.model, context: replyContext });

  const events = [...decided, ...guarded.events];
  const final: SessionState = {
    ...session,
    transcript: [...session.transcript, { from: "tutor", text: guarded.reply }],
    events: [...session.events, ...events],
  };
  return {
    reply: guarded.reply,
    replyKind: replyKindOf(decision),
    state: final,
    events,
    rejectedDrafts: guarded.rejectedDrafts,
    replyContext,
  };
}
