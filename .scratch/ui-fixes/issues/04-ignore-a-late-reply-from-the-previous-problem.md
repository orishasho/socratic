# 04: Ignore a late reply from the previous Problem

**What to build:** When the Student changes mode while the Tutor is preparing a reply, they move to the new Problem and stay there. Today the late reply brings the old Problem back. If it arrives after the new Problem has loaded, the Student is left on the old one, under a header that counts Problems in the new mode.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

To reproduce: delay the reply by a second or two, send a Step, and press the mode button before the reply arrives.

- [ ] A reply to the previous Problem never changes what the Student sees, whether it arrives before or after the new Problem loads
- [ ] The same is true when that request fails or its access code is rejected: no error, no access code form, and no old text returned to the field
- [ ] The new Problem starts clean: the text sent in the previous one and the Tutor working bubble are not shown, and the field can be used right away
- [ ] If the Student already sent something in the new Problem, the end of the old request doesn't hide its Tutor working bubble or unlock the field
- [ ] The mode button still works while a reply is pending
- [ ] Replies, failures and rejected access codes for the current Problem work as before
- [ ] Checked in the running app with delayed responses, in both orders of arrival, and with a late failure

## Comments

- Found while checking `.scratch/tutor-components/issues/01-split-the-tutor-page-into-components.md`, and reproduced there with delayed, stubbed responses in both orders of arrival. The late failure cases come from reading the code and were not reproduced.
- The cause is in the session hook: a reply is applied without checking that its Problem is still the current one. Loading a Problem already ignores outdated responses.
- That refactor leaves the session hook unchanged, so the two tickets can be done in either order.
