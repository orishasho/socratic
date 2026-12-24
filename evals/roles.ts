import type { ModelPort, TutorRole } from "@/lib/model/modelPort";

/** The model roles only the evals need, on top of the Tutor's. */
export type EvalRole = "simulatedStudent" | "judge";

/** A model for a whole eval run: it plays the Tutor's roles and the evals' own. */
export type EvalModel = ModelPort<TutorRole | EvalRole>;
