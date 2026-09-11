# ReadMyReport — Language Hub

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval.

---

## CONTEXT

ReadMyReport has 15 parameter pages in 5 Indian languages (hi, te,
kn, ml, ta). Spanish and Portuguese are coming soon. Users landing
on the English parameter page have no way to discover the language
versions. This session builds the discovery layer.

**Three things to build:**

1. `/parameters/[slug]/languages` — the per-parameter language hub
2. A globe button on the English parameter page linking to the hub
3. A `/languages` index page listing all supported languages
4. `x-default` hreflang on each hub pointing to itself

**Architecture decisions (already confirmed by founder):**
- Hub URL: `/parameters/[slug]/languages`
- No flags — native language names only (e.g. हिंदी, తెలుగు)
- Globe icon trigger on English page: "Available in N languages →"
- `x-default` hreflang points to the hub page
- Hub is the `x-default` fallback for unmatched languages
- Coming soon section for Spanish, Portuguese (placeholders only)

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
- `app/parameters/[slug]/page.tsx` — the English parameter page
- `app/parameters/[slug]/layout.tsx` — the layout
- `content/i18n/config.ts` — LANG_CODES and LANG_CONFIG
- `content/i18n/data.ts` — langPagesAll, publishedLangPages
- `content/i18n/types.ts` — LangParameterPage type
- `content/hi/parameters.ts` — HINDI_PARAMETERS
- `lib/brand.ts` — brand.deployedUrl
- `content/parameters/data.ts` — publishedParameterPages

**Commit after every task.**
**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

---

## TASK 1 — The per-parameter language hub page

**1.1 Create `app/parameters/[slug]/languages/page.tsx`**

This page lists all available language versions of a parameter.

URL: `/parameters/hemoglobin/languages`

**What it must show:**

- Breadcrumb: Home → Parameters → [Parameter name] → All languages
- H1: "[Test Name] — choose your language"
- One-line intro: "Each page is written natively — not translated.
  The cited facts and reference ranges are the same across all
  languages."
- A "Live" section showing all languages that have a published page
  for this slug
- A "Coming soon" section showing Spanish (Español) and Portuguese
  (Português) as static placeholders — NOT linked
- A "Other parameters in multiple languages" chip row showing the
  other parameters that have language versions — linking to their
  hubs
- A back link to the English parameter page

**Language cards — native names, no flags:**

| Code | Native name | English label |
|---|---|---|
| en | English | English |
| hi | हिंदी | Hindi |
| te | తెలుగు | Telugu |
| kn | ಕನ್ನಡ | Kannada |
| ml | മലയാളം | Malayalam |
| ta | தமிழ் | Tamil |
| es | Español | Spanish (coming soon) |
| pt | Português | Portuguese (coming soon) |

**Logic:**
- English is always shown as "Live"
- For each LANG_CODE, check if `publishedLangPages(lang)` contains
  a page with `slug === paramSlug`. If yes, show as Live and link
  to `/{lang}/parameters/{slug}`. If no, do not show that language.
- Spanish and Portuguese are always shown as "Coming soon" (static,
  no check needed)

**SEO on the hub page:**
```typescript
alternates: {
  canonical: `${base}/parameters/${slug}/languages`,
  languages: {
    en: `${base}/parameters/${slug}`,
    hi: /* if exists */ `${base}/hi/parameters/${slug}`,
    te: /* if exists */ `${base}/te/parameters/${slug}`,
    kn: /* if exists */ `${base}/kn/parameters/${slug}`,
    ml: /* if exists */ `${base}/ml/parameters/${slug}`,
    ta: /* if exists */ `${base}/ta/parameters/${slug}`,
    "x-default": `${base}/parameters/${slug}/languages`,
  }
}
```

`x-default` points to the hub itself — this is the correct
implementation per the 2026 hreflang best practices: the hub is the
fallback for unmatched languages (Arabic, Russian, etc.).

**If the slug has no language versions at all**, redirect to the
English parameter page rather than showing an empty hub.

**Static generation:**
```typescript
export function generateStaticParams() {
  return publishedParameterPages().map(p => ({ slug: p.slug }));
}
```

Generate a hub for every English parameter page, not just ones with
language versions. Coming-soon languages always show.

**TESTS** (`tests/language-hub.test.ts`):

Positive: hub for "hemoglobin" shows English + all 5 Indian
languages; `x-default` points to the hub URL; coming-soon section
has Spanish and Portuguese; back link resolves to English page.

Negative — critical: a language not published for a slug does not
appear as Live; no flag emoji anywhere; no invented language not
in LANG_CONFIG or the coming-soon list; a slug with zero language
versions redirects correctly.

Edge: a very long native-script language name wraps at 390px; the
chip row wraps at 390px without horizontal scroll; 40+ chip
parameters render without layout collapse.

