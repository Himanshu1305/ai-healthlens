# ReadMyReport — Final Development Sprint

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

**This is the last development prompt.** After this session, only
manual tasks, language reviews, and new features remain. Everything
else must be complete.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully before
touching any file. Then read the files relevant to each task.

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

**Commit per task:** `"task-N: description"`

**Five attempts then log and move on** — nothing blocks.

---

## PART A — SMALL FIXES

## TASK 1 — Fix "tests" → "parameters" in English search placeholder

`locales/en.json` line 774:
```
"indexFilterPlaceholder": "Filter tests by name or abbreviation…"
```
Change to:
```
"indexFilterPlaceholder": "Filter parameters by name or abbreviation…"
```

Also check `locales/en.json` for any other occurrence of "tests"
where "parameters" is the correct word in a UI context (search
bars, filter labels, headings). Do not change content or article
text — only UI labels.

**TESTS:**
*Positive:* the English `/parameters` page search box shows
"Filter parameters by name or abbreviation…"
*Negative:* the change does not affect any other language's
placeholder — those are in `content/i18n/index-meta.ts` and
are unchanged.
*Edge:* the label still reads naturally in context.

Commit: `"task-1: fix search placeholder — parameters not tests"`

---

## TASK 2 — Fix detection-limit display (`<0.005` renders as `0.005`)

**Context from EXTRACTION2:** the extractor correctly stores
`valueOperator: "lessThan"` and `value: 0.005` for a result
printed as `<0.005`. But the results card renders just `0.005`
because `raw_value` is encrypted at rest and the card reads the
numeric field directly.

**Clinically this matters:** `<0.005` means below detection limit
— profoundly different from a precise measurement of `0.005`.

**The fix:** add a plaintext display field that carries the printed
string with its operator. It carries no PII — it is a number with
an operator prefix, or a qualitative word like "Non-Reactive".

**Find where results cards render the value** — likely
`components/ParameterCard.tsx` or `components/ValueLine.tsx`.
Trace how `canonical_value` and `raw_value` reach the UI.

**The display logic:**
- `valueOperator: "lessThan"`, value 0.005 → render **`<0.005`**
- `valueOperator: "greaterThan"`, value 10000 → render **`>10000`**
- `valueOperator: "none"` or absent → render the numeric value
  as today (unchanged)
- `resultType: "qualitative"`, valueText "Non-Reactive" →
  render **`Non-Reactive`** as plain text with no ValueLine
  and no flag

**Where the display field comes from:** the `valueText` field is
already stored in `report_parameters` (EXTRACTION2 added it).
Check whether it is already being sent to the frontend. If it is,
use it directly. If not, include it in the parameter query.

**TESTS:**
*Positive:* a parameter with `valueOperator: lessThan` and value
0.005 renders as `<0.005` on the results card.
*Positive:* a qualitative result renders as plain text with no
ValueLine and no flag.
*Negative — critical:* a plain numeric value renders unchanged
with no operator prefix; `verify:pii` stays 22/22 + canary —
the new display field must not become a PII channel.
*Edge:* `>10000` renders correctly; a qualitative result in the
doctor PDF shows the text; Meera asked about a `<0.005` TSH
quotes it with the operator; `page.reload()` after viewing a
detection-limit result preserves the operator display.

Commit: `"task-2: render detection-limit and qualitative values correctly"`

---

## TASK 3 — Fix Hindi count on /languages

**Context:** `publishedLangPages("hi")` returns 0 because Hindi
lives in `content/hi/parameters.ts` (a separate module) rather
than `content/i18n/`. The `/languages` page shows the wrong count
for Hindi.

**The fix:** in `app/languages/page.tsx`, for the Hindi card,
use `HINDI_PARAMETERS.length` instead of
`publishedLangPages("hi").length`.

Check whether the same issue affects the `/parameters/[slug]/languages`
hub page — if Hindi is excluded from the language count there, fix
it too.

**TESTS:**
*Positive:* `/languages` shows "15 parameters" for Hindi.
*Positive:* the hub page counts Hindi correctly.
*Negative:* no other language's count is affected.

Commit: `"task-3: fix Hindi parameter count on /languages and hub"`

---

## TASK 4 — @font-face for Indic and Arabic scripts

System fonts for Indic scripts vary significantly across devices —
a Pixel renders Malayalam differently from a Samsung, and cheap
Android devices may not have good Indic fonts at all. Arabic
system fonts also vary. Adding explicit web fonts makes rendering
consistent and controllable.

