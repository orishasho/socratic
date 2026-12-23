# 2026-12-23 – Equations after a full stop

Ticket 01 of `.scratch/equation-after-full-stop/`.

- What broke: a full stop before an equation was read as a decimal point. "מצוין. 6x=24" became `.6x=24`, so the deterministic Answer Leak check missed it. A Student who wrote "אני מתחיל. 2x+11=8x-13" got a Step Invitation for the original Problem.
- Change: a dot before a space, another dot or the end of the text is a full stop and ends the equation. So is a dot right after a Hebrew letter ("מצוין.6x=24"). Decimals such as `1.5x` and `.5x` are read as before.
- This also covers an ellipsis ("רגע... 6x=24"), a numbered line ("1. 6x=24") and two equations with a full stop between them.

| Saved eval texts (4,689) | Read differently after the change |
|---|---|
| Tutor replies | 0 |
| Student texts | 39 |

No saved Tutor reply is newly flagged as a leak, so no past eval result changes on that metric.
