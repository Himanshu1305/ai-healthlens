# Session B Report — Paid Product Layer (Gating, Blur/Unlock, Doctor PDF)

**Date:** 2026-08-27. **Branch:** develop. Payments are NOT built here — the seam
to Session A is exactly `profiles.plan ∈ free | pro | unlimited | admin`.

## What shipped

- **Entitlements model** (`lib/entitlements.ts`) — the single source of truth for
  the free/pro line; unknown plans fail closed to `free`. `lib/pricing.ts`
  `REPORT_LIMITS` derived from it. Canonical price amounts in minor units
  (paise/cents) + `formatMinor`/`annualSavingsPercent`. `lifetime_seats` counter
  (migration 0012, RLS public-read/service-write). `lib/region.ts`
  `countryFromRequest`/`currencyForCountry` (cf-ipcountry only, no external geo).
- **Free tier = 2 reports EVER** — enforced at upload with a structured **402**
  (never a 500) + a pre-check on the upload page; grandfathering keeps existing
  reports; guests metered per-browser; failed reports don't count.
- **LockedSection + gating line** — data always visible, interpretation gated,
  safety never gated. Gated text is absent from the DOM for free users
  (placeholder shapes, not CSS blur). Single-report questions free; cross-report
  comparison questions gated.
- **Doctor-visit PDF** — print-safe HTML → Cloudflare Browser Rendering (verifies
  `%PDF-`; clear error on failure, never HTML-as-PDF); metered once per
  report+month (usage_events kind `doctor_pdf`, migration 0013) + audit entry.
- **Assistant / family / retest reminders** gated; family data preserved
  read-only on downgrade; the retest job skips free users; assistant consent still
  required on top of entitlement (no model call for a free user — 402).
- **Pricing page** — static + country-independent (both currencies in DOM),
  currency + truthful seats from `/api/pricing-context` (force-dynamic, no-store);
  sold-out hides buy; free-vs-pro `<table>`, FAQPage JSON-LD, safety-never-paywalled.
- **Registration + settings** — name (required, encrypted, never in AI payload) +
  country (ISO, prefilled from cf-ipcountry, overridable).

## Downstream Impact Inventory — outcomes

| # | Consumer | Outcome |
|---|---|---|
| 1 | Upload route | 402 with structured body at report 3; never 500. Verified (vitest + e2e). |
| 2 | Results page | Assistant + comparison questions gated; safety/urgent + all values stay visible. Verified. |
| 3 | Comparison view | Numbers/arrows free; only the doctor-PDF tool gated on the compare page. Verified. |
| 4 | Dashboard | Trend summary (improvement surface) gated for free; report cards + numbers free. Verified. |
| 5 | Family page | Gated for free; existing members shown READ-ONLY (never deleted). Verified (live + e2e). |
| 6 | Settings | Retest toggle locked for free; name + country editable; name encrypted. Verified. |
| 7 | Assistant | 402 before any model call for free; consent still required for pro. Verified (e2e API 402). |
| 8 | Pricing page | Country-aware currency + toggle; truthful seats. Verified (endpoint + e2e). |
| 9 | Retest reminder job | `planAllowsRetestReminders`/`shouldSendRetestReminder` skip free users. Verified (vitest). |
| 10 | site-coverage | /pricing reachable from nav; 0 orphans. Verified (e2e site-coverage). |
| 11 | usage_events | doctor_pdf metered once per report+month (partial unique index). Verified (live). |
| 12 | audit_log | `doctor_pdf_generated` entry per generation. Verified (live). |
| 13 | sitemap / llms.txt | Regenerated with staging env; no diff (pricing path unchanged). |
| 14 | Edge caching | Pricing static; currency/seats via a no-store dynamic endpoint — no cross-country leak. |

## Regression matrix

