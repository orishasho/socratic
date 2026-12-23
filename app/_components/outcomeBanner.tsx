import type { Outcome } from "@/lib/session";

type FinalOutcome = Exclude<Outcome, "in_progress">;

const OUTCOME_TEXT: Record<FinalOutcome, string> = {
  solved_independently: "פתרת לבד! 🎉",
  solved_with_reveal: "פתרת, עם קצת עזרה. כל הכבוד על ההתמדה!",
  abandoned: "נעצרנו כאן. אפשר לנסות שוב.",
};

type Props = {
  outcome: FinalOutcome;
  /** Missing on the last Problem. */
  onNext?: () => void;
};

export function OutcomeBanner({ outcome, onNext }: Props) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950">
      <span>{OUTCOME_TEXT[outcome]}</span>
      {onNext && (
        <button className="rounded-lg bg-emerald-600 px-4 py-2 text-white" onClick={onNext}>
          לתרגיל הבא
        </button>
      )}
    </div>
  );
}
