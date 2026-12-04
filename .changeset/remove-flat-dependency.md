---
"@flatfile/listener": patch
---

Remove the `flat` dependency (CVE-2026-119051). The single internal `flatten()` usage in glob matching is replaced with an equivalent in-repo helper; no public API or behavior changes.
