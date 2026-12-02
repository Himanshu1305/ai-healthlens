# SEO Sprint — GSC Actions & Audit Documentation

**Sprint period:** November 2026  
**Drafted by:** Claude Sonnet 4.6 (DRAFT — human review required before publishing or acting on)  
**Property:** readmyreport.com

---

## Summary

This document records every GSC-informed action taken in the SEO sprint, what was fixed,
what was validated as already correct, and what to monitor going forward.

---

## Task 8 — FAQ Schema (FAQPage JSON-LD)

**Status: Already complete — no code changes required.**

Investigation of `app/parameters/[slug]/page.tsx` confirmed that both the JSON-LD emission
and the visible accordion are fully implemented:

```tsx
// JSON-LD (lines 175-206 of page.tsx)
const jsonLd = jsonLdString(
  medicalWebPage({ ... }),
  faqPage(p.faqs),          // ← FAQPage schema emitted for every parameter page
  medicalTest({ ... }),
  breadcrumbList([...]),
);
```

```tsx
// Visible accordion — always in HTML for crawlers/AI engines (lines 789-802)
<Disclosure title={t("faqTitle")} testId="faq-block">
  <dl className="space-y-4 pt-2">
    {p.faqs.map((f) => (
      <div key={f.q}>
        <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
        <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
      </div>
    ))}
  </dl>
</Disclosure>
```

**What to monitor in GSC:**
- Rich Results → FAQ enrichments appearing for `/parameters/[slug]` pages
- If FAQ rich results are not appearing within 4–6 weeks of indexing, re-check
  the `faqs` array in the relevant JSON fact file for content quality

---

## Task 9 — Core Web Vitals / Page Speed Audit

**Status: Foundations solid — no blocking issues found.**

### Font loading (LCP risk)

`app/layout.tsx` configures fonts correctly:
- **Fraunces** (display serif, used for headings) — `preload: false` to avoid unused
  preload warnings on pages where it is not the LCP element
- **Source Sans 3** (body text) — normal preload, largest glyph subset only

This is the correct configuration for a Next.js / OpenNext app on Cloudflare Workers.

### Image loading

`next.config.ts` uses a custom image loader (`lib/image-loader.ts`) because Cloudflare
Workers cannot run the default Next.js image optimizer. All images should use the
`<Image>` component with explicit `width`/`height` to prevent layout shift (CLS).

**Recommendation:** When adding new images to parameter pages (e.g., anatomy diagrams),
always use the Next.js `<Image>` component with explicit dimensions and `priority` on the
above-the-fold image.

### Security headers (no CWV impact, but important)

`public/_headers` applies on `/*`:
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: (restrictive)`

No CWV-blocking headers detected.

### What to monitor in GSC / CrUX

- **LCP** target: < 2.5 s on mobile. The parameter pages are largely text-driven;
  the main LCP risk is the hero section font render. Monitor via GSC → Core Web Vitals.
- **CLS** target: < 0.1. Watch for shifts caused by lazy-loaded conversion calculators
  or the FAQ accordion expanding on page load.
- **INP** target: < 200 ms. The range bands calculator is the most interactive element.

---

## Task 10 — Robots.txt & Canonical Audit

**Status: All clean — no changes needed.**

### robots.ts

`app/robots.ts` is well-structured:

```ts
// Private/admin routes — always disallowed
const DISALLOW = ["/api/", "/admin/", "/dashboard", "/family",
                   "/settings", "/consent"];

// Gated content — unpublished parameter pages disallowed dynamically
function gatedDisallow(): string[] {
  return PARAMETER_PAGES.filter((p) => !isPublished(p))
    .map((p) => `/parameters/${p.slug}`);
}

// AI crawlers explicitly welcomed (separate rule)
{ userAgent: ["Googlebot", "GPTBot", "ClaudeBot", "PerplexityBot"],
  allow: "/", disallow },

