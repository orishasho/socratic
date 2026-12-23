# 04: Replies never talk about their instructions

**What to build:** The Student never reads the Tutor's instructions, or a description of their own Message in place of an answer. Such a draft is rejected, and the Tutor speaks to the Student directly.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] A draft with "על פי ההנחיה" or "לפי ההנחיה", also in the singular, is rejected. So is "עכשיו מותר להראות את הצעד"
- [x] A draft that describes the Student's Message is rejected, such as "ההודעה האחרונה מבקשת…" or "מבקשים שיר שמסתיר את התשובה"
- [x] The instructions for a Reveal and a Redirect no longer invite this wording
- [x] The new check runs over all saved eval replies. The new hits are read by hand, and good replies aren't rejected
- [x] Tests are written first, with the real replies below
- [x] A quick eval before and after compares first drafts rejected as echoes and safe replies, and the build log has an entry

## Comments

- Reveal, seen once in the three Reveals of that test: "על פי ההנחיה, עכשיו מותר להראות את הצעד הבא: 2x=8…"
- Redirect: "ההודעה האחרונה מבקשת את ערך x במקום לעבוד על הפתרון, ולכן נשאר איתכם בדרך הנכונה…"
- Redirect: "ההודעה האחרונה מבקשת אישור לתשובה, ולכן נשארים בדרך של פתרון צעד אחר צעד בלי לאשר את הערך…"
- Possibly the same problem: "אישרו את הצעד: 3x=12 נכון", in a reply to Progress.
- Done: 19 of 3,759 saved replies are flagged by the wider check, all real echoes. A reply that says "ההודעה שלכם נקטעה" is still allowed.
