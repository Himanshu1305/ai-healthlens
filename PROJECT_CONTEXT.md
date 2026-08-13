# PROJECT_CONTEXT.md — AI HealthLens

> **Standing rules.** Read this before any diagnosis, or any prompt that touches
> documented architecture. Update it after every session and after every
> architectural change. This is the single canonical doc.

## Product summary

AI HealthLens helps people **understand their lab reports** without a medical
degree: it reads a report, checks each value against the lab's own reference
range, and returns a plain-language explanation plus questions to bring to a
doctor. It is **informational only — not diagnosis**. Identity never reaches the
AI; originals are deleted within seconds unless the user opts into an encrypted
vault.

## Architecture decisions (log)

_Night 1 (2026-08-12):_

1. **Next.js 15** (not 16). create-next-app installed 16; pinned to `^15` for
   `@opennextjs/cloudflare` compatibility (OpenNext targets Next 14/15).
2. **Tailwind v4** (CSS-first). Design tokens live in `app/globals.css` under
   `@theme`, not a `tailwind.config.ts`. This IS the Tailwind config in v4.
3. **next-intl without URL routing.** Single locale (`en`), clean URLs
   (`/pricing`, not `/en/pricing`). Copy is authored as message keys in
   `locales/en.json`; locale-prefixed routing can be layered on later without
   changing how copy is written. Locale ≠ region (`lib/region.ts`).
4. **shadcn/ui, retuned.** `components.json` + `components/ui/*`, themed to the
   botanical-green brand. Default shadcn purple removed. Button avoids Radix Slot
   to keep the dependency surface small.
5. **Self-hosted fonts via `next/font`** (Fraunces + Source Sans 3). Build-time
   inlined subsets = no runtime Google requests. Inter is banned.
6. **Cloudflare deploy = OpenNext.** `wrangler.toml` + `open-next.config.ts`.
   KV (incremental cache) / R2 / Queue `report-pipeline` are authored as
   **commented placeholders** so the base worker deploys without provisioned
   (paid) resources. Custom passthrough image loader (`lib/image-loader.ts`)
   because Workers can't run the default Next optimizer.
7. **Brand identity is centralized** in `lib/brand.ts` — the only place the
   product name/URL may live.
8. **Core types are frozen by name** in `lib/types.ts` — extend, never rename;
   DB check constraints and the safety layer mirror these strings.
9. **Safety layer is an allowlist CONSTRUCTOR, not a scrubber.**
   `buildSanitizedContext` emits only enums, numbers, and canonical tokens from
   allowlists — there is no code path that echoes a raw OCR string. Unrecognized
   parameter names are dropped; PII-shaped values are dropped; units are
   sanitized. `scrub.ts` is defense-in-depth for future narrative text. The
   `verify-pii` gauntlet (22 adversarial fixtures + a canary proving the harness
   can catch leaks) gates this. **Awaits human review before any AI call.**
10. **next-intl without URL routing; copy = message keys.** All user-facing copy
    lives in `locales/en.json`; the product name is interpolated via a `{brand}`
    placeholder so `lib/brand.ts` stays the only home of the name. Legal long-form
    lives in `content/legal/*.md`, rendered by a tiny dependency-free renderer
    (`lib/markdown.tsx`) at build time (static prerender → works on Workers).
11. **Pricing tiers are constants** in `lib/pricing.ts` (INR + USD). Page chrome
    is i18n; tier feature lists are the constants. No dark patterns; safety is
    never paywalled.

_Day 2 (2026-08-13):_

12. **Auth = Supabase SSR** (`@supabase/ssr`). Browser + server + middleware
    clients (`lib/supabase/*`); all cookie ops wrapped in try/catch for the
    Workers runtime. Middleware refreshes the session and gates
    `/dashboard /family /settings*`; open-redirect guard (`lib/auth/redirect`);
    `/api` excluded from the matcher (own auth + large upload bodies).
13. **Sign-in methods:** ~~Google OAuth + email magic link + password~~ →
    **email + password only** (see Fixes, 2026-08-13). New users are detected in
    `app/auth/callback` via a profiles row (created by the `handle_new_user`
    trigger) and sent through `/consent`. The callback route is retained but
    dormant (only OAuth/magic-link email links hit it).
14. **Consent (DPDP):** per-purpose, never pre-ticked, `analysis` required;
    idempotent upsert on a unique `(user_id, consent_version_id)` index (added
    via `scripts/create-consent-constraint.sql`; migrations are frozen).
