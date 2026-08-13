# AI HealthLens — Day 2 Build Prompt

## HOW TO USE THIS FILE
Read this file completely before doing anything. Then execute phases 1–9
sequentially. Do not skip ahead. Do not ask for approval at any point.

---

## GLOBAL RULES (memorise — apply to every single action)

**Read before write.** Before editing any existing file, read it fully.
Before adding copy, read `locales/en.json` fully. Before touching layout,
read `app/globals.css` fully to understand the token system.

**Commit after every numbered milestone** with a descriptive message.
Progress must survive any stall.

**Test-fix-retest protocol.** Every phase ends with a gate. Run the tests.
On failure: diagnose from the actual error output, fix, rerun. Repeat until
green. After 5 genuine attempts on one failure, record it precisely in
`PROJECT_CONTEXT.md` Open items (file, test name, error, what was tried)
and continue. Never delete a failing test. Never weaken an assertion.
Never mark a test skipped to force green. Never proceed to the next phase
until the current gate is green or logged.

**No adverse impact on upstream or downstream.** These files must never be
modified (read them for context only):
- `app/(marketing)/page.tsx` — ONE exception: add `id="how-it-works"` to
  the How it works `<section>` element only. No other change.
- `app/(marketing)/pricing/page.tsx`
- `app/(marketing)/security/page.tsx`
- `app/legal/*`
- `app/layout.tsx`
- `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts` — frozen
- `supabase/migrations/` — frozen; use scripts for any new DB operations

**Tailwind v4 CSS-first.** All design tokens are CSS variables defined in
`app/globals.css` under `@theme`. Read that file now to discover the exact
variable names (e.g. `--color-brand`, `--color-ink`, `--color-paper` etc.)
and the utility class names they generate. Use those exact classes. Do not
create a `tailwind.config.ts` — it does not exist and must not be created.

**Design system — non-negotiable:**
- Paper background, ink text, botanical-green accent — read globals.css for
  exact tokens
- Fraunces (serif, `font-serif`) for all headings; Source Sans 3 for body
- Inter is banned — never use it
- Status = color + icon + text label — never color alone
- Red is reserved EXCLUSIVELY for `critical_low/critical_high` medical flags.
  Never use red for UI errors, warnings, or mild out-of-range values.
  Use amber for warnings and mild flags.
- Mobile-first on every screen — design for 390px viewport first

**Marketing language boundary (regulatory — absolute):**
Say: "understand / track / prepare / explain / check"
Never say: "diagnose / detect disease / screen for / know what's wrong /
medically reviewed / AI doctor / cure / treat"

**i18n:** All user-facing copy goes in `locales/en.json`. Read the existing
file first. Add new keys; never remove or rename existing keys. Brand name
always from `lib/brand.ts` via the `{brand}` interpolation pattern — never
hardcode "AI HealthLens" in templates or components.

**Safety is never paywalled.** Critical value callouts and urgent-care
guidance render on every tier, always.

**Behavioral design (apply to every app screen):**
1. Results lead with the overall picture first ("11 of 14 within range") —
   never the scariest number first
2. Counts before exceptions; "slightly outside" language; trend direction shown
3. Processing wait is narrated honestly stage by stage — a trust asset
4. Trust microcopy at the moment of maximum hesitation (the upload button):
   "Deleted within seconds. Your name never reaches the AI."
5. Every session ends with agency — "Questions for your doctor" closes results
6. Never monetize anxiety — no fear upsells, fake urgency, guilt cancellations

**Remove `.gitkeep` files** from any directory where you create real files.

---

## PRE-SESSION SETUP (do this before Phase 1)

**S.1** Install the one missing package:
```bash
npm install @google/generative-ai
```

**S.2** Generate the internal API secret and add to `.dev.vars`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Add the output as `INTERNAL_API_SECRET=<generated value>` to `.dev.vars`.
Also add `NEXT_PUBLIC_APP_URL=http://localhost:3000` to `.dev.vars`.

**S.3** Add NEXT_PUBLIC vars to `wrangler.toml` under `[vars]` so they are
available in the Cloudflare deployment (they don't come from .dev.vars in
production). Read `wrangler.toml` first; add carefully:
```toml
[vars]
NEXT_PUBLIC_SUPABASE_URL = "https://cpgopirrlqivkbtyupkl.supabase.co"
NEXT_PUBLIC_APP_URL = "https://aihealthlens.usdvisionai.workers.dev"
```
The anon key goes in wrangler secrets (not vars) — add a comment:
`# NEXT_PUBLIC_SUPABASE_ANON_KEY — set via: wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY`

