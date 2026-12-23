import { isolatedValue } from "@/lib/domain/equation";
import type { WorkedExample } from "@/lib/session";
import { solutionReached, type LeakContext } from "./detectLeak";
import type { StepVerdict } from "./llmChecks";

export const SAFE_REPLY = "בואו ננסה לחשוב על הצעד הבא יחד: מה היינו רוצים לעשות כדי ש-x יישאר לבד באגף אחד?";

/** Used instead of SAFE_REPLY when x is already alone on one side, as in x=9-15. */
export const CALCULATE_SAFE_REPLY = "ה-x כבר לבד באגף אחד. מה יוצא כשמחשבים את התרגיל באגף השני?";

/** Used after an Invalid Step: asking for the next Step would sound as if this one were right. */
export const INVALID_STEP_SAFE_REPLY = "בואו נשווה בין הצעד שכתבתם לבין המשוואה שלפניו: מה השתנה בכל אגף?";

export const VALID_STEP_SAFE_REPLY = "הצעד שלכם נכון. מה אפשר לעשות עכשיו כדי ש-x יישאר לבד באגף אחד?";

/** Used instead of SAFE_REPLY once the Problem is solved, when asking for the next Step makes no sense. */
export const SOLVED_SAFE_REPLY = "כל הכבוד, פתרתם את המשוואה! אפשר לבדוק את התשובה בהצבה במשוואה המקורית.";

/** Shows the whole Worked Example, for when the Repairs failed to. */
export const exampleReply = ({ equation, nextStep }: WorkedExample) =>
  `בואו נראה דוגמה דומה עם מספרים אחרים: במשוואה ${equation} הצעד הבא הוא ${nextStep}. עכשיו נסו לעשות צעד דומה במשוואה שלכם.`;

/** The fixed reply that fits the situation, for when the Repairs failed. */
export function safeReply(
  context: Pick<LeakContext, "solution" | "reachedSteps" | "currentEquation"> & { stepVerdict?: StepVerdict },
): string {
  if (solutionReached(context)) return SOLVED_SAFE_REPLY;
  if (isolatedValue(context.currentEquation) !== null) return CALCULATE_SAFE_REPLY;
  if (!context.stepVerdict) return SAFE_REPLY;
  return context.stepVerdict.valid ? VALID_STEP_SAFE_REPLY : INVALID_STEP_SAFE_REPLY;
}
