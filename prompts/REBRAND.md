# ReadMyReport — Full Rebrand Prompt
# From: AI HealthLens → ReadMyReport

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–4
sequentially. Commit after every numbered milestone. Do not ask for approval.

---

## GLOBAL RULES

**Read before write.** Before editing any file, read it fully. Before
touching any component, read it. Before running any replacement, grep
first to confirm the exact strings present.

**Commit after every numbered milestone** with a descriptive message.

**Test-fix-retest protocol.** On any failure: read the actual error,
diagnose the real cause, fix, rerun. After 5 genuine attempts on one
failure, log in PROJECT_CONTEXT.md Open items and continue. Never delete
a failing test. Never weaken an assertion.

**Frozen — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`, `supabase/migrations/`.

**The single source of truth for the brand is `lib/brand.ts`.** Every
component, page, email, and content file must read from it. No page,
component, or template may hardcode "AI HealthLens", "aihealthlens",
or any variant of the old brand name in user-visible strings.

**Exception — internal identifiers that are NOT user-visible:**
The Cloudflare Worker name in wrangler.toml, git history, and internal
code comments that reference the old name for context are acceptable.
Only user-visible strings must change.

---

## PHASE 0 — AUDIT BEFORE TOUCHING ANYTHING

**0.1** Read `PROJECT_CONTEXT.md` fully. Read `lib/brand.ts` fully.
Read `locales/en.json` fully. Note the current brand name everywhere
it appears.

**0.2** Run the full audit and paste the output as evidence:
```bash
echo "=== AI HealthLens occurrences ===" && \
grep -ri "ai healthlens" . \
  --include="*.ts" --include="*.tsx" --include="*.json" \
  --include="*.md" --include="*.txt" --include="*.toml" \
  --include="*.html" \
  --exclude-dir=node_modules --exclude-dir=.next \
  --exclude-dir=.wrangler -l && \
echo "" && echo "=== aihealthlens occurrences ===" && \
grep -ri "aihealthlens" . \
  --include="*.ts" --include="*.tsx" --include="*.json" \
  --include="*.md" --include="*.txt" --include="*.toml" \
  --include="*.html" \
  --exclude-dir=node_modules --exclude-dir=.next \
  --exclude-dir=.wrangler -l
```

Record the total count of files. This is the baseline. After the
rebrand, zero files may contain user-visible instances of either string.

**0.3** Run the full current test suite to establish the baseline —
every suite must be green BEFORE the rebrand starts:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:content && npm run verify:seo && npm run verify:rls
```
If anything is red, stop and fix it first. A pre-existing failure must
not be attributed to the rebrand.

Commit: "rebrand: pre-flight audit complete". Begin Phase 1.

---

## PHASE 1 — lib/brand.ts (the single source of truth)

**1.1** Read `lib/brand.ts` fully. Update it to:

```ts
export const brand = {
  name: "ReadMyReport",
  tagline: "Understand your lab results. Track your health over time.",
  codename: "readmyreport",
  productionUrl: "https://readmyreport.com",
  stagingUrl: "https://aihealthlens.usdvisionai.workers.dev",
  get deployedUrl() {
    return process.env.NEXT_PUBLIC_APP_URL ?? this.stagingUrl;
  },
  supportEmail: "hello@readmyreport.com",
  privacyEmail: "privacy@readmyreport.com",
  emailSender: "ReadMyReport <hello@readmyreport.com>",
} as const;
export type Brand = typeof brand;
```

**1.2** Run `npm run typecheck` — must be clean. A broken brand import
breaks everything downstream and must be caught here, not in Phase 4.

**1.3** Verify every file that imports `brand` still compiles:
```bash
grep -rl "from.*lib/brand\|from.*@/lib/brand" . \
  --include="*.ts" --include="*.tsx" \
  --exclude-dir=node_modules --exclude-dir=.next
```
Run `npm run build` — must be clean.

**PHASE 1 TESTS:**

Positive: `brand.name` === "ReadMyReport"; `brand.emailSender` starts
with "ReadMyReport"; `brand.deployedUrl` returns the staging URL when
`NEXT_PUBLIC_APP_URL` is not set; `brand.deployedUrl` returns the
production URL when `NEXT_PUBLIC_APP_URL` is set to "https://readmyreport.com".

Negative: `brand.name` does not contain "AI HealthLens" or "HealthLens".

Edge: `brand.deployedUrl` with an empty string env var falls back to
stagingUrl (does not return an empty string); `brand.productionUrl` and
`brand.stagingUrl` are both valid HTTPS URLs.

Write these as vitest tests in `tests/brand.test.ts`. Run them. Must
be green before proceeding.

