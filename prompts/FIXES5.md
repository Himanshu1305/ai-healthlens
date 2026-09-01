# ReadMyReport — Invoice PDF, Information Architecture, and the Remaining Tumour Markers

## HOW TO USE
Read this file completely before doing anything. Execute PART A
(phases 0–5) then PART B (phases 6–9) sequentially. Commit after every
numbered milestone. Do not ask for approval.

---

## WHY THIS SESSION EXISTS

Four things, three of them already diagnosed with live evidence.

**PART A** — the invoice PDF failure (root cause found), the
Dashboard/Profile/Settings overlap (researched), and removing an admin
page that manages data the product deliberately does not use.

**PART B** — the seventeen tumour marker pages held back from the
earlier session because they could not be written to the required
cited standard in the time available.

---

## 🔍 THE INVOICE PDF — ROOT CAUSE ALREADY FOUND

The founder clicked download on `RMR/26-27/0001` with `wrangler tail`
running. The live error:

```
GET /api/invoices/RMR/26-27/0001 - Ok
  (error) [invoice/render] PDF failed twice for RMR/26-27/0001:
  pdf_render_http_400
```

And the cause, confirmed by grep:

```
lib/invoices/render.ts:15: } from "@/lib/pdf/browser-rendering";
```

**The invoice renderer still calls Cloudflare Browser Rendering, which
returns HTTP 400 because the service was never properly configured.**

**This is the second time the same dependency has failed on a
different code path.** The REDESIGN session hit it on the doctor
summary and solved it permanently by removing the dependency — that
file's own comment records it:

```
lib/pdf/doctor-summary-pdf.ts:7:
  * BROWSER_RENDERING_TOKEN), which was never configured, so every
    request returned...
```

**The doctor PDF now renders in-runtime with `pdf-lib` and works.**
The invoice was left behind because it is separate code from Session A.

**A grep confirms `lib/invoices/render.ts:15` is the only remaining
live caller.** Everything else is the module itself and a historical
comment.

### The fix, and why it is this rather than fixing the config

Migrate the invoice renderer to `pdf-lib`, following the working
doctor-summary implementation, then **delete
`lib/pdf/browser-rendering.ts` entirely** once nothing calls it.

Setting the secrets correctly would work today and fail again later.
An external rendering service is a runtime dependency with a silent
failure mode, and it has now broken two separate paths over several
weeks. `pdf-lib` renders in-process — no network call, no token, no
availability risk. **A GST invoice must not depend on a third party
being reachable.**

An invoice is also a simple fixed layout — header band, two columns, a
table, totals, bank details — well within what `pdf-lib` draws cleanly.

---

## 📚 THE INFORMATION ARCHITECTURE — RESEARCHED, NOT GUESSED

The founder: *"dashboard, profile, settings is still confusing and
overlapping info. Reports are available in dashboard as well as in
profile."*

Research into SaaS information architecture establishes:

- *"A well designed dashboard tells a user what happened, what needs
  attention, and what to do next."*
- Hierarchy in three layers: **status**, then **context**, then
  **detail**.
- *"Dashboards shouldn't become the entire app."*
- On settings pages specifically: poorly structured ones become
  *"digital junk drawers"* — which is what three overlapping surfaces
  produce.

**The test that resolves it: would a user come here to DO something
with their reports, or to CHANGE something about their account?**

| Surface | Owns | Does not own |
|---|---|---|
| **Dashboard** | The working surface — what needs attention, the person selector, the report list, opening and deleting reports | Account details, preferences |
| **Profile** | Who you are — name, country, plan, family members, delete account | **The report list** — remove it entirely |
| **Settings** | Preferences and consents — privacy toggles, notifications, invoices | Anything about reports |

