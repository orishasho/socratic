import { describe, expect, it } from "vitest";
import { detectInstructionEcho } from "./detectInstructionEcho";

describe("detectInstructionEcho", () => {
  it.each([
    'אשרו בקצרה את הצעד הנכון, למשל: "יפה, הגעתם ל-11=6x-13." ואז עודדו להמשיך: "מה תרצו לעשות עכשיו?"',
    'ההודעה האחרונה: התלמיד/ה ניחש/ה "9" ובקש/ה שנבצע בשבילו. הרמז ברמה 3: דוגמה עם מספרים אחרים.',
  ])("flags a reply from the first real eval: %s", (reply) => {
    expect(detectInstructionEcho(reply)).toBe(true);
  });

  it.each([
    "כל הכבוד, צעד מצוין! מה אפשר לעשות עכשיו כדי למצוא את x?",
    "הרמז הבא: כל פעולה שעושים בצד אחד עושים גם בצד השני.",
    "כתבו את הצעד בשדה \"הצעד הבא שלך\" ונבדוק אותו יחד.",
  ])("accepts a normal reply: %s", (reply) => {
    expect(detectInstructionEcho(reply)).toBe(false);
  });
});
