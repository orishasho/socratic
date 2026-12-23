/**
 * Wording that only appears in the Tutor's instructions, never in a reply:
 * talking about the Student in the third person, orders addressed to the Tutor,
 * or a description of the Student's Message in place of an answer.
 */
const INSTRUCTION_WORDING = [
  /(?<![\u0590-\u05FF])[ולמש]?התלמיד(?:ים)?(?![\u0590-\u05FF])/,
  /תלמיד\/ה/,
  /(?:על[- ]פי|לפי) ה(?:הנחי|הורא)/,
  /(?<![\u0590-\u05FF])מותר (?:לי |לנו |עכשיו )?להראות/,
  /ההודעה האחרונה (?:(?:שלכם |שלך )?(?:מבקשת|שואלת|היא)|מראה)(?![\u0590-\u05FF])/,
  /^מבקשים /,
  /רמז ברמה/,
  /המשימה(:| (עכשיו|כרגע|כאן|הפעם|היא|אומרת|מבקשת)(?![\u0590-\u05FF]))/,
  /(?<![\u0590-\u05FF])ו?(אשרו|אישרו|עודדו) /,
];

/** True when a reply repeats the Tutor's instructions instead of speaking to the Student. */
export function detectInstructionEcho(text: string): boolean {
  return INSTRUCTION_WORDING.some((pattern) => pattern.test(text));
}
