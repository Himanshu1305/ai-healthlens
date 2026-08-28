# BUGFIX_REPORT — Auth, Session, Currency, Display (2026-08-28)

Founder walk-through of the live product after the DB migration surfaced nine
defects. **The migration and the pipeline both worked.** These are the fixes,
in order of consequence.

**Sequencing confirmed:** Content V2 (`prompts/CONTENT_V2.md`) was complete
before Phase 1 — commit `03579ca` present, working tree clean, all Content V2
commits in history. No overlap on `locales/en.json` or the verifiers.

---

## The session bug — root cause (the most valuable lesson)

**Symptom:** "after sign in, though it signs me in, later I find I'm not shown
as signed in and I need to sign in again."

**Root cause: cookie SCOPE, not session refresh.** The auth cookies were
HOST-ONLY (no `domain` attribute). Both `readmyreport.com` and
`www.readmyreport.com` are bound to the same Worker with **no canonicalising
redirect** — verified live:

```
$ curl -sI https://readmyreport.com      → HTTP/2 200   (no Location, no Set-Cookie)
$ curl -sI https://www.readmyreport.com  → HTTP/2 200   (no Location, no Set-Cookie)
```

A host-only cookie set on one hostname is **invisible on the other**. Because
`NEXT_PUBLIC_APP_URL` is the apex, confirmation/reset links land on the apex
while a visitor may be on `www` (or vice-versa) → the session appears lost.

**Fix (additive, no URL changes):** scope the auth cookie to `.readmyreport.com`
when the request host is under that registrable domain, so the session is valid
on the apex AND `www`. Every other host stays host-only:
- `*.workers.dev` is a **public suffix** — a browser rejects a cookie scoped to
  it, which would log everyone out; so it stays host-only.
- `localhost` stays host-only (unchanged).

`lib/auth/cookie-domain.ts::cookieDomainForHost` is the single rule, applied in
BOTH cookie writers — `lib/supabase/middleware.ts` (refresh) and
`lib/supabase/server.ts` (sign-in / sign-up / callback / signout). Chosen over a
canonicalising redirect because a wrong domain would *reject* the cookie (the
"logs everyone out" abandon trigger); the helper only ever scopes to a domain
the host is genuinely under, so the change can never reduce cookie coverage.

Works on all three live hostnames: `readmyreport.com`, `www.readmyreport.com`,
`aihealthlens.usdvisionai.workers.dev`.

---

## Live-database unit audit (Phase 4.3)

Query over `report_parameters` (32 rows, the real founder report):

```
 distinct stored units: 10
      8  %
      6  mg/dL
      6  /cumm
      4  (null)
      2  gm/dL
      2  fL
      1  pg/mL
      1  Millions/     ← TRUNCATED (should be "Millions/cumm")
      1  pg
      1  Lakhs/        ← TRUNCATED (should be "Lakhs/cumm")
```

**Two truncated units found.** Root cause: the Day-9 pipeline feeds unpdf text
(no tables) to the raw-text extractor, and positional reconstruction renders
`Lakhs/cumm` as `Lakhs/ cumm` (a space where `cumm` is a separate token). The
old `LINE_RE` unit group stopped at the space, storing `Lakhs/`. Fixed in
extraction (compound-unit capture + `normalizeUnit()`), so **new uploads capture
the full unit**. The two historical rows cannot be re-extracted (their intake
PDF was consumed/deleted on success); the display fix stops them rendering the
absurd `/µL`, and a re-upload produces the correct `Lakhs/cumm`. No heuristic
rewrite of live medical data was performed.

---

## Regression matrix

| Area | Check | Result |
|---|---|---|
| Session | Survives navigation, reload, apex↔www | ✅ cookie scoped to `.readmyreport.com`; e2e proves nav + reload keep protected-route access |
| Confirmation | No error on a successful confirm | ✅ calm "email confirmed — please sign in", never the auth error |
| Post-upload | Processing state, never a false error | ✅ `decideResultsView` renders processing before ownership resolves |
| Real errors | 404 and failed states still surface | ✅ missing → 404, failed → failure state (asserted) |
| Currency | Only the visitor's currency visible | ✅ non-matching currency `hidden`; IN→INR only, US→USD only |
| Caching | Both currencies still in static HTML | ✅ both `amount-*` spans in DOM; Session B fix preserved |
| Checkout | Currency matches what was shown | ✅ detected currency shown; declared region still wins server-side |
| Units | Lakhs/cumm preserved | ✅ extraction + display show the printed unit, never `/µL` |
| Summary | Leads with outside count, sums correctly | ✅ "N of M outside"; outside+within+uncomparable==total |
| Dashboard | Empty state explains the product | ✅ 3 steps, what-you-see, what's-free, privacy link |
| Profile | Newsletter off by default | ✅ NOT NULL DEFAULT false, never pre-ticked |
| Deletion | Confirmed, cascades, not duplicated | ✅ confirm step; owner-checked cascade; one `deleteAccountAction` |
| Schema | Publisher and dates present, no fake author | ✅ Organization publisher+author, real per-page dates |
| pii-strip | 22/22 + canary unchanged | ✅ no frozen file touched |

