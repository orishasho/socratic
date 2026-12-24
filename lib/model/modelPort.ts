/** The model roles the Tutor needs. A client may add its own on top. */
export type TutorRole = "tutor" | "classifier" | "leakCheck" | "verdictCheck";

/** One line of a conversation as the model sees it. */
export type TranscriptEntry =
  | { from: "student"; kind: "step" | "message"; text: string }
  | { from: "tutor"; text: string };

export type ModelRequest<Role extends string = TutorRole> = {
  role: Role;
  /** What the model must do now: built by code (ADR 0001). */
  instruction: string;
  transcript: TranscriptEntry[];
};

/**
 * The only way the app reaches a language model. Injected so tests can script it.
 * A port with more roles fits where fewer are needed. `generate` is a property, not a
 * method, so that TypeScript also rejects the opposite: a port that lacks a role.
 */
export interface ModelPort<Role extends string = TutorRole> {
  generate: (request: ModelRequest<Role>) => Promise<string>;
}

export function renderTranscript(transcript: TranscriptEntry[]): string {
  if (transcript.length === 0) return "(השיחה עוד לא התחילה)";
  return transcript
    .map((entry) =>
      entry.from === "tutor"
        ? `מורה: ${entry.text}`
        : `תלמיד/ה (${entry.kind === "step" ? "צעד" : "הודעה"}): ${entry.text}`,
    )
    .join("\n");
}
