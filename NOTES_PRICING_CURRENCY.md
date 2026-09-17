# Pricing currency by user location (INR for India, USD for everyone else)

**Status:** implemented and live. This note documents the existing approach for
future reference (SIDEBAR_PRICING Fix 3 added this documentation + tests +
screenshots; the detection itself already shipped).

## Detection — server-side, via Cloudflare `cf-ipcountry`

Cloudflare Workers set the `cf-ipcountry` request header (2-letter ISO country
code) at the edge on every request. We read it server-side only — no external
geolocation service, no client-side IP lookup.

- `lib/region.ts` → `countryFromRequest(req)` reads `cf-ipcountry`, upper-cases it,
  and treats Cloudflare's placeholder codes `XX` / `T1` (unknown / Tor exit) and an
  absent header as `null`.
- `lib/region.ts` → `currencyForCountry(country)` maps `"IN" → "INR"` and
  **everything else (and `null`) → `"USD"`**. Never throws.

The detected country is a **default, never a lock** — an admin/unlimited user can
switch currency via the toggle (below), and registration/settings can override the
region.

## Why not read the header in the pricing page's server component

The `/pricing` page is intentionally **static and cacheable**. If the page itself
varied its HTML by `cf-ipcountry`, the edge cache would serve one visitor's country
currency to everyone (the "edge-cache currency trap", Session B decision #81).

Instead:

1. The pricing page ships **both** currencies in its HTML (`PricingPlans` renders
   `amount-INR` and `amount-USD`; only the active one is visible, the other is
   `hidden`). The page stays country-independent and cacheable.
2. A tiny per-request endpoint, **`GET /api/pricing-context`**
   (`export const dynamic = "force-dynamic"`, `Cache-Control: no-store`), reads
   `cf-ipcountry` and returns `{ country, currency, ... }`.
3. `PricingPlans` (client) fetches that endpoint on mount and reveals the matching
   currency. No layout shift beyond swapping which amount is visible.

Do **not** convert the page to read the header directly — that would reintroduce
the cache trap.

## Currency display

- INR shows the `₹` symbol (`lib/pricing.ts` → `currencySymbol("INR")` / `formatMinor`,
  with Indian digit grouping via `toLocaleString("en-IN")`).
- USD shows the `$` symbol (cents only when present).
- The billing-period wording ("per month" / "per year") is identical in both
  currencies (`pricing.perMonth` / `pricing.perYear`).

## INR prices (canonical, minor units in `lib/pricing.ts` → `PRICE_MINOR`)

| Plan          | USD           | INR              | Ends in |
|---------------|---------------|------------------|---------|
| Free          | $0 ("Free")   | ₹0 ("Free")      | —       |
| Pro — monthly | $7.99         | ₹299             | 99      |
| Pro — annual  | $59           | ₹2,499           | 99      |
| Founding life | $99           | ₹4,999           | 99      |

INR values are natural round numbers ending in `9`/`99` (Indian pricing
convention), not a direct FX conversion. The **displayed** amounts come from
`planAmountsForDisplay()` (`lib/payments/plans.ts`), which applies the
founding/standard window to these canonical tables so the shown price always
matches what checkout will charge. The Free plan renders the word "Free" rather
than a `₹0`/`$0` numeral, in both currencies.

## Privacy (verify:pii)

`cf-ipcountry` is **read, used to pick a currency, and discarded**. It is never
logged, stored in the database, or sent to a third party. `countryFromRequest`
returns only the code to `currencyForCountry`, which returns only `"INR"`/`"USD"`.
`verify:pii` passes.

## If prices need to change

Edit `PRICE_MINOR` in `lib/pricing.ts` (canonical minor units) and, if the
founding/standard split changes, `lib/payments/plans.ts`. No database migration is
needed — prices are hardcoded in code by design for this simple implementation.
