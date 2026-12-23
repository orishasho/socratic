# 02: An input field that gives nothing away and keeps focus

**What to build:** The grey example in the input field never helps with the Problem on screen, and the Student can type one Step after another without clicking the field again.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Acceptance criteria

- [x] The example can't be a Valid Step of any demo Problem or any generated Problem, at any Difficulty Level. A test checks this
- [x] It still shows how to write an equation
- [x] After a Tutor reply, the field has focus again, also after an error
- [x] Focus doesn't jump to the field if the Student has moved to another control while waiting
- [x] After moving to the next Problem, the field has focus
- [x] Checked in a real browser

## Comments

- The example is always `3x=2x-12`, which is a correct next Step of the demo Problem `3x+5=2x-7`. A tester copied it, and it was accepted as Progress.
- Focus is lost because the field is disabled while the Tutor works. One of three testers who looked at this saw focus return, so reproduce it first.
- Done: checked in Chrome after a reply (button and Enter), after an error, after moving to another control, and after the next Problem.
