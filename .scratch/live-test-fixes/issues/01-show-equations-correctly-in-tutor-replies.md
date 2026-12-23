# 01: Show equations correctly in Tutor replies

**What to build:** Every equation, expression and negative number inside a Hebrew sentence reads left to right, as the Student wrote or learned it. Today the browser reorders them: the text is right, but the display is scrambled.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] These read correctly inside a Tutor reply: `3(x-2)=x+4`, `16=4x`, `-x=-10`, `-7-5`, `(-7-5)`, `8+4=12`, and a lone `-4`
- [x] An equation is never split across two lines at a minus sign. One wider than the bubble doesn't overflow it on a phone-width screen
- [x] A Hebrew prefix hyphen stays Hebrew: in "ה-12" and "ב-4x" the hyphen isn't shown as a minus sign
- [x] Equations in a Student's Messages are shown the same way
- [x] Splitting a text into words and math has tests, written first. The display is checked in a real browser, at desktop and phone width
- [x] Only the display changes: the text that is stored, checked by the Guardrail and sent to the model stays the same

## Comments

- All five live testers saw display problems like this. Seen on screen: `3(x-2)=x+4` as `x+4=(x-2)3`, `-7-5` as `7-5-`, `16=4x` as `4x=16`.
- The Problem, the Student's Steps and the list of Steps are already shown correctly.
- The Guardrail already has code that finds math in Hebrew text, including the prefix hyphen. Reuse it if it fits.
- Done: checked in Chrome at 375 and 1280 pixels, and the splitting ran over 3,759 saved replies without changing any text.