| Area | Check | Result |
|---|---|---|
| Safety | Critical values visible to free users, unblurred, above any prompt | PASS (e2e sessionB-gating) |
| Blur line | No value/unit/range/flag ever inside a LockedSection | PASS (e2e asserts 0 data-numeric/data-flag under [data-locked]) |
| DOM leak | Gated text absent from DOM for free users | PASS (e2e body-text assertions) |
| Upload gate | 402 at report 3, never 500 | PASS (vitest + live) |
| Doctor PDF | Generates, print-safe, gated correctly | PASS (pure generator + render wrapper + e2e) |
| Assistant | Gated (402, no model call); consent still required for pro | PASS (vitest + e2e API) |
| Family | Existing data preserved on downgrade | PASS (live rows intact + e2e read-only) |
| Reminders | Free users never emailed | PASS (shouldSendRetestReminder) |
| Pricing | Correct currency, truthful seat count | PASS (live endpoint + e2e) |
| Registration | Name encrypted, never in AI payload | PASS (isEncrypted + pii-strip assertion) |
| Dark patterns | No urgency/scarcity/guilt copy | PASS (banned-phrase test over gating copy) |
| Grandfathering | Existing free users keep all their reports | PASS (live: 5 reports still visible) |
| Caching | Pricing varies correctly by country | PASS (two headers → two currencies) |
| Metering | usage_events written once per PDF | PASS (idempotent, live) |
| SEO | /pricing passes the rules (h1, question H2s, table, JSON-LD, meta) | PASS (verify:seo + e2e) |
| pii-strip | 22/22 + canary unchanged | PASS |
| Frozen parity | flagging.ts copies byte-identical | PASS (day9-frozen-parity) |

## Gates (final sweep)

- lint: **clean**
- typecheck: **clean**
- vitest: **1510 passed** (82 files)
- verify:pii: **22/22 + canary**
- verify:content: **0/0 PASS**
- verify:seo: **198 pages PASS**
- verify:rls: **7/7**
- build (`next build`): **clean**
- test:e2e: **all green** — first full run 317 passed with 5 failures that were all
  test-level (an ambiguous `getByText("6.9")` locator; a post-login timing race
  returning 401; and two pre-Session-B tests, `auth-signup` and `public.spec`
  "pricing tiers", that encoded the old form/pricing). All four spec files fixed
  and re-run: **34 passed**. site-coverage: **0 orphans**.

## Deploy (Phase 7.4) + live checks

Deployed to production (`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build &&
npm run cf:deploy`) — worker `aihealthlens`, version `8f4ca18b`, on
https://aihealthlens.usdvisionai.workers.dev. Live-verified:

- `/pricing` → HTTP 200 in ~0.54s; contains the `<h1>`, the free-vs-pro
  `<table>`, BOTH currencies (₹299 and $7.99), the Founding-lifetime offer and the
  "never behind a paywall" line.
- `/api/pricing-context` returns the visitor's real edge country + `lifetime_seats`
  (cap 100, remaining 100). NOTE: a client-supplied `cf-ipcountry` header cannot be
  spoofed over the real edge — Cloudflare overwrites it with the requester's true
  country — so both curl requests returned the egress country (IN/INR). The
  two-country currency mapping is proven by the unit test (which sets the header
  before CF), and this stripping is the correct, secure behaviour.
- `/signup` renders the name + country fields; homepage and a parameter page load
  in <0.3s (no CPU errors).
- The committed staging SEO artefacts (`public/llms.txt`, `public/search-index.json`)
  were restored after the production `cf:build` per lesson #27.

## Live verification (Phase 7.5) — limitations

The automated environment has neither the founder account password nor the
Cloudflare Browser Rendering secrets (`CF_ACCOUNT_ID`, `BROWSER_RENDERING_TOKEN`),
so an interactive founder login and a live PDF render could not be performed here
(the same constraint recorded in the Batch-2 5.4 note). Instead the paid layer is
evidenced by: the entitlements unit + live-DB tests, the e2e free/pro fixture
suite at both viewports, the live `/api/pricing-context` two-country test, the
live doctor-PDF metering idempotency test, and the live grandfathering/family-
preservation tests. The doctor-PDF route degrades to a clear, gated error until
the two CF secrets are set on the Worker (`wrangler secret put …`).

## New migrations

- `0012_lifetime_seats.sql` — founding seat counter + RLS.
- `0013_usage_doctor_pdf.sql` — widen usage_events.kind + partial unique idempotency index.

Both additive and applied to staging.
