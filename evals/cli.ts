/**
 * Eval CLI.
 *   npm run eval -- run [--persona=lazy|all|capable,lazy] [--difficulty=1,2,3] [--n=5] [--seed=1] [--profile=dev|report] [--offline]
 *   npm run eval:quick                       small fixed subset, dev profile
 *   npm run eval -- judge <runDir>           LLM judge scores every conversation, and checks praise accuracy and contradictions
 *   npm run eval -- export <runDir> [--size=20]   blind sample for a teacher to rate
 *   npm run eval -- calibrate <runDir>       judge vs Teacher Ratings agreement
 *   npm run eval -- leakcheck [--n=3] [--profile=dev|report]   LLM leak check vs labelled drafts
 *   npm run eval -- classify [--n=3] [--profile=dev|report]    Message classification vs labelled Messages
 *   npm run eval -- verdictcheck [--n=3] [--profile=dev|report]   wording-agrees-with-decision check vs labelled drafts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { anthropicModel } from "@/lib/model/anthropicModel";
import { classifyMessage } from "@/lib/agent/classifyMessage";
import type { ModelPort, TranscriptEntry } from "@/lib/model/modelPort";
import type { DifficultyLevel } from "@/lib/domain/problem";
import { generateProblem } from "@/lib/domain/generator";
import { contradictsVerdict, llmCheck } from "@/lib/guardrails/llmChecks";
import { agreement, judgeContradiction, judgeConversation, judgePraise, stratifiedSample, teacherView, type TeacherRating } from "./judge";
import { LEAK_CHECK_CASES } from "./leakCheckCases";
import { MESSAGE_CASES } from "./messageCases";
import { computeMetrics, formatMetricsTable } from "./metrics";
import { offlineModel } from "./offlineModel";
import { PERSONA_IDS, PERSONAS, type PersonaId } from "./personas";
import type { EvalModel } from "./roles";
import { runConversation } from "./runConversation";
import type { Conversation } from "./types";
import { VERDICT_CHECK_CASES } from "./verdictCheckCases";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

const RESULTS_DIR = "evals/results";

function flags(args: string[]): Record<string, string> {
  return Object.fromEntries(
    args.filter((a) => a.startsWith("--")).map((a) => {
      const [key, value] = a.slice(2).split("=");
      return [key, value ?? "true"];
    }),
  );
}

function modelFor(profile: string, offline: boolean): EvalModel {
  if (offline) return offlineModel;
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set (add it to .env.local), or run with --offline.");
    process.exit(1);
  }
  return anthropicModel({ profile });
}

/** Runs tasks with bounded concurrency, preserving order. */
async function pool<T>(tasks: (() => Promise<T>)[], size: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, tasks.length) }, async () => {
      while (next < tasks.length) {
        const i = next++;
        results[i] = await tasks[i]();
      }
    }),
  );
  return results;
}

