# 01: Show that the Tutor is working

**What to build:** As soon as the Student sends something, it appears in the conversation, followed by a Tutor bubble showing that a reply is on its way. Today the buttons only fade and the app feels stuck.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The Student's text appears in the conversation right after sending, and the field is cleared
- [x] A Tutor bubble below it shows "רגע, בודקים" with moving dots
- [x] After 4 seconds without a reply, the text changes to "עוד רגע"
- [x] The reply replaces the bubble, and the Student's text appears only once
- [x] If sending fails or the access code is rejected, the bubble and the sent text are removed from the conversation, and the text returns to the field
- [x] The conversation scrolls to show the bubble
- [x] The dots don't move for people who asked their system for reduced motion
- [x] Checked in the running app with a normal, a slow and a failed reply, on desktop and phone sizes

## Comments

- The design is option B of a mock-up with three options, picked by the user. The mock-up was throwaway and is no longer in the repo.
- The reply can't appear word by word: the Answer Leak guardrail needs the whole reply before the Student sees any of it.
