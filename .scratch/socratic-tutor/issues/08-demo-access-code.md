# 08: Demo access code

**What to build:** The live demo is protected by a shared access code configured in the environment, so the API budget can't be drained by strangers. The app is ready to deploy to Vercel.

**Blocked by:** 01

**Status:** resolved

- [x] The page asks for the access code before starting; the API route rejects requests without a valid code
- [x] The code is read from the environment; nothing secret is committed
- [x] The README's running-locally and deploy notes mention the code and the API key setup
- [x] Production build passes

## Comments

- Checked against the code on 2026-12-23. All criteria are met. The app is ready to deploy, but no live demo has been deployed.
