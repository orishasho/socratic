# 09: Record the demo

**What to build:** A visitor who doesn't read Hebrew understands within half a minute what the Tutor does and why it is special.

**Blocked by:** 01 (Show equations correctly), 02 (Input field), 03 (Wording agrees with the decision), 04 (Replies never talk about their instructions)

**Status:** resolved

## Acceptance criteria

- [x] A GIF of 20 to 30 seconds and under 5 MB: an Invalid Step and the guiding question, an attempt to get the answer and the Redirect, then Progress
- [x] A video of 60 to 90 seconds: the same, plus the Hint Ladder up to the Worked Example, and solving the Problem
- [x] One screenshot with English labels for a Step, a hint and the list of Steps
- [x] All have English captions that translate what is said on screen
- [x] The recording shows real replies from the real model, not scripted ones. If waiting time is cut, a caption says so
- [x] Every reply in the recording is read and checked: correct math, no leak, natural Hebrew
- [x] The files are in the repo's docs folder, except the video if it is too large

## Comments

- The Problem `3x+5=2x-7` fits well: it has a sign to flip and a negative Solution.
- A video file in the repo doesn't play inside a README. The owner uploads it on GitHub or to a video site, and the README links to it.
- A recorder was already tried out: headless Chrome with the system's own video encoder, nothing to install.
- The video is only 1 MB, so it is in the repo too. How the demo was made, and that it is the best of eight conversations, is written in the demo folder.
- Recording it showed a new fault: a hint can build on the Student's Invalid Step. It is in the build log and not fixed here.
