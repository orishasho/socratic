import type { ModelRole } from "@/lib/config/models";

/** One line of a conversation as the model sees it. */
export type TranscriptEntry =
  | { from: "student"; kind: "step" | "message"; text: string }
  | { from: "tutor"; text: string };

export type ModelRequest = {
  role: ModelRole;
  /** What the model must do now: built by code (ADR 0001). */
  instruction: string;
  transcript: TranscriptEntry[];
};

/** The only way the app reaches a language model. Injected so tests can script it. */
export interface ModelPort {
  generate(request: ModelRequest): Promise<string>;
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