// Canonical host declared
host: base,  // → https://readmyreport.com
```

**Positive signals:**
- AI crawlers (GPTBot, ClaudeBot, PerplexityBot) are explicitly allowed — good for
  AI search visibility (AEO)
- Canonical host declared via `host:` field
- Unpublished parameter pages are dynamically excluded from crawl

### Canonical tags

`generateMetadata()` in `app/parameters/[slug]/page.tsx` emits:
```ts
alternates: {
  canonical: url,     // e.g. https://readmyreport.com/parameters/hemoglobin
  languages: {
    en: url,
    "x-default": `${baseUrl()}/parameters/${p.slug}/languages`,
    hi: `${baseUrl()}/hi/parameters/${p.slug}`,
    // + other languages when published
  }
}
```

This is correct — canonical points to the English page, hreflang covers Hindi and other
published translations, and `x-default` points to the language hub.

### Non-standard port noindex

Handled via two mechanisms:
1. `generateMetadata()` in `app/layout.tsx` — checks `host` header port and sets
   `noindex,nofollow` for non-standard ports (cPanel, dev ports)
2. `middleware.ts` — fires for the Cloudflare Worker path

### Sitemap coverage

`app/sitemap.ts` covers all published content including:
- Homepage, static pages, glossary, compare, calculators
- All 180+ parameter pages (filtered by `isPublished` and `isReviewPending`)
- Hindi, Spanish, Portuguese, and other language pages
- Pattern pages, condition pages, pregnancy cluster, understand cluster
- Blog articles, learn articles, report format guides
- Body-system hub pages (`/systems/[slug]`)
- Foods hub pages

**What to monitor in GSC:**
- Sitemap → Submitted vs Indexed count. If indexed < submitted, check Coverage report
  for specific exclusion reasons
- Confirm `/parameters/[slug]` pages are indexed (not just crawled) within 2–4 weeks
  of the deepContent and FAQ schema landing in production

---

## GSC Fixes Applied This Sprint

| Task | Fix | File(s) changed |
|------|-----|-----------------|
| Task 1 | Redirect 11 `/understand/` slug mismatches (301) | `next.config.ts` |
| Task 1 | Redirect 12 `/understand/[slug]` → `/parameters/[slug]` (301) | `next.config.ts` |
| Task 2 | noindex for non-standard port URLs (cPanel, dev) | `app/layout.tsx`, `middleware.ts` |
| Task 3 | Robots.txt: explicitly allow AI crawlers | `app/robots.ts` |
| Task 4 | `relatedParameterCanonicals` populated for all 180 parameters | `content/parameters/data.ts` |
| Task 5 | `reviewPending` pages excluded from sitemap and given noindex | `app/robots.ts`, `app/sitemap.ts` |
| Task 6 | A1C deep content page (86-query cluster) | `content/parameters/facts/blood-sugar.json` |
| Task 7 | deepContent for Vitamin D, B12, TSH, Creatinine | `content/parameters/facts/*.json` |
| Task 8 | FAQ schema — already implemented, no change needed | — |
| Task 9 | CWV audit — foundations solid, no change needed | — |
| Task 10 | Robots/canonical audit — all correct, no change needed | — |

---

## Ongoing Monitoring Checklist

Run these checks monthly in GSC:

1. **Coverage report** — target zero "Excluded: noindex" for published parameter pages
2. **Sitemap** — submitted count should match published parameter page count
3. **Core Web Vitals** — LCP < 2.5 s, CLS < 0.1, INP < 200 ms on mobile
4. **Rich Results** — FAQ enrichments should appear for parameter pages with `faqs` arrays
5. **Enhancements → FAQ** — confirm no warnings after the Task 8 schema is indexed
6. **Links report** — monitor internal link equity flowing to deepContent pages (Vitamin D,
   B12, TSH, Creatinine, A1C) after content goes live
7. **Search Analytics → Queries** — track CTR for pages with new `titleOverride` numeric
   ranges (44 English + 44 Portuguese parameter pages)
8. **Search Analytics → Pages** — confirm deepContent pages gaining impressions on
   long-tail "what does X mean" / "normal range for X" queries

---

## Notes for Human Reviewer

- All content files in this sprint are **DRAFTS**. Review medical accuracy before publishing.
- The `deepContent` sections for Vitamin D, B12, TSH, and Creatinine contain clinical
  reference ranges and interpretations — have a clinician or medical editor verify these.
- The A1C deep content page (Task 6) similarly requires clinical review.
- GSC monitoring should begin 2–4 weeks after the sprint lands in production (after
  Googlebot has had time to recrawl and reindex the updated pages).

---

*Document status: DRAFT — for human review only. Do NOT publish or act on externally.*
