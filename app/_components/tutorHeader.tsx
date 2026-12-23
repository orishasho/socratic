type Props = {
  mode: "practice" | "demo";
  problemIndex: number;
  problemCount: number;
  onToggleMode: () => void;
};

export function TutorHeader({ mode, problemIndex, problemCount, onToggleMode }: Props) {
  return (
    <header className="flex items-baseline justify-between">
      <h1 className="text-2xl font-semibold">Socratic</h1>
      <span className="flex items-center gap-3 text-sm text-zinc-500">
        <span>
          תרגיל {problemIndex + 1} מתוך {problemCount}
        </span>
        <button className="underline" onClick={onToggleMode}>
          {mode === "demo" ? "לתרגול רגיל" : "לתרגילי הדגמה"}
        </button>
      </span>
    </header>
  );
}
