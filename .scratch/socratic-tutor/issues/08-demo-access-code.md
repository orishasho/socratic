# 08: Demo access code

**What to build:** The live demo is protected by a shared access code configured in the environment, so the API budget can't be drained by strangers. The app is ready to deploy to Vercel.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] The page asks for the access code before starting; the API route rejects requests without a valid code
- [ ] The code is read from the environment; nothing secret is committed
- [ ] The README's running-locally and deploy notes mention the code and the API key setup
- [ ] Production build passes
