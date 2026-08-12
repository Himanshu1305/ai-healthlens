# AI HealthLens — Night 1 Report

**Date:** 2026-08-12 → 2026-08-13
**Branch:** `develop` · **Deployed:** https://aihealthlens.usdvisionai.workers.dev (HTTP 200)
**Stack:** Next.js 15 (App Router, TS, Tailwind v4, shadcn/ui) → Cloudflare Workers via
`@opennextjs/cloudflare`; Supabase (live).

> **Safety reminder:** the safety layer (`lib/pipeline/pii-strip.ts`,
> `scrub.ts`, `flagging.ts`) **awaits human review before Night 2 wires any AI
> call.** No external AI/OCR was used tonight — everything is deterministic and
> offline-testable.

---

## Phase summary

| Phase | What was built | Test gate | Result |
| ----- | -------------- | --------- | ------ |
| **1 — Foundation** | Next 15 scaffold (src-less), OpenNext CF adapter (`wrangler.toml`, `open-next.config.ts`, CF image loader), next-intl (en, no URL routing), `lib/brand` · `lib/types` · `lib/region`, design tokens (warm paper palette, Fraunces + Source Sans 3, WCAG-AA verified), `docs/DESIGN-SYSTEM.md`, `PROJECT_CONTEXT.md`, folder skeleton, CI (lint+typecheck+test) | build clean · dev renders styled shell · trivial vitest · deploy | ✅ + **deployed** |
| **2 — Database** | 9 numbered migrations (RLS inline per table): profiles (+guard trigger, auto-profile), family_members (YEAR-only, derived is_minor), consent, dictionary, reports/report_parameters/analyses/ocr_snapshots, vault, chat, billing (webhook service-role-only), compliance (append-only audit_log, deletion_requests). Cascade-from-profiles erasure. Seed (10 params/38 synonyms). | apply migrations · seed · `verify-rls` live | ✅ **7/7 RLS** |
| **3 — Safety** | `flagging` (deterministic), `pii-strip` (allowlist constructor), `scrub` (narrative redactor), 22 adversarial fixtures + manifest + canary, `verify-pii` gauntlet | `vitest` + `verify-pii` 22/22 + canary | ✅ **50 tests, 22/22, canary caught** |
| **4 — Public pages** | `MedicalDisclaimer`, landing (anxious-scanner, no red), `/pricing` (INR+USD, no dark patterns), `/security`, 5 legal pages (from `content/legal/*.md`), `verify-content`, Playwright smoke | build · `verify-content` 0 hits · Playwright | ✅ **19/19 e2e, 0/0 content** |
| **5 — Full sweep** | Ran every gate in sequence; updated docs; this report | all simultaneously green | ✅ |

---

## Test counts (final sweep)

| Suite | Pass / Total | Command |
| ----- | ------------ | ------- |
| Vitest (unit) | **50 / 50** | `npm test` |
| PII gauntlet | **22 / 22** clean + canary caught | `npm run verify:pii` |
| Content guardrails | **0 / 0** hits (banned terms + off-palette hex) | `npm run verify:content` |
| RLS (live Supabase) | **7 / 7** assertions | `npm run verify:rls` |
| Playwright (e2e) | **19 / 19** | `npm run test:e2e` |
| Build | **12 routes** prerendered | `npm run build` |
| Lint / Typecheck | clean | `npm run lint` · `npm run typecheck` |

### Evidence snippets

```
# vitest
 Test Files  4 passed (4)      Tests  50 passed (50)

# verify-pii
22/22 fixtures clean
canary correctly detected (bypass path leaked 15 tokens)
RESULT: PASS ✅

# verify-content
banned-term hits: 0 · off-palette hex hits: 0 · RESULT: PASS ✅

# verify-rls (live)
PASS N1 B sees zero of A's reports · PASS N2 B cannot insert report owned by A
PASS N3 A cannot change own plan (guard) · PASS N4/N5 audit_log append-only
7/7 assertions passed

# playwright
19 passed (16.9s)

# opennext deploy
Deployed aihealthlens → https://aihealthlens.usdvisionai.workers.dev  (HTTP 200)
```

---

## Numbered lessons (from real failures)

1. **`SECURITY DEFINER` masks `current_user`** — the plan-guard trigger silently
   passed until made `SECURITY INVOKER`. Caught by `verify-rls` N3.
2. **Playwright `reuseExistingServer` reused a stale :3000 server** → false 404s
   / missing copy. Fixed with `reuseExistingServer: false`.

---

## Open items (morning debugging list)

- **Cloudflare bindings pending provisioning.** KV (incremental cache), R2, and
  Queue `report-pipeline` are commented placeholders in `wrangler.toml`. KV is
  free; R2 + Queues need the paid Workers plan. Base worker deploys without them.
- **Playwright not in CI** (browser install + build cost). Runs locally.
- **Full 150-parameter dictionary + cited reference ranges** deferred to Night 2+;
  10 real parameters seeded tonight as the upsert structure.

No test failure survived 5 fix attempts — nothing logged as unresolved.

---

## Before Night 2 (gates)

1. Review `lib/pipeline/pii-strip.ts` + `scrub.ts` + the 22/22 `verify-pii`
   output — **safety-critical human review before any AI consumes this.**
2. Google Cloud service account (Document AI) + Anthropic API key.
3. First 10 hand-labeled sample reports → then write the Night 2 OCR pipeline +
   extraction-accuracy harness.

## Commits

One commit per milestone on `develop` (phase-1 foundation, phase-1 deploy,
phase-2 schema+RLS, phase-3 safety, phase-4 public pages, phase-5 report).
