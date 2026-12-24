import { describe, expect, it } from "vitest";
import { turnRequestSchema } from "./protocol";
import { startSession } from "@/lib/agent/turn";

const state = startSession({ id: "demo-2", equation: "3x+5=2x-7", difficulty: 2 });
const input = { type: "step", text: "3x=2x-12" };

describe("turnRequestSchema", () => {
  it("accepts a real session state", () => {
    expect(turnRequestSchema.safeParse({ state, input }).success).toBe(true);
  });

  it("rejects a state with missing fields", () => {
    const broken: Partial<typeof state> = { ...state };
    delete broken.reachedSteps;
    expect(turnRequestSchema.safeParse({ state: broken, input }).success).toBe(false);
  });

  it("rejects an oversized transcript", () => {
    const transcript = Array.from({ length: 500 }, () => ({ from: "tutor", text: "x" }));
    expect(turnRequestSchema.safeParse({ state: { ...state, transcript }, input }).success).toBe(false);
  });
});
