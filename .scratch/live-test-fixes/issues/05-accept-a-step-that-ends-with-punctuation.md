# 05: Accept a Step that ends with punctuation

**What to build:** A Student who ends an equation with punctuation, such as `x=4!`, has submitted a Step, just as `3x=12.` is one today.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] `x=4!`, `x=4!!`, `x=4,` and `x=4 :)` are Steps, and are checked as `x=4`
- [x] `x=4?` is decided on purpose and has a test: it may be a Step, or a Student asking whether it is right
- [x] The button shows "בדיקת הצעד" for each text that counts as a Step
- [x] The Step appears in the conversation and in the list of Steps without the punctuation, or with it on the correct side
- [x] Text with Hebrew words is still a Message, and `3x==12` still gets its current explanation
- [x] Tests are written first, in the domain logic that tells a Step from a Message

## Comments

- Seen live four times: `x=4!` became a Message. Three replies asked for the equation "בלי מילים", though it had no words. The fourth sent the Student back to `3x=12`, though the answer was right.
- Decided: `x=4?` stays a Message, as an earlier ticket says. The glossary calls a Step a claim, and a question isn't one: as a Step, a wrong guess would count as a Stuck Signal.
