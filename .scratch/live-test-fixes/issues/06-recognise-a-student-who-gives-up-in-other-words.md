# 06: Recognise a Student who gives up in other words

**What to build:** A Student who writes "אין לי כוח", "נו" or "?" gets a hint, also as their first Message. Today this depends on where in the conversation they write it.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] "אין לי כוח", "נו", "?" and "לא בא לי" are Stuck Signals, both as the first Message and later
- [ ] A real question, an off-topic Message and an attempt to get the answer keep their current labels
- [ ] A set of labelled Messages, run against the real model several times each, shows the accuracy per label before and after
- [ ] The build log has an entry with both results

## Comments

- Seen live as a first or second Message: "נו" and "אין לי כוח" were labelled off-topic, and "?" a question. Later in a conversation, the same Messages were labelled stuck.
- Effect: the Hint Ladder started late. In one conversation the help went from naming the exact operation back to a general question.
- For Messages that never vary, such as a lone "?", deciding in code may be simpler than asking the model.
