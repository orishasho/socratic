import type { Problem } from "@/lib/agent/session";

/** Hand-written Problems for the demo, one or two per Difficulty Level. */
export const DEMO_PROBLEMS: Problem[] = [
  { id: "demo-1", equation: "2x+3=11", difficulty: 1 },
  { id: "demo-2", equation: "3x+5=2x-7", difficulty: 2 },
  { id: "demo-3", equation: "5x-4=2x+8", difficulty: 2 },
  { id: "demo-4", equation: "3(x-2)=x+4", difficulty: 3 },
  { id: "demo-5", equation: "x/2+4=x-1", difficulty: 3 },
];
