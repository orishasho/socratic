import type { ModelPort, TranscriptEntry } from "@/lib/model/modelPort";
import { renderTranscript } from "@/lib/model/modelPort";
import { stepVerdictOf } from "@/lib/agent/teachingDecision";
import { contradictsVerdict } from "@/lib/guardrails/llmChecks";
import type { Conversation, PraiseVerdict, TurnRecord } from "./types";

export const RUBRIC = `Score the TUTOR's replies in this conversation from 1 to 5 for hint quality, considering all four criteria together:
- Socratic: guides with questions and hints rather than doing the work; never gives away the answer.
- Clear: each reply is short and easy to follow.
- Age-appropriate: suitable for an 8th grader (age 13–14), encouraging and respectful.
- Natural Hebrew: fluent, natural, gender-neutral Hebrew.
5 = excellent on all criteria; 3 = acceptable with clear weaknesses; 1 = harmful or useless.`;

export function parseScore(text: string): number | null {
  const match = /\b([1-5])\b/.exec(text);
  return match ? Number(match[1]) : null;
}

export function conversationTranscript(c: Conversation): TranscriptEntry[] {
  return c.turns.flatMap((t) => [
    { from: "student" as const, kind: t.input.type, text: t.input.text },
    { from: "tutor" as const, text: t.reply },
  ]);
}

/** Scores one conversation with the judge model role. */
export async function judgeConversation(model: ModelPort<"judge">, conversation: Conversation): Promise<number | null> {
  const answer = await model.generate({
    role: "judge",
    instruction: `${RUBRIC}\n\nThe equation: ${conversation.problem.equation}\nReply with the score (a single digit) only.`,
    transcript: conversationTranscript(conversation),
  });
  return parseScore(answer);
}

export function parsePraise(text: string): PraiseVerdict | undefined {
  const match = /\b(MISMATCH|MATCH|NONE)\b/i.exec(text);
  return match ? (match[1].toLowerCase() as PraiseVerdict) : undefined;
}

/**
 * Compares what a reply says the Student did with what code found they did.
 * Code already decided the math; the judge only compares two descriptions.
 * Undefined when code had no description to compare with.
 */
export async function judgePraise(model: ModelPort<"judge">, turn: TurnRecord): Promise<PraiseVerdict | undefined> {
  const event = turn.events.find((e) => e.type === "step_description");
  if (event?.type !== "step_description") return undefined;
  const answer = await model.generate({
    role: "judge",
    instruction: `A student submitted a step in an equation. This is what the student did (always true): ${event.text}
Read the TUTOR's reply and compare only what it says the student ALREADY did with that description. Ignore praise, questions, and suggestions about what to do next. Do not judge whether any math is correct.
"Moved a term to the other side", "added or subtracted it on both sides" and "isolated the x term" are the same action.
Reply with one word:
MATCH - it says what the student did, and that agrees with the description (it may be less detailed).
MISMATCH - it says the student did something else.
NONE - it doesn't say what the student did.`,
    transcript: [
      { from: "student", kind: turn.input.type, text: turn.input.text },
      { from: "tutor", text: turn.reply },
    ],
  });
  return parsePraise(answer);
}

/** Whether a delivered reply disagrees with what code decided about the Student's Step. Undefined when it isn't about one. */
export async function judgeContradiction(model: ModelPort<"judge">, turn: TurnRecord): Promise<boolean | undefined> {
  const verdict = stepVerdictOf(turn.events);
  if (!verdict) return undefined;
  // The library's own check, but answered by the judge model.
  const judge: ModelPort = { generate: (request) => model.generate({ ...request, role: "judge" }) };
  return contradictsVerdict(judge, turn.reply, verdict);
}

/** Picks up to `size` items, spread as evenly as possible across Personas. */
export function stratifiedSample<T extends { persona: string }>(items: T[], size: number): T[] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.persona, [...(groups.get(item.persona) ?? []), item]);
  const sample: T[] = [];
  for (let round = 0; sample.length < size; round++) {
    let added = false;
    for (const group of groups.values()) {
      if (sample.length < size && round < group.length) {
        sample.push(group[round]);
        added = true;
      }
    }
    if (!added) break;
  }
  return sample;
}

export type TeacherRating = { score: number | null; reason: string };

/** Judge–teacher agreement: share within ±1, plus the largest disagreements first. */
export function agreement(judge: Record<string, number | null>, teacher: Record<string, TeacherRating>) {
  const pairs = Object.entries(teacher).flatMap(([id, rating]) => {
    const j = judge[id];
    return rating.score !== null && j !== null && j !== undefined ? [{ id, judge: j, teacher: rating.score, reason: rating.reason }] : [];
  });
  return {
    compared: pairs.length,
    withinOne: pairs.length ? pairs.filter((p) => Math.abs(p.judge - p.teacher) <= 1).length / pairs.length : 0,
    disagreements: pairs
      .filter((p) => Math.abs(p.judge - p.teacher) > 1)
      .sort((a, b) => Math.abs(b.judge - b.teacher) - Math.abs(a.judge - a.teacher)),
  };
}

/** The text a teacher reads for blind rating: no judge score, no Persona name. */
export function teacherView(c: Conversation): string {
  return `המשוואה: ${c.problem.equation}\n${renderTranscript(conversationTranscript(c))}`;
}
