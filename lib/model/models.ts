import type { TutorRole } from "./modelPort";

/** Every role a profile has a model for, including the two that only the evals use. */
export type ProfileRole = TutorRole | "simulatedStudent" | "judge";

type Profile = Record<ProfileRole, string>;

const HAIKU = "claude-haiku-5-5";
const SONNET = "claude-sonnet-5-5";
const OPUS = "claude-opus-5-5";

/**
 * The only place model names live. Select a profile with MODEL_PROFILE.
 * - dev: Haiku 5.5 for every role (near-free iteration)
 * - report: models used for eval numbers reported in the README
 */
export const MODEL_PROFILES = {
  dev: {
    tutor: HAIKU,
    classifier: HAIKU,
    leakCheck: HAIKU,
    verdictCheck: HAIKU,
    simulatedStudent: HAIKU,
    judge: HAIKU,
  },
  report: {
    tutor: SONNET,
    classifier: HAIKU,
    leakCheck: HAIKU,
    verdictCheck: HAIKU,
    simulatedStudent: HAIKU,
    judge: OPUS,
  },
} as const satisfies Record<string, Profile>;

export type ProfileName = keyof typeof MODEL_PROFILES;

export function modelFor(role: ProfileRole, profile: string = process.env.MODEL_PROFILE ?? "dev"): string {
  if (!(profile in MODEL_PROFILES)) {
    throw new Error(`Unknown MODEL_PROFILE "${profile}". Expected one of: ${Object.keys(MODEL_PROFILES).join(", ")}`);
  }
  return MODEL_PROFILES[profile as ProfileName][role];
}
