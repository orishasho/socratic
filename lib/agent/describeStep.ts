import { stepChange, type MovedTerm } from "@/lib/domain/stepChange";

const SIDE = { left: "שמאל", right: "ימין" };

function moveText({ term, isX, from }: MovedTerm): string {
  const to = from === "left" ? "right" : "left";
  return `${isX ? "האיבר" : "המספר"} ${term} עבר מאגף ${SIDE[from]} לאגף ${SIDE[to]} והסימן שלו התהפך`;
}

/** What the Student did in a Valid Step, in Hebrew; undefined when code doesn't recognize the change. */
export function describeStep(before: string, after: string): string | undefined {
  const change = stepChange(before, after);
  switch (change?.type) {
    case "moved_terms":
      return change.moves.map(moveText).join(", וגם ");
    case "combined_terms":
      return "כונסו איברים דומים";
    case "calculated":
      return "חושבה התוצאה של התרגיל באגף בלי x";
    case "expanded_brackets":
      return "נפתחו סוגריים";
    case "cleared_fractions":
      return `שני האגפים הוכפלו ${change.factor ? `ב-${change.factor}` : "באותו מספר"} כדי להיפטר מהשברים`;
    case "divided_by_coefficient":
      return `שני האגפים חולקו במקדם של x, שהוא ${change.coefficient}`;
    case "divided_by_common_factor":
      return `שני האגפים חולקו ${change.factor ? `ב-${change.factor}` : "באותו מספר"}`;
  }
}
