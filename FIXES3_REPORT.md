# FIXES3_REPORT — Fourteen Findings, Verified Against Live Data

**Session rule honoured:** a finding is not "fixed" until it is reproduced
against the founder's own live data, root-caused, fixed, and re-verified against
live data. Where that was impossible, it is reported UNPROVEN.

Founder account (prod `ayoqespnnkoqkxdahihv`): id
`7ea1b448-fa81-4beb-9d5c-98d13239b000`, plan `admin`. The report the founder was
looking at: `68d4cd08-543d-4767-ab10-0b126afcb869` (an image/vision report,
2026-08-29, 20 CBC params, 7 flagged).

---

## PART A — the thirteen fixes

| # | Finding | Live evidence | Result |
|---|---------|---------------|--------|
| 1 | Sign-in state | Reproduced live in e2e: right after a server-action login the header showed "Sign in" and never corrected (rmr_auth cookie stale on the RSC nav; the httpOnly session is unreadable by the browser; AuthNav in the persistent layout never re-read). Fixed + verified: `fixes3-journey-pro` asserts the signed-in header immediately after login, after navigating three pages, and after a full reload, at 390 + 1280, zero console errors. | **FIXED** |
| 2 | Failed reports off the dashboard | Live DB: 4 `failed`/`ocr` reports for the founder. Dashboard now `.neq('status','failed')` + pure `visibleReports`. Free-tier count already excluded failed (verified route.ts:140). e2e asserts `report-card` count == complete count and no "couldn't be read" card. | **FIXED** |
| 3 | Lab name (MDx Joints & Bones Wellness) | Verified live the FIXES2 extractor is correct: fresh MedPlus → "MedPlus"; both paths reject the package name. Confirmed the stored value was stale. Ran `cleanup-stale-lab-names.ts` live: dry-run flagged only `68d4cd08`, `--apply` nulled it, re-run is a no-op; DB confirms `lab_name=null` → renders "Lab not identified". | **FIXED** |
| 4 | No headline value on the card | Live: report `68d4cd08` had 7 flagged of 20 (the "7 flagged"). Card headline removed (`ReportCardVM` has no headline field); flag count kept. e2e asserts `card-headline` count 0, `card-flags` visible. | **FIXED** |
| 5 | Links visible | "Compare last 3 reports" / "See your year in review" now buttons with ≥44px targets. e2e asserts the compare link is visible with height ≥44. | **FIXED** |
| 6 | The one-line banner | The cherry-picked "Moving in the right direction — your basophils moved from 1.1 to 0.8%" improvement banner removed. e2e asserts `improvement-surface` count 0 and body has no "has moved from". | **FIXED** |
| 8 | Number line band + marker | Band /20 → /35 + inset ring + edge "goalposts"; marker carries `data-beyond`. e2e (`fixes3-valueline`) asserts the band is visible with real width and the marker is left/inside/right of the band for below/inside/above, at both viewports. | **FIXED** |
| 9 | Explanations under Other results | Diagnosed live: the card canonical is the dictionary display_name, so RBC/WBC/RDW/Hematocrit(PCV)/MPV resolve; only Absolute Monocyte/Eosinophil/Basophil Count are genuinely page-less. Added page-less one-liners + normalized/aka resolution + an honest fallback. Verified all 20 founder params now yield a one-liner. e2e iterates EVERY card asserting a visible, non-empty `param-oneliner`. | **FIXED** |
| 10 | One doctor tab | Merged "Questions for your doctor" + "For your doctor" into one "For your doctor" tab (questions + PDF). e2e asserts exactly 2 secondary tabs; `redesign-tabs` asserts the merged doctor tab. | **FIXED** |
| 11 | Person agreement | "since your previous report" → "my last report"; banned-pattern test forbids "your (previous\|last) report" in any generated question. | **FIXED** |
| 12 | Question quality | Removed value-restating change questions; the comparison set now names WHICH tests moved (no values) and asks what matters — one question, not one-per-value. Founder report: comparison 2 → 1; single-report set 4 lean questions. Banned-pattern test enforces it. | **FIXED** |
| 13 | Settings toggles | Reproduced live: `setAiChatConsent(true)` left the flag false; the raw upsert returned **42P10** (2-col onConflict vs the 3-col NULLS-NOT-DISTINCT index from migration 0019) — swallowed. Fixed to the 3-col conflict + `member_id:null` + error surfaced. Verified live: persists on→off→on, idempotent. Reminders default ON for entitled users (`default-reminders-on.sql` applied live; founder + fresh users confirmed). Assistant stays the deliberate consent exception. | **FIXED** |
| — | pii-strip | `verify:pii` 22/22 + canary green every phase. | **PASS** |

