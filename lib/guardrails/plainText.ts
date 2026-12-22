/**
 * Removes Markdown and LaTeX marks from a Tutor reply. Replies are shown as
 * plain text, and marks such as `**x=4**` would hide an equation from the
 * Answer Leak check. A single * between two factors is multiplication and stays.
 */
export function toPlainText(text: string): string {
  return text
    .replace(/\*{2,}|`|\\[()[\]]/g, "")
    // Only pairs around text: a run of underscores alone is a blank to fill in.
    .replace(/(?<!_)__([^\s_](?:[^_\n]*[^\s_])?)__(?!_)/g, "$1")
    .replace(/(?<=^|[\s(])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=$|[\s.,:;!?)])/gm, "$1")
    .replace(/^[ \t]*#+[ \t]+/gm, "")
    .replace(/\*[ \t]?/g, (mark, index: number, whole: string) => {
      const before = whole.slice(0, index).match(/(\S)[ \t]*$/)?.[1] ?? "";
      const after = whole.slice(index + 1).match(/^[ \t]*(\S)/)?.[1] ?? "";
      const isMultiplication = /[0-9x)]/i.test(before) && /[0-9x(\-\u2212]/i.test(after);
      if (isMultiplication) return mark;
      return before === "" ? "" : mark.slice(1); // a bullet, or emphasis
    });
}
