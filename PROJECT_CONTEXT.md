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

## Numbered lessons

_(empty — populated from real failures as they occur)_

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

_(populated during the night — failures logged after 5 fix attempts, pending
credentials, pending resource provisioning, etc.)_
