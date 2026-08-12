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

## Runbook

**Secrets:** local dev reads `.dev.vars` (gitignored). Keys:
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`SUPABASE_DB_URL`. Template: `.dev.vars.example`.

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

**Deploy (Cloudflare):**

| Command             | Purpose                        |
| ------------------- | ------------------------------ |
| `npm run cf:build`  | OpenNext build for Workers     |
| `npm run cf:deploy` | Deploy to `*.workers.dev`      |

Deployed URL: **https://aihealthlens.usdvisionai.workers.dev** (OpenNext →
Cloudflare Workers, Night 1, verified HTTP 200). Redeploy with
`npm run cf:build && npm run cf:deploy` (wrangler authenticated as
usdvisionai@gmail.com).

## Open items

- **Cloudflare bindings pending provisioning.** `wrangler.toml` declares KV
  (incremental cache), R2, and Queue `report-pipeline` as commented placeholders.
  KV is free to create; R2 + Queues need the paid Workers plan. The base worker
  is deployed without them. Provision → uncomment → wire in `open-next.config.ts`.
- **Playwright is not in CI** (kept out to avoid browser install + build cost in
  CI). It runs locally via `npm run test:e2e`. Add a dedicated e2e job later.
- **Full 150-parameter dictionary + cited reference ranges** is deferred (Night 2+);
  10 real parameters seeded as the upsert structure tonight.
- No test failures logged after 5 attempts — all Phase 1–5 gates green.