Reports are a *doing* object, so they live on the Dashboard. Report
deletion moves there too, alongside the reports themselves.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the Content V2 citation standard,
the design system, and the lessons from REDESIGN (55–58), FIXES3
(62–66), BRANDING (67–70), ACCOUNT and FIXES4. Then read
`REDESIGN_REPORT.md`, `ACCOUNT_REPORT.md`, `FIXES4_REPORT.md` and
`FIXES2_REPORT.md` (for the four published markers). Then read:
`lib/invoices/render.ts`, `lib/pdf/browser-rendering.ts`,
`lib/pdf/doctor-summary-pdf.ts` — **the working reference
implementation**, `app/api/invoices/[invoiceNo]/route.ts`,
`app/(app)/dashboard/page.tsx`, `app/(app)/profile/page.tsx`,
`app/(app)/settings/page.tsx`, `components/SiteHeader.tsx`,
`app/admin/` in full, `content/parameters/types.ts` and `data.ts`,
`content/parameters/facts/tumour-markers.json`,
`components/TumourMarkerBanner.tsx`, `components/ParameterCard.tsx`,
`components/ValueLine.tsx`, `lib/publish.ts`,
`scripts/verify-content.ts`, `content/parameters/panels.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine attempts
on one failure, log it in `PROJECT_CONTEXT.md` Open items and continue.
Do not abandon before five; do not spend more than five. **Never delete
a failing test. Never weaken an assertion. Never skip a test. Never
change an expected value to match wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css` under `@theme`. Never
create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, **Inter banned**, status =
colour + icon + text, **red ONLY for critical medical values**,
mobile-first, 44px touch targets, no horizontal scroll at 390px.

---

## ⛔ SAFETY RULES (absolute)

**S1.** A critical value is never collapsed, tabbed, gated, blurred or
wrapped in an error boundary. This includes a tumour marker at a
critical level — its urgent message renders at full strength,
**unsoftened by the category's calmer framing.**

**S2.** The AI never decides a flag.

**S3.** No diagnosis, no medication names, no doses, no prediction
about the reader, no claim about what doctors generally think.

**S4.** No health data on the admin console.

**S5.** Data is never blurred for the user it belongs to.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.** Every
Playwright assertion uses `toBeVisible()`, asserts a specific expected
string, or verifies a real interaction outcome.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

### Journey specs — mandatory

**`e2e/fixes5-invoice-journey.spec.ts`** at 390×844 **and** 1280×800:
1. Sign in as a fixture with a paid invoice
2. Navigate to Settings **by clicking**
3. Assert the invoice is `toBeVisible()`
4. **Click download and assert `page.waitForEvent('download')` fires
   and the file is non-empty** — this is the assertion that proves the
   bug is fixed
5. `page.reload()` and assert the invoice still lists
6. Zero console errors collected from the start

**`e2e/fixes5-ia-journey.spec.ts`** at both viewports:
1. Sign in, navigate to the Dashboard by clicking
2. Assert the report list is `toBeVisible()` **on the Dashboard**
3. Navigate to Profile by clicking — **assert the report list is
   ABSENT** (`toHaveCount(0)`), and that name, plan and family are
   present
4. Navigate to Settings by clicking — assert consents, toggles and
   invoices; **assert no report list**
5. Return to Dashboard, **delete a report, and assert it disappears**
6. `page.reload()` and assert it is still gone — **a deletion that
   reverts on reload would be worse than no feature**
7. Assert the person selector still filters correctly after the IA
   change, and that the selected name persists across the reload
8. Zero console errors

**`e2e/fixes5-ia-free-journey.spec.ts`** at both viewports — **the IA
change must not break the gating line:**
1. Sign in as a **free** fixture with one report
2. Dashboard: assert the report list is visible, every value, unit,
   range and flag readable — **free users are never shown blurred
   data**
3. Assert the interpretation sections show the locked state
4. Assert the report **delete** action is available to a free user —
   it is their data
5. Profile: assert no report list, and that the plan shows as free
6. `page.reload()` and re-assert
7. Zero console errors

**`e2e/fixes5-markers-journey.spec.ts`** at both viewports, after
Part B:
1. Navigate to `/parameters` and reach a published marker **by
   clicking**, not `goto`
2. Assert the cannot-tell-you text is **the first substantive content
   visible**