**Add via Google Fonts (self-hosted via Next.js font optimization):**

```typescript
// app/layout.tsx or a dedicated font file
import { Noto_Sans_Devanagari } from 'next/font/google'
import { Noto_Sans_Telugu } from 'next/font/google'
import { Noto_Sans_Kannada } from 'next/font/google'
import { Noto_Sans_Malayalam } from 'next/font/google'
import { Noto_Sans_Tamil } from 'next/font/google'
import { Noto_Sans_Bengali } from 'next/font/google'
import { Noto_Naskh_Arabic } from 'next/font/google'
```

Apply each font only to the relevant language pages — not globally.
The Hindi/Telugu/etc pages should load their script's font;
English pages should not load Devanagari.

**Implementation:** add a `fontClassName` to `LANG_INDEX_META`
for each language, apply it to the page wrapper on index pages
and parameter pages for that language.

**Do not break the existing font stack for English pages.**

**TESTS:**
*Positive:* screenshot the Telugu parameter index at 390px —
the font renders consistently (Noto Sans Telugu glyphs visible).
*Positive:* screenshot the Arabic parameter index — Noto Naskh
Arabic renders correctly RTL.
*Negative:* the English parameters page font is unchanged.
*Edge:* font loading does not block page render — fonts are
loaded with `display: swap`.

Commit: `"task-4: Noto web fonts for Indic and Arabic scripts"`

---

## PART B — INFRASTRUCTURE

## TASK 5 — Merge develop → main (test auto-deploy)

The `deploy.yml` workflow deploys on push to `main` but has never
been tested end to end because the GitHub secrets
`CF_API_TOKEN` and `CF_ACCOUNT_ID` may not be set.

**5.1** Check whether the secrets exist:
Go to GitHub repo → Settings → Secrets → Actions and list what's
there. If `CF_API_TOKEN` and `CF_ACCOUNT_ID` are missing, the
founder must add them manually — this cannot be automated.

**5.2** If secrets exist, merge develop → main:
```bash
git checkout main
git merge develop --ff-only
git push origin main
```
Watch the GitHub Actions deploy workflow run. Confirm it deploys
successfully and the live site still returns 200.

**5.3** If secrets are missing, log it in PROJECT_CONTEXT.md as
a manual task and skip the merge — do not block the rest of the
session.

**5.4** After a successful merge, tag the release:
```bash
git tag v1.0.0-content
git push origin v1.0.0-content
```

Commit: `"task-5: merge develop → main, v1.0.0-content tag"`

---

## TASK 6 — Autonomous content pipeline cron

Build the weekly/3-day autonomous content pipeline that discovers
keyword gaps, generates pages, and submits to Google Search Console.

**6.1 — The GitHub Action (`.github/workflows/content-cron.yml`)**

```yaml
name: Autonomous Content Pipeline
on:
  schedule:
    - cron: '0 2 */3 * *'  # Every 3 days at 2am UTC
  workflow_dispatch:         # Also triggerable manually
jobs:
  content:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm install
      - name: Discover keyword gaps
        run: npx tsx scripts/keyword-gap-analysis.ts --refresh
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
      - name: Create content PR
        uses: peter-evans/create-pull-request@v6
        with:
          title: "Content brief — $(date '+%d %b %Y')"
          body-path: /tmp/content-brief.md
          branch: content/auto-$(date '+%Y%m%d')
          commit-message: "chore: automated content brief"
```

**6.2 — On PR merge trigger (`.github/workflows/content-generate.yml`)**

When a PR with branch prefix `content/auto-` is merged to develop:

```yaml
name: Generate Content from Brief
on:
  pull_request:
    types: [closed]
    branches: [develop]
jobs:
  generate:
    if: |
      github.event.pull_request.merged == true &&
      startsWith(github.event.pull_request.head.ref, 'content/auto-')
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm install
      - name: Run content pipeline
        run: |
          npx tsx scripts/content-pipeline.ts \
            --brief /tmp/content-brief.md \
            --limit 20 \
            --type landing-page
          npx tsx scripts/assemble-understand.ts
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
      - name: Verify content gates
        run: npm run verify:content && npm run verify:seo
      - name: Commit generated pages
        run: |
          git config user.name "ReadMyReport Bot"
          git config user.email "bot@readmyreport.com"
          git add content/
          git commit -m "content: auto-generated from approved brief" || exit 0
          git push origin develop
```

