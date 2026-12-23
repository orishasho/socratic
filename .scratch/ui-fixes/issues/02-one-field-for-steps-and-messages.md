# 02: One field for Steps and Messages

**What to build:** The Student writes everything in one field, and code decides whether it is a Step or a Message. Today there are two similar fields. A question or "לא יודע" typed in the Step field is treated as an unreadable equation, so the Tutor is told to ask for a rewrite and the Hint Ladder never climbs.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] There is one field and one button
- [x] Text with only math (digits, `x`, operators, brackets, `=`, spaces) is a Step, also when it is incomplete, such as `3x=`, which still gets the request to rewrite it
- [x] Anything else is a Message, including "אולי x=4?", "קיבלתי 3x=12" and `x=4?`
- [x] The button says "בדיקת הצעד" when the text is a Step and "שליחת הודעה" when it is a Message, and always matches what is then sent
- [x] "לא יודע" written in the field is a Stuck Signal and climbs the Hint Ladder
- [x] "קיבלתי 3x=12" still gets a Step Invitation; it is not submitted as a Step for the Student
- [x] The Step Invitation wording matches the single field and its button, and no longer names the old ones
- [x] The rule is decided in code, never by a model, and is tested through the Tutor turn entry point
- [x] A quick eval shows no Answer Leaks after the guardrail and no drop in hint correctness, with a build log entry

## Comments

- This replaces the separate Step and Message inputs described in `.scratch/socratic-tutor/spec.md`. Steps and Messages stay different things in the domain; only the input is shared.
- Division written as `6:2` and a decimal comma also count as math. The parser can't read them, so they get the request to rewrite.