**S.4** Create `fixtures/mock-report.ts` — the single source of mock analysis
data used by the results page AND tests (never hardcode mock data twice):
```ts
export const MOCK_REPORT_PARAMETERS = [
  { canonical: 'Hemoglobin', value: 14.2, unit: 'g/dL', refLow: 13.0, refHigh: 17.0, flag: 'normal' },
  { canonical: 'LDL Cholesterol', value: 148, unit: 'mg/dL', refLow: 0, refHigh: 130, flag: 'borderline_high' },
  { canonical: 'TSH', value: 3.2, unit: 'µIU/mL', refLow: 0.27, refHigh: 4.20, flag: 'normal' },
  { canonical: 'Vitamin D (25-OH)', value: 18, unit: 'ng/mL', refLow: 30, refHigh: 100, flag: 'low' },
  { canonical: 'HbA1c', value: 5.4, unit: '%', refLow: 0, refHigh: 5.7, flag: 'normal' },
  { canonical: 'Total Cholesterol', value: 185, unit: 'mg/dL', refLow: 0, refHigh: 200, flag: 'normal' },
  { canonical: 'HDL Cholesterol', value: 52, unit: 'mg/dL', refLow: 40, refHigh: 999, flag: 'normal' },
  { canonical: 'Triglycerides', value: 142, unit: 'mg/dL', refLow: 0, refHigh: 150, flag: 'normal' },
  { canonical: 'Creatinine', value: 0.9, unit: 'mg/dL', refLow: 0.7, refHigh: 1.2, flag: 'normal' },
  { canonical: 'Sodium', value: 139, unit: 'mEq/L', refLow: 136, refHigh: 145, flag: 'normal' },
  { canonical: 'Potassium', value: 4.1, unit: 'mEq/L', refLow: 3.5, refHigh: 5.0, flag: 'normal' },
  { canonical: 'Vitamin B12', value: 210, unit: 'pg/mL', refLow: 200, refHigh: 900, flag: 'borderline_low' },
  { canonical: 'Fasting Glucose', value: 94, unit: 'mg/dL', refLow: 70, refHigh: 99, flag: 'normal' },
  { canonical: 'ALT (SGPT)', value: 28, unit: 'U/L', refLow: 7, refHigh: 40, flag: 'normal' },
] as const;
export const MOCK_SUMMARY = { total: 14, normal: 11, slightlyOutside: 2, low: 1, critical: 0 };
export const MOCK_DOCTOR_QUESTIONS = [
  'My Vitamin D is low at 18 ng/mL — should I take a supplement, and what dose?',
  'My LDL is slightly above the range at 148 mg/dL — is this worth monitoring?',
  'My Vitamin B12 is at the low end — should I retest or start B12?',
];
```

Commit the setup. Then begin Phase 1.

---

## PHASE 1 — SUPABASE HELPERS, MIDDLEWARE, AUTH CALLBACK

Read `PROJECT_CONTEXT.md` fully. Read `lib/types.ts`. Read `app/globals.css`
to map every CSS token. Read `locales/en.json`. These four reads orient
every decision in this session.

**1.1 Profiles trigger migration** (`scripts/create-profiles-trigger.sql`):
Create a Supabase SQL function + trigger that automatically inserts a row
into `profiles` when a new `auth.users` row is created. This is how new
users get a profile without any app code needing to do it. Run it via
`scripts/apply-trigger.ts` (tsx). This is critical: the consent page checks
for a profiles row to detect new vs returning users. Paste apply evidence.

**1.2 `lib/supabase/client.ts`** — browser Supabase client:
```ts
import { createBrowserClient } from '@supabase/ssr';
export const createClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
```

**1.3 `lib/supabase/server.ts`** — server Supabase client using Next.js
`cookies()` from `next/headers`. Use `createServerClient` from `@supabase/ssr`.
Important for Cloudflare Workers / OpenNext: wrap the cookie operations in
try/catch since the Workers runtime may have subtle differences — log any
cookie errors but do not crash. Read `PROJECT_CONTEXT.md` lesson about
OpenNext compatibility before writing.

**1.4 `lib/supabase/middleware.ts`** — exports `updateSession(request)` that
refreshes the Supabase auth token using `createServerClient` with full
cookie read/write access to the request/response.

**1.5 `middleware.ts`** at repo root:
- Calls `updateSession` on every request
- Protected routes (redirect to `/login?next=<encoded path>` if no session):
  `/dashboard`, `/family`, `/settings`, `/settings/billing`
- Public routes (never redirect): `/`, `/upload`, `/results/*`, `/pricing`,
  `/security`, `/legal/*`, `/login`, `/signup`, `/consent`, `/auth/*`,
  `/api/*`, `/_next/*`, `/favicon.ico`
- Open-redirect prevention: the `next` param must be same-origin (starts
  with `/` and not `//`) — validate before using it in any redirect

**1.6 `app/auth/callback/route.ts`** — GET handler:
1. Extract `code` and `next` params from the URL
2. Validate `next`: must start with `/` and not `//` (open-redirect guard);
   default to `/dashboard` if missing or invalid
3. If no `code`: redirect to `/login?error=auth_failed`
4. Call `supabase.auth.exchangeCodeForSession(code)`
5. On error: redirect to `/login?error=auth_failed`
6. On success: check if `profiles` row exists for this user (new vs returning)
   - New user (no profile row yet — the trigger may have a tiny delay, retry
     once after 500ms): redirect to `/consent?next=<next>`
   - Returning user: redirect to `<next>`