**6.3 — Search Console submission script**
(`scripts/submit-to-search-console.ts`):

After deploy, submit new URLs to Google Search Console indexing
API. Reads the newly generated page URLs from the content brief
and calls the Indexing API for each.

```typescript
// Uses Google Indexing API
// Requires GOOGLE_SERVICE_ACCOUNT_KEY secret (JSON)
// Submits up to 200 URLs per run (API limit)
// Logs: [console] submitted /understand/esr → 200
// Logs: [console] already indexed /understand/hemoglobin → skipped
```

Add this script to the generate workflow after the commit step.

**Note on Google service account:** the founder must create a
Google service account with Search Console access and add the
JSON key as `GOOGLE_SERVICE_ACCOUNT_KEY` in GitHub secrets.
Document the setup steps in PROJECT_CONTEXT.md clearly —
this is a one-time manual setup.

**6.4 — Manual trigger test**

After creating the workflows, trigger manually:
```
GitHub → Actions → Autonomous Content Pipeline → Run workflow
```
Confirm the keyword gap script runs, the brief is generated,
and a PR is created. Do not merge the PR — just confirm the
workflow works end to end.

**TESTS:**
*Positive:* manual trigger creates a PR with the content brief.
*Positive:* the brief contains at least 5 gaps.
*Negative:* the workflow does not run on pushes to develop
(schedule and manual only).
*Edge:* if the gap script finds zero gaps, the workflow exits
cleanly with a log message, no empty PR.

Commit: `"task-6: autonomous content pipeline cron workflow"`

---

## TASK 7 — Sentry error monitoring