15. **Auth-aware header is a CLIENT island** (`AuthNav`) so the shared layout
    stays static-friendly — a server-side session read in the layout would make
    every page dynamic and break the legal pages' build-time file reads on Workers.
16. **Uploads:** private `intake` Storage bucket (15MB, pdf/jpeg/png), server-side
    upload via the service role; `reports` created with `owner_id` null for anon
    (session mode). Narrated processing screen mock-completes (Day-3 TODO).
17. **Results page uses mock analysis data** (`fixtures/mock-report.ts`) — the
    single source shared by the page and tests. Summary/ordering logic is pure
    (`lib/results/summary.ts`). Real analyses table wiring is Day 3.
18. **Email = Resend**, 7 templates (`lib/email/templates/*`) via a base template;
    disclaimer in every footer; brand only via the data param; internal
    `/api/email/send` guarded by `INTERNAL_API_SECRET` + rate limit.
19. **AI router + provider stubs** (`lib/ai/*`): Gemini primary (flash/pro),
    OpenAI fallback (fetch, key pending). `analyzeReport` returns mock output;
    real prompt is Day 3.

_Fixes (2026-08-13, post-Day-2):_

20. **Auth simplified to email + password only.** Removed Google OAuth
    (`signInWithGoogle` + button/icon) and the email magic link (`sendMagicLink`
    + check-email UI + password-collapse toggle). The password form is now the
    primary, always-visible sign-in method.
21. **Legal copy is BUNDLED, not read from the filesystem.** Moved
    `content/legal/*.md` into `content/legal/content.ts` (`LEGAL_MARKDOWN`); the
    `.md` files are deleted and this TS module is the single source of truth.
    Fixes the deployed 500s — `readFileSync(process.cwd()/…)` has no filesystem
    on Cloudflare Workers at request time.
22. **No PDF page limit.** Removed the client-side 10-page check
    (`pdfPageCount` / `MAX_PDF_PAGES`); size + MIME limits still apply.
