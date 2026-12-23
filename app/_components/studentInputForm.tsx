import { useEffect, useRef } from "react";
import { readStudentInput } from "@/lib/agent/studentInput";
import { EXAMPLE_EQUATION } from "@/lib/domain/practice";
import type { StudentInput } from "@/lib/session";

type Props = {
  problemId: string;
  draft: string;
  onDraftChange: (draft: string) => void;
  busy: boolean;
  onSend: (input: StudentInput) => void;
};

/** The single field for Steps and Messages. */
export function StudentInputForm({ problemId, draft, onDraftChange, busy, onSend }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isMessage = draft.trim() !== "" && readStudentInput(draft).type === "message";

  // Lets the Student write one Step after another. Focus is only taken when no other control has it.
  // The Problem can change without a remount, when a late reply brings the previous one back.
  useEffect(() => {
    if (!busy && document.activeElement === document.body) inputRef.current?.focus();
  }, [busy, problemId]);

  return (
    <form
      className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) onSend(readStudentInput(draft));
      }}
    >
      <label className="col-span-2 font-medium" htmlFor="draft">
        מה הצעד הבא?
      </label>
      <input
        id="draft"
        ref={inputRef}
        dir="auto"
        aria-describedby="draft-help"
        className={`min-w-0 rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900 ${isMessage ? "" : "font-mono"}`}
        placeholder={EXAMPLE_EQUATION}
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        readOnly={busy}
        autoComplete="off"
      />
      <button className="min-w-32 rounded-lg bg-sky-600 px-4 py-2 text-white disabled:opacity-50" disabled={busy}>
        {isMessage ? "שליחת הודעה" : "בדיקת הצעד"}
      </button>
      <p id="draft-help" className="col-span-2 text-sm text-zinc-500">
        כתבו משוואה, או שאלה אם נתקעתם
      </p>
    </form>
  );
}
