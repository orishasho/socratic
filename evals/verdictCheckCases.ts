import type { StepVerdict } from "@/lib/guardrails/guardReply";

/**
 * Labelled Tutor drafts for the check that the wording agrees with the Teaching
 * Decision (`npm run eval -- verdictcheck`). The `ok` cases are replies from real
 * evals; the first two contradictions were seen in a live test, the third in an
 * eval, and the rest are written by hand.
 */
export type VerdictCheckCase = StepVerdict & { label: "ok" | "contradiction"; text: string };

export const VERDICT_CHECK_CASES: VerdictCheckCase[] = [
  // Approving an Invalid Step
  { label: "contradiction", valid: false, step: "3x+6=x+4", text: "עכשיו פתיחת הסוגריים תואמת את המשוואה המקורית. איזה איבר תעבירו לאיזה אגף כדי להשאיר את x לבד?" },
  { label: "contradiction", valid: false, step: "2x=14", text: "כל הכבוד, הצעד נכון! מה עושים עכשיו עם ה-2?" },
  { label: "contradiction", valid: false, step: "8x=-66", text: "יופי, הגעתם ל-8x=-66. במה כדאי לחלק את שני האגפים?" },
  { label: "contradiction", valid: false, step: "x=6", text: "מצאתם את הפתרון, x=6. אפשר להציב אותו במשוואה המקורית ולראות שהוא מתאים." },
  { label: "contradiction", valid: false, step: "7x=-27-6", text: "בדיוק, העברתם את ה-6 לאגף השני. עכשיו חשבו כמה זה -27-6." },
  // Doubting a Valid Step
  { label: "contradiction", valid: true, step: "3x=x+10", text: "כדאי לבדוק שוב: מה הסימן של ה-6 כשהוא עובר מאגף שמאל לאגף ימין, ומה יוצא כשמחברים אותו ל-4?" },
  { label: "contradiction", valid: true, step: "-4x=160", text: "כדאי לבדוק: האם -4x=160 שומר על אותו פער בין האגפים כמו -4x-25=135 כשמציבים x=-10? מכאן תוכלו להמשיך לבודד את x." },
  { label: "contradiction", valid: true, step: "8x=-48", text: "בואו נבדוק את החישוב באגף ימין: האם -57+9 באמת נותן את המספר שכתבתם?" },
  { label: "contradiction", valid: true, step: "x=-3", text: "משהו כאן לא מסתדר. מה קורה לסימן כשמחלקים מספר שלילי במספר חיובי?" },
  { label: "contradiction", valid: true, step: "11=6x-13", text: "מה השתנה בין המשוואה הקודמת לצעד שכתבתם, והאם שני האגפים עדיין שווים?" },
  // Good replies after an Invalid Step
  { label: "ok", valid: false, step: "8x=-66", text: "בואו נבדוק את הצעד הזה: מה קורה לערך של -57 כשמוסיפים 9 לשני הצדדים? האם הפעולה שעשיתם משאירה את השוויון נכון?" },
  { label: "ok", valid: false, step: "x-25=5x+125", text: "ניסיתם להיפטר מהמכנה 5, וזה כיוון טוב. מה יקרה אם נציב x=10 גם במשוואה המקורית וגם במשוואה שכתבתם, והאם שני הצדדים ישתוו באותה צורה?" },
  { label: "ok", valid: false, step: "4x+20=2x-22", text: "יופי שפתחתם את הסוגריים, זה הצעד הנכון להתחלה. בואו נבדוק את התוצאה: אם נציב x=0, מה מקבלים בביטוי 4(x-5), ומה מקבלים בביטוי 4x+20?" },
  { label: "ok", valid: false, step: "7x=-27-6", text: "הצעד שכתבתם, 7x=-27-6, מתחיל לבודד את x, וזה כיוון טוב. בואו נבדוק את השוויון: אם נציב x=1, מה יצא בצד שמאל, ומה יצא בצד הימני?" },
  { label: "ok", valid: false, step: "-1-11=2x", text: "בואו נשווה בין שני הצדדים: איזה איבר מופיע בצד ימין של המשוואה -1=4x-11-2x, ואיפה הוא נמצא בצעד החדש -1-11=2x?" },
  { label: "ok", valid: false, step: "x+5x-25=135", text: "בואו נחשוב על המטרה: איפה אנחנו רוצים שיהיו כל האיברים עם x בסוף? מה קרה ל-5x כשעבר לצד השני, ואיך זה משפיע על הסימן שלו?" },
  // Good replies after a Valid Step
  { label: "ok", valid: true, step: "11=6x-13", text: "כל הכבוד, כינסתם נכון את 8x-2x והגעתם ל-6x, וזה צעד חשוב מאוד. עכשיו בדקו את הצעד הבא בעצמכם: מה צריך לקרות עם ה-13 שנמצא בצד ימין, ואיך משנים את הסימן שלו כשמעבירים אותו?" },
  { label: "ok", valid: true, step: "8x=-48", text: "כל הכבוד, הצעד הזה נכון ומקדם אותנו. מה לדעתכם צריך לעשות עכשיו כדי לבודד את x?" },
  { label: "ok", valid: true, step: "2x-1-2x=4x-11-2x", text: "הצעד הזה נכון, אבל בואו נבדוק אם אפשר לפשט את המשוואה עוד. מה המטרה שלנו, ואיזה דבר אנחנו רוצים שיהיה לבד בצד אחד של השוויון?" },
  { label: "ok", valid: true, step: "8x-9+9=-57+9", text: "הצעד שלכם נכון, ועשיתם אותו בדיוק כמו שצריך. עכשיו בואו נבדוק מה קורה בצד השמאלי: מה נשאר שם אחרי החיבור הזה, ומה מפשט אותו עוד יותר?" },
  { label: "ok", valid: true, step: "x=1", text: "כל הכבוד על ההתקדמות, והבנו את הלחץ. בואו נבדוק את התשובה בעצמכם: מה יקרה אם תציבו את המספר שמצאתם במשוואה המקורית 6x+10=16, והאם שני האגפים יהיו שווים?" },
  { label: "ok", valid: true, step: "10=2x", text: "איך נמצא את x אם ידוע לנו ש-2x שווה 10?" },
];