**7.1 — Install Sentry:**
```bash
npm install @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

**7.2 — Configure for Cloudflare Workers:**
Sentry's Next.js SDK needs adjustment for the OpenNext/Cloudflare
Workers runtime. Check the EXTRACTION2_REPORT.md and
PROJECT_CONTEXT.md for any notes on Workers compatibility.

**7.3 — What to capture:**
- Unhandled exceptions in the Edge Function (process-report)
- Client-side errors on the results page
- API route errors (payment webhook, agent route)
- **Do NOT capture:** PII, report content, parameter values,
  patient names — these must be scrubbed before sending to Sentry

**7.4 — PII scrubbing for Sentry:**
Add `beforeSend` hook that strips any event data containing:
- `patient_name`, `raw_value`, `canonical_value`
- Any string matching the PII patterns in `pii-strip.ts`
- Request bodies from the upload and process-report routes

**7.5 — Environment:**
- Production Sentry DSN → stored as `NEXT_PUBLIC_SENTRY_DSN`
  in Cloudflare Worker environment variables
- Source maps uploaded at build time
- Alert on: any new error type, error rate > 5/minute

**If Sentry setup requires the founder's account credentials**
(DSN, org slug), document exactly what is needed in
PROJECT_CONTEXT.md and skip the actual connection — the code
scaffolding can be merged and the DSN added manually later.

Commit: `"task-7: Sentry error monitoring scaffolding"`

---

## TASK 8 — Full validation sweep

```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && npm run build
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
git push origin develop
```

**Regression matrix:**

| Task | Check | Result |
|---|---|---|
| 1 | English search says "parameters" not "tests" | |
| 2 | `<0.005` renders with operator on results card | |
| 2 | Qualitative renders as text, no ValueLine, no flag | |
| 2 | verify:pii 22/22 + canary | |
| 3 | Hindi shows 15 on /languages | |
| 3 | Hindi shows correctly on hub pages | |
| 4 | Telugu page uses Noto Sans Telugu | |
| 4 | Arabic page uses Noto Naskh Arabic | |
| 4 | English page font unchanged | |
| 5 | develop merged to main | |
| 5 | Auto-deploy workflow ran successfully | |
| 6 | Content cron workflow created | |
| 6 | Manual trigger creates a PR | |
| 7 | Sentry scaffolding in place | |
| — | verify:content 0/0 | |
| — | verify:seo 100% | |
| — | All live pages still 200 | |
| — | Detection-limit cross-surface: card/PDF/Meera agree | |
| — | Dashboard renders, no crash | |
| — | Annual review renders, no crash | |
| — | Free user: results render, Pro upsell visible | |
| — | All public pages readable signed out | |
| — | Cron workflow: manual trigger creates PR | |

**Full journey spec (`e2e/final-sprint.spec.ts`)**
pageerror AND console-error listeners bound from step 1.
Run at BOTH 390×844 and 1280×800.

*Part 1 — Detection-limit fix (the most important new fix):*
1. Sign in as **Pro** fixture
2. Upload a fixture that contains a detection-limit parameter
   (TSH `<0.005` or D-Dimer `>10000`)
3. Assert processing completes
4. **Iterate all parameter cards with `.all()`** — find the
   detection-limit card
5. Assert it renders `<0.005` or `>10000` — NOT the bare number
6. Assert the ValueLine renders correctly for that card
7. Assert no flag appears without a range
8. `page.reload()` — assert the detection-limit still renders
   with the operator

*Part 2 — Cross-surface consistency of detection-limit:*
9. Open the doctor PDF download — `waitForEvent('download')`,
   assert file starts with `%PDF`
10. Assert the detection-limit value appears with its operator
    in the PDF text (not as a bare number)
11. Open Ask Meera — ask "What is my TSH level?"
12. Assert Meera quotes the value with the operator prefix
13. Assert Meera does not invent a range when none was printed

*Part 3 — Search placeholder fix:*
14. Navigate to `/parameters`
15. Assert the search box placeholder is `toBeVisible()` and
    contains "parameters" not "tests"
16. Navigate to `/hi/parameters`
17. Assert the search box placeholder is in Hindi script
    `toBeVisible()`
18. Navigate to `/ar/parameters`
19. Assert the search box placeholder is in Arabic script
    and the input aligns RTL

*Part 4 — Hindi count fix:*
20. Navigate to `/languages`
21. Assert the Hindi card shows "15 parameters" `toBeVisible()`
22. Assert all 9 language cards are `toBeVisible()`
23. **`toHaveCount(9)`** on Live language cards
24. Click Hindi card — assert navigation to `/hi/parameters`
25. **`toHaveCount(15)`** on parameter cards
26. `page.goBack()` — assert `/languages` renders

*Part 5 — Font rendering:*
27. Navigate to `/te/parameters/hemoglobin`
28. Take a screenshot — inspect for tofu boxes (□) in Telugu
    text — assert zero found
29. Navigate to `/ar/parameters/hemoglobin`
30. Assert `dir="rtl"` on the page wrapper `toBeVisible()`
31. Take a screenshot — inspect Arabic glyphs render correctly
32. Navigate to `/parameters/hemoglobin` (English)
33. Assert the font is unchanged — no Indic font loaded

*Part 6 — Dashboard and annual review (regression):*
34. Navigate to `/dashboard` — assert `toBeVisible()`, no crash
35. Navigate to `/annual-review` — assert renders correctly
36. Navigate to `/compare` — assert renders correctly

*Part 7 — Free user regression:*
37. Sign out
38. Sign in as **free** fixture
39. Upload the MedPlus fixture
40. Assert results render — Calcium 8.8–10.6 `toBeVisible()`
41. Assert Pro upsell `toBeVisible()`
42. Assert no detection-limit card shows a bare number
43. `page.reload()` — assert results still render

*Part 8 — Public pages signed out:*
44. Sign out completely
45. Navigate to `/languages` — assert readable, no login wall
46. Navigate to `/hi/parameters` — assert readable
47. Navigate to `/ar/parameters` — assert readable, RTL correct
48. Navigate to `/parameters/hemoglobin/languages` — assert hub
    renders with search box `toBeVisible()`
49. Zero console errors, zero pageerrors across all steps

*Part 9 — Cron workflow verification:*
50. Go to GitHub Actions → Autonomous Content Pipeline
51. Click "Run workflow" manually
52. Assert a PR is created within 2 minutes
53. Assert the PR body contains the content brief table
54. Assert the PR branch starts with `content/auto-`
55. Do NOT merge the PR — just confirm it exists

Update PROJECT_CONTEXT.md comprehensively — this is the final
development session. Write `FINAL_SPRINT_REPORT.md` with the
complete state of the product, all open items, and the manual
tasks remaining for the founder.

Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not edit scrub.ts, flagging.ts, pii-strip.ts
- Must not let the detection-limit display become a PII channel
- Must not break the English font stack with Indic fonts
- Must not merge to main if CF secrets are missing
- Must not make the content cron run on every push
- Must not send PII to Sentry
- Must not block on any single task — five attempts then log
- Must not skip the Playwright journey — it is mandatory
- Must not report a detection-limit fix without cross-surface check
- Must not deploy Noto fonts globally — apply per language only
- Must not merge to main if the auto-deploy workflow fails
