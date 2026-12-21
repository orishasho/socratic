"use client";

import { useEffect, useRef, useState } from "react";
import type { SessionState, StudentInput } from "@/lib/agent/session";
import { PRACTICE_LENGTH, practiceSequence } from "@/lib/domain/practice";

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

export function Tutor({ demoProblemIds }: Props) {
  // The practice seed is picked on first fetch, not during render, so prerendering stays deterministic.
  const practiceSeed = useRef<number | null>(null);
  const [mode, setMode] = useState<"practice" | "demo">("practice");
  const problemCount = mode === "demo" ? demoProblemIds.length : PRACTICE_LENGTH;
  const [problemIndex, setProblemIndex] = useState(0);
  const [state, setState] = useState<SessionState | null>(null);
  const [step, setStep] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [attempt, setAttempt] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);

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
  }, [state?.transcript.length]);

  async function send(input: StudentInput) {
    if (!state || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/turn", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ state, input }),
      });
      if (response.status === 401) {
        setNeedsCode(true);
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      setState(result.state);
      if (input.type === "step") setStep("");
      else setMessage("");
    } catch {
      setError("המורה לא זמין/ה כרגע. נסו שוב בעוד רגע.");
    } finally {
      setBusy(false);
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
              {entry.text}
            </p>
          ) : (
            <p key={i} className="max-w-[85%] self-end rounded-2xl bg-zinc-100 px-4 py-2 dark:bg-zinc-800">
              {entry.kind === "step" ? <MathText>{entry.text}</MathText> : entry.text}
            </p>
          ),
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
        <div className="flex flex-col gap-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (step.trim()) send({ type: "step", text: step });
          }}
        >
          <label className="sr-only" htmlFor="step">
            הצעד הבא שלך
          </label>
          <input
            id="step"
            dir="ltr"
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono dark:border-zinc-700 dark:bg-zinc-900"
            placeholder="למשל 3x=2x-12"
            value={step}
            onChange={(e) => setStep(e.target.value)}
            disabled={busy}
            autoComplete="off"
          />
          <button className="rounded-lg bg-sky-600 px-4 py-2 text-white disabled:opacity-50" disabled={busy}>
            שליחת צעד
          </button>
        </form>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (message.trim()) send({ type: "message", text: message });
          }}
        >
          <label className="sr-only" htmlFor="message">
            שאלה או הודעה למורה
          </label>
          <input
            id="message"
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
            placeholder="שאלה? נתקעת? אפשר לכתוב כאן"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={busy}
            autoComplete="off"
          />
          <button className="rounded-lg border border-sky-600 px-4 py-2 text-sky-700 disabled:opacity-50 dark:text-sky-300" disabled={busy}>
            שליחה
          </button>
        </form>
        </div>
      )}
    </main>
  );
}