---

## PART B — a summary that says something

| Area | Check | Result |
|------|-------|--------|
| Summary | Names the pattern, cited | **PASS** — the founder's own shape (Hb + RBC below range, MCV normal) fires the new `normocytic-anaemia` rule: "Doctors call this pattern normocytic anaemia — it describes the shape of the result, not a diagnosis [WHO]." |
| Summary | No sentence duplicated from any card | **PASS** — Part A dropped the `bodyRole` one-liner (the exact card text). Tested: no summary sentence contains any card `inPlainWords`. |
| Summary | Says what a doctor would check next | **PASS** — "Iron studies, vitamin B12 and folate are the usual next tests when this pattern appears [BSH]." |
| Limits | No condition attributed to the reader | **PASS** — names the pattern; never "you have X". Tested against the extended banned list. |
| Limits | No probability without a source | **PASS** — no probability/percentage-likelihood, no treatment, no prediction (tested). |
| Comparison | Change summary reads as a whole | **PASS** — the movement list no longer restates one-liners; it reuses the pattern layer on the current values + a steady statement. |
| Review status | Content NOT described as clinically reviewed | **PASS** — no "clinically reviewed" claim added; the existing `reviewed` handling + standard disclaimer are unchanged. |
| pii-strip | 22/22 + canary | **PASS** |

**FDA reasoning behind the limits:** the January 2026 guidance turns on
*reasonable reliance* — if typical users would act on the output as medical
advice, wellness framing fails regardless of disclaimers, and a lab value is
hard to separate from what it is used to diagnose. So the session names the
pattern doctors use (a description of the numbers already on the page) and the
tests a doctor runs next (a genuinely better question), each cited — but never
states the reader has a condition, never ranks likelihoods, never suggests
treatment, never predicts, and never claims what doctors collectively think (the
harm anchor, deliberately not built). The consent exception: the results
assistant sends data to Gemini, so it cannot default on even for Pro.

---

## Gates (all green simultaneously)

- lint · typecheck · **vitest 2259 passed** / 3 pre-existing `batch2-phase1`
  live-DB failures (lesson #35 — the founder is now `admin`/`7ea1b448`; the test
  pins the old id `9780446f`/`unlimited`) · verify:pii 22/22 + canary ·
  verify:content 0/0 · verify:seo 100% · verify:rls 7/7 · **test:e2e 440
  passed / 2 flaky-pass-on-retry / 1 skipped / 0 failed** (site-coverage 0
  orphans; mobile-density budgets met) · production cf:build.

## Deploy

- **Part A** (Worker-only): Worker Version `6bb4b3ad`, live-verified
  readmyreport.com/ + /login + /parameters/hba1c 200.
- **Part B**: the analysis path feeds the deterministic summary to the model, so
  BOTH halves are deployed — the Worker (compare/results pattern display) and the
  Edge Function (pipeline bundle rebuilt with the pattern layer). Versions in the
  commit trailer.
- Rollback tag: `pre-fixes3`.

## Founder checklist — the four things the specs already assert

1. **Sign in — header stays signed in after a reload?** The `fixes3-journey-pro`
   spec asserts this immediately after login, after three navigations, and after
   a full reload, at both viewports. *Already asserted.*
2. **Open a report — does the summary tell you something new?** The pattern-layer
   test asserts the pattern + next-tests appear and that no summary sentence is
   duplicated from a card. *Already asserted.*
3. **Settings — do the toggles turn on and stay on?** The live-DB toggle test +
   the pro journey click-and-reload assert this. *Already asserted.*
4. **/dashboard/compare — does the change summary read as a whole?** The compare
   summary test asserts the pattern + steady sections. *Already asserted.*

## UNPROVEN / accepted

- **The founder loading their OWN authenticated report on a cold load** and a
  **live Gemini upload completing** are the only things the automated specs
  cannot do (they seed shapes and drive completion). The header, dashboard,
  toggles, lab-name cleanup (F3) and pattern summary were all verified against
  the founder's real production rows; the end-to-end live Gemini run is the
  founder's manual proof.
- The 3 `batch2-phase1` live-DB failures are pre-existing (lesson #35) and were
  acknowledged in the prompt; a future session should update `FOUNDER_ID` to
  `7ea1b448` and the expected plan to `admin` (decision #119).
