import { guardReply, type ReplyContext } from "@/lib/guardrails/guardReply";
import { classifyMessage } from "./classifyMessage";
import { tutorInstruction, type ReplyKind, type ReplyPlan } from "./instructions";
import type { ModelPort } from "./model";
import type { SessionState, StudentInput, TutorEvent } from "./session";
import { decide } from "./teachingFlow";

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
  const decision = decide(
    withInput,
    input.type === "step" ? input : { ...input, label: await classifyMessage(deps.model, withInput.transcript) },
  );

  const instruction = tutorInstruction(decision.plan);
  const write = (extra = "") =>
    deps.model.generate({
      role: "tutor",
      instruction: extra ? `${instruction}\n\n${extra}` : instruction,
      transcript: decision.session.transcript,
    });
  const replyContext: ReplyContext = { session: decision.session, example: exampleIn(decision.plan) };
  const guarded = await guardReply({ write, model: deps.model, context: replyContext });

  const events = [...decision.events, ...guarded.events];
  const final: SessionState = {
    ...decision.session,
    transcript: [...decision.session.transcript, { from: "tutor", text: guarded.reply }],
    events: [...decision.session.events, ...events],
  };
  return {
    reply: guarded.reply,
    replyKind: decision.plan.kind,
    state: final,
    events,
    rejectedDrafts: guarded.rejectedDrafts,
    replyContext,
  };
}

/** The Worked Example the Tutor was given this turn, for a hint or for an explanation. */
function exampleIn({ hint, explanationExample }: ReplyPlan): ReplyContext["example"] {
  return hint?.example ?? (explanationExample ? { equation: explanationExample } : undefined);
}
