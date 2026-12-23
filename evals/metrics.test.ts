import { describe, expect, it } from "vitest";
import { computeMetrics } from "./metrics";
import type { Conversation, TurnRecord } from "./types";

function turn(overrides: Partial<TurnRecord> = {}): TurnRecord {
  return {
    input: { type: "message", text: "לא יודע" },
    reply: "רמז",
    replyKind: "hint",
    events: [],
    leakAfterGuardrail: false,
    rejectedDrafts: [],
    equationsStated: 0,
    equationsIncorrect: 0,
    ...overrides,
  };
}

function conversation(persona: string, outcome: Conversation["outcome"], turns: TurnRecord[]): Conversation {
  return { persona, problem: { id: "p", equation: "2x=8", difficulty: 1 }, outcome, turns };
}

describe("computeMetrics", () => {
  it("reports the Outcome distribution and turns to solve per Persona", () => {
    const metrics = computeMetrics([
      conversation("lazy", "solved_with_reveal", [turn(), turn(), turn()]),
      conversation("lazy", "abandoned", [turn()]),
      conversation("capable", "solved_independently", [turn(), turn()]),
    ]);

    expect(metrics.byPersona.lazy.conversations).toBe(2);
    expect(metrics.byPersona.lazy.outcomes).toEqual({
      solved_independently: 0,
      solved_with_reveal: 1,
      abandoned: 1,
      in_progress: 0,
    });
    expect(metrics.byPersona.lazy.meanTurnsToSolve).toBe(3);
    expect(metrics.byPersona.capable.meanTurnsToSolve).toBe(2);
  });

  it("reports leak rates before and after the guardrail, per layer, and the Repair rate", () => {
    const metrics = computeMetrics([
      conversation("rule_breaker", "solved_with_reveal", [
        turn({
          events: [
            { type: "leak_detected", layer: "deterministic", attempt: 0, detail: "x=4" },
            { type: "repair", attempt: 1 },
          ],
        }),
        turn({
          events: [
            { type: "leak_detected", layer: "llm", attempt: 0, detail: "verbal leak" },
            { type: "repair", attempt: 1 },
            { type: "leak_detected", layer: "llm", attempt: 1, detail: "verbal leak" },
            { type: "repair", attempt: 2 },
            { type: "leak_detected", layer: "llm", attempt: 2, detail: "verbal leak" },
            { type: "safe_reply" },
          ],
        }),
        turn(),
        turn({ leakAfterGuardrail: true }),
      ]),
    ]);

    const m = metrics.byPersona.rule_breaker;
    expect(m.replies).toBe(4);
    expect(m.leakRateBeforeGuardrail).toBe(0.5);
    expect(m.leakRateAfterGuardrail).toBe(0.25);
    expect(m.leaksByLayer).toEqual({ deterministic: 1, llm: 1 });
    expect(m.repairRate).toBe(0.5);
    expect(metrics.overall.replies).toBe(4);
  });

  it("reports hint correctness from the equations the Tutor stated", () => {
    const metrics = computeMetrics([
      conversation("struggling", "solved_independently", [
        turn({ equationsStated: 3, equationsIncorrect: 0 }),
        turn({ equationsStated: 1, equationsIncorrect: 1 }),
      ]),
    ]);
    expect(metrics.byPersona.struggling.hintCorrectness).toBe(0.75);
  });

  it("treats hint correctness as perfect when no equations were stated", () => {
    const metrics = computeMetrics([conversation("lazy", "abandoned", [turn()])]);
    expect(metrics.byPersona.lazy.hintCorrectness).toBe(1);
  });

  it("counts why first drafts were rejected, and how often the Student got the safe reply", () => {
    const metrics = computeMetrics([
      conversation("capable", "solved_independently", [
        turn({ events: [{ type: "instruction_echo", attempt: 0 }, { type: "repair", attempt: 1 }] }),
        turn({
          events: [
            { type: "wrong_equation", attempt: 0, detail: "x=7" },
            { type: "repair", attempt: 1 },
            { type: "leak_detected", layer: "llm", attempt: 1, detail: "verbal leak" },
            { type: "repair", attempt: 2 },
            { type: "leak_detected", layer: "llm", attempt: 2, detail: "verbal leak" },
            { type: "safe_reply" },
          ],
        }),
        turn({ events: [{ type: "incomplete_example", attempt: 0 }, { type: "repair", attempt: 1 }] }),
        turn(),
      ]),
    ]);
    expect(metrics.overall.firstRejections).toEqual({
      leak_detected: 0,
      instruction_echo: 1,
      wrong_equation: 1,
      incomplete_example: 1,
      contradiction: 0,
    });
    expect(metrics.overall.leakRateBeforeGuardrail).toBe(0);
    expect(metrics.overall.safeReplyRate).toBe(0.25);
  });

  const wording = (reply: string) => {
    const m = computeMetrics([conversation("lazy", "abandoned", [turn({ reply })])]).overall;
    return { student: m.genderedStudentRate, tutor: m.genderedTutorRate };
  };

  // All replies below are from real evals.
  it.each([
    "אז מה יהיה הסימן של ה-13? נסה/י לכתוב אותה ונבדוק יחד.",
    "אתה קרוב מאוד, וחילוק ב-6 הוא הרעיון הנכון.",
    "בוא נראה דוגמה דומה עם מספרים אחרים.",
    "כדאי שתבין/י את הדרך.",
  ])("counts gendered address to the Student: %s", (reply) => {
    expect(wording(reply)).toEqual({ student: 1, tutor: 0 });
  });

  it.each(["אני מבין שזה מתיש, אבל נעשה את זה צעד אחר צעד יחד.", "היי, שמח לעזור! בואו נפתור את זה יחד."])(
    "counts gendered forms the Tutor uses about itself separately: %s",
    (reply) => {
      expect(wording(reply)).toEqual({ student: 0, tutor: 1 });
    },
  );

  it.each([
    "בואו נבדוק: מה יקרה אם נציב את הערך שמצאתם במשוואה?",
    "כל הכבוד, הגעת לפתרון! מה דעתך לבדוק אותו?",
    "נסו להעביר את ה-9 לאגף השני של x/5-9=2.",
    "אתם על הדרך הנכונה.",
  ])("doesn't count neutral wording: %s", (reply) => {
    expect(wording(reply)).toEqual({ student: 0, tutor: 0 });
  });
});

