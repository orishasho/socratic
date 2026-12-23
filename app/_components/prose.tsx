import { splitMath } from "@/lib/domain/mathText";

export function MathText({ children }: { children: string }) {
  return (
    <bdi dir="ltr" className="font-mono">
      {children}
    </bdi>
  );
}

/** Longer math may wrap, so it can't overflow a bubble on a phone. */
const MAX_UNBROKEN_LENGTH = 24;

/** A sentence with its math shown left to right: without this, the browser reorders it by the rules for Hebrew. */
export function Prose({ children }: { children: string }) {
  return splitMath(children).map((part, i) =>
    part.isMath ? (
      <bdi key={i} dir="ltr" className={part.text.length <= MAX_UNBROKEN_LENGTH ? "whitespace-nowrap" : ""}>
        {part.text}
      </bdi>
    ) : (
      part.text
    ),
  );
}