Gate: typecheck clean + build clean + brand tests green. Commit:
"rebrand: update lib/brand.ts to ReadMyReport".

---

## PHASE 2 — CONFIG AND NON-PAGE FILES

Read each file fully before editing. Make surgical replacements only.

**2.1 `locales/en.json`** — find every occurrence of "AI HealthLens"
(case-sensitive search first, then case-insensitive to catch variants).
Replace with "ReadMyReport". Validate the JSON is still valid:
```bash
node -e "JSON.parse(require('fs').readFileSync('locales/en.json','utf8'))" \
  && echo "valid JSON"
```

**2.2 `lib/email/base.ts`** (or the base email template file) — read
it fully. Replace any hardcoded "AI HealthLens" with `${brand.name}`
or the equivalent template interpolation. The sender field must use
`brand.emailSender`.

**2.3 `lib/email/templates/`** — read each of the 8 template files.
Replace "AI HealthLens" with the brand name via the template's data
parameter (never hardcoded). Grep for the old name after editing each:
```bash
grep -r "AI HealthLens\|ai healthlens\|aihealthlens" lib/email/ \
  --include="*.ts" -i
```
Expected: zero hits.

**2.4 `package.json`** — read it. If the `name` field says "aihealthlens"
or similar, update to "readmyreport". No other changes.

**2.5 `public/llms.txt`** — read it fully. Update product name and any
URL references. The file describes what AI crawlers should index.

**2.6 `public/robots.txt`** — update any brand references if present.

**2.7 `.dev.vars.example`** — update any brand references.

**2.8 Article CTA tracking.** In `content/learn/articles.ts`, add this
comment directly above the `export const ARTICLES` line:
```ts
// BACKLOG: Update article CTA links and href="/upload" references to
// https://readmyreport.com/upload once DNS is live and
// NEXT_PUBLIC_APP_URL is updated in wrangler.toml.
// Tracked: "Update article CTA links to production domain"
```
Do NOT change the article content or CTA text itself yet.

**2.9 `PROJECT_CONTEXT.md`** — update the product name throughout.
Add an entry: "Rebrand to ReadMyReport completed [date]. Production
domain: readmyreport.com (DNS pending). Staging:
aihealthlens.usdvisionai.workers.dev. Use brand.deployedUrl for all
URL generation."

**PHASE 2 TESTS:**

Positive: locales/en.json contains "ReadMyReport" and zero "AI HealthLens";
each email template renders the correct brand name when called with
test data; JSON.parse of locales/en.json does not throw.

Negative: grep for "AI HealthLens" across lib/email/ returns zero hits;
grep for "aihealthlens" across locales/ returns zero hits.

Edge: an email template with a missing `name` data field still renders
correctly (uses the fallback chain — "there" — not crashing).

Gate: all tests green. Commit:
"rebrand: update config, locales, emails to ReadMyReport".

---

## PHASE 3 — PAGES AND COMPONENTS

Read each file fully before making any change. Make surgical edits only.
Do not restructure, reorder, or rewrite content beyond the brand name.

**3.1 `components/SiteHeader.tsx`** — update the nav logo text to
"ReadMyReport". Read the file first; the logo may render from
`brand.name` already (in which case no change is needed — just verify).

**3.2 `components/SiteFooter.tsx`** — update brand name and copyright
line. Verify the footer renders the correct name.

**3.3 `components/MedicalDisclaimer.tsx`** — update if brand name
appears in the disclaimer text.

**3.4 `app/(marketing)/page.tsx`** — this file is normally frozen;
the rebrand is an explicit exception. Read it fully. Update ONLY
hardcoded "AI HealthLens" occurrences in visible copy. Do not change
structure, layout, or any other copy.

**3.5 `app/(marketing)/security/page.tsx`** — update brand references.

**3.6 `app/privacy-first/page.tsx`** — update all brand references.
This is the "why use us vs ChatGPT" page — the brand name is prominent.

**3.7 `app/analyze/page.tsx`** — update brand references.

**3.8 `app/how-it-works/page.tsx`** — update brand references.

**3.9 Auth pages** — read and update:
`app/login/page.tsx`, `app/signup/page.tsx`, `app/consent/page.tsx`,
`app/reset-password/page.tsx` — update any "AI HealthLens" in headings
or body copy.

**3.10 `app/(app)/settings/page.tsx`** — update brand references in
consent management and account deletion sections.

