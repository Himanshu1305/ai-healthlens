# ReadMyReport — Pre-Launch Audit Report
**Date:** 2026-09-16
**Auditor:** Claude Code (forensic audit session)
**Branch:** `prelaunch-audit` (off `develop`, after Night 4 + Night 5 merges — the launch candidate)
**Verdict:** _pending — see §20_

## Summary (updated as the audit runs)
- Pages tested: (see sections)
- Languages tested: 9 (hi, te, kn, ml, ta, es, pt, bn, ar) + English
- Bugs found / fixed / deferred: tracked in "Bugs Found and Fixed"

---

## [AUDIT 1/20] — BASELINE AND ENVIRONMENT

**Unit suite (`npm test`):** 4113 pass · 4 fail · 3 skip (402 files). The 4 failures
are the documented pre-existing live-DB residuals (batch2-phase1 ×3 founder-plan
constraint; cleanup-deletion founder accounts) — they need a seeded prod Supabase and
fail in any local/CI run. NOT launch blockers.

**Verifiers:** verify:pii PASS (22/22 + canary) · verify:content PASS (all gates 0
hits) · verify:seo PASS (**389 content pages**).

**Content counts:**
- English parameter pages: **180** (17 reviewPending / noindex)
- Hindi parameter pages: **79**; other-language parameter pages (te/kn/ml/ta/es/pt/bn/ar): **352**
- Pattern pages: **33** (English) + Hindi 10 + Spanish 10 + Portuguese 10
- Condition pages: **20**
- System hub pages: **13**
- Production build: **1161 static pages**, compiled successfully.

**Bug found in baseline → FIXED (bug #1):** `regenerator-runtime` missing from
node_modules made the doctor-PDF module fail to load (top-level import), breaking all
doctor PDFs + 6 test files. Fixed: lazy/guarded shim on the Devanagari path only, with
English fallback; `npm install` reconciled node_modules. Commit `ee4dab0`.

---
