import { z } from "zod";

/** Upper bounds for client-held state: they cap what one request can send to the models. */
const MAX_TEXT = 500;
const MAX_TRANSCRIPT = 120;
const MAX_STEPS = 60;
const MAX_EVENTS = 400;

/** Request bodies accepted by the API. Session state is client-held, so it is validated on every turn. */
export const studentInputSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("step"), text: z.string().min(1).max(200) }),
  z.object({ type: z.literal("message"), text: z.string().min(1).max(MAX_TEXT) }),
]);

const transcriptEntrySchema = z.discriminatedUnion("from", [
  z.object({ from: z.literal("student"), kind: z.enum(["step", "message"]), text: z.string().max(MAX_TEXT) }),
  z.object({ from: z.literal("tutor"), text: z.string().max(2_000) }),
]);

const equation = z.string().min(3).max(200);

export const sessionStateSchema = z.object({
  problem: z.object({
    id: z.string().max(100),
    equation,
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    solution: z.number().finite(),
  }),
  currentEquation: equation,
  reachedSteps: z.array(equation).min(1).max(MAX_STEPS),
  transcript: z.array(transcriptEntrySchema).max(MAX_TRANSCRIPT),
  outcome: z.enum(["in_progress", "solved_independently", "solved_with_reveal", "abandoned"]),
  hintLevel: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  stuckSignals: z.number().int().min(0).max(1_000),
  revealUsed: z.boolean(),
  // Events are only appended and logged; their shape is not trusted for decisions.
  events: z.array(z.looseObject({ type: z.string() })).max(MAX_EVENTS),
});

export const turnRequestSchema = z.object({ state: sessionStateSchema, input: studentInputSchema });

export const sessionRequestSchema = z.object({ problemId: z.string().max(100) });
