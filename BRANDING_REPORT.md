# BRANDING_REPORT — Logo, Tagline, Emails, Social Preview, Doctor PDF

Wires the finalised brand (mark, wordmark, tagline, email identity, OG image,
doctor-sheet identity) into the product. It did not redesign the assets or the
copy — everything was implemented as supplied.

Baseline tag for rollback: **`pre-branding`** (pushed to origin).

---

## Regression matrix (7.2)

| Area | Check | Result |
|---|---|---|
| Header | Mark visible, wordmark is live text | ✅ e2e (390/1280) + vitest (live text, not `<img>`) |
| Header | No horizontal scroll at 390px | ✅ e2e 390 **and** 320px |
| Favicon | Declared and resolving | ✅ layout `icons` + local `favicon.ico` 200 |
| Apple-touch | Declared explicitly | ✅ `apple: /apple-touch-icon.png`, local 200 |
| Tagline | Verbatim, single source in `brand.ts` | ✅ vitest: not hardcoded outside `lib/brand.ts` |
| Tagline | No variant anywhere | ✅ single line, exact 46 chars, rejected forms absent |
| Welcome email | Fires on confirmation, not signup | ✅ callback gated on `!profileExists`; no signup trigger |
| Welcome email | Readable with images off (B6) | ✅ vitest strips `<img>`, text still complete |
| Pro email | Invoice attached as a real PDF | ✅ attaches `rendered.bytes` only when `rendered.ok`; `.pdf` |
| Renewal email | Exactly one caller | ✅ `callerCount("subscription-renewal") === 1` |
| Reply-To | Set on every email | ✅ `send.ts` `replyTo: brand.supportEmail` |
| Plain text | Alternative present on every template | ✅ `send.ts` always sends `text` (auto-derived via `htmlToText`) |
| Preheader | Set deliberately per template | ✅ welcome sets a deliberate ~90-char preheader |
| Existing users | Not emailed retroactively | ✅ 1 confirmed user (founder); trigger scoped to new confirmations |
| Orphan templates | None | ✅ every template has exactly one caller (swept) |
| OG image | PNG 1200×630, absolute URL | ✅ IHDR 1200×630, 16KB, absolute; homepage emits `og:image` |
| Doctor PDF | Branded, page count unchanged | ✅ vitest small report = 1 page; mark+tagline present; visual check |
| verify:seo | 100%, no meta over 155 chars | ✅ 203 pages PASS |
| pii-strip | 22/22 + canary | ✅ frozen files untouched |

Gate sweep (7.1): lint clean · `tsc` clean · vitest **2320 passed** (3 pre-existing
live-DB fails in `batch2-phase1`, lesson #35) · verify:pii 22/22 + canary ·
verify:content 0/0 · verify:seo 203/203 · verify:rls 7/7 · `next build` clean ·
branding e2e (header + tagline) 7/7 green at 390 + 1280 (+320).

---

## Email templates → their single live caller (7.7 / BornClock bug #7)

| Template | Single caller | Category | Invoice |
|---|---|---|---|
| `welcome` | `app/api/email/send` (fired by `app/auth/callback/route.ts` on confirmation) | Transactional (follows confirmation) | — |
| `pro-welcome` | `lib/invoices/deliver.ts` (first payment) | Transactional (receipt) | ✅ attached |
| `subscription-renewal` | `lib/invoices/deliver.ts` (renewal) | Transactional (receipt) | ✅ attached |
| `subscription-activated` | `lib/payments/notify.ts` (webhook `onActivated`) | Transactional | — |
| `subscription-cancelled` | `lib/payments/notify.ts` | Transactional | — |
| `subscription-halted` | `lib/payments/notify.ts` | Transactional | — |
| `analysis-ready` | `app/api/email/send` (via `lib/pipeline/notify`) | Transactional | — |
| `report-saved` | `app/api/email/send` (via `lib/pipeline/notify`) | Transactional | — |
| `plan-upgraded` | `app/api/email/send` | Transactional | — |
| `plan-cancelled` | `app/api/email/send` | Transactional | — |
| `retest-reminder` | `app/api/email/send` | **Non-transactional** — keeps the manage-preferences/unsubscribe link | — |
| `account-deleted` | `app/api/email/send` (via `lib/settings/account`) | Transactional, no links by design | — |
| `password-reset` | `app/api/email/send` | Transactional (security) | — |
| `credit-note` | `scripts/issue-refund.ts` | Transactional (refund) | ✅ credit note |

No orphaned templates. Compliance (B7) applies to all via the shared `send.ts`
(Reply-To + plain-text) and `base.ts` (logo PNG + tagline).

---

## Key decisions (stated)

1. **`Logo.svg` → `logo.svg` (case).** The supplied file was capital-L; macOS hid
   the mismatch but Cloudflare/Linux is case-sensitive and would 404. Renamed.
2. **Header = mark image + live wordmark**, no lockup SVG — the name stays
   selectable, scalable, and is read once by screen readers (mark is
   `aria-hidden`, empty alt).
3. **Tagline single-sourced** in `lib/brand.ts`; footer keeps the existing
   three-line product description and the tagline sits beneath it; the homepage
   hero keeps its existing copy as body and shows the tagline as a distinct brand
   line (2.3 decision). Meta descriptions were **not** blanket-prepended
   (verify:seo stays 100%). how-it-works has no dedicated identity line → left
   unchanged (2.1 is conditional).
4. **Welcome already fires on confirmation** (`!profileExists`), never signup —
   verified; only the copy + compliance changed.
5. **Pro vs renewal split** on the invoice pipeline via `DeliverCtx.isRenewal`
   (verify route = first payment; webhook `subscription.charged` = renewal).
   Renamed `payment-confirmation` → `pro-welcome`; added `subscription-renewal`.
   **`subscription-activated` kept** — removing it would require deleting existing
   Session A test assertions; it stays the (invoice-less) activation notice.
6. **OG image is a generated PNG** (`scripts/build-og-image.ts`, sharp); SVG kept
   as source. **Font note:** Fraunces is not installed for the rasteriser or for
   pdf-lib, so the OG wordmark uses Georgia and the doctor PDF uses Helvetica
   (system fonts) — the card/PDF are produced once; crawlers/printers only ever
   get the finished artefact.
7. **Doctor-sheet mark** drawn as pdf-lib vectors (no image embed, no I/O), in
   BRAND green (greyscale-legible), within the existing header line so it costs
   no clinical space.
8. **Homepage edit** (`app/(marketing)/page.tsx`) is authorised by this session's
   Phase 2 mandate; an older PROJECT_CONTEXT note called it frozen, but the
   BRANDING frozen list is only `pii-strip`/`scrub`/`flagging` and Phase 2
   explicitly requires the homepage tagline.

## Edge Function (7.3)

**Unchanged.** No `supabase/functions/**` file was touched (email templates live
in the Next app under `lib/email/`), so the `process-report` Edge Function needs
no redeploy.

## Test-file edits (intentional behaviour changes, not weakened assertions)

- `tests/rebrand-phase2.test.ts` — welcome greeting `"Hi there,"` → `"You're in,
  there."` (finalised copy; still asserts the `there` fallback + no crash).
- `tests/sessionA-emails.test.ts` — migrated `payment-confirmation` assertions to
  the renamed `pro-welcome` + added `subscription-renewal`; the amount is still
  verified in the invoice-PDF suite.
- `tests/branding-tagline.test.ts` — layout-description regex updated for the
  extracted `OG_DESCRIPTION` constant.

No test was deleted, skipped, or weakened.
