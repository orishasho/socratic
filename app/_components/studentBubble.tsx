import type { StudentInput } from "@/lib/agent/session";
import { MathText, Prose } from "./prose";

export function StudentBubble({ kind, text }: { kind: StudentInput["type"]; text: string }) {
  return (
    <p className="max-w-[85%] self-end rounded-2xl bg-zinc-100 px-4 py-2 dark:bg-zinc-800">
      {kind === "step" ? <MathText>{text}</MathText> : <Prose>{text}</Prose>}
    </p>
  );
}
