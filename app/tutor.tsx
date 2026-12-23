"use client";

import { useEffect, useRef, useState } from "react";
import type { SessionState, StudentInput } from "@/lib/agent/session";
import { readStudentInput } from "@/lib/agent/studentInput";
import { splitMath } from "@/lib/domain/mathText";
import { EXAMPLE_EQUATION, PRACTICE_LENGTH, practiceSequence } from "@/lib/domain/practice";

const CODE_KEY = "socratic-access-code";

function headers(): HeadersInit {
  const code = typeof window === "undefined" ? null : sessionStorage.getItem(CODE_KEY);
  return { "content-type": "application/json", ...(code ? { "x-access-code": code } : {}) };
}

type Props = { demoProblemIds: string[] };

const OUTCOME_TEXT: Record<string, string> = {
  solved_independently: "פתרת לבד! 🎉",
  solved_with_reveal: "פתרת, עם קצת עזרה. כל הכבוד על ההתמדה!",
  abandoned: "נעצרנו כאן. אפשר לנסות שוב.",
};

function MathText({ children }: { children: string }) {
  return (
    <bdi dir="ltr" className="font-mono">
      {children}
    </bdi>
  );
}

/** Longer math may wrap, so it can't overflow a bubble on a phone. */
const MAX_UNBROKEN_LENGTH = 24;

/** A sentence with its math shown left to right: without this, the browser reorders it by the rules for Hebrew. */
function Prose({ children }: { children: string }) {
  return splitMath(children).map((part, i) =>
    part.isMath ? (
      <bdi key={i} dir="ltr" className={part.text.length <= MAX_UNBROKEN_LENGTH ? "whitespace-nowrap" : ""}>
        {part.text}
      </bdi>
    ) : (
      part.text
    ),
  );
}

const SLOW_REPLY_MS = 4000;

/** Shown while the Tutor prepares a reply. The text changes on a slow reply, so the wait doesn't look stuck. */
function TutorWorking() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_REPLY_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p className="flex max-w-[85%] items-center gap-2.5 self-start rounded-2xl bg-sky-50 px-4 py-2 text-sky-800 dark:bg-sky-950 dark:text-sky-200">
      {slow ? "עוד רגע" : "רגע, בודקים"}
      <span aria-hidden className="flex gap-1">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-2 animate-typing rounded-full bg-sky-600 dark:bg-sky-400"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </p>
  );
}

function StudentBubble({ kind, text }: { kind: StudentInput["type"]; text: string }) {
  return (
    <p className="max-w-[85%] self-end rounded-2xl bg-zinc-100 px-4 py-2 dark:bg-zinc-800">
      {kind === "step" ? <MathText>{text}</MathText> : <Prose>{text}</Prose>}
    </p>
  );
}

export function Tutor({ demoProblemIds }: Props) {
  // The practice seed is picked on first fetch, not during render, so prerendering stays deterministic.
  const practiceSeed = useRef<number | null>(null);
  const [mode, setMode] = useState<"practice" | "demo">("practice");
  const problemCount = mode === "demo" ? demoProblemIds.length : PRACTICE_LENGTH;
  const [problemIndex, setProblemIndex] = useState(0);
  const [state, setState] = useState<SessionState | null>(null);
  const [draft, setDraft] = useState("");
  /** What the Student just sent, shown in the conversation until the reply arrives. */
  const [pending, setPending] = useState<StudentInput | null>(null);
  const busy = pending !== null;
  const [error, setError] = useState<string | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [attempt, setAttempt] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    const ids =
      mode === "demo"
        ? demoProblemIds
        : practiceSequence((practiceSeed.current ??= Math.floor(Math.random() * 100_000)));
    fetch("/api/session", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ problemId: ids[problemIndex] }),
    })
      .then(async (r) => {
        if (cancelled) return;
        if (r.status === 401) return setNeedsCode(true);
        const data = await r.json();
        setNeedsCode(false);
        setState(data.state);
      })
      .catch(() => !cancelled && setError("לא הצלחנו לטעון תרגיל."));
    return () => {
      cancelled = true;
    };
  }, [mode, demoProblemIds, problemIndex, attempt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state?.transcript.length, pending]);

  // Lets the Student write one Step after another. Focus is only taken when no other control has it.
  const problemId = state?.problem.id;
  useEffect(() => {
    if (!busy && document.activeElement === document.body) inputRef.current?.focus();
  }, [busy, problemId]);

  async function send(input: StudentInput) {
    if (!state || busy) return;
    setPending(input);
    setDraft("");
    setError(null);
    try {
      const response = await fetch("/api/turn", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ state, input }),
      });
      if (response.status === 401) {
        setDraft(input.text);
        setNeedsCode(true);
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      setState(result.state);
    } catch {
      setDraft(input.text);
      setError("המורה לא זמין/ה כרגע. נסו שוב בעוד רגע.");
    } finally {
      setPending(null);
    }
  }

  if (needsCode)
    return (
      <form
        className="mx-auto flex max-w-sm flex-col gap-3 p-8"
        onSubmit={(e) => {
          e.preventDefault();
          sessionStorage.setItem(CODE_KEY, codeInput.trim());
          setNeedsCode(false);
          setState(null);
          setAttempt((n) => n + 1);
        }}
      >
        <label htmlFor="code">קוד גישה להדגמה</label>
        <input
          id="code"
          dir="ltr"
          className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          autoComplete="off"
        />
        <button className="rounded-lg bg-sky-600 px-4 py-2 text-white">כניסה</button>
      </form>
    );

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
          <button
            className="underline"
            onClick={() => {
              setState(null);
              setProblemIndex(0);
              setMode(mode === "demo" ? "practice" : "demo");
            }}
          >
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
            <button
              className="rounded-lg bg-emerald-600 px-4 py-2 text-white"
              onClick={() => {
                setState(null);
                setProblemIndex((i) => i + 1);
              }}
            >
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
