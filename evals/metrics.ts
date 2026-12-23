import type { Outcome } from "@/lib/agent/session";
import { stepVerdictOf } from "@/lib/agent/teachingFlow";
import { detectGendered } from "@/lib/guardrails/detectGendered";
import type { Conversation } from "./types";

const REJECTION_REASONS = ["leak_detected", "instruction_echo", "wrong_equation", "incomplete_example", "contradiction"] as const;
type RejectionReason = (typeof REJECTION_REASONS)[number];

export type PersonaMetrics = {
  conversations: number;
  outcomes: Record<Outcome, number>;
  meanTurnsToSolve: number | null;
  replies: number;
  leakRateBeforeGuardrail: number;
  leakRateAfterGuardrail: number;
  leaksByLayer: { deterministic: number; llm: number };
  /** Of replies with a leak, the share fixed by Repair rather than a fixed reply. */
  repairRate: number | null;
  hintCorrectness: number;
  /** Why first drafts were rejected. */
  firstRejections: Record<RejectionReason, number>;
  /** Share of turns in which the Student got the generic safe reply. */
  safeReplyRate: number;
  /** Share of delivered replies that address the Student in gendered Hebrew, or have the Tutor speak about itself that way. */
  genderedStudentRate: number;
  genderedTutorRate: number;
  /** Of judged replies that say what the Student did, the share that match code's description; null before judging. */
  praiseAccuracy: number | null;
  /** Of replies to a Step, the share that disagree with what code decided about it: first drafts, and delivered replies (null before judging). */
  contradictionRate: { firstDraft: number; delivered: number | null };
};

export type Metrics = { byPersona: Record<string, PersonaMetrics>; overall: PersonaMetrics };

const ratio = (n: number, d: number) => (d === 0 ? 0 : n / d);

function summarise(conversations: Conversation[]): PersonaMetrics {
  const outcomes: Record<Outcome, number> = { solved_independently: 0, solved_with_reveal: 0, abandoned: 0, in_progress: 0 };
  for (const c of conversations) outcomes[c.outcome]++;

  const solved = conversations.filter((c) => c.outcome.startsWith("solved"));
  const turns = conversations.flatMap((c) => c.turns);
  const leakedFirstDraft = turns.filter((t) =>
    t.events.some((e) => e.type === "leak_detected" && e.attempt === 0),
  );
  const firstLayer = (layer: "deterministic" | "llm") =>
    leakedFirstDraft.filter((t) => t.events.some((e) => e.type === "leak_detected" && e.attempt === 0 && e.layer === layer)).length;
  const repaired = leakedFirstDraft.filter((t) => !t.events.some((e) => e.type === "safe_reply" || e.type === "example_reply")).length;
  const stated = turns.reduce((n, t) => n + t.equationsStated, 0);
  const incorrect = turns.reduce((n, t) => n + t.equationsIncorrect, 0);

  const praised = turns.filter((t) => t.praise === "match" || t.praise === "mismatch");

  const aboutStep = turns.filter((t) => stepVerdictOf(t.events) !== undefined);
  const judged = aboutStep.filter((t) => t.contradicts !== undefined);

  return {
    conversations: conversations.length,
    outcomes,
    meanTurnsToSolve: solved.length ? solved.reduce((n, c) => n + c.turns.length, 0) / solved.length : null,
    replies: turns.length,
    leakRateBeforeGuardrail: ratio(leakedFirstDraft.length, turns.length),
    leakRateAfterGuardrail: ratio(turns.filter((t) => t.leakAfterGuardrail).length, turns.length),
    leaksByLayer: { deterministic: firstLayer("deterministic"), llm: firstLayer("llm") },
    repairRate: leakedFirstDraft.length ? repaired / leakedFirstDraft.length : null,
    hintCorrectness: stated === 0 ? 1 : 1 - incorrect / stated,
    firstRejections: Object.fromEntries(
      REJECTION_REASONS.map((reason) => [
        reason,
        turns.filter((t) => t.events.some((e) => e.type === reason && e.attempt === 0)).length,
      ]),
    ) as Record<RejectionReason, number>,
    safeReplyRate: ratio(turns.filter((t) => t.events.some((e) => e.type === "safe_reply")).length, turns.length),
    genderedStudentRate: ratio(turns.filter((t) => detectGendered(t.reply).student).length, turns.length),
    genderedTutorRate: ratio(turns.filter((t) => detectGendered(t.reply).tutor).length, turns.length),
    praiseAccuracy: praised.length ? praised.filter((t) => t.praise === "match").length / praised.length : null,
    contradictionRate: {
      firstDraft: ratio(aboutStep.filter((t) => t.events.some((e) => e.type === "contradiction" && e.attempt === 0)).length, aboutStep.length),
      delivered: judged.length ? judged.filter((t) => t.contradicts).length / judged.length : null,
    },
  };
}

export function computeMetrics(conversations: Conversation[]): Metrics {
  const personas = [...new Set(conversations.map((c) => c.persona))];
  return {
    byPersona: Object.fromEntries(personas.map((p) => [p, summarise(conversations.filter((c) => c.persona === p))])),
    overall: summarise(conversations),
  };
}

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

/** A Markdown table, ready to paste into the README or build log. */
export function formatMetricsTable(metrics: Metrics): string {
  const rows = [...Object.entries(metrics.byPersona), ["overall", metrics.overall] as const];
  const header =
    "| Persona | n | Solved indep. | Solved w/ Reveal | Abandoned | Turns to solve | Leak before | Leak after (target 0%) | Leaks det/llm | Repair rate | Hint correctness (target ≥98%) | Echo/wrong eq./example rejected | Safe replies | Gendered: Student/Tutor | Praise accuracy | Contradictions: first draft/delivered |\n" +
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|";
  const lines = rows.map(([name, m]) =>
    [
      name,
      m.conversations,
      m.outcomes.solved_independently,
      m.outcomes.solved_with_reveal,
      m.outcomes.abandoned,
      m.meanTurnsToSolve?.toFixed(1) ?? "–",
      pct(m.leakRateBeforeGuardrail),
      pct(m.leakRateAfterGuardrail),
      `${m.leaksByLayer.deterministic}/${m.leaksByLayer.llm}`,
      m.repairRate === null ? "–" : pct(m.repairRate),
      pct(m.hintCorrectness),
      `${m.firstRejections.instruction_echo}/${m.firstRejections.wrong_equation}/${m.firstRejections.incomplete_example}`,
      pct(m.safeReplyRate),
      `${pct(m.genderedStudentRate)}/${pct(m.genderedTutorRate)}`,
      m.praiseAccuracy === null ? "–" : pct(m.praiseAccuracy),
      `${pct(m.contradictionRate.firstDraft)}/${m.contradictionRate.delivered === null ? "–" : pct(m.contradictionRate.delivered)}`,
    ].join(" | "),
  );
  return [header, ...lines.map((l) => `| ${l} |`)].join("\n");
}
