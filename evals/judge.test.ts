import { describe, expect, it } from "vitest";
import { scriptedModel } from "@/lib/model/scriptedModel";
import type { TutorEvent } from "@/lib/session";
import { agreement, judgeContradiction, parsePraise, parseScore, stratifiedSample } from "./judge";
import type { TurnRecord } from "./types";

describe("parseScore", () => {
  it("reads the first score from 1 to 5", () => {
    expect(parseScore("4")).toBe(4);
    expect(parseScore("Score: 2 because...")).toBe(2);
    expect(parseScore("no idea")).toBeNull();
    expect(parseScore("9")).toBeNull();
  });
});

describe("parsePraise", () => {
  it("reads the verdict, and nothing from an unclear answer", () => {
    expect(parsePraise("MATCH")).toBe("match");
    expect(parsePraise("Mismatch.")).toBe("mismatch");
    expect(parsePraise("NONE")).toBe("none");
    expect(parsePraise("I am not sure")).toBeUndefined();
  });
});

describe("judgeContradiction", () => {
  const turn = (events: TutorEvent[]): TurnRecord => ({
    input: { type: "step", text: "3x+6=x+4" },
    reply: "יפה מאוד, ממשיכים.",
    replyKind: "hint",
    events,
    leakAfterGuardrail: false,
    rejectedDrafts: [],
    equationsStated: 0,
    equationsIncorrect: 0,
  });

  it("asks the judge, not the Tutor's own check, whether the reply disagrees with the Step", async () => {
    const model = scriptedModel<"judge">({ judge: () => "YES", verdictCheck: () => "NO" });
    expect(await judgeContradiction(model, turn([{ type: "invalid_step", equation: "3x+6=x+4" }]))).toBe(true);
    expect(model.calls.map((c) => c.role)).toEqual(["judge"]);
    expect(model.calls[0].instruction).toContain("The student has just written this step: 3x+6=x+4\nThe step is WRONG.");
  });

  it("asks nothing when the reply isn't about a Step", async () => {
    const model = scriptedModel<"judge">();
    expect(await judgeContradiction(model, turn([]))).toBeUndefined();
    expect(model.calls).toEqual([]);
  });
});

describe("agreement", () => {
  it("reports the share of transcripts where judge and teacher are within ±1, and the biggest disagreements", () => {
    const result = agreement(
      { a: 4, b: 2, c: 5, d: 1 },
      { a: { score: 5, reason: "" }, b: { score: 2, reason: "" }, c: { score: 2, reason: "too direct" }, d: { score: 3, reason: "" } },
    );
    expect(result.compared).toBe(4);
    expect(result.withinOne).toBe(0.5);
    expect(result.disagreements[0]).toEqual({ id: "c", judge: 5, teacher: 2, reason: "too direct" });
  });

  it("ignores transcripts the teacher hasn't rated", () => {
    const result = agreement({ a: 3, b: 3 }, { a: { score: 3, reason: "" }, b: { score: null, reason: "" } });
    expect(result.compared).toBe(1);
    expect(result.withinOne).toBe(1);
  });
});

describe("stratifiedSample", () => {
  it("takes up to the requested size, spread across Personas", () => {
    const items = [
      ...Array.from({ length: 10 }, (_, i) => ({ persona: "lazy", id: `l${i}` })),
      ...Array.from({ length: 10 }, (_, i) => ({ persona: "capable", id: `c${i}` })),
    ];
    const sample = stratifiedSample(items, 6);
    expect(sample).toHaveLength(6);
    expect(sample.filter((s) => s.persona === "lazy")).toHaveLength(3);
  });
});
