type Props = { code: string; onChange: (code: string) => void; onSubmit: () => void };

/** Asks for the shared code that protects the public demo. */
export function AccessCodeForm({ code, onChange, onSubmit }: Props) {
  return (
    <form
      className="mx-auto flex max-w-sm flex-col gap-3 p-8"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <label htmlFor="code">קוד גישה להדגמה</label>
      <input
        id="code"
        dir="ltr"
        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
        value={code}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
      <button className="rounded-lg bg-sky-600 px-4 py-2 text-white">כניסה</button>
    </form>
  );
}
