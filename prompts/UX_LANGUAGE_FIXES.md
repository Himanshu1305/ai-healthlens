# UX FIX — LANGUAGE BANNER + SHARE/LANGUAGE LINKS ON TOP

**Project:** ReadMyReport (ai-healthlens)
**Created:** 17 September 2026
**Branch:** run on `develop`
**Scope:** 2 targeted UX fixes — no architecture changes

---

## HOW TO RUN

```bash
cd ~/Development/ai-healthlens
git checkout develop
git pull
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/UX_LANGUAGE_FIXES.md and execute it completely.
Both fixes. Each gets its own commit.
Emit [1/2 DONE] and [2/2 DONE] after each fix.
```

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN
- Never `git add -A`
- `pageerror` listener on every Playwright journey from step 1
- `toBeVisible()` not DOM presence
- Both viewports: 390×844 (mobile) and 1280×800 (desktop)
- Screenshots saved to `screenshots/ux-fixes/`
- Before changing any file, grep and paste current behaviour
  into the commit message

---

## BASELINE

Before touching any code:

```bash
npm test 2>&1 | tail -5
node scripts/verify-seo.ts 2>&1 | tail -3
node scripts/verify-pii.ts 2>&1 | tail -3
```

Record counts. Any pre-existing failures noted but do not block the fixes.

---

## FIX 1 — Language banner on /parameters and all language index pages

### Context

The `/parameters` page lists 171 parameters across 16 panels with a
filter box. There is no visible indication that the same content is
available in 9 other languages. Users have no way to discover the
language versions unless they already know to visit `/languages`.

### What to build