Commit: `"feat: per-parameter language hub page"`

---

## TASK 2 — Globe button on the English parameter page

**2.1 Add to `app/parameters/[slug]/page.tsx`**

After the existing H1 / intro section, add a small inline
language-availability indicator:

```
🌐 Available in 6 languages  →
```

- Use a Tabler globe icon (`ti-world`), not an emoji
- Text: "Available in [N] languages" where N = count of published
  language pages for this slug + 1 (for English itself)
- If N === 1 (English only), do NOT show the button
- Links to `/parameters/[slug]/languages`
- Styling: small, muted, unobtrusive — this is a secondary action.
  `text-sm text-muted` equivalent. Should not compete with the
  main parameter content.
- Place it just below the H1, above the ValueBands / range section

**2.2 Update the hreflang on the English parameter page**

The current implementation at line 76 sets `x-default` to the
English URL. Change it to point to the hub:

```typescript
languages: {
  en: url,
  "x-default": `${base}/parameters/${slug}/languages`,
  // existing language entries unchanged
}
```

**TESTS:**

Positive: the button renders for hemoglobin (has 6 language
versions); the count is correct; the link resolves to the hub.

Negative — critical: the button does NOT render for a parameter
with no language versions; `x-default` now points to the hub URL
not the English URL; no flag emoji in the button.

Edge: a parameter with exactly 1 language version (English + 1)
shows "Available in 2 languages"; the button wraps cleanly at
390px.

Commit: `"feat: globe button on English parameter pages"`

---

## TASK 3 — The /languages index page

**3.1 Create `app/languages/page.tsx`**

A single page at `/languages` that serves as the global index of
all languages ReadMyReport supports.

**What it must show:**

- H1: "ReadMyReport in your language"
- Intro: "Blood test results explained natively in Indian languages,
  with Spanish and Portuguese coming soon. Each page is written
  fresh — not translated."
- A card per supported language showing:
  - Native name (large)
  - English label (small, muted)
  - Number of parameters available
  - Status badge: Live or Coming soon
  - Links to that language's most popular parameter pages
    (haemoglobin, vitamin-d, hba1c — the top 3)

**Language order:** English, Hindi, Telugu, Kannada, Malayalam,
Tamil, then Coming soon: Spanish, Portuguese.

**SEO:**
```typescript
title: "ReadMyReport in your language | ReadMyReport"
description: "Blood test results explained in Hindi, Telugu,
  Kannada, Malayalam and Tamil — written natively, not translated."
canonical: `${base}/languages`
```

**Add `/languages` to the sitemap** — it should appear in
`app/sitemap.ts`.

**3.2 Add `/languages` link to the footer**

The footer already has a links section. Add "Languages" linking to
`/languages`.

**TESTS:**

Positive: page returns 200; all 5 Indian languages show as Live
with correct parameter counts; Spanish and Portuguese show as
Coming soon; footer link resolves.

Negative: no flag emoji anywhere; no language shown as Live if it
has 0 published pages; page appears in sitemap.

Edge: renders at 390px without horizontal scroll; all native
scripts render (no tofu boxes — screenshot and inspect).

Commit: `"feat: /languages index page and footer link"`

---

## TASK 4 — Human tester pass

**4.0 — Playwright journey spec (`e2e/language-hub.spec.ts`).**

pageerror AND console-error listeners bound from step 1 at BOTH
390×844 and 1280×800.

*Part 1 — Discovery from the English page:*
1. Navigate to `/parameters/hemoglobin` by clicking from the homepage
2. Assert the globe button is `toBeVisible()` with text containing
   "languages"
3. Assert the count in the button is correct (English + all published
   Indian language versions)
4. Click the globe button — assert navigation to
   `/parameters/hemoglobin/languages`
5. Assert the hub H1 is `toBeVisible()`
6. Assert the breadcrumb shows "Haemoglobin" and "All languages"
   both `toBeVisible()`

*Part 2 — Hub page content:*
7. **`toHaveCount()`** on Live language cards — assert exactly the
   number of published languages for this slug
8. **Iterate every Live card with `.all()`** — assert each has a
   visible native-script name and a working href (click one, assert
   200, go back)
9. Assert Spanish and Portuguese appear in the Coming soon section
   `toBeVisible()` but are NOT clickable links
10. Assert the back link to the English page is `toBeVisible()`
    and resolves correctly on click
11. Assert zero console errors and zero pageerrors

*Part 3 — Language page roundtrip:*
12. Click the Hindi card — assert navigation to
    `/hi/parameters/hemoglobin`
13. Assert the Devanagari H1 is `toBeVisible()`
14. Assert a link back to English is `toBeVisible()`
15. `page.reload()` — assert the page still renders
16. Browser back — assert the hub page renders correctly

