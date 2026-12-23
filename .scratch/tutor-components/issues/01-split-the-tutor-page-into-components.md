# 01: Split the Tutor page into components

**What to build:** The Tutor page reads as a short list of named parts, each in its own component beside the existing ones. This is a pure refactor: the Student sees and can do exactly what they could before.

**Blocked by:** None (can start immediately)

**Status:** resolved

The components:

| Component | Shows | Takes with it |
|---|---|---|
| `TutorHeader` | The title, the Problem count and the mode button | – |
| `ProblemCard` | The equation to solve | – |
| `Conversation` | The transcript, the pending text and the Tutor working bubble | The scroll effect and its ref |
| `StudentSteps` | The line of Steps the Student submitted | The transcript filter |
| `StudentInputForm` | The field, its label and help text, and the button | The focus effect and its ref, and the choice between a Step and a Message |
| `OutcomeBanner` | The Outcome text and the next Problem button | The Outcome texts |

`Conversation` also uses a small `TutorBubble`, to match `StudentBubble`.

- [x] The Tutor page only calls the session hook, handles the access code and loading states, and puts the components together
- [x] The session hook is unchanged, and still owns the draft, because it restores the text when sending fails
- [x] The access code text stays in the Tutor page, so a rejected code is still there to correct
- [x] The focus and scroll effects move with the same conditions and the same dependencies. The focus effect still depends on both `busy` and the Problem id, so the form receives the Problem id
- [x] `StudentSteps` still lists every submitted Step from the transcript, including invalid ones, and not only the reached Steps
- [x] The Outcome texts are typed by Outcome, without `in_progress`, so an Outcome with no text fails the typecheck
- [x] The markup, classes, texts and accessibility attributes are unchanged
- [x] Tests, typecheck, lint and build pass
- [x] Checked in the running app: sending a Step and a Message, a failed reply, a rejected access code, solving a Problem and moving to the next one, and changing mode, with focus and scrolling as before

## Comments

- The Problem id looks redundant in the focus effect, because moving to another Problem normally removes the form and mounts it again. It isn't. If the Student changes mode while a reply is pending, the late reply can bring the old Problem back, and the new one then replaces it without a remount. Checked in the running app with delayed responses: the same field stayed on the page, and focus returned to it only because the Problem id changed.
- That late reply is an existing bug: if it arrives after the new Problem, the Student is left on the old one. Fixing it changes behaviour, so it is out of scope here.
- Checked by recording 18 states of the page before and after, with stubbed replies: markup, field value, focus and number of scrolls. A production build matches exactly. In development, each new conversation scrolls twice, because React Strict Mode runs effects twice on mount.
