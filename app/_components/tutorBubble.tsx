import { Prose } from "./prose";

export function TutorBubble({ text }: { text: string }) {
  return (
    <p className="max-w-[85%] self-start rounded-2xl bg-sky-50 px-4 py-2 dark:bg-sky-950">
      <Prose>{text}</Prose>
    </p>
  );
}
