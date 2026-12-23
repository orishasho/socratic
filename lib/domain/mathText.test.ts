import { describe, expect, it } from "vitest";
import { splitMath } from "./mathText";

/** The math found in a text, in order. */
const mathIn = (text: string) => splitMath(text).flatMap((part) => (part.isMath ? [part.text] : []));

describe("splitMath", () => {
  it.each([
    ["הציבו במשוואה 3(x-2)=x+4 ובדקו.", ["3(x-2)=x+4"]],
    ["בדיוק כך, 16=4x הוא צעד נכון", ["16=4x"]],
    ["הציבו x=-10 בשתי המשוואות -x=-10 ו-x=-10.", ["x=-10", "-x=-10", "x=-10"]],
    ["חשבו את -7-5 באגף ימין", ["-7-5"]],
    ["מה מקבלים מ-(-7-5)?", ["(-7-5)"]],
    ["ולכן מתקבל 8+4=12.", ["8+4=12"]],
    ["להעביר את -4 לאגף ימין", ["-4"]],
    ["הוא הופך ל-+4", ["+4"]],
    ["אחרי 3x - 2x = -12 נשאר x אחד", ["3x - 2x = -12", "x"]],
    ["המשוואה x/2+4=x−1", ["x/2+4=x−1"]],
    ["כלומר x=1.5, או 2·3+1=7", ["x=1.5", "2·3+1=7"]],
    ["כמה זה 11-3=?", ["11-3=?"]],
    ["x=(-57+9)/8", ["x=(-57+9)/8"]],
  ])("finds the math in %j", (text, expected) => {
    expect(mathIn(text)).toEqual(expected);
  });

  it.each([
    ["ה-12 הוא מספר", ["12"]],
    ["חלקו ב-4x", ["4x"]],
    ["שה-x יישאר לבד", ["x"]],
    ["הצעד – x=3 – נכון", ["x=3"]],
  ])("leaves a Hebrew hyphen or dash out of the math in %j", (text, expected) => {
    expect(mathIn(text)).toEqual(expected);
  });

  it.each([
    ["(למשל x=4)", ["x=4"]],
    ["הפתרון (x=4) נכון", ["(x=4)"]],
    ["ה-6- עובר אגף", ["6"]],
    ["x=4.", ["x=4"]],
    ["next step", []],
    ["אין כאן מתמטיקה", []],
  ])("takes no punctuation or words with it in %j", (text, expected) => {
    expect(mathIn(text)).toEqual(expected);
  });

  it("keeps the whole text, so only its display can change", () => {
    for (const text of ["", "x=4", "הציבו x=-10 ב-3(x-2)=x+4, ואז (אולי) -7-5.\nמה יצא?", "(((x", "--4==x"])
      expect(splitMath(text).map((p) => p.text).join("")).toBe(text);
  });
});