3. Assert the benign list renders **before** the serious list (compare
   DOM order)
4. Assert the category banner is visible and uses no red token
5. `page.reload()` and re-assert
6. Zero console errors; no horizontal scroll at 390px

**Rules:** collect console errors from load and assert empty at the
end; `toHaveCount(n)` for exact counts; iterate with `.all()` and
assert every item; anything a human does with a click is a click;
**every journey includes a `page.reload()`**.

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, MULTIPAGE commits present. **If a session is running,
STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-fixes5 && git push origin pre-fixes5
```
Revert:
```bash
git reset --hard pre-fixes5
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; the invoice PDF still failing after migration; any marker that
cannot be written to the cited standard — **that marker stays gated.**

---

# PART A

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read. **Read `lib/pdf/doctor-summary-pdf.ts`
carefully** — it is the working `pdf-lib` implementation this session
follows.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. Note the known environmental failures: the
`batch2-phase1` live-DB tests (lesson #35) and two invoice-counter
tests that the founder's real invoice advanced past.

**0.4 The founder's test account and its invoice must not be
deleted.** `RMR/26-27/0001` is the only real payment record and is
needed to verify the fix.

**0.5** Tag: `git tag pre-fixes5 && git push origin pre-fixes5`

Commit: "fixes5: pre-flight baseline".

---

## PHASE 1 — INVOICE PDF VIA pdf-lib

**1.1** Rewrite `lib/invoices/render.ts` to draw with `pdf-lib`,
following `lib/pdf/doctor-summary-pdf.ts`. **Do not fix the Browser
Rendering configuration** — remove the dependency.

**1.2** The layout follows the established USD Vision AI format: navy
`#152d4a` header band with "TAX INVOICE" in gold `#c9a961`; supplier
and billed-to as two columns; an items table with SAC, taxable value
and the tax columns appropriate to the mode; totals; bank details;
declarations; a footer with the company address.

**System fonts only** — `pdf-lib`'s standard fonts. The ₹ symbol may
not be available in a standard font; **check, and if it is not, use
"INR" rather than rendering a broken glyph.** State which was used.

**1.3 Render only values already stored on the invoice row. Never
recompute tax at render time.** Domestic shows CGST+SGST or IGST;
export shows the zero-rated block with the LUT declaration naming ARN
`AD360726011878N` dated 27/07/2026 and the FX rate.

**1.4 Delete `lib/pdf/browser-rendering.ts`** once nothing imports it.
Confirm by grep before deleting.

**1.5** On failure: a clear error, **never HTML named as a PDF**. With
`pdf-lib` there is no network call, so the only failure mode is a code
bug — which should surface loudly.

**1.6 Verify against the founder's real invoice.** Generate
`RMR/26-27/0001` and confirm it produces a valid PDF containing
Sahil Sharma, Telangana, ₹199 gross, ₹168.64 taxable and ₹30.36 IGST.

**PHASE 1 TESTS** (`tests/fixes5-invoice-pdf.test.ts`):

Positive: a domestic Telangana invoice renders CGST and SGST rows; a
domestic other-state invoice renders IGST; an export invoice renders
the LUT block and FX row; the output begins with `%PDF-`; the invoice
number appears in the document.

Negative — critical: **no import of `browser-rendering` remains**
(assert by grep); the template does not recompute tax (assert it
renders stored values even when deliberately inconsistent with a
recomputation); a failure never returns HTML claiming to be a PDF;
another user's invoice returns 403.

Edge: an invoice with a null buyer name renders honestly rather than
"null"; a very long buyer name does not break the layout; a
non-ASCII buyer name renders or degrades cleanly — **state which**;
sequence `9999` → `10000` formats correctly.

**PHASE 1 PLAYWRIGHT:** the invoice journey spec above — **a real
download event must fire.**

Gate: 3-part standard + the real invoice generated and verified.
Commit: "fix: invoice PDF via pdf-lib, Browser Rendering removed".

---

## PHASE 2 — INFORMATION ARCHITECTURE

**2.1** Apply the table in the research section above.

**Dashboard** keeps the report list, the person selector, and gains
**report deletion** — moved from Profile, not duplicated.

**Profile** loses the report list entirely. It keeps name, country,
plan, renewal date, family members and delete account.

**Settings** keeps consents, toggles, newsletter and invoices. No
reports.

**2.2 One implementation of report deletion**, on the Dashboard.
Assert by grep that only one deletion handler exists.

**2.3** The account dropdown labels must make the difference obvious.

**PHASE 2 TESTS** (`tests/fixes5-ia.test.ts`):

Positive: the Dashboard renders the report list and a working delete;
Profile renders identity and family; Settings renders preferences.

Negative — critical: **Profile renders no report list** (assert
absence, not merely that it is different); Settings renders no report
list; report deletion is implemented once, not twice; account deletion
is not reimplemented.

Edge: a user with zero reports sees a sensible Dashboard empty state;
Profile with no family shows no family section rather than an empty
one; deleting the last report returns the Dashboard to its empty
state.

**PHASE 2 PLAYWRIGHT:** the IA journey spec above.

Gate: 3-part standard + site-coverage 0 orphans. Commit: "fix:
Dashboard owns reports, Profile owns identity, Settings owns
preferences".

---

## PHASE 3 — REMOVE /admin/ranges

**3.1** The page manages the `reference_ranges` table, which is
**intentionally empty**. For 147 of 151 parameters no published Indian
national reference interval exists, so the product compares against
the range printed on the user's own report. That is a deliberate,
documented decision.

**3.2** Remove the route and its navigation entry.

**3.3 Record why in `PROJECT_CONTEXT.md`** — otherwise a future
session will find an empty admin page and helpfully populate it,
which would mean inventing ranges.

**PHASE 3 TESTS:**

Positive: the remaining admin sections still work.

Negative: `/admin/ranges` returns 404; no navigation entry remains
(assert by grep); no other admin page broke.

Edge: an admin bookmark to the old URL degrades to 404, not a crash.

Gate: 3-part standard. Commit: "chore: remove /admin/ranges — the
table is intentionally empty".

---

## PHASE 4 — PART A DOWNSTREAM SWEEP

**4.1** The doctor PDF still downloads (real event) — it shares the
`pdf-lib` approach.

**4.2** No other code path calls Browser Rendering (assert by grep).

**4.3** The person selector still works on the Dashboard after the IA
change.

**4.4** Mobile density budgets after moving content between surfaces.

Gate: every row addressed + full regression. Commit: "fixes5: Part A
downstream sweep".

---

## PHASE 5 — PART A VERIFICATION AND DEPLOY

**5.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**5.2** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**5.3 Live verification** — the founder's own invoice:
```bash
curl -o /dev/null -sw "%{http_code}\n" \
  "https://readmyreport.com/api/invoices/RMR/26-27/0001"
```
Expect 401 or 403 unauthenticated — **not 500**. Then confirm in
`wrangler tail` that no `pdf_render_http_400` appears.

Commit: "fixes5: Part A complete and deployed".

---

# PART B — THE REMAINING SEVENTEEN TUMOUR MARKERS

**Do not begin until Part A is committed and deployed.**

---

## WHY PART B EXISTS

An earlier session built the full infrastructure — the
`TumourMarkerContent` type, the `TumourMarkerBanner`, the C1–C6
verifier rules, the never-collapse results-page handling — and
published **four** markers to the required standard: PSA, Free PSA,
Free-to-Total PSA Ratio and CA-125.

**It held back the rest**, correctly, per the standing rule that
publishing well beats shipping weak. Its report states the remaining
markers were *"not authored to the cited standard this session"*.

**The infrastructure exists. Each remaining marker is now a
content-only addition** to
`content/parameters/facts/tumour-markers.json`.

---

## THE CATEGORY STANDARD — UNCHANGED

Every truth rule and the Content V2 citation standard apply. These are
specific to tumour markers and were established when the first four
shipped:

**C1. EVERY PAGE LEADS WITH WHAT THE MARKER CANNOT TELL YOU** — before
what it measures, before why it is ordered. Not a footer disclaimer.
It is the most reassuring and most honest thing on the page.

**C2. BENIGN CAUSES BEFORE SERIOUS ONES, ALWAYS, EACH CITED.** Most
raised tumour markers have a benign explanation, and this is the most
protective information a frightened reader can have.

**C3. A SINGLE READING WITHOUT CLINICAL CONTEXT IS INCOMPLETE, AND
TRENDS MATTER MORE THAN ONE VALUE.**

**C4. THE CATEGORY BANNER**, per-card on results and on the page.

**C5. A CRITICAL FLAG IS NEVER SOFTENED** by the category's calmer
framing (S1).

**C6. AGE AND SEX SPECIFICITY WHERE CITABLE** — CA-125 is not relevant
for a male patient; PSA is not for a female patient. Cite or omit;
never invent.

**No value bands unless a named source publishes one.** Where none
exists, say so honestly and point to the reader's own printed range.

---

## PHASE 6 — A DEDICATED TUMOUR MARKER PANEL

**6.1** The earlier report recommended this before publishing the
GI, breast and haematological groups, *"so they don't sit under an
unrelated pillar"*.

Create a tumour marker panel in `content/parameters/panels.ts` and
assign the published markers to it.

**6.2** Full SEO treatment for the panel page — all 26 rules. It is an
indexed content page.

**PHASE 6 TESTS:**

Positive: the panel exists and lists its markers; the panel page
passes `verify:seo`.

Negative: no tumour marker sits under an unrelated panel (assert);
held-back markers do not appear on the panel page.

Edge: the panel renders correctly with only four markers assigned.

Gate: 3-part standard + `verify:seo` 100%. Commit: "content: dedicated
tumour marker panel".

---

## PHASE 7 — RESEARCH AND WRITE (17 markers, in batches)

**Work in this order, committing and running `verify-content` after
each batch**, so an incomplete session leaves the least-searched
markers unfinished:

1. **CEA, CA 19-9, AFP** — gastrointestinal, highest search volume
2. **HE4, ROMA score** — gynaecological, completing the CA-125 group
3. **CA 15-3, CA 27-29** — breast
4. **Thyroglobulin, Anti-Thyroglobulin antibody, Calcitonin** —
   thyroid (Thyroglobulin exists in staging and must be **rewritten**
   to this standard, not merely ungated)
5. **LDH, Beta-2 Microglobulin, SPEP, Free Light Chains** —
   haematological
6. **Beta-hCG (as tumour marker), NSE, Chromogranin A, SCC antigen**

**Beta-hCG was held back as "pregnancy-dominant"** — the earlier
session's reasoning. Read that before writing. **If it cannot be
written without confusing the pregnancy use with the tumour marker
use, leave it gated and say so.**

**7.1 Page order, per marker:**
1. `cannotTellYou` (C1, first)
2. `inPlainWords` and `answerLede`
3. `purpose` — Content V2 shape
4. `benignCauses` (C2, cited, before serious)
5. `seriousCauses` — cited, understand/explain framing, never
   diagnostic
6. `trendNote` (C3)
7. Reference range **or** the honest no-band fallback
8. Doctor questions — **the FIXES4 standard applies: actionable, in
   the patient's voice, never asking the doctor to explain a value the
   page already explains**
9. FAQ, minimum 4 pairs
10. Sources — full document titles, verified URLs where genuinely
    resolvable. **Never invent a URL.**

**7.2 Approved bodies**, additional to the standing list: AUA, EAU,
ACS (factual and educational only, never prognostic), NCCN where
publicly summarised, Society of Gynecologic Oncology, ACOG, ATA,
NACB, College of American Pathologists, and named peer-reviewed
studies.

**7.3 If a citable basis cannot be found for a marker's core claims,
do not publish it.** State which, why, and leave it
`publishEnv: 'staging'`. **Publishing twelve well beats seventeen with
three weak pages.**

**PHASE 7 TESTS** (run after each batch):

Positive: every published marker has `cannotTellYou` first;
`benignCauses` non-empty and preceding `seriousCauses`; every cause
cited with a document title; the banner renders.

Negative — critical: no diagnostic statement ("you have", "this means
you have"); **no probability or risk percentage without a named cited
source — do not let the model invent a statistic**; no invented band;
a held-back marker is confirmed `staging`; no question asks the doctor
to explain a value.

Edge: a marker with few benign causes lists them before any serious
one; a marker with no well-established benign cause states that rather
than padding; the Content V2 repetition rule holds across the new
fields; a marker citable to only one society guideline still passes if
properly titled.

**PHASE 7 PLAYWRIGHT:** the markers journey spec above, run across
every published marker after the final batch.

Gate per batch: `verify-content` 0/0. Final: all pass together + full
regression. Commit per batch: "content: tumour marker batch N".

---

## PHASE 8 — PUBLISH GATING, PER MARKER

**8.1** For each marker passing Phase 7 in full, change `publishEnv`
from `'staging'` to `'production'` — **one at a time, reviewed. Not a
blanket find-and-replace**, which risks publishing a page that has not
met the standard.

**8.2** Held-back markers stay staging-only. List them explicitly with
reasons.

**PHASE 8 TESTS:**

Positive: each passing marker returns 200 under production gating.

Negative: each held-back marker returns 404 under production gating.

Gate: 3-part standard. Commit: "content: publish verified tumour
markers".

---

## PHASE 9 — VERIFICATION AND DEPLOY

**9.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**9.2 Combined regression matrix:**

| Area | Check | Result |
|---|---|---|
| Invoice PDF | Renders via pdf-lib; real download fires | |
| Invoice PDF | No browser-rendering import remains | |
| Real invoice | RMR/26-27/0001 generates correctly | |
| Dashboard | Owns the report list and deletion | |
| Profile | No report list | |
| Settings | No report list | |
| Deletion | One implementation | |
| /admin/ranges | Returns 404 | |
| Markers | C1 first, benign before serious, all cited | |
| Markers | Questions actionable, not explanatory | |
| Held back | Correctly staging-gated, reasons stated | |
| Critical | Urgent message unsoftened (C5) | |
| Panel | Markers under their own panel | |
| Doctor PDF | Still downloads | |
| Free user | Data visible, deletion available, IA correct | |
| Deletion | Persists across a reload | |
| Person selector | Still filters after the IA change | |
| pii-strip | 22/22 + canary | |

**9.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```
State whether the Edge Function changed.

**9.4 Live verification:**
```bash
for p in /parameters/cea /parameters/ca-19-9 /parameters/afp \
         /admin/ranges; do
  printf "%-24s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```
Published markers 200; `/admin/ranges` 404.

**9.5 Founder checklist — four things:**
1. Settings → click download on your invoice. Does a PDF download?
2. Open Profile — is the report list gone, with identity and family
   remaining?
3. Open the Dashboard — are your reports there, and can you delete
   one?
4. Open `/parameters/cea` — does it lead with what CEA cannot tell
   you, and list benign causes before serious ones?

**If any fail, the automated tests were wrong. Say so plainly.**

**9.6** Update `PROJECT_CONTEXT.md`: the Browser Rendering removal and
why it was removed rather than fixed, the IA decision and its research
basis, why `/admin/ranges` was removed, which markers published and
which held back with reasons, and new lessons.

**9.7** Write `FIXES5_REPORT.md` with the matrix, the published and
held-back marker lists, and the citation audit. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not fix the Browser Rendering configuration — remove it
- Must not recompute tax at invoice render time
- Must not leave a report list on Profile or Settings
- Must not duplicate report deletion
- Must not populate `reference_ranges` — it is intentionally empty
- Must not publish a marker without a citable basis
- Must not order serious causes before benign ones
- Must not state a probability without a named source
- Must not invent a reference band or a URL
- Must not soften a critical-flag message with category framing
- Must not blanket-flip `publishEnv`
- Must not delete the founder's test account or its invoice
- Must not edit any frozen file