23. **Flagging only flags out-of-range values.** `computeFlag` no longer marks
    in-range values borderline; a value within `[refLow, refHigh]` (inclusive) is
    always `normal`. Borderline/low/high apply only OUTSIDE the range; critical
    still wins; malformed/non-finite → `unparsed`. (Supersedes the "frozen
    flagging" note in decision #9 — this was an explicit, reviewed change.)

_Day 3 pages (2026-08-14):_

24. **Field encryption** (`lib/crypto/fields.ts`): AES-256-GCM, format
    `v1:<iv>:<tag>:<ciphertext>`, key from `FIELD_ENCRYPTION_KEY` (read at call
    time). Columns to encrypt at pipeline write-time (Day 4): `report_parameters.
    raw_value`, `family_members.known_conditions`. Never logs key/plaintext.
25. **Auth completeness:** explicit `/signup` (Supabase `signUp` + email confirm
    → `/auth/callback`), password reset (`/reset-password` → `/reset-password/
    callback` route exchanges the recovery code → `/reset-password/confirm`).
    Login gained Forgot-password + Sign-up links + a reset-success message.
    `password-reset` email template omits the medical disclaimer (security email);
    `lib/email/base` gained a `showDisclaimer` flag.
26. **`(app)` route group:** `app/(app)/` pass-through layout; dashboard, family,
    settings, upload, results, consent moved under it (route-group parens don't
    change URLs; middleware/PROTECTED_PATHS unchanged).
27. **SEO foundation:** `app/sitemap.ts`, `app/robots.ts` (welcomes Googlebot +
    GPTBot/ClaudeBot/PerplexityBot; disallows private), `public/llms.txt`,
    `public/og-default.svg`. `lib/parameters/catalog.ts` mirrors the frozen
    PARAM_ALLOWLIST (slugs). Auth/upload pages are `noindex`.
28. **Content = TypeScript bundles (no filesystem — Lesson #7).**
    `content/learn/{categories,articles}.ts` and `content/parameters/data.ts`
    hold content as bundled TS (HTML strings). Articles carry `reviewed: false`
    + a visible amber "Draft — pending review" banner until founder review.
29. **Interlinking:** `lib/results/article-links.ts` +
    `lib/results/parameter-page-links.ts`. Results → parameter pages + "Related
    reading" (≤3, none for normal); parameter pages → `/upload`. Links carry no
    user/report identifiers.
30. **Admin dictionary UI:** `/admin` (admin-only via `profiles.plan = 'admin'`,
    403 otherwise), dictionary + ranges + review-queue placeholder. `/admin` added
    to PROTECTED_PATHS. The `profiles` plan CHECK was widened to include `'admin'`
    via `scripts/allow-admin-plan.sql` (migrations frozen).
31. **`/how-it-works`** standalone, indexable page with FAQPage JSON-LD; the
    header "How it works" link now targets it (the homepage `#how-it-works`
    section id and footer anchor are unchanged).

## Numbered lessons

1. **`SECURITY DEFINER` masks `current_user`.** A trigger meant to distinguish
   the caller's role (service_role vs authenticated) must be **SECURITY INVOKER**
   (the default). Under `SECURITY DEFINER`, `current_user` becomes the function
   owner (`postgres`), so a role-allowlist check silently always passes.
   Caught by `verify-rls` N3 (own-plan update wasn't blocked). Fix: drop
   `security definer` from `guard_premium_columns`. Functions that read
   `auth.uid()` (e.g. `owns_report`) are unaffected — `auth.uid()` reads the JWT
   claim regardless of the security context.
2. **Playwright `reuseExistingServer` reuses a STALE server.** With
   `reuseExistingServer: true` (the `!CI` default), a leftover `next start` on
   :3000 from a prior/older build is reused, so the suite tests stale HTML and
   fails confusingly (404s on new routes, missing new copy). Fix: set
   `reuseExistingServer: false` so Playwright always builds + starts fresh. When
   debugging e2e failures, first confirm which build is actually being served.
3. **Playwright cold-start contention** — with 4 workers hammering a just-started
   server, the first navigation per worker times out (~30s), even on static
   pages. Fix: `workers: 2`, `retries: 1`, and longer timeouts. Retries absorb
   the cold-start flake without weakening assertions.
4. **Gemini `gemini-1.5-*-latest` ids are retired** on the v1beta API (404). Use
   the version-agnostic aliases `gemini-flash-latest` / `gemini-pro-latest`;
   query `.../v1beta/models?key=` to see what a key can actually call.
5. **Async server components can't render inside a client error boundary.**
   `MedicalDisclaimer` is an async RSC; `error.tsx` is `'use client'`. Inline the
   shared i18n disclaimer key there instead of rendering the component.
6. **Next 15 `searchParams`/`params` are Promises** in pages/route handlers —
   must be awaited.
7. **No runtime filesystem on Cloudflare Workers.** `readFileSync(process.cwd()/…)`
   inside a route/component 500s on the deployed site even when the page looks
   "static" — bundle file content as a TS module instead (see decision #21).
8. **`.dev.vars` can accumulate duplicate keys.** `export VAR=$(grep '^KEY=' …
   | cut -d= -f2-)` then returns multiple newline-joined values, inlining garbage
   into the client bundle at `cf:build`. Use `grep -m1` (first occurrence) when
   exporting `NEXT_PUBLIC_*` for the OpenNext build; `loadDevVars` already
   first-wins, so scripts/tests are unaffected.
9. **Frozen-table CHECK constraints block new enum values.** `profiles.plan`
   only allowed `free/pro/unlimited`, so setting `'admin'` silently failed the
   `profiles_plan_check` constraint (update affected 0 rows). Widen via a
   post-migration script (`scripts/allow-admin-plan.sql`), not by editing frozen
   migrations. When a service-role write "does nothing," check for a CHECK/where
   mismatch before assuming an RLS/permission issue.
10. **vitest (node env) cannot import `.tsx` pages** — the JSX transform errors.
    Test pure logic, server actions, and route/data modules (`.ts`) in vitest;
    test page rendering + redirects via Playwright. (Applies to metadata exports
    that live inside a page.tsx too — assert `noindex` via the rendered meta tag.)

## Runbook

**Secrets:** local dev reads `.dev.vars` (gitignored). Full key list in
`.dev.vars.example`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL` (required), `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY`, `RESEND_API_KEY`,
`INTERNAL_API_SECRET` (required, generate with `openssl`/node crypto),
`FIELD_ENCRYPTION_KEY` (required, 32-byte hex — field encryption),
`OPENAI_API_KEY` (pending). Production `NEXT_PUBLIC_*` come from `wrangler.toml`
`[vars]` + `wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY`;
`FIELD_ENCRYPTION_KEY` is set via `wrangler secret put FIELD_ENCRYPTION_KEY`.

**Dev / build:**

| Command                 | Purpose                                   |
| ----------------------- | ----------------------------------------- |
| `npm run dev`           | Next dev server (localhost:3000)          |
| `npm run build`         | Production build                          |
| `npm run start`         | Serve production build                    |
| `npm run lint`          | ESLint                                    |
| `npm run typecheck`     | `tsc --noEmit`                            |

**Test / verify:**

| Command                  | Purpose                                  |
| ------------------------ | ---------------------------------------- |
| `npm test`               | Vitest unit tests                        |
| `npm run test:e2e`       | Playwright public-page smoke             |
| `npm run verify:pii`     | PII gauntlet over fixtures (Phase 3)     |
| `npm run verify:content` | Banned-terms + off-palette scan (Phase 4)|
| `npm run verify:rls`     | Live Supabase RLS positive/negative test |
| `npm run seed:dictionary`| Seed the parameter dictionary            |
| `tsx scripts/apply-migrations.ts` | Apply migrations (RESET=1 to reset)|
| `tsx scripts/gen-fixtures.ts` | Regenerate PII fixtures + manifest   |
| `tsx scripts/apply-trigger.ts` | Apply the profiles trigger          |
| `tsx scripts/apply-sql.ts <f>` | Apply a post-migration SQL file      |
| `tsx scripts/create-buckets.ts` | Create the intake Storage bucket    |
| `tsx scripts/gemini-check.ts`  | Prove Gemini connectivity            |

**Deploy (Cloudflare):**

| Command             | Purpose                        |
| ------------------- | ------------------------------ |
| `npm run cf:build`  | OpenNext build for Workers     |
| `npm run cf:deploy` | Deploy to `*.workers.dev`      |

Deployed URL: **https://aihealthlens.usdvisionai.workers.dev** (OpenNext →
Cloudflare Workers; post-Day-2 fixes verified HTTP 200 on all pages incl. legal).
Redeploy: export single-value `NEXT_PUBLIC_*` (use `grep -m1` — `.dev.vars` may
have duplicates) with `NEXT_PUBLIC_APP_URL` = the workers.dev URL, then
`npm run cf:build && npm run cf:deploy` (wrangler = usdvisionai@gmail.com). Edge
cache can serve stale responses for a minute post-deploy; cache-bust to confirm.

## Open items

- **Cloudflare bindings pending provisioning.** `wrangler.toml` declares KV
  (incremental cache), R2, and Queue `report-pipeline` as commented placeholders.
  KV is free to create; R2 + Queues need the paid Workers plan. The base worker
  is deployed without them. Provision → uncomment → wire in `open-next.config.ts`.
- **Playwright is not in CI** (kept out to avoid browser install + build cost in
  CI). It runs locally via `npm run test:e2e`. Add a dedicated e2e job later.
- **Full 150-parameter dictionary + cited reference ranges** is deferred;
  10 real parameters seeded as the upsert structure.
- **Day 3 pages: DONE** — field encryption lib, signup + password reset, `(app)`
  route group, SEO (sitemap/robots/llms/OG), 5 learn articles, 22 parameter pages,
  interlinking, admin dictionary UI, `/how-it-works`.
- **Founder review queue:** 5 articles are `reviewed: false` (show a draft banner)
  and need review before being marked `reviewed: true` — see DAY3_PAGES_REPORT.md.
- **Field encryption is built but not yet wired** into the pipeline write path
  (Day 4): encrypt `report_parameters.raw_value` + `family_members.known_conditions`
  on write; decrypt on read.
- **Core pipeline (was "Day 3", now Day 4):** real Document AI OCR (needs a
  service-account JSON key); real Gemini analysis prompt; replace mock completion
  in the processing screen; replace `fixtures/mock-report` on the results page with
  the `analyses` table; wire `analysis-ready`/`report-saved` emails.
- **Payments:** Razorpay + merchant-of-record (billing waitlist is the stub).
- **Later:** `OPENAI_API_KEY` for the fallback provider; add Playwright to CI.
- **Deferred (frozen-file conflict):** the `/?deleted=1` landing confirmation banner
  (5.3) was not added — `app/(marketing)/page.tsx` is frozen. Deletion redirects to
  `/?deleted=1` and signs the user out; a confirmation email is planned (Day 3).
- No test failure survived 5 attempts — all Day 1–2 gates green.

_Day 3 (2026-08-14):_

- **External blocker — Gemini API credits depleted.** `tests/phase7-ai-router.test.ts`
  → "Gemini connectivity (live)" fails with `429 … prepayment credits are depleted`.
  This is a billing/quota issue on the `GEMINI_API_KEY` account, NOT a code
  regression (the retry logic works; the "key never logged" security assertion is
  unaffected). Test left intact per protocol (not weakened/skipped). `npm test`
  therefore reports 1 failing / N passing until the account is topped up. All
  Day-3 code gates (crypto, auth, SEO, content, linking, admin) are green.
