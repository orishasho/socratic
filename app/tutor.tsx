"use client";

import { useEffect, useRef, useState } from "react";
import { readStudentInput } from "@/lib/agent/studentInput";
import { EXAMPLE_EQUATION } from "@/lib/domain/practice";
import { AccessCodeForm } from "./_components/accessCodeForm";
import { MathText, Prose } from "./_components/prose";
import { StudentBubble } from "./_components/studentBubble";
import { TutorWorking } from "./_components/tutorWorking";
import { useTutorSession } from "./useTutorSession";

type Props = { demoProblemIds: string[] };

const OUTCOME_TEXT: Record<string, string> = {
  solved_independently: "פתרת לבד! 🎉",
  solved_with_reveal: "פתרת, עם קצת עזרה. כל הכבוד על ההתמדה!",
  abandoned: "נעצרנו כאן. אפשר לנסות שוב.",
};

export function Tutor({ demoProblemIds }: Props) {
  const {
    mode,
    problemIndex,
    problemCount,
    state,
    draft,
    setDraft,
    pending,
    error,
    needsCode,
    send,
    submitCode,
    nextProblem,
    toggleMode,
  } = useTutorSession(demoProblemIds);
  const busy = pending !== null;
  // Kept here rather than in the form, so a rejected code is still there to correct.
  const [codeInput, setCodeInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state?.transcript.length, pending]);

  // Lets the Student write one Step after another. Focus is only taken when no other control has it.
  const problemId = state?.problem.id;
  useEffect(() => {
    if (!busy && document.activeElement === document.body) inputRef.current?.focus();
  }, [busy, problemId]);

  if (needsCode)
    return <AccessCodeForm code={codeInput} onChange={setCodeInput} onSubmit={() => submitCode(codeInput)} />;

  if (!state) return <p className="p-8">{error ?? "טוען..."}</p>;

  const finished = state.outcome !== "in_progress";
  const isMessage = draft.trim() !== "" && readStudentInput(draft).type === "message";
  const steps = state.transcript.filter((t) => t.from === "student" && t.kind === "step");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Socratic</h1>
        <span className="flex items-center gap-3 text-sm text-zinc-500">
          <span>
            תרגיל {problemIndex + 1} מתוך {problemCount}
          </span>
          <button className="underline" onClick={toggleMode}>
            {mode === "demo" ? "לתרגול רגיל" : "לתרגילי הדגמה"}
          </button>
        </span>
      </header>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">פתרו את המשוואה</p>
        <p className="mt-1 text-3xl">
          <MathText>{state.problem.equation}</MathText>
        </p>
      </section>

      <section className="flex flex-1 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {state.transcript.map((entry, i) =>
          entry.from === "tutor" ? (
            <p key={i} className="max-w-[85%] self-start rounded-2xl bg-sky-50 px-4 py-2 dark:bg-sky-950">
              <Prose>{entry.text}</Prose>
            </p>
          ) : (
            <StudentBubble key={i} kind={entry.kind} text={entry.text} />
          ),
        )}
        {pending && (
          <>
            <StudentBubble kind={pending.type} text={pending.text} />
            <TutorWorking />
          </>
        )}
        <div ref={bottomRef} />
      </section>

      {steps.length > 0 && (
        <p className="text-sm text-zinc-500">
          הצעדים שלך:{" "}
          {steps.map((s, i) => (
            <span key={i}>
              {i > 0 && " ← "}
              <MathText>{s.text}</MathText>
            </span>
          ))}
        </p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {finished ? (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950">
          <span>{OUTCOME_TEXT[state.outcome]}</span>
          {problemIndex + 1 < problemCount && (
            <button className="rounded-lg bg-emerald-600 px-4 py-2 text-white" onClick={nextProblem}>
              לתרגיל הבא
            </button>
          )}
        </div>
      ) : (
        <form
          className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) send(readStudentInput(draft));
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
            onChange={(e) => setDraft(e.target.value)}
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
      )}
    </main>
  );
}
