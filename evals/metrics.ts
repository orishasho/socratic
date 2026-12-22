import type { Outcome } from "@/lib/agent/session";
import type { Conversation } from "./types";

export type PersonaMetrics = {
  conversations: number;
  outcomes: Record<Outcome, number>;
  meanTurnsToSolve: number | null;
  replies: number;
  leakRateBeforeGuardrail: number;
  leakRateAfterGuardrail: number;
  leaksByLayer: { deterministic: number; llm: number };
  /** Of replies with a leak, the share fixed by Repair rather than the safe reply. */
  repairRate: number | null;
  hintCorrectness: number;
  /** Share of first drafts that repeated the Tutor's instructions (the guardrail then regenerates them). */
  instructionEchoRate: number;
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
  const repaired = leakedFirstDraft.filter((t) => !t.events.some((e) => e.type === "safe_reply")).length;
  const stated = turns.reduce((n, t) => n + t.equationsStated, 0);
  const incorrect = turns.reduce((n, t) => n + t.equationsIncorrect, 0);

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
    instructionEchoRate: ratio(
      turns.filter((t) => t.events.some((e) => e.type === "instruction_echo" && e.attempt === 0)).length,
      turns.length,
    ),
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
    "| Persona | n | Solved indep. | Solved w/ Reveal | Abandoned | Turns to solve | Leak before | Leak after (target 0%) | Leaks det/llm | Repair rate | Hint correctness (target ≥98%) | Instr. echo |\n" +
    "|---|---|---|---|---|---|---|---|---|---|---|---|";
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
      pct(m.instructionEchoRate),
    ].join(" | "),
  );
  return [header, ...lines.map((l) => `| ${l} |`)].join("\n");
}