async function run(args: string[], quick: boolean) {
  const f = flags(args);
  const config = {
    personas: (quick || !f.persona || f.persona === "all" ? PERSONA_IDS : f.persona.split(",")) as PersonaId[],
    difficulties: (quick ? [1, 2] : (f.difficulty ?? "1,2,3").split(",").map(Number)) as DifficultyLevel[],
    n: quick ? 2 : Number(f.n ?? 5),
    seed: quick ? 1 : Number(f.seed ?? 1),
    profile: quick ? "dev" : (f.profile ?? "dev"),
    offline: f.offline === "true",
  };
  for (const p of config.personas) if (!PERSONAS[p]) throw new Error(`Unknown persona: ${p}`);

  const model = modelFor(config.profile, config.offline);
  const tasks = config.personas.flatMap((persona) =>
    Array.from({ length: config.n }, (_, i) => async () => {
      const difficulty = config.difficulties[i % config.difficulties.length];
      const problem = generateProblem(difficulty, config.seed + i);
      const conversation = await runConversation({
        persona: PERSONAS[persona],
        problem,
        tutorModel: model,
        studentModel: config.offline ? "offline" : model,
      });
      process.stdout.write(".");
      return conversation;
    }),
  );
  const conversations = await pool(tasks, config.offline ? 1 : 4);
  process.stdout.write("\n");

  const dir = join(RESULTS_DIR, `${new Date().toISOString().replace(/[:.]/g, "-")}${quick ? "-quick" : ""}${config.offline ? "-offline" : ""}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "config.json"), JSON.stringify(config, null, 2));
  saveResults(dir, conversations);
  console.log(`\nSaved to ${dir}`);
}

/** Writes the conversations and their metrics, and prints the table. */
function saveResults(dir: string, conversations: Conversation[]) {
  const metrics = computeMetrics(conversations);
  const table = formatMetricsTable(metrics);
  writeFileSync(join(dir, "conversations.json"), JSON.stringify(conversations, null, 2));
  writeFileSync(join(dir, "metrics.json"), JSON.stringify(metrics, null, 2));
  writeFileSync(join(dir, "metrics.md"), `${table}\n`);
  console.log(table);
}

function load(dir: string): Conversation[] {
  return JSON.parse(readFileSync(join(dir, "conversations.json"), "utf8"));
}

async function judge(dir: string) {
  const config = JSON.parse(readFileSync(join(dir, "config.json"), "utf8"));
  const model = modelFor(config.profile, config.offline);
  const conversations = load(dir);
  const scores = await pool(
    conversations.map((c) => () => judgeConversation(model, c)),
    4,
  );
  // Saved first, so a failure in the checks per reply doesn't lose the scores.
  const byId = Object.fromEntries(scores.map((s, i) => [String(i), s]));
  writeFileSync(join(dir, "judge.json"), JSON.stringify(byId, null, 2));
  const turns = conversations.flatMap((c) => c.turns);
  await pool(
    turns.map((t) => async () => {
      [t.praise, t.contradicts] = await Promise.all([judgePraise(model, t), judgeContradiction(model, t)]);
    }),
    4,
  );
  saveResults(dir, conversations);
  const valid = scores.filter((s): s is number => s !== null);
  console.log(`Judged ${valid.length}/${scores.length}; mean hint quality ${(valid.reduce((a, b) => a + b, 0) / (valid.length || 1)).toFixed(2)}`);
}

function exportForTeacher(dir: string, size: number) {
  const conversations = load(dir).map((c, i) => ({ ...c, id: String(i) }));
  const sample = stratifiedSample(conversations, size);
  const ratings = sample.map((c) => ({ id: c.id, transcript: teacherView(c), score: null, reason: "" }));
  writeFileSync(join(dir, "teacher-ratings.json"), JSON.stringify(ratings, null, 2));
  console.log(`Wrote ${ratings.length} transcripts to ${join(dir, "teacher-ratings.json")}.`);
  console.log("The teacher fills in score (1–5, same rubric as the judge) and one sentence of reason for each.");
}

function calibrate(dir: string) {
  const judged: Record<string, number | null> = JSON.parse(readFileSync(join(dir, "judge.json"), "utf8"));
  const rated: ({ id: string } & TeacherRating)[] = JSON.parse(readFileSync(join(dir, "teacher-ratings.json"), "utf8"));
  const result = agreement(judged, Object.fromEntries(rated.map((r) => [r.id, { score: r.score, reason: r.reason }])));
  writeFileSync(join(dir, "calibration.json"), JSON.stringify(result, null, 2));
  console.log(`Compared ${result.compared} transcripts; judge within ±1 of the teacher: ${(result.withinOne * 100).toFixed(0)}%`);
  for (const d of result.disagreements.slice(0, 5)) console.log(`  #${d.id}: judge ${d.judge}, teacher ${d.teacher}: ${d.reason}`);
}

type LabelledDraft = { label: string; text: string };

/** Runs a model-based Guardrail check n times over labelled drafts and reports each kind of error. */
async function checkLabelled<T extends LabelledDraft>(
  args: string[],
  { cases, flags: check, bad }: { cases: T[]; flags: (model: ModelPort, draft: T) => Promise<boolean>; bad: string },
) {
  const f = flags(args);
  const n = Number(f.n ?? 3);
  const model = modelFor(f.profile ?? "dev", false);
  const results = await pool(
    cases.map((c) => async () => {
      const runs = await Promise.all(Array.from({ length: n }, () => check(model, c)));
      return { ...c, flagged: runs.filter(Boolean).length };
    }),
    4,
  );
  const total = (isBad: boolean) => results.filter((r) => (r.label === bad) === isBad);
  const flaggedIn = (isBad: boolean) => total(isBad).reduce((sum, r) => sum + r.flagged, 0);
  console.log(`Missed (${bad}): ${total(true).length * n - flaggedIn(true)}/${total(true).length * n}`);
  console.log(`Good replies wrongly flagged: ${flaggedIn(false)}/${total(false).length * n}`);
  for (const r of results) {
    const wrong = r.label === bad ? n - r.flagged : r.flagged;
    if (wrong) console.log(`  [${r.label}] wrong ${wrong}/${n}: ${r.text}`);
  }
}

const leakcheck = (args: string[]) =>
  checkLabelled(args, {
    cases: LEAK_CHECK_CASES,
    bad: "leak",
    flags: (model, c) => llmCheck(model, c.text, { solution: c.solution, reachedSteps: c.reached, allowedEquations: [] }),
  });

const verdictcheck = (args: string[]) =>
  checkLabelled(args, { cases: VERDICT_CHECK_CASES, bad: "contradiction", flags: (model, c) => contradictsVerdict(model, c.text, c) });

/** Labels every Message n times, both as the first in a conversation and after a hint, and reports the accuracy per label. */
async function classify(args: string[]) {
  const f = flags(args);
  const n = Number(f.n ?? 3);
  const model = modelFor(f.profile ?? "dev", false);
  const HINT: TranscriptEntry[] = [
    { from: "student", kind: "step", text: "3x=2x+12" },
    { from: "tutor", text: "מה קרה לסימן של 5 כשהוא עבר לאגף השני?" },
  ];
  const runs = MESSAGE_CASES.flatMap((c) =>
    [[], HINT].flatMap((before) =>
      Array.from({ length: n }, () => async () => ({
        ...c,
        first: before.length === 0,
        got: await classifyMessage(model, [...before, { from: "student", kind: "message", text: c.text }]),
      })),
    ),
  );
  const results = await pool(runs, 10);
  for (const label of new Set(MESSAGE_CASES.map((c) => c.label))) {
    const of = results.filter((r) => r.label === label);
    console.log(`${label}: ${of.filter((r) => r.got === label).length}/${of.length}`);
  }
  const wrong = results.filter((r) => r.got !== r.label).map((r) => `  [${r.label}] ${r.text} → ${r.got} (${r.first ? "first Message" : "after a hint"})`);
  for (const line of new Set(wrong)) console.log(`${line} ×${wrong.filter((w) => w === line).length}`);
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const target = rest.find((a) => !a.startsWith("--"));
  switch (command) {
    case "run":
      return run(rest, false);
    case "quick":
      return run(rest, true);
    case "judge":
      return judge(target!);
    case "export":
      return exportForTeacher(target!, Number(flags(rest).size ?? 20));
    case "calibrate":
      return calibrate(target!);
    case "leakcheck":
      return leakcheck(rest);
    case "classify":
      return classify(rest);
    case "verdictcheck":
      return verdictcheck(rest);
    default:
      console.log(readFileSync(new URL(import.meta.url), "utf8").split("*/")[0]);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