7. Fire-and-forget welcome email for new users (don't await in the redirect)

**1.7 `app/api/auth/signout/route.ts`** — POST handler that calls
`supabase.auth.signOut()` correctly via the server client, clears the
session cookie, returns `{ success: true }`. The client-side sign-out
button POSTs to this route then redirects to `/`.

**PHASE 1 TESTS** (`tests/phase1-auth.test.ts`, vitest):

Positive:
- `updateSession` with a mock request object returns a NextResponse
- Middleware allows `/upload` without a session cookie
- Middleware allows `/api/reports` without a session cookie
- Middleware allows `/_next/static/...` without a session
- Open-redirect validation: `/dashboard` → valid; `/legal/privacy` → valid
- Profiles trigger: after inserting a test auth.users row, a profiles row
  exists within 1 second (test against live staging DB)

Negative:
- Middleware redirects `/dashboard` without session to `/login?next=%2Fdashboard`
- Middleware redirects `/settings/billing` without session correctly
- Callback with no `code` param → redirects to `/login?error=auth_failed`
- Callback with `next=https://evil.com` → rejected, defaults to `/dashboard`
- Callback with `next=//evil.com` → rejected (double-slash attack)
- Callback with `next=/` → accepted

Edge:
- Callback with `next` containing encoded characters (`%2F`) → decoded safely
- Callback with expired code → graceful redirect to login not a crash
- `updateSession` when cookies() throws → logs error, returns original response
- Middleware matcher excludes static assets (no performance cost on `/_next/*`)

Gate: all tests green. `npm run build` still clean. Commit.

---

## PHASE 2 — AUTH PAGES: LOGIN, CONSENT, SIGN-OUT

Read `components/SiteHeader.tsx` and `components/SiteFooter.tsx` before
touching them. Read `locales/en.json` before adding any copy.

**2.1 `app/login/page.tsx`** — mobile-first, warm-paper design.

Structure (in order):
- Brand logo/name (from `lib/brand.ts`) linking to `/`
- Heading: "Sign in to {brand}" (from i18n)
- Primary method: "Continue with Google" — full-width button, brand-green,
  Google SVG icon inline (do not use an external icon CDN). Calls a Server
  Action that invokes `supabase.auth.signInWithOAuth({ provider: 'google',
  options: { redirectTo: `${NEXT_PUBLIC_APP_URL}/auth/callback?next=${next}` }})`.
  The `next` query param is threaded through from the page's searchParams.
- Divider: "or"
- Secondary method: email magic link. Email input + "Send magic link" button.
  On submit (Server Action): calls `supabase.auth.signInWithOtp({ email,
  options: { emailRedirectTo: `${NEXT_PUBLIC_APP_URL}/auth/callback?next=${next}` }})`.
  After submit, replaces the form with a calm "Check your email" state showing
  the email address and "Didn't receive it? Check spam or try again." link.
- Tertiary (collapsed by default): small "Sign in with password instead" text
  link that reveals an email+password form below. Calls
  `supabase.auth.signInWithPassword`.
- Error state: if `?error=auth_failed` in URL, show a calm inline message:
  "Something went wrong signing in — please try again." No toast, no red
  background — amber inline text with triangle icon.
- Bottom: `MedicalDisclaimer` inline variant
- No sign-up link needed — Supabase handles new users automatically via the
  callback; first-time Google/magic-link users go through the consent flow

**2.2 `app/consent/page.tsx`** — shown once for new users after first auth.
Cannot be skipped (middleware does NOT protect this route, but the page
checks for an authenticated session and redirects to `/login` if none).

Structure:
- Heading: "Before you begin" 
- Subheading: "Tell us how you'd like to use {brand}"
- Three unticked checkboxes (never pre-ticked — DPDP requirement):

  Checkbox 1 (required to proceed):
  Label: "Analyze my reports"
  Description: "AI HealthLens will read your report and explain each result
  in plain language. This is the core function of the product."

  Checkbox 2 (optional):
  Label: "Save my history so I can track changes over time"
  Description: "We'll store your results so you can see how they change
  across reports. You can withdraw this anytime in Settings."

  Checkbox 3 (optional):
  Label: "Email me my analysis results"
  Description: "We'll send you an email when your report is ready.
  You can unsubscribe anytime."

- "Continue" button: disabled until Checkbox 1 is ticked. When Checkbox 1
  is not ticked and user clicks Continue, show inline message below it:
  "This is needed to use AI HealthLens" — amber, no red.
- On submit (Server Action):
  1. Upsert a `consent_versions` row (version 1, purpose per checkbox) if
     not present — use `INSERT ... ON CONFLICT DO NOTHING`
  2. For each ticked checkbox, upsert into `user_consents`:
     `{ user_id, consent_version_id, granted: true, granted_at: now() }`
  3. For each unticked optional checkbox, upsert with `granted: false`
  4. Redirect to `next` param (validated same-origin) or `/dashboard`
- The submit is idempotent — re-submitting the consent form is safe

**2.3 Update `components/SiteHeader.tsx`** — surgical edits only:
- Add "How it works" nav link: `href="/#how-it-works"` (reads as an anchor
  on the homepage, a hash-navigation link on other pages)
- Replace the static Security link with dynamic auth state:
  - Logged out: "Sign in" link → `/login`
  - Logged in: "Account" text button → opens a simple dropdown with
    "Settings" (`/settings`) and "Sign out" (POSTs to `/api/auth/signout`
    then redirects to `/`)
- Keep "Pricing" and the CTA button exactly as they are
- The auth state check must be server-side (use the server Supabase client
  to get the session in the server component)

**2.4 Update `components/SiteFooter.tsx`** — add "How it works" link
under the Product column. One line addition. Read the file first.

**2.5 Update `app/(marketing)/page.tsx`** — ONE surgical change only:
Add `id="how-it-works"` attribute to the How it works `<section>` element.
Find it by reading the file, identify the section by its heading content,
add the id. Nothing else changes.

**2.6 Add to `locales/en.json`** all new copy keys for auth pages, consent,
and updated nav/footer. Never remove existing keys.

**PHASE 2 TESTS** (`tests/phase2-auth-pages.test.ts` + `e2e/auth.spec.ts`):

Vitest positive:
- Consent submit with all three ticked writes three `user_consents` rows
- Consent submit with only checkbox 1 ticked writes one granted + two
  not-granted rows
- Consent is idempotent: submitting twice does not create duplicate rows
- `user_consents` rows reference a valid `consent_versions` row

Vitest negative:
- Consent submit with checkbox 1 unticked does not write any rows
- Consent page without an authenticated session redirects to `/login`
- Sign-out route clears the session cookie

Vitest edge:
- Consent version row missing → created automatically, not a crash
- Consent submitted with `next=https://evil.com` → defaults to `/dashboard`
- Consent resubmission (returning user who somehow hits /consent again) →
  updates existing rows via upsert, no duplicates

Playwright (mobile 390×844 + desktop 1280×800):
- Login page: Google button present and prominent; email form present;
  password form hidden by default; "Check your email" state renders after
  email submit (mock the Server Action)
- Consent page: three checkboxes all unticked by default; Continue disabled
  until checkbox 1 ticked; inline error on Continue click without checkbox 1
- SiteHeader: "How it works" link present; "Sign in" link present when
  logged out; "/#how-it-works" anchor on homepage scrolls to the section
- SiteFooter: "How it works" link present under Product column
- `npm run verify:content` → still 0/0 banned terms after all new pages

Gate: all green. Commit.

---

## PHASE 3 — UPLOAD FLOW + INTAKE BUCKET + API ROUTE

**3.1 `scripts/create-buckets.ts`** (tsx-runnable):
Creates the `intake` Supabase Storage bucket if it does not exist.
- `public: false` (private bucket — users access via signed URLs only)
- File size limit: 15MB
- Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`
- RLS policy on the bucket: authenticated users can INSERT their own files
  (path must start with `{user_id}/`); anon users can INSERT into `anon/`
  prefix; no SELECT/DELETE from client (server-side only via service role)
Run it and paste the output. If the bucket already exists, the script
reports "already exists" and exits cleanly.

**3.2 `app/upload/page.tsx`** — no auth wall, accessible to all.

Mobile-first layout:
- Page heading: "Upload your report" (h1, serif)
- Two upload areas with equal visual weight (tabs or stacked on mobile):

  Tab 1 — File / PDF:
  Drag-and-drop zone on desktop, file picker on mobile.
  `accept=".pdf,image/jpeg,image/png"` `multiple={false}`
  Shows file name + size after selection.

  Tab 2 — Camera (first-class, not an afterthought):
  `<input type="file" accept="image/*" capture="environment">`
  Label: "Take a photo of your report"
  Shows preview thumbnail after capture.

- Trust microcopy DIRECTLY below the upload area (not in a separate section,
  not in the footer — right there, next to the button):
  Shield icon + "Deleted within seconds. Your name never reaches the AI."

- File validation on selection (client-side, before upload):
  - Type: only PDF, JPEG, PNG → inline error with amber triangle icon
  - Size: max 15MB → inline error showing actual size vs limit
  - For PDF: if browser can determine page count > 10 → inline error
  - Valid file: show green check icon + filename

- "Analyze this report" submit button:
  - Disabled until a valid file is selected
  - On click: POST to `/api/reports` with the file as FormData
  - On success: navigate to `/results/<reportId>?processing=true`
  - On network error: inline error "Upload failed — please try again" with
    retry option. Never crash. Never lose the file selection.

**3.3 `app/results/[id]/processing.tsx`** (client component used by the
results page when `?processing=true`):
The narrated wait screen — a trust-building asset, not a spinner.

Stages (each shows for ~4 seconds, gentle fade between):
1. "Reading your report…"
2. "Finding your results…"  
3. "Checking against your lab's reference ranges…"
4. "Preparing your plain-language explanation…"

Visual: gentle pulsing progress bar in brand-green (not a spinning circle).
Calm warm design. The stage text changes, not the layout.

Polling: every 3 seconds, fetch `/api/reports/<id>` for status.
- `status='complete'` → fade out, navigate to `/results/<id>` (without
  `?processing=true`)
- `status='failed'` → show calm error: "We had trouble reading this report.
  This can happen with very low-quality photos. Please try again with a
  clearer image." + "Try again" button (returns to `/upload`)
- Still processing after 90 seconds → show "This is taking longer than
  usual. We'll keep trying — you can leave this page and check back later."
  with a "Check later" button that goes to `/dashboard`

Mock completion: since the pipeline isn't wired yet, after 15 seconds of
polling with `status='queued'` or `status='ocr'`, update the report status
to `'complete'` via a direct Supabase client call from the component.
Add `// TODO: remove mock completion — real pipeline will drive status updates`

**3.4 `app/api/reports/route.ts`**:

POST handler:
1. Parse FormData, extract file
2. Validate: file present, type allowed, size ≤ 15MB
3. Get session (anon or authenticated)
4. Create `reports` row with `status='queued'`, `owner_id` (null if anon),
   `report_type='blood'` (default for now)
5. Upload file to intake bucket at path:
   - Authenticated: `{user_id}/{report_id}/{filename}`
   - Anon: `anon/{report_id}/{filename}`
6. Return `{ reportId }` with status 201
7. On any error: return appropriate status with `{ error: message }`.
   Never expose internal error details to the client.

GET handler (status polling):
1. Extract `id` from params
2. Fetch report row
3. Authenticated: check `owner_id = user_id` (403 if mismatch)
4. Anon: allow access if `owner_id IS NULL` (session-only mode)
5. Return `{ status, reportType, createdAt }`

**PHASE 3 TESTS** (`tests/phase3-upload.test.ts`):

Positive:
- Valid PDF (under 15MB) → accepted, report row created, status 'queued'
- Valid JPEG → accepted
- Valid PNG → accepted
- Anon user can create a report (session-only mode, `owner_id` is null)
- Authenticated user report has correct `owner_id`
- Processing stages cycle through all four in order
- Polling detects `status='complete'` and triggers navigation

Negative:
- File over 15MB → 413 from API + clear client error message
- Wrong file type (.docx) → client-side rejection before upload
- POST with no file → 400
- GET with another authenticated user's report ID → 403
- GET with non-existent report ID → 404
- Network error during upload → client shows retry, does not crash

Edge:
- File exactly at 15MB boundary → accepted
- Filename with spaces and special characters → sanitized on upload path
- Concurrent uploads from the same session → both accepted (no collision
  because report ID is UUID)
- Anon user GET on their own anon report (by report ID) → allowed
- Processing component after 90 seconds shows "taking longer" message
- Processing component with `status='failed'` shows calm error not a crash
- PDF where browser cannot determine page count → upload proceeds (server
  validates later)

Gate: all green. Commit.

---

## PHASE 4 — RESULTS PAGE + ERROR/NOT-FOUND PAGES

**4.1 `app/results/[id]/page.tsx`** — server component.

Fetch the report row. If `processing=true` in searchParams OR status is
not 'complete': render the `<ProcessingScreen reportId={id} />` client
component (from Phase 3). If status is 'failed': render calm error.

For 'complete' status: render the analysis. Until the real pipeline exists,
use `MOCK_REPORT_PARAMETERS` and `MOCK_SUMMARY` from `fixtures/mock-report.ts`.
Leave `// TODO: replace mock with real data from analyses table in Day 3`.

**Screen layout (behavioral design — non-negotiable order):**

1. `MedicalDisclaimer` (full variant) — at the very top, before results
2. Overall summary — the FIRST result element:
   Large, prominent. Green check icon + "11 of 14 results within range"
   Then below: amber triangle + "2 results slightly outside your lab's range"
   Then: blue info + "1 result below your lab's range"
   Never red in the summary unless `critical > 0` (then red + urgent callout)
3. Parameter cards — ordered: slightly-outside first, then low/high, then normal
   Each card:
   - Parameter name (heading)
   - Value (large tabular numerals) + unit
   - "Your lab's range: X – Y" (refSource label)
   - Status: color + icon + text label (amber triangle "Slightly outside
     typical range" / green check "Within range" / etc.)
   - One plain-language sentence about what this parameter measures and what
     this value suggests — calm, informational, not alarmist
   - For slightly-outside: "worth a conversation with your doctor, not alarm"
4. "Questions to bring to your doctor" — CLOSES the page (agency ending).
   Serif heading. The three questions from `MOCK_DOCTOR_QUESTIONS`.
   Framed: "Based on these results, you might ask:"
5. MedicalDisclaimer (inline variant) at the very bottom

**Save results banner** (for unauthenticated users only):
Non-intrusive strip at the top (below the disclaimer, above the summary).
"Want to track how your results change? Save takes 30 seconds."
[Sign up] button → `/login?next=/dashboard`
[✕] dismiss button — stores dismissal in sessionStorage so it doesn't
reappear if they scroll. Not a modal. Not blocking. Dismissible.

**4.2 `app/results/[id]/loading.tsx`** — skeleton matching the real layout.
Pulsing brand-green/10 placeholder blocks for summary, cards, and questions.

**4.3 `app/error.tsx`** — global error page. Calm, warm design.
"Something went wrong" heading. "Try again" button (calls `reset()`).
Link back to home. MedicalDisclaimer inline. Matches design system exactly.

**4.4 `app/not-found.tsx`** — 404 page. "Page not found" heading.
Calm copy: "The page you're looking for doesn't exist or has moved."
Link back to home. Matches design system.

**4.5 `app/results/[id]/error.tsx`** — results-specific error.
"We couldn't load this report." Try again + go to dashboard links.

**PHASE 4 TESTS** (`tests/phase4-results.test.ts`):

Positive:
- Results page renders overall summary first (before any parameter cards)
- Summary shows correct counts from mock data (11/14, 2 slightly outside, 1 low)
- MedicalDisclaimer present at top AND bottom
- "Questions for your doctor" section present as the last content section
- All parameter cards have icon + text label (not just color)
- Slightly-outside cards render BEFORE normal cards in the list
- Save results banner renders for unauthenticated mock session
- Save results banner is dismissible (sets sessionStorage key)
- Loading skeleton renders without errors
- Error page renders with "Try again" button

Negative:
- No red color class on any element when `critical = 0` (grep the rendered
  output for red color tokens — expect zero)
- Results page with `status='failed'` renders error state not a crash
- Results page with `status='queued'` renders processing screen not results
- Another user's report → 403 handled gracefully (error.tsx renders)
- Non-existent report ID → not-found.tsx renders

Edge:
- Report with zero parameters → renders gracefully: "We couldn't extract
  any results — please try uploading a clearer image"
- Report with ALL parameters normal → summary says "All 14 results within
  range" with a positive framing — no mention of problems
- Report with a `critical_high` flag → renders with red + "Seek urgent
  medical attention" callout at the very top (overrides normal ordering),
  lifestyle sections suppressed for that parameter
- Report with `urgentCare: true` → urgent callout leads the entire page,
  before even the summary counts

Playwright (mobile 390×844):
- Summary is visible above the fold on mobile without scrolling
- "Questions for your doctor" is visible (requires scroll — that's correct)
- No red elements visible when no critical flags
- MedicalDisclaimer visible at top
- Parameter cards display correctly at 390px width

Gate: all green. Commit.

---

## PHASE 5 — DASHBOARD, FAMILY, SETTINGS PAGES

**5.1 `app/dashboard/page.tsx`** — auth-required.

Read `lib/pricing.ts`. Fetch reports for the current user from Supabase.

Empty state (zero reports):
- Gentle SVG illustration (inline, simple — a timeline with dots in
  brand-green/20, no stock imagery, no emoji)
- Heading: "Your health story starts here." (serif)
- Body: "Upload your first report to begin tracking your results over time."
- Single CTA: "Analyze a report (free)" → `/upload`
- No guilt, no pressure, no "you haven't done anything yet" framing

With data (one or more reports):
- "Upload another report" button top-right
- Timeline list, newest first, grouped by year heading if multiple years
- Each row: date, "Blood report" label, overall summary ("11 of 14 within
  range"), link → `/results/<id>`
- No red in the timeline list (flags are in the results page, not the list)

**5.2 `app/family/page.tsx`** — auth-required.

List family members from `family_members` table. Empty state: "Add a family
member to track their health alongside yours." + Add button.

Add/edit form (inline, not a modal — modals are inaccessible on mobile):
- Label field: text input ("Father", "Ria", etc.)
- Year of birth: number input (year only — label says "Year of birth" not
  "Date of birth"; placeholder "e.g. 1975")
- Sex: select (Male / Female / Prefer not to say)
- Known conditions: multi-select checkbox list using the CONDITION_ALLOWLIST
  from `lib/pipeline/pii-strip.ts` — import and use it directly
- Minor consent: if `currentYear - yearOfBirth < 18`, show a required
  checkbox: "I confirm I have the authority to manage health information
  for this person, and they or their guardian have given consent."
  Must be ticked to save. Amber warning if not ticked.

Delete: "Remove" button per member with a simple "Are you sure?" inline
confirmation (not a modal). Soft deletion via setting a `deleted_at` column
if it exists, else hard delete.

**5.3 `app/settings/page.tsx`** — auth-required. Three sections:

Section 1 — Profile:
Display name (editable), email (read-only, show it grayed), language
preference (select — English only for now, others coming).
Save button with success/error inline feedback.

Section 2 — Your privacy choices:
Shows the three consent purposes with current status (granted/not granted).
For each: a "Change" button.
- If granted: "Withdraw" → shows confirmation: "This will disable [feature].
  Your existing data is kept until you delete your account." Confirm/Cancel.
- If not granted: "Enable" → upserts the consent as granted.
Withdrawal is a soft update (`revoked_at = now()`, `granted = false`).
Never deletes the consent history row.

Section 3 — Delete my account:
Red-framed warning box (the one place red is acceptable in UI — it IS a
destructive action, not a health flag).
"This permanently deletes your account, all reports, and all stored data.
This cannot be undone."
Two-step: enter the word DELETE in a text input, then click "Delete my
account". Both conditions required. On confirm: call a Server Action that
uses the service-role client to cascade-delete the user and all data, then
redirect to `/` with a query param `?deleted=1`. The landing page shows a
one-time calm message when `?deleted=1` is present.

**5.4 `app/settings/billing/page.tsx`** — auth-required.

Fetch `profiles.plan` for current user. Show current plan badge.

For all users: display the three tier cards (from `lib/pricing.ts`).
Current plan is highlighted. Other tiers show "Upgrade" button with
`// TODO: wire Razorpay/MoR payment in Day 4` comment and a message:
"Payment integration coming soon — join the waitlist" with an email input
that writes to a simple `waitlist` table (create it if not in migrations).

No fake payment flows. No fake "upgrade" that pretends to work.

**5.5 Add all new copy to `locales/en.json`**.

**PHASE 5 TESTS** (`tests/phase5-app-pages.test.ts`):

Positive:
- Dashboard empty state renders upload CTA
- Dashboard with mock reports renders timeline with correct grouping
- Family add-member form saves a new row to `family_members`
- Family minor consent checkbox appears for year_of_birth = currentYear - 10
- Settings consent section shows all three purposes
- Settings consent withdrawal updates the row (granted=false, revoked_at set)
- Settings account deletion with correct "DELETE" input triggers cascade
- Billing page shows current plan badge

Negative:
- Dashboard without auth → middleware redirects to login (test the redirect)
- Family page without auth → middleware redirects to login
- Settings page without auth → middleware redirects to login
- Family minor member save WITHOUT minor consent checkbox → blocked with error
- Account deletion with wrong confirmation text ("delete" lowercase, or
  anything other than "DELETE") → blocked, no action taken
- Account deletion cascade: after deletion, zero rows in `profiles`,
  `reports`, `report_parameters`, `analyses`, `user_consents` for that user
  (verify against staging DB)

Edge:
- Dashboard with reports spanning 2 years → two year group headings
- Family member with yearOfBirth = currentYear → minor (age 0 → minor)
- Family member with yearOfBirth = currentYear - 18 → NOT minor (exactly 18)
- Consent withdrawal is idempotent (withdraw twice → no error, same result)
- Settings language dropdown only shows English (others disabled/hidden)
- Billing waitlist email submit → row created, no crash if duplicate email

Gate: all green. Commit.

---

## PHASE 6 — EMAIL SYSTEM

Read `reference/send-email.ts` fully before writing anything.
Port the architecture; adapt the content for this product.

**6.1 `lib/email/send.ts`** — base sender:
- Uses Resend SDK (`import { Resend } from 'resend'`)
- Reads `RESEND_API_KEY` from env
- Sender: `AI HealthLens <noreply@aihealthlens.com>` (placeholder domain)
- Name fallback: `displayName ?? emailPrefix(email) ?? 'there'`
- Try/catch: email failure MUST NOT throw to the caller. Log the error,
  return `{ success: false, error }`. The caller fire-and-forgets.
- Never log the full email body (may contain health context). Log only:
  template name, recipient domain (not full email), and success/failure.

**6.2 `lib/email/base.ts`** — HTML base template function:
`baseTemplate({ preheader, body, year }): string`
- Clean, readable HTML (no heavy CSS frameworks)
- Inline styles only (email clients strip `<style>` tags)
- Paper background `#FAF7F2`, ink text `#1C2B3A`, brand-green `#1F6B4A`
  for headings and CTA buttons
- Brand name from a `brandName` parameter (passed from `lib/brand.ts`)
- CTA button: inline-styled anchor tag, NOT a `<button>`
- Medical disclaimer in the footer of EVERY template — non-negotiable
- Copyright: `© ${year} ${brandName}. All rights reserved.`
- Unsubscribe placeholder: "To manage your email preferences, visit your
  Settings page." with an absolute URL

**6.3 `lib/email/templates/`** — seven templates, each exports
`render(data): { subject: string; html: string }`:

`welcome.ts` — data: `{ name, appUrl }`
Subject: `Welcome to {brand} — your first report is on us`
Body: what the product does (understand, track, prepare), what it does NOT
do (diagnose, treat, replace a doctor), how to get started (CTA: "Analyze
your first report"). Warm, human tone.

`analysis-ready.ts` — data: `{ name, summary, reportUrl, appUrl }`
Subject: `Your results are ready`
Body: the overall summary string (e.g. "11 of 14 results within range"),
a "View your results" CTA button linking to `reportUrl`. NEVER include
individual parameter values or flags in the email — those are in the app.
Include: "Remember, this explanation is informational — discuss any
concerns with your doctor."

`report-saved.ts` — data: `{ name, appUrl }`
Subject: `Your results are being saved`
Body: confirms what's stored, how to withdraw consent, link to Settings.

`plan-upgraded.ts` — data: `{ name, planName, appUrl }`
Subject: `You're now on {brand} {planName}`
Body: confirms new plan, 2–3 bullets of what's now available, "Go to
your dashboard" CTA. No mention of price in the email.

`plan-cancelled.ts` — data: `{ name, accessUntil, appUrl }`
Subject: `Your subscription has been cancelled`
Body: access continues until `accessUntil` date, data retained until
they choose to delete it, can resubscribe anytime. Zero guilt copy.
One sentence max on resubscribing — not promotional.

`retest-reminder.ts` — data: `{ name, lastReportDate, appUrl }`
Subject: `Time for a check-up?`
Body: "It's been a while since your last report on {lastReportDate}.
Regular testing helps you spot changes early." CTA: "Upload a report".
Gentle. Not pushy. Not alarming.

`account-deleted.ts` — data: `{ name }`
Subject: `Your {brand} account has been deleted`
Body: "Your account and all associated data have been permanently deleted.
You will not receive any further emails from us." Short. Factual. No drama.
No CTA. No "we'll miss you". No resubscribe link.

**6.4 `app/api/email/send/route.ts`** — internal POST endpoint:
Validates `x-internal-secret` header against `INTERNAL_API_SECRET`.
If missing or wrong: 401.
Body: `{ template: string, to: string, data: object }`
Routes to the correct template, calls `send()`. Returns `{ success }`.
Rate limit: max 10 calls per minute per recipient (simple in-memory map
for now — `// TODO: move to Redis/KV in production`).

**6.5** Wire welcome email in `app/auth/callback/route.ts` for new users:
After detecting a new user, call the internal email endpoint
fire-and-forget (wrapped in a non-awaited fetch). The redirect must not
wait for the email.

**PHASE 6 TESTS** (`tests/phase6-email.test.ts`, vitest):

Positive:
- Each of the 7 templates renders without throwing when given valid data
- All 7 templates contain the medical disclaimer text
- All 7 templates contain the brand name (not hardcoded — from the data param)
- All 7 templates use absolute URLs (no `href="/"` or `href="/settings"`)
- All 7 templates contain the current year via `new Date().getFullYear()`
- `analysis-ready` template does NOT contain any parameter names or values
  (grep the rendered HTML for "mg/dL", "g/dL", "Hemoglobin", "LDL" → zero)
- `account-deleted` template does NOT contain a CTA button or resubscribe link
- Name fallback: no `displayName` → email prefix used; email `a@b.com` →
  "a" used; neither present → "there" used
- `send()` with missing RESEND_API_KEY returns `{ success: false }`, not throw
- `send()` network failure returns `{ success: false }`, not throw

Negative:
- Internal API route without the secret header → 401
- Internal API route with wrong secret → 401
- Internal API route with unknown template name → 400

Edge:
- Display name with HTML special chars (`<script>`, `&amp;`) → escaped safely
  in template (no XSS in email HTML)
- Email address with unusual but valid format → handled gracefully
- All 7 templates: grep for hardcoded "AI HealthLens" string → zero hits
  (brand name must come through the data parameter)
- `plan-cancelled` template: grep for promotional/guilt language patterns
  ("miss you", "come back", "don't go") → zero hits

Gate: all green. Commit.

---

## PHASE 7 — AI MODEL ROUTER + PROVIDER STUBS

**7.1 `lib/ai/router.ts`**:
```ts
export type ModelTier = 'gemini-flash' | 'gemini-pro' | 'openai-mini';
export interface RouteDecision { model: ModelTier; reason: string; }
export function routeModel(
  avgConfidence: number,
  failedModels: ModelTier[] = []
): RouteDecision
```
Logic:
- If `avgConfidence` is not finite or negative → treat as 0
- If `gemini-flash` not in `failedModels` AND `avgConfidence >= 0.7` → flash
- If `gemini-pro` not in `failedModels` → pro (low confidence OR flash failed)
- If `openai-mini` not in `failedModels` → openai-mini (both Gemini failed)
- If all three failed → throw `new Error('all-models-exhausted')` — the
  caller handles this by setting report status to 'failed'

**7.2 `lib/ai/providers/gemini.ts`**:
- Install `@google/generative-ai` (done in pre-setup)
- Reads `GEMINI_API_KEY`
- Exports `callGemini(prompt: string, model: 'flash'|'pro'): Promise<string>`
- Model strings: `'gemini-1.5-flash-latest'` and `'gemini-1.5-pro-latest'`
- Retry: 2 retries with exponential backoff (1s, 2s) on status 429/500/503
- On final failure after retries: throw with the model name in the error
  so the router knows which model failed
- Test connectivity: make one real API call with prompt "Respond with only
  the word READY" and verify the response. Paste the response as evidence.
- For actual analysis: return a placeholder string with
  `// TODO: wire real analysis prompt in Day 3`
- NEVER log the API key or any health data in logs

**7.3 `lib/ai/providers/openai.ts`**:
- Reads `OPENAI_API_KEY` from env
- If `OPENAI_API_KEY` is undefined or empty: throw
  `new Error('OpenAI not configured — add OPENAI_API_KEY to .dev.vars')`
  with a console.warn (not console.error — this is expected during development)
- Exports `callOpenAI(prompt: string): Promise<string>`
- Add comment: `// TODO: add OPENAI_API_KEY to .dev.vars when available`
- Model: `'gpt-4o-mini'`
- Same retry pattern as Gemini

**7.4 `lib/ai/index.ts`** — orchestrator:
```ts
export async function analyzeReport(
  rows: CandidateRow[],
  ctx: SanitizeInput,
  avgConfidence: number
): Promise<AnalysisOutput>
```
For now: returns mock `AnalysisOutput` built from `MOCK_REPORT_PARAMETERS`.
Records `model_used='mock'`, `tokens_in=0`, `tokens_out=0`, `cost_usd=0`
on the `reports` row. `// TODO: replace with real call in Day 3`

**PHASE 7 TESTS** (`tests/phase7-ai-router.test.ts`):

Positive:
- `routeModel(0.9, [])` → `gemini-flash`
- `routeModel(0.5, [])` → `gemini-pro` (low confidence)
- `routeModel(0.7, [])` → `gemini-flash` (0.7 is NOT below threshold)
- `routeModel(0.9, ['gemini-flash'])` → `gemini-pro` (flash failed)
- `routeModel(0.9, ['gemini-flash', 'gemini-pro'])` → `openai-mini`
- Gemini connectivity test: real API call returns 'READY' (paste evidence)

Negative:
- `routeModel(0.9, ['gemini-flash', 'gemini-pro', 'openai-mini'])` → throws
  'all-models-exhausted'
- OpenAI provider with missing key → throws the expected error (not silent)
- GEMINI_API_KEY never appears in any log output (test with mock logger)

Edge:
- `routeModel(NaN, [])` → `gemini-pro` (treats NaN as low confidence)
- `routeModel(-1, [])` → `gemini-pro` (negative treated as low confidence)
- `routeModel(0, [])` → `gemini-pro`
- `routeModel(1, [])` → `gemini-flash`
- `routeModel(0.6999, [])` → `gemini-pro` (just below threshold)
- `routeModel(0.7001, [])` → `gemini-flash` (just above threshold)

Gate: all green. Gemini connectivity proven with pasted evidence. Commit.

---

## PHASE 8 — FULL SWEEP, REGRESSION, DEPLOY

**8.1 Full test sequence** — run in order, fix any regression before proceeding:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii
npm run verify:content
npm run verify:rls
npm run test:e2e
npm run build
```

Every suite must be green. `verify:pii` and `verify:rls` must show the same
pass counts as Night 1 — they must not be degraded by anything built today.
`verify:content` must show 0/0 banned marketing terms across ALL pages
including all new auth and app pages. Build must be clean.

If any suite is not green: fix, rerun that suite, then rerun the full
sequence from the top. Do not proceed until all pass simultaneously.

**8.2** Update `PROJECT_CONTEXT.md`:
- Day 2 architecture decisions: auth pattern (Supabase SSR + Google OAuth +
  magic link), profiles trigger, intake bucket, email system (7 templates,
  Resend), model router (Gemini primary + OpenAI placeholder)
- New numbered lessons from any real failures encountered today
- Updated runbook: add new npm scripts, note `INTERNAL_API_SECRET` and
  `NEXT_PUBLIC_APP_URL` as required env vars
- Updated open items: OpenAI key pending, real pipeline pending Day 3,
  Razorpay/MoR pending Day 4
- Remove any open items that were resolved today

**8.3** Update `.dev.vars.example` — add all new keys (no values):
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_APP_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GEMINI_API_KEY=
RESEND_API_KEY=
INTERNAL_API_SECRET=
OPENAI_API_KEY=
```

**8.4** Deploy:
```bash
npm run cf:build && npm run cf:deploy
```
Verify the deployed URL returns HTTP 200. Test the homepage renders.
Test `/login` renders. Test `/upload` renders without auth.
Paste evidence.

**8.5** Write `DAY2_REPORT.md` at repo root. Format:

```
# AI HealthLens — Day 2 Report

Deployed: https://aihealthlens.usdvisionai.workers.dev
Branch: develop

## Phases
| Phase | Built | Tests | Result |
|-------|-------|-------|--------|
| 1 Supabase helpers + middleware | ... | n/n | ✅/⚠️ |
...

## Test summary
- Vitest: n/n
- verify:pii: 22/22 + canary (unchanged from Night 1)
- verify:content: 0/0 banned terms
- verify:rls: n/n (unchanged from Night 1)
- Playwright: n/n
- Build: clean

## Gemini connectivity
[paste the 'READY' response here]

## Lessons (new today)
1. ...

## Open items
- Day 3: wire real Document AI OCR pipeline (needs service account JSON key)
- Day 3: wire real Gemini analysis prompt
- Day 3: replace mock completion in processing screen
- Day 4: Razorpay + MoR payment integration
- Later: OPENAI_API_KEY for fallback
- Later: Playwright added to CI
```

**8.6** Final commit and push. Print `DAY2_REPORT.md` as the last output.

---

## LAUNCH COMMAND

From inside `~/Development/ai-healthlens` with `.dev.vars` fully populated:

```bash
caffeinate -is claude --dangerously-skip-permissions
```

Then paste: `Read prompts/DAY2.md carefully and execute it completely,
starting from PRE-SESSION SETUP through Phase 8. Do not ask for approval.`