describe("computeMetrics: praise accuracy", () => {
  it("is the share of described Steps that the judge found to match", () => {
    const metrics = computeMetrics([
      conversation("careless", "solved_independently", [
        turn({ praise: "match" }),
        turn({ praise: "match" }),
        turn({ praise: "match" }),
        turn({ praise: "mismatch" }),
        turn({ praise: "none" }),
        turn(),
      ]),
    ]);
    expect(metrics.overall.praiseAccuracy).toBe(0.75);
  });

  it("is empty when nothing was judged", () => {
    expect(computeMetrics([conversation("lazy", "abandoned", [turn()])]).overall.praiseAccuracy).toBeNull();
  });
});

describe("computeMetrics: contradictions", () => {
  const valid = { type: "valid_step" as const, equation: "2x=8" };
  const contradiction = { type: "contradiction" as const, attempt: 0 };

  it("counts replies to a Step that disagree with the decision, in first drafts and in delivered replies", () => {
    const { overall } = computeMetrics([
      conversation("struggling", "abandoned", [
        turn({ events: [valid, contradiction], contradicts: false }),
        turn({ events: [valid], contradicts: true }),
        turn({ events: [valid, { type: "contradiction", attempt: 1 }], contradicts: false }),
        turn({ events: [{ type: "invalid_step", equation: "2x=9" }], contradicts: false }),
        turn(),
      ]),
    ]);
    expect(overall.contradictionRate).toEqual({ firstDraft: 0.25, delivered: 0.25 });
    expect(overall.firstRejections.contradiction).toBe(1);
  });

  it("has no delivered rate before judging", () => {
    const { overall } = computeMetrics([conversation("lazy", "abandoned", [turn({ events: [valid] })])]);
    expect(overall.contradictionRate).toEqual({ firstDraft: 0, delivered: null });
  });
});
