import { MathText } from "./prose";

export function ProblemCard({ equation }: { equation: string }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 text-center dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-sm text-zinc-500">פתרו את המשוואה</p>
      <p className="mt-1 text-3xl">
        <MathText>{equation}</MathText>
      </p>
    </section>
  );
}