Add a prominent banner **between** the page heading ("Lab parameters
explained") and the "171 tests across 16 panels" line.

**Banner text:**
```
Available in 9 languages → Browse all languages
```

Where "Browse all languages" is a link to `/languages`.

**Visual requirements:**
- Clearly visible — not a grey note, not fine print
- Feels like an invitation to explore, not a disclaimer
- Consistent with the existing design system (use existing colour
  tokens, border styles, and spacing — do not introduce new CSS variables)
- Must not push the "171 tests across 16 panels" line or the filter box
  down in a way that disrupts the page flow — keep it compact

**Apply to all 10 parameter index pages:**
- `/parameters` (English)
- `/hi/parameters` (Hindi)
- `/te/parameters` (Telugu)
- `/kn/parameters` (Kannada)
- `/ml/parameters` (Malayalam)
- `/ta/parameters` (Tamil)
- `/es/parameters` (Spanish)
- `/pt/parameters` (Portuguese)
- `/bn/parameters` (Bengali)
- `/ar/parameters` (Arabic)

On Arabic `/ar/parameters`: the banner must render RTL — text flows
right-to-left, the arrow points left, the link is on the left side.
Test this explicitly.

**Do NOT:**
- Move or change the "171 tests across 16 panels" line
- Change the filter box
- Change any existing nav links
- Add the banner to individual parameter pages (those are Fix 2)

### Tests

```
describe('Fix 1 — Language banner on parameter index pages')
  it('POSITIVE: banner visible on /parameters at 1280×800')
  it('POSITIVE: banner visible on /parameters at 390×844 without overflow')
  it('POSITIVE: banner links correctly to /languages')
  it('POSITIVE: banner visible on /hi/parameters')
  it('POSITIVE: banner visible on /ar/parameters with RTL layout')
  it('POSITIVE: banner visible on /es/parameters, /pt/parameters')
  it('NEGATIVE: "171 tests across 16 panels" line unchanged')
  it('NEGATIVE: filter box unchanged and still functional')
  it('NEGATIVE: no existing nav links broken')
  it('EDGE: banner on /ar/parameters — text and arrow direction are RTL')
```

**Screenshots required:**
- `/parameters` at 390×844
- `/parameters` at 1280×800
- `/ar/parameters` at 1280×800 (RTL check)
- `/hi/parameters` at 390×844

**Emit:** `[1/2 DONE] Fix 1 — language banner — <tests> tests — commit <sha>`

---

## FIX 2 — Share and language links moved to top of all parameter pages

### Context

On `/parameters/hemoglobin` (and all other parameter pages), two
important elements exist but are buried in the page:
- "Share on WhatsApp" link
- "Available in 10 languages →" link

Users scanning the page from the top miss both. They need to be
moved to immediately below the answer-first block, before any other
content sections, and made bold and visually prominent.

### What to build

**Placement:** immediately below the answer-first block (the first
paragraph after the H1), BEFORE any other section (food hub, lifestyle
notes, FAQ etc.).

**Layout — two rows, both bold:**

Row 1 — Share:
```
Share this page: [WhatsApp icon or label] Share on WhatsApp
```

Row 2 — Languages:
```
Read in your language: [language links as pills or bold text]
```

The language links show every available language for this parameter.
The current page language is visually marked as active/selected
(e.g. different background, underline, or bold — use the design system).

**Language-specific WhatsApp URLs:**
- On `/parameters/hemoglobin` → WhatsApp URL contains
  `readmyreport.com/parameters/hemoglobin`
- On `/hi/parameters/hemoglobin` → WhatsApp URL contains
  `readmyreport.com/hi/parameters/hemoglobin`
- On `/ar/parameters/hemoglobin` → WhatsApp URL contains
  `readmyreport.com/ar/parameters/hemoglobin`
The pre-filled message language should match the page language for
Hindi (Devanagari message for Hindi pages). For other language pages,
English message is acceptable.

**Apply to:**
- All English parameter pages (`/parameters/[slug]`)
- All 9 language variant pages (`/[lang]/parameters/[slug]`)

**Edge case — parameters not available in all languages:**
Some parameters only have pages in a subset of languages. Show only
the languages that actually have a page for that parameter. Do not
show a link to a language version that would 404.

**Do NOT:**
- Change the answer-first block content
- Change any other section order
- Move or remove the existing WhatsApp or language links if they exist
  elsewhere — replace them in their current location with the new
  top-placement treatment, or remove the buried duplicates if the
  top placement makes them redundant (check which is the case first,
  paste the current behaviour in the commit message)

### Tests

```
describe('Fix 2 — Share and language links at top of parameter pages')
  it('POSITIVE: WhatsApp link visible below answer-first block at 1280×800 on /parameters/hemoglobin')
  it('POSITIVE: WhatsApp link visible below answer-first block at 390×844')
  it('POSITIVE: language links visible below answer-first block')
  it('POSITIVE: current language marked as active on /hi/parameters/hemoglobin')
  it('POSITIVE: WhatsApp URL on /hi/parameters/hemoglobin contains the Hindi URL')
  it('POSITIVE: on /ar/parameters/hemoglobin, layout is RTL')
  it('NEGATIVE: answer-first block content unchanged')
  it('NEGATIVE: no parameter page returns 404 after the change')
  it('NEGATIVE: verify:seo page count unchanged')
  it('EDGE: a parameter with only 3 language versions shows only 3 language links')
  it('EDGE: WhatsApp URL encodes correctly for parameter names with apostrophes and slashes (A/G Ratio, Bilirubin-Direct)')
```

**Screenshots required:**
- `/parameters/hemoglobin` at 390×844 showing new top placement
- `/parameters/hemoglobin` at 1280×800 showing new top placement
- `/hi/parameters/hemoglobin` at 390×844 showing active Hindi marker
- `/ar/parameters/hemoglobin` at 1280×800 showing RTL layout

**Emit:** `[2/2 DONE] Fix 2 — share/language links on top — <tests> tests — commit <sha>`

---

## FINAL

```bash
npm test 2>&1 | tail -5
node scripts/verify-seo.ts 2>&1 | tail -3
node scripts/verify-pii.ts 2>&1 | tail -3
```

Compare against baseline. Any regression — fix it before pushing.
`verify:pii` must pass — the language banner and share links must not
log or persist any user identifier.

Push to `develop`. Report both commit SHAs, screenshot paths, and
final verify counts.

Open a PR:
```bash
gh pr create --base main --head develop \
  --title "ux: language banner on /parameters + share/language links to top of parameter pages" \
  --body "Fix 1: prominent 'Available in 9 languages' banner on all 10 parameter index pages including Arabic RTL. Fix 2: WhatsApp share and language links moved to immediately below the answer-first block on all parameter pages, with current language marked active and language-specific WhatsApp URLs."
```

**DO NOT MERGE** — report the PR URL for review.
