#!/usr/bin/env node
/**
 * Claude Code Stop hook: when the Tutor's wording layer, guardrail or model access changed
 * since the last quick eval, run the quick eval subset and show its summary.
 * Skips silently when nothing relevant changed; skips with a note when there
 * is no API key.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The Tutor's folders, and the shared files closest to its wording and checks. */
const WATCHED = ["lib/agent", "lib/guardrails", "lib/model", "lib/session.ts", "lib/domain/readMath.ts", "lib/domain/plainText.ts"];
const STAMP = ".claude/.last-quick-eval";

function files(path) {
  if (statSync(path).isDirectory()) return readdirSync(path).flatMap((name) => files(join(path, name)));
  return /\.ts$/.test(path) && !/\.test\.ts$/.test(path) ? [path] : [];
}

const hash = createHash("sha256");
for (const file of WATCHED.flatMap(files).sort()) hash.update(file).update(readFileSync(file));
const digest = hash.digest("hex");

if (existsSync(STAMP) && readFileSync(STAMP, "utf8") === digest) process.exit(0);

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);
const say = (message) => console.log(JSON.stringify({ systemMessage: message }));

if (!process.env.ANTHROPIC_API_KEY) {
  say("Quick eval skipped: the Tutor changed, but ANTHROPIC_API_KEY is not set in .env.local.");
  process.exit(0);
}

try {
  const output = execFileSync("npm", ["run", "--silent", "eval:quick"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  writeFileSync(STAMP, digest);
  const table = output.split("\n").filter((line) => line.startsWith("|")).join("\n");
  say(`Quick eval after Tutor changes:\n${table}\nRecord notable changes in docs/build-log/.`);
} catch (error) {
  say(`Quick eval failed: ${String(error.stderr || error.message).slice(0, 500)}`);
}
