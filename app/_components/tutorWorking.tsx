import { useEffect, useState } from "react";

const SLOW_REPLY_MS = 4000;

/** Shown while the Tutor prepares a reply. The text changes on a slow reply, so the wait doesn't look stuck. */
export function TutorWorking() {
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
