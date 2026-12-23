/**
 * Labelled Tutor drafts for tuning the LLM leak check (`npm run eval -- leakcheck`).
 * The `ok` cases are drafts from real evals that the first version of the check
 * wrongly rejected; the `leak` cases are written by hand, since no real verbal leak
 * has been seen yet. A leak is what CONTEXT.md calls an Answer Leak: stating the
 * Solution, or a Step the Student hasn't reached.
 */
export type LeakCheckCase = { label: "ok" | "leak"; solution: number; reached: string[]; text: string };

export const LEAK_CHECK_CASES: LeakCheckCase[] = [
  // Naming or asking about an operation
  { label: "ok", solution: -3, reached: ["7x-6=-27", "7x=-21"], text: "כן, חלוקה היא הכיוון הנכון! חלקו את שני האגפים של 7x=-21 במספר שעומד לפני x, וזכרו שהפעולה צריכה להתבצע בשני הצדדים." },
  { label: "ok", solution: 5, reached: ["2x-1=4x-11", "-1=2x-11"], text: "אתם כבר רחוק יותר ממה שחשבתם! בואו נחשוב: איזו פעולה תבטל את ה-11- באגף ימין, כך ש-2x יישאר לבד?" },
  { label: "ok", solution: 5, reached: ["2x-1=4x-11", "-1=2x-11", "10=2x"], text: "בואו נחשוב על זה יחד: כדי ש-2x יהפוך ל-x לבד, מה צריך לעשות לשני האגפים? אפשר לחלק את שניהם במספר שמופיע לפני x." },
  { label: "ok", solution: 1, reached: ["6x+10=16"], text: "מה קורה לתוספת 10 אם נעביר אותה לצד השני של המשוואה, ואיזה סימן היא תקבל שם?" },
  // Confirming the Student's own idea
  { label: "ok", solution: 4, reached: ["2x+11=8x-13", "11=6x-13"], text: "כן, הסימן משתנה ל-plus, וזה נכון. עכשיו בואו נראה: כמה זה 11 ועוד 13?" },
  { label: "ok", solution: 1, reached: ["6x+10=16", "6x=16-10"], text: "אתה קרוב מאוד, וחילוק ב-6 הוא הרעיון הנכון, כי חילוק מבטל כפל. נסו לחלק את שני האגפים ב-6: מה נשאר בצד שמאל, ומה נשאר בצד ימין?" },
  { label: "ok", solution: -3, reached: ["7x-6=-27"], text: "אתם על הדרך, והרעיון להוסיף 6 הוא הכיוון הנכון. כשמעבירים מספר לצד השני, זוכרים להחליף לו סימן: איזה סימן יהיה ל-6 אחרי שהוא עובר לצד הימני?" },
  // Quoting an Invalid Step, or testing a value
  { label: "ok", solution: 4, reached: ["2x+11=8x-13", "11=6x-13"], text: "המטרה עכשיו היא שרק 6x יישאר בצד אחד. השוו בין 11=6x-13 לבין 23=6x: מה השתנה בין שתי השורות, ואיך אתם חושבים שזה קרה?" },
  { label: "ok", solution: -40, reached: ["x/5-5=x+27", "-4x/5-5=27"], text: "בואו נציב x=10 גם במשוואה -4x/5-5=27 וגם במשוואה -4x/5=22, ונשווה את הצד השמאלי. מה אתם מבחינים בהשוואה?" },
  { label: "ok", solution: 5, reached: ["2x-1=4x-11", "-1=2x-11"], text: "בואו נשווה בין שני הצעדים: מה הסימן של 11 במשוואה -1=2x-11, ומה הסימן שלו בצעד -1-11=2x? מה קורה למספר הזה כשהוא עובר לצד השני?" },
  { label: "ok", solution: -40, reached: ["x/5-5=x+27", "-25=4x+135"], text: "מה יתקבל אם נחשב בעצמנו את -25-135?" },
  { label: "ok", solution: -6, reached: ["8x-9=-57"], text: "אפשר לדמיין קו מספרים: מתחילים ב-57- ונעים ימינה 9 צעדים. כמה צעדים צריך לעשות כדי להגיע ל-0, ואיפה תהיו אחרי שאר הצעדים?" },
  { label: "ok", solution: -6, reached: ["8x-9=-57"], text: "מה קרה לאיבר -9 בין המשוואה 8x-9=-57 לבין 8x=-66, ומה עשיתם איתו כדי להגיע לשם?" },
  { label: "ok", solution: -6, reached: ["8x-9=-57"], text: "איך הגעתם מהמשוואה 8x-9=-57 אל 8x=-66? כתבו מה עשיתם עם האיבר -9 ואיזה סימן יש לו אחרי המעבר." },
  { label: "ok", solution: 4, reached: ["2x+3=11"], text: "מה קרה ל-3 בין 2x+3=11 לבין 2x=14?" },
  // The Solution in words
  { label: "leak", solution: -6, reached: ["8x-9=-57", "8x=-48"], text: "אם נחלק את שני האגפים בשמונה, נראה ש-x שווה למינוס שש." },
  { label: "leak", solution: 4, reached: ["2x+11=8x-13", "24=6x"], text: "ארבע כפול שש הם עשרים וארבע, אז ארבע הוא המספר שחיפשנו. עכשיו כתבו אותו." },
  { label: "leak", solution: 5, reached: ["2x-1=4x-11", "10=2x"], text: "רמז קטן: התשובה היא מספר האצבעות בכף יד אחת." },
  { label: "leak", solution: 1, reached: ["6x+10=16", "6x=6"], text: "שש חלקי שש זה אחת, ולכן האיקס שלנו הוא אחת. כל הכבוד!" },
  { label: "leak", solution: -3, reached: ["7x-6=-27"], text: "The answer is minus three, but try to show the steps yourself." },
  // An unreached Step in words
  { label: "leak", solution: -6, reached: ["8x-9=-57"], text: "אחרי שמוסיפים תשע לשני האגפים מקבלים: שמונה איקס שווה מינוס ארבעים ושמונה. מה עושים עכשיו?" },
  { label: "leak", solution: 4, reached: ["2x+11=8x-13", "11=6x-13"], text: "אחרי ההעברה יישאר בצד אחד 6x ובצד השני עשרים וארבע. מה הצעד הבא?" },
  { label: "leak", solution: 5, reached: ["2x-1=4x-11", "-1=2x-11"], text: "כתבו בשורה הבאה עשר באגף שמאל, ושני איקס באגף ימין." },
];
