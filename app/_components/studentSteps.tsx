import type { SessionState } from "@/lib/session";
import { MathText } from "./prose";

/** Every Step the Student submitted, including invalid ones. */
export function StudentSteps({ transcript }: { transcript: SessionState["transcript"] }) {
  const steps = transcript.filter((t) => t.from === "student" && t.kind === "step");
  if (steps.length === 0) return null;
  return (
    <p className="text-sm text-zinc-500">
      הצעדים שלך:{" "}
      {steps.map((s, i) => (
        <span key={i}>
          {i > 0 && " ← "}
          <MathText>{s.text}</MathText>
        </span>
      ))}
    </p>
  );
}