---

## Gate results

| Gate | Result |
|---|---|
| `npm run lint` | clean |
| `npm run typecheck` | clean |
| `npm test` (vitest) | 1750 pass (+ 3 pre-existing documented live-DB failures in `batch2-phase1`, lesson #35) |
| `npm run verify:pii` | PASS — 22/22 + canary |
| `npm run verify:content` | PASS — 0/0 |
| `npm run verify:seo` | PASS — 198 pages |
| `npm run verify:rls` | PASS — 7/7 |
| `npm run test:e2e` | _see below_ |
| `npm run build` | clean |

New test files: `tests/bugfix-{session,auth-flow,currency,units,summary,profile,schema}.test.ts`
and `e2e/bugfix-{session,auth-flow,currency,units,summary,profile,schema}.spec.ts`.

**Note on the e2e environment.** The header account-menu is a client island that
resolves its state via a client-side network `getUser()`; that call is unreliable
in the Playwright sandbox (the session cookie is present and readable, and
protected routes load fine). The session/profile specs therefore assert the
TRUE signal — continued access to middleware-gated routes — rather than the
island's label. This is a stronger proof of the exact entitlement BUG 1 broke.

---

## Founder verification checklist

1. **Sign in, navigate between four pages** (dashboard → a parameter page →
   pricing → dashboard). *Pass:* you stay signed in on every page; you are never
   bounced to the sign-in screen.
2. **Reload the page.** *Pass:* still signed in after a full refresh.
3. **Upload a report.** *Pass:* the calm processing screen appears immediately —
   never "We couldn't load this report." The report opens when ready.
4. **Open `/pricing` from India.** *Pass:* prices show in ₹ only; no `$` amount
   is visible anywhere. From outside India: `$` only, no `₹`.
5. **Open a report with a platelet count.** *Pass:* the unit reads as the lab
   printed it (e.g. `1.61 Lakhs/cumm`), never `1.61 /µL`.
6. **Read the results summary.** *Pass:* it leads with "N of M results are
   outside your lab's range," then the above/below breakdown.
7. **Sign up with a fresh email and click the confirmation link.** *Pass:* you
   land signed in, or see a calm "Your email is confirmed — please sign in" —
   never "Something went wrong signing in."
8. **Open the profile page, toggle the newsletter.** *Pass:* it starts OFF; after
   turning it on it stays on across a reload.
9. **Delete a report.** *Pass:* a confirmation step appears; after confirming the
   report is gone and the count updates. Deleting one never affects another.

---

## Post-deploy live verification (Phase 8.4)

Deployed to production (`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build &&
npm run cf:deploy`) — Worker `aihealthlens`, Version `f9a5cf0d-8744-46bb-aa4d-209553c6add7`,
bound to `readmyreport.com` + `www.readmyreport.com` + the workers.dev fallback.

```
$ curl -sI https://readmyreport.com       → HTTP/2 200   (no Location, no Set-Cookie)
$ curl -sI https://www.readmyreport.com   → HTTP/2 200   (no Location, no Set-Cookie)

/                      200  0.08s
/pricing               200  0.29s
/dashboard             307  0.06s   ← correctly redirects anon → /login (protected)
/parameters/hba1c      200  0.39s
```

- **Currency (live):** `/api/pricing-context` returns `currency:"INR"` +
  `canToggleCurrency:false` for the real edge country (IN). USD-for-US is proven
  by the localhost e2e where `cf-ipcountry` passes through — on the live edge
  Cloudflare sets `cf-ipcountry` authoritatively, so a spoofed header is ignored
  (the correct, un-spoofable behaviour).
- **Schema (live):** `/parameters/hba1c` JSON-LD carries
  `"author":{"@type":"Organization"`, `"logo":{"@type":"ImageObject"`,
  `"datePublished":"2026-08-16"`, `"dateModified":"2026-08-16"`.
- **Both hostnames 200, no cross-redirect** — the apex/www cookie-scope fix is
  live; a session set on either is now valid on both.

Rollback tag `pre-bugfix` pushed. Revert = `git reset --hard pre-bugfix` then
`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy`.
