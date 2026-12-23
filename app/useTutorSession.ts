import { useEffect, useRef, useState } from "react";
import type { SessionState, StudentInput } from "@/lib/agent/session";
import { PRACTICE_LENGTH, practiceSequence } from "@/lib/domain/practice";

const CODE_KEY = "socratic-access-code";

function headers(): HeadersInit {
  const code = typeof window === "undefined" ? null : sessionStorage.getItem(CODE_KEY);
  return { "content-type": "application/json", ...(code ? { "x-access-code": code } : {}) };
}

/** Moves the Student through the Problems and exchanges Steps and Messages with the Tutor. */
export function useTutorSession(demoProblemIds: string[]) {
  // The practice seed is picked on first fetch, not during render, so prerendering stays deterministic.
  const practiceSeed = useRef<number | null>(null);
  const [mode, setMode] = useState<"practice" | "demo">("practice");
  const problemCount = mode === "demo" ? demoProblemIds.length : PRACTICE_LENGTH;
  const [problemIndex, setProblemIndex] = useState(0);
  const [state, setState] = useState<SessionState | null>(null);
  /** Cleared when sent, and restored if no reply arrives. */
  const [draft, setDraft] = useState("");
  /** What the Student just sent, shown in the conversation until the reply arrives. */
  const [pending, setPending] = useState<StudentInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const [attempt, setAttempt] = useState(0);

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

  async function send(input: StudentInput) {
    if (!state || pending) return;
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

  function submitCode(code: string) {
    sessionStorage.setItem(CODE_KEY, code.trim());
    setNeedsCode(false);
    setState(null);
    setAttempt((n) => n + 1);
  }

  function nextProblem() {
    setState(null);
    setProblemIndex((i) => i + 1);
  }

  function toggleMode() {
    setState(null);
    setProblemIndex(0);
    setMode(mode === "demo" ? "practice" : "demo");
  }

  return {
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
  };
}
