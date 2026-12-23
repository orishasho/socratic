import { useEffect, useRef } from "react";
import type { SessionState, StudentInput } from "@/lib/session";
import { StudentBubble } from "./studentBubble";
import { TutorBubble } from "./tutorBubble";
import { TutorWorking } from "./tutorWorking";

type Props = {
  transcript: SessionState["transcript"];
  /** What the Student just sent, while the Tutor prepares a reply. */
  pending: StudentInput | null;
};

/** Everything the Student and the Tutor wrote. Scrolls to the newest entry. */
export function Conversation({ transcript, pending }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript.length, pending]);

  return (
    <section className="flex flex-1 flex-col gap-2 overflow-y-auto" aria-live="polite">
      {transcript.map((entry, i) =>
        entry.from === "tutor" ? (
          <TutorBubble key={i} text={entry.text} />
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
  );
}
