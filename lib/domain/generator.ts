import type { DifficultyLevel, Problem } from "@/lib/agent/session";
import { formatLinear } from "./equation";
import { DEMO_PROBLEMS } from "./problems";

/** Small deterministic PRNG (mulberry32), so a seed always yields the same Problem. */
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function intBetween(random: () => number, min: number, max: number, exclude: number[] = []): number {
  for (;;) {
    const n = min + Math.floor(random() * (max - min + 1));
    if (!exclude.includes(n)) return n;
  }
}

const signed = (n: number) => (n < 0 ? `${n}` : `+${n}`);

/**
 * A Problem at the given Difficulty Level with a unique integer Solution,
 * built backwards from a chosen Solution so the guarantee holds by construction.
 * 1: variable on one side; 2: variable on both sides; 3: brackets or fractions.
 */
export function generateProblem(difficulty: DifficultyLevel, seed: number): Problem {
  const random = rng(seed * 7919 + difficulty);
  const x = intBetween(random, -9, 9, [0]);
  let equation: string;
  switch (difficulty) {
    case 1: {
      const a = intBetween(random, 2, 9);
      const b = intBetween(random, -15, 15, [0]);
      equation = `${a}x${signed(b)}=${a * x + b}`;
      break;
    }
    case 2: {
      const a = intBetween(random, 2, 9);
      const c = intBetween(random, 1, 8, [a]);
      const b = intBetween(random, -12, 12, [0]);
      const d = (a - c) * x + b;
      equation = `${formatLinear({ a, b })}=${formatLinear({ a: c, b: d })}`;
      break;
    }
    case 3: {
      if (random() < 0.5) {
        const k = intBetween(random, 2, 5);
        const m = intBetween(random, -6, 6, [0]);
        const c = intBetween(random, 1, 4, [k]);
        const d = k * (x + m) - c * x;
        equation = `${k}(x${signed(m)})=${formatLinear({ a: c, b: d })}`;
      } else {
        const n = intBetween(random, 2, 5);
        const value = n * x;
        const b = intBetween(random, -9, 9, [0]);
        const d = value / n + b - value;
        equation = `x/${n}${signed(b)}=${formatLinear({ a: 1, b: d })}`;
      }
      break;
    }
  }
  return { id: `gen:${difficulty}:${seed}`, equation, difficulty };
}

/** Resolves a demo Problem id or a generated id ("gen:<level>:<seed>"). */
export function problemFromId(id: string): Problem | null {
  const demo = DEMO_PROBLEMS.find((p) => p.id === id);
  if (demo) return demo;
  const match = /^gen:([123]):(\d+)$/.exec(id);
  return match ? generateProblem(Number(match[1]) as DifficultyLevel, Number(match[2])) : null;
}
