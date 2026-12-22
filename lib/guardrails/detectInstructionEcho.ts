/**
 * Wording that only appears in the Tutor's instructions, never in a reply:
 * talking about the Student in the third person, or orders addressed to the Tutor.
 */
const INSTRUCTION_WORDING = [
  /(?<![\u0590-\u05FF])[ולמש]?התלמיד(?:ים)?(?![\u0590-\u05FF])/,
  /לפי ה(הנחיות|הוראות)/,
  /רמז ברמה/,
  /המשימה(:| (עכשיו|כרגע|כאן|היא|אומרת|מבקשת)(?![\u0590-\u05FF]))/,
  /(?<![\u0590-\u05FF])ו?(אשרו|עודדו) /,
];

/** True when a reply repeats the Tutor's instructions instead of speaking to the Student. */
export function detectInstructionEcho(text: string): boolean {
  return INSTRUCTION_WORDING.some((pattern) => pattern.test(text));
}
