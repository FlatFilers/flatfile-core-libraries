---
'flatfile': patch
---

Fix CLI startup crash (`Cannot find module 'typescript'`) on npx and fresh installs: `tsup` is now loaded lazily inside the publish action instead of at startup, and `typescript` is declared as a runtime dependency so publishing has what it needs. Fixes the crash where even basic commands like `--version` failed on clean installs. See PR #312.
