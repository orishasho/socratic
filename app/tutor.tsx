"use client";

import { useState } from "react";
import { AccessCodeForm } from "./_components/accessCodeForm";
import { Conversation } from "./_components/conversation";
import { OutcomeBanner } from "./_components/outcomeBanner";
import { ProblemCard } from "./_components/problemCard";
import { StudentInputForm } from "./_components/studentInputForm";
import { StudentSteps } from "./_components/studentSteps";
import { TutorHeader } from "./_components/tutorHeader";
import { useTutorSession } from "./useTutorSession";

type Props = { demoProblemIds: string[] };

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
  // Kept here rather than in the form, so a rejected code is still there to correct.
  const [codeInput, setCodeInput] = useState("");

  if (needsCode)
    return <AccessCodeForm code={codeInput} onChange={setCodeInput} onSubmit={() => submitCode(codeInput)} />;

  if (!state) return <p className="p-8">{error ?? "טוען..."}</p>;

  const hasNextProblem = problemIndex + 1 < problemCount;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-6">
      <TutorHeader mode={mode} problemIndex={problemIndex} problemCount={problemCount} onToggleMode={toggleMode} />
      <ProblemCard equation={state.problem.equation} />
      <Conversation transcript={state.transcript} pending={pending} />
      <StudentSteps transcript={state.transcript} />

      {error && <p className="text-sm text-red-600">{error}</p>}

      {state.outcome === "in_progress" ? (
        <StudentInputForm
          problemId={state.problem.id}
          draft={draft}
          onDraftChange={setDraft}
          busy={pending !== null}
          onSend={send}
        />
      ) : (
        <OutcomeBanner outcome={state.outcome} onNext={hasNextProblem ? nextProblem : undefined} />
      )}
    </main>
  );
}