**3.11** Run the final audit sweep:
```bash
grep -ri "ai healthlens" . \
  --include="*.ts" --include="*.tsx" --include="*.json" \
  --include="*.html" \
  --exclude-dir=node_modules --exclude-dir=.next \
  --exclude-dir=.wrangler
```
Every hit must be either: (a) in a code comment that is not user-visible,
(b) in a DAY*_REPORT.md historical file, or (c) in git history.
Zero hits in user-visible strings. If any remain, fix them before
proceeding.

**PHASE 3 TESTS** (`tests/rebrand.test.ts`):

Positive:
- `SiteHeader` renders "ReadMyReport" as the logo text (render test)
- `SiteFooter` copyright contains "ReadMyReport"
- `MedicalDisclaimer` does not contain "AI HealthLens"
- Every page's `<title>` contains "ReadMyReport" not "AI HealthLens"
  (check via the generateMetadata functions)
- Email sender field is "ReadMyReport <hello@readmyreport.com>"

Negative:
- No component renders "AI HealthLens" in visible text (grep the
  rendered HTML output of key components)
- No meta description contains "AI HealthLens"
- No page `<title>` contains "AI HealthLens"

Edge:
- A page that uses `brand.name` dynamically renders "ReadMyReport"
  correctly when `brand.name` is "ReadMyReport" (not a stale cached value)
- The login page heading does not say "Sign in to AI HealthLens"

**PHASE 3 PLAYWRIGHT** (`e2e/rebrand.spec.ts`):

Run at BOTH 390×844 (mobile) AND 1280×800 (desktop):

For each of these pages: `/`, `/login`, `/signup`, `/how-it-works`,
`/privacy-first`, `/analyze`, `/security`:

1. Page returns HTTP 200
2. Page `<title>` contains "ReadMyReport" and NOT "AI HealthLens"
   (assert both)
3. Page body visible text does NOT contain "AI HealthLens"
   (search the entire page body text)
4. The nav logo/brand text reads "ReadMyReport"
5. No console errors or pageerrors

Additionally:
- Footer copyright text contains "ReadMyReport"
- Login page heading contains "ReadMyReport"
- The `/privacy-first` page body contains "ReadMyReport" at least 3 times

Run: `npm run test:e2e` — all specs must pass including `site-coverage`
with 0 orphans.

Gate: vitest (pos/neg/edge) green + Playwright green + full suite
regression green. Commit: "rebrand: update all pages and components
to ReadMyReport".

---

## PHASE 4 — FULL SWEEP AND DEPLOY

**4.1** Run the complete test sequence simultaneously green:
```bash
npm run lint
npm run typecheck
npm test              # must include new brand + rebrand tests
npm run verify:pii    # must remain 22/22 + canary
npm run verify:content # 0/0
npm run verify:seo    # 100%
npm run verify:rls    # 7/7
npm run test:e2e      # all specs including rebrand.spec.ts
npm run build
```

**4.2** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**4.3** Post-deploy verification on the live staging URL
(`aihealthlens.usdvisionai.workers.dev` — still the active deployment):
```bash
# Check homepage title
curl -s https://aihealthlens.usdvisionai.workers.dev | grep -i "<title"

# Check for old brand anywhere on homepage
curl -s https://aihealthlens.usdvisionai.workers.dev | \
  grep -i "ai healthlens" && echo "FAIL: old brand found" || echo "PASS"

# Check login page
curl -s https://aihealthlens.usdvisionai.workers.dev/login | \
  grep -i "ai healthlens" && echo "FAIL" || echo "PASS"
```

All three curl checks must pass before the rebrand is considered complete.

**4.4** Update `PROJECT_CONTEXT.md` with:
- Rebrand completion confirmed on staging
- 8 backlog items for when readmyreport.com DNS is live (see below)

**4.5** Commit: "rebrand: complete AI HealthLens → ReadMyReport"
Push to develop.

---

## BACKLOG (tracked, not built now)

Record these in PROJECT_CONTEXT.md Open items:

1. Update `NEXT_PUBLIC_APP_URL` in `wrangler.toml [vars]` to
   `https://readmyreport.com` once DNS propagates
2. Run `wrangler secret put NEXT_PUBLIC_APP_URL` with
   `https://readmyreport.com`
3. Update article CTA hrefs from staging URL to readmyreport.com/upload
   (see TODO comment above ARTICLES array)
4. Add readmyreport.com to Resend dashboard and verify the domain
5. Update Google OAuth authorized redirect URIs to add
   `https://readmyreport.com/auth/callback`
6. Update Supabase Auth → URL Configuration to add readmyreport.com
   as a redirect URL
7. Re-run `cf:deploy` after DNS propagation
8. Submit `https://readmyreport.com/sitemap.xml` to Google Search Console
