# OVERNIGHT session — Meera, navigation, content pages, and emails

**Dates:** 2026-09-02 → 2026-09-03 · **Branch:** `develop` · **Spec:**
`prompts/OVERNIGHT.md` (Part A phases 0–6, Part B phases 7–11) ·
**Rollback tag:** `pre-overnight`

Two-part session. **Part A** — Meera (named agent + dedicated page + 10/day
limit), results-page tab rename/reorder + styling, nav additions, `/compare`
promotion, welcome-email rewrite and the consent-label fix. **Part B** — homepage
security trust strip, the `/why-readmyreport` ChatGPT/Gemini page, "cancer marker"
terminology on 12 tumour-marker pages, and five new Content V2 articles.

No frozen file was touched (`pii-strip.ts` / `scrub.ts` / `flagging.ts`);
`verify:pii` stayed 22/22 + canary throughout.

---

## ⚠️ Production data-loss flag (pre-existing, NOT from this session)

At pre-flight — before any edit — the live project `ayoqespnnkoqkxdahihv` was found
to have lost data since the CLEANUP session: **profiles 4→1, invoices 3→0,
payments 11→0.** Two of the three founders (`usdvisionai@`, `hdixit@`) and the real
GST invoice `RMR/26-27/0002` (CLEANUP C6: "never delete") are gone; only
`himanshu1305`/`7ea1b448` (admin) remains. This is why the CLEANUP live-DB tests
(`cleanup-deletion` "founders untouched", `cleanup-invoice-backfill`) now fail. It
occurred outside this session; the OVERNIGHT work touches none of those rows.
**Recommend the founder investigate / restore from a Supabase backup.**

---

## Part A

### Meera — tab, 10/day limit, signposting (Phase 1)
- Results tabs renamed + reordered: **Report summary → Ask Meera → For your
  doctor**. The active tab is bold with a botanical-green indicator. Each of the
  first two tabs carries a two-way signpost.
- The agent daily limit is **10 per user per UTC day** (not per session, not per
  report — a deliberate return-driver). The counter reads "X questions remaining
  today", is seeded server-side (survives reload), and is clamped ≥0. The cap now
  counts across all reports.

### /meera dedicated page (Phase 2)
Indexed, SEO-complete (title/meta/canonical/OG + WebPage JSON-LD). Hero, "what
Meera can help with", the honest "what Meera won't do", how-it-works, and a free-
user upsell → `/pricing` (never a broken state). In the sitemap + footer.

### Nav + /compare (Phase 3)
Main nav gains **Privacy** and **Security** (after How it works, before Pricing)
and **Compare**. **Ask Meera** appears in the authenticated nav (desktop + mobile,
below Dashboard), free users included. `/compare`'s table is static HTML with an
`#compare-plans` anchor for email deep-linking.

### Welcome email + consent label (Phase 4)
Welcome email replaced with the final copy **verbatim** (N1); still fires on
confirmation and still logs. Consent label "Email me my results" → **"Email me
reminders"** ("A gentle nudge when a retest is due. No marketing emails.").

## Part B

### Homepage security trust strip (Phase 7)
A distinct, bold section with six true claims (AES-256, deleted-in-seconds, name-
never-reaches-AI, Google-can't-train, SOC 2 infrastructure, no-ads-ever). SOC 2 is
attributed to the providers (Supabase + Cloudflare), never to ReadMyReport (N2).
The hero's three trust bullets are retained.

### /why-readmyreport (Phase 8)
Indexed page naming **ChatGPT and Gemini** explicitly (N3/N4). A real comparison
`<table>` (card layout on mobile), the Google API terms link
(`https://ai.google.dev/gemini-api/terms`), the honest "what we won't claim"
section, and CTAs. Linked from the homepage, `/privacy-first`, the footer and the
Pro welcome email.

### "Cancer marker" terminology (Phase 9)
All 12 published tumour markers now use "cancer marker" naturally in body copy
(which also feeds the "What is X?" FAQ and meta). Each clause is worded differently;
the panel H1 stays "Tumour Markers"; C1 benign-first framing is untouched.

### Articles 6–10 (Phase 10)
Five Content V2 articles, all published to production, each 800–1500 words with an
answer-first lede, cited claims, ≥4 FAQ pairs and internal parameter links:
1. What high creatinine means and when to worry
2. How to prepare for a blood test
3. Understanding liver function tests (SGPT, SGOT and bilirubin)
4. What high uric acid means (and its link with gout)
5. Vitamin B12 deficiency in India: causes, testing and diet

**None held back** — all five met the Content V2 standard (verify:content 0/0).

---

## Final regression matrix

| Area | Check | Result |
|---|---|---|
| Tabs | Order: summary, Meera, doctor | ✅ e2e both viewports |
| Tabs | Active tab green indicator | ✅ tab-active-indicator visible |
| Tabs | Signposting in both tabs | ✅ signpost-summary / signpost-meera |
| Meera limit | 10/day, counter visible | ✅ decrements on send; survives reload |
| /meera page | Indexed, SEO, upsell for free | ✅ 200 live; meera-upsell → /pricing |
| Nav | Privacy, Security, Ask Meera visible | ✅ e2e both viewports |
| Nav | No horizontal scroll at 390px | ✅ mobile no-scroll asserted |
| /compare | In nav and footer | ✅ static table + anchor |
| Welcome email | New copy, fires on confirmation | ✅ verbatim; ensureWelcomeSent intact |
| Consent label | "Email me reminders" | ✅ consent screen + Settings |
| Homepage | Trust strip with AES-256, SOC 2 | ✅ six claims, providers-attributed |
| /why-readmyreport | ChatGPT and Gemini named | ✅ table + cards |
| /why-readmyreport | Google API terms link present | ✅ real external href |
| Cancer marker | In body copy on all 12 pages | ✅ + CEA FAQ both terms |
| Articles | 5 published, verify:content 0/0 | ✅ 800–1500 words each |
| verify:pii | 22/22 + canary | ✅ |
| verify:seo | 100% | ✅ (211 pages) |

## Gates

- `npm run lint` · `npm run typecheck` — clean.
- `npm run test` (vitest) — **2940 passed / 4 failed / 3 skipped**. The 4 are the
  live-DB baseline (3× `batch2-phase1` founder-id + `cleanup-deletion` /
  `cleanup-invoice-backfill`, which assert the CLEANUP production data that has
  since been lost — see the flag above). No new failures introduced.
- `verify:pii` 22/22 + canary · `verify:content` 0/0 · `verify:seo` PASS (211) ·
  `verify:rls` 7/7 · `mobile-density` 7/7 · `site-coverage` no orphans.
- `test:e2e` — the new specs `overnight-nav-journey` + `overnight-tabs-journey`
  pass in isolation, both viewports. The full suite is skipped locally (consent-gate
  + auth rate-limiting, documented in CLEANUP lesson 95).
- `build` / `cf:build` — production build succeeds.

## Deploys

- Part A — Cloudflare Version `b1ab109d` (Phase 6). Live 200: /meera /privacy-first
  /security /compare.
- Part B — Cloudflare Version `6fb3eea0` (Phase 11). Live 200: `/` `/meera`
  `/why-readmyreport` `/privacy-first` `/security` `/compare`. `/why-readmyreport`
  serves ChatGPT/Gemini + the Google API terms link; the creatinine article is live.

## UNPROVEN / accepted

- The 4 live-DB baseline failures (production data lost outside this session).
- Search volume for the article topics was not measured against a live keyword
  tool (none available in-session); the five were chosen as well-known
  high-volume India gaps not covered by existing pages.
