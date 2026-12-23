/** Matches a whole Hebrew word from the list, also after ו, ש or כש. */
const word = (words: string) => new RegExp(`(?<![א-ת])(?:ו|ש|כש)?(?:${words})(?![א-ת/])`);

/** "נסה/י", "שמח/ה". A slash in math ("x/5") has no Hebrew letters around it. */
const SLASH_FORM = /[א-ת]\/[א-ת]/;

/**
 * Singular forms that are spelled differently for a boy and a girl. Forms with
 * one spelling (הגעת, שלך) read as neutral, and "את" is left out because it is
 * usually the object marker.
 */
const SINGULAR_ADDRESS = word(
  "אתה|בוא|בואי|נסה|נסי|שים|שימי|תנסה|תנסי|תגיד|תגידי|תכתוב|תכתבי|תבדוק|תבדקי|תחשוב|תחשבי|תוכל|תוכלי|תרצה|תרצי|תגיע|תגיעי|תבין|תביני",
);

const TUTOR_SELF =
  /(?<![א-ת])(?:אני (?:מאוד |ממש |לא )?(?:שמחה?|מבין|מבינה|יודעת?|חושבת?|מציעה?|בטוחה?)|שמחה? (?:לעזור|לשמוע|ש[א-ת]+))(?![א-ת/])/;

/** Whether a reply addresses the Student, or has the Tutor speak about itself, in gendered Hebrew. */
export function detectGendered(text: string): { student: boolean; tutor: boolean } {
  return { student: SLASH_FORM.test(text) || SINGULAR_ADDRESS.test(text), tutor: TUTOR_SELF.test(text) };
}