*Part 4 — Globe button absent when no languages:*
17. Navigate to a parameter page that has NO language versions
    (pick one not in the language files)
18. Assert the globe button does NOT appear — `not.toBeVisible()`
    or `toHaveCount(0)`

*Part 5 — The /languages index:*
19. Navigate to `/languages` by clicking the footer link
20. Assert the H1 is `toBeVisible()`
21. **Iterate all language cards with `.all()`** — assert each shows
    a parameter count and a status badge
22. Assert Hindi shows count matching
    `publishedLangPages("hi").length`
23. Assert Spanish and Portuguese show "Coming soon"
24. `page.reload()` — assert the page renders

*Part 6 — Signed-out user:*
25. Sign out completely
26. Navigate to `/parameters/hemoglobin/languages` directly
27. Assert the hub is fully readable — no login wall
28. Navigate to `/languages` directly
29. Assert it is fully readable — no login wall
30. Zero console errors, zero pageerrors across all steps

**4.1 — Visual inspection at 390px and 1280px.**

Take Playwright screenshots of:
- `/parameters/hemoglobin/languages` at both widths
- `/parameters/hemoglobin` (confirm globe button present and correct)
- `/languages` at both widths

Inspect each and state the result for:
- No tofu boxes (□) in any Indic script
- Globe button visible but not dominant on the English page
- Native script names render correctly in language cards
- No horizontal scroll at 390px on any page
- "Coming soon" cards are visually distinct from "Live" cards
- Chip row wraps cleanly

**4.2 — Link verification.**

Click every language card link on the hemoglobin hub and assert 200.
Click the globe button on the English hemoglobin page.
Click the back link on the hub.
Click the footer Languages link.

All must return 200. State each result.

**4.3 — SEO and hreflang spot-check.**

**Reciprocal hreflang check — critical.** The hub points to each
language page. Each language page must point back to the hub as
`x-default` AND to the English page as `en`. Check this is
reciprocal for at least three languages:
- `/parameters/hemoglobin/languages` → lists hi, te, kn, ml, ta
- `/hi/parameters/hemoglobin` → must carry hreflang pointing to
  hub as x-default and `/parameters/hemoglobin` as en
- Same for `/te/parameters/hemoglobin` and `/ta/parameters/hemoglobin`

If any language page is missing reciprocal hreflang, fix it before
deploying — broken hreflang clusters cause Google to ignore all of
them.

**4.3b — SEO spot-check.**

For `/parameters/hemoglobin/languages`:
- `x-default` hreflang points to the hub URL
- All 5 Indian language hreflang entries point to correct URLs
- `canonical` is self-referential
- Meta description is under 155 characters

For `/parameters/hemoglobin` (English):
- `x-default` now points to the hub, not the English page

**4.4 — Cross-surface consistency.**

The parameter count shown on `/languages` for Hindi must match
the actual count from `publishedLangPages("hi").length`.
State both numbers.

Gate: all checks pass, screenshots inspected. Commit:
`"test: language hub human-tester pass"`

---

## TASK 5 — Final validation and deploy

```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run build
```

**Regression matrix:**

| Check | Result |
|---|---|
| Hub page 200 for hemoglobin | |
| Hub x-default → hub URL | |
| English page x-default → hub URL | |
| Globe button shows correct count | |
| Globe button absent when no languages | |
| /languages page 200 | |
| /languages in sitemap | |
| Footer Languages link resolves | |
| Globe button journey passes at 390px | |
| Globe button journey passes at 1280px | |
| Hub page journey passes — both widths | |
| Coming-soon cards not clickable | |
| Hub readable signed out | |
| /languages readable signed out | |
| Hreflang reciprocal for hi/te/ta | |
| page.reload() on hub renders correctly | |
| Browser back from language page works | |
| No flags anywhere | |
| No tofu boxes in Indic scripts | |
| verify:pii 22/22 + canary | |
| verify:content 0/0 | |
| verify:seo 100% | |

```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
git push origin develop
```

Confirm the new pages are live:
```bash
curl -s -o /dev/null -w "%{http_code}" https://readmyreport.com/parameters/hemoglobin/languages
curl -s -o /dev/null -w "%{http_code}" https://readmyreport.com/languages
```

Update PROJECT_CONTEXT.md. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not use flag emoji for any language
- Must not show a language as Live if it has no published pages
  for that slug
- Must not set x-default to the English page — it must point to
  the hub
- Must not create a hub that 404s when a slug has no language
  versions — redirect to English instead
- Must not add more than one globe button per parameter page
- Must not block on one failure — five attempts then log and move on
- Must not skip the Playwright journey — 4.0 is mandatory
- Must not deploy without confirming hreflang is reciprocal
- Must not make the coming-soon cards clickable
- Must not show the globe button when a parameter has zero language versions
