# ReadMyReport — Language Parameter Index Pages + Search

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

---

## CONTEXT

ReadMyReport has 9 languages × 15 parameters = 135 language pages.
Currently:
- `/languages` cards link directly to `/[lang]/parameters/hemoglobin`
  — wrong UX, drops user on a random parameter
- There is no `/[lang]/parameters` index page listing all parameters
  in that language
- The `/parameters/[slug]/languages` hub has no search

This session fixes all three.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
- `content/i18n/data.ts` — langPagesAll, publishedLangPages
- `content/i18n/config.ts` — LANG_CONFIG, LANG_CODES
- `content/i18n/types.ts` — LangParameterPage type
- `app/te/parameters/[slug]/page.tsx` — existing dynamic route
- `app/parameters/[slug]/languages/page.tsx` — the hub page
- `app/languages/page.tsx` — the /languages index
- `content/hi/parameters.ts` — Hindi structure reference

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

---

## TASK 1 — `/[lang]/parameters` index page for all 9 languages

**Create `app/[lang]/parameters/page.tsx`** — a dynamic index page
that lists all published parameters for a given language.

**What it must show:**

- Breadcrumb: Home → Languages → [Language name] → All parameters
- H1 in the native language — e.g. "తెలుగులో రక్త పరీక్ష ఫలితాలు"
  (Blood test results in Telugu). Generate the H1 for each
  language via Gemini — one sentence, native script, no health
  claims.
- A search box — plain text input, filters the parameter list
  client-side as the user types. No API call. Searches both the
  native name and the English test name.
- A grid/list of parameter cards, each showing:
  - The native-script H1 of that parameter page (short form)
  - The English test name (smaller, muted)
  - A link to `/[lang]/parameters/[slug]`
- A "Back to all languages" link → `/languages`
- A "Read in English" link → `/parameters` (the English index)

**H1 per language** (generate natively via Gemini — one call per
language, ask for a natural heading a person would use):
- hi: something like "हिंदी में रक्त परीक्षण परिणाम"
- te: "తెలుగులో రక్త పరీక్ష ఫలితాలు"
- kn: "ಕನ್ನಡದಲ್ಲಿ ರಕ್ತ ಪರೀಕ್ಷೆಯ ಫಲಿತಾಂಶಗಳು"
- ml: "മലയാളത്തിൽ രക്തപരിശോധന ഫലങ്ങൾ"
- ta: "தமிழில் இரத்த பரிசோதனை முடிவுகள்"
- es: "Resultados de análisis de sangre en español"
- pt: "Resultados de exames de sangue em português"
- bn: "বাংলায় রক্ত পরীক্ষার ফলাফল"
- ar: "نتائج تحاليل الدم بالعربية" (with dir="rtl")

**The search box:**
- Placeholder in the native language — e.g. "खोजें..." (Hindi),
  "Buscar..." (Spanish), "ابحث..." (Arabic)
- Filters client-side — no page reload, no API
- Searches: native H1 text + English test name (testName field)
- Case-insensitive
- Shows "No results" in the native language when nothing matches
- The search box must be the first focusable element after the H1

**Static generation:**
```typescript
export function generateStaticParams() {
  return LANG_CODES.map(lang => ({ lang }));
}
```

**SEO:**
```typescript
title: `[Language name] blood test results | ReadMyReport`
description: `Blood test results explained in [language] — ...`
canonical: `${base}/[lang]/parameters`
inLanguage: [lang code]
hreflang: { en: `/parameters`, "x-default": `/languages` }
```

**Arabic RTL:** the Arabic index page must carry `dir="rtl"` on
the page wrapper and the search input must align correctly.

**TESTS** (`tests/lang-index.test.ts`):

*Positive:* each of the 9 languages has a valid index page;
`langPagesAll(lang).length` matches the card count; the search
input placeholder is in the native language; the H1 is in the
correct script.

*Negative — critical:* a language not in LANG_CODES returns 404;
the page does not show parameters from a different language; the
search box does not make any API calls (assert no network
requests to the Gemini or Supabase endpoints during filtering).

*Edge:* searching "hem" finds Haemoglobin; searching "TSH" finds
the TSH page; searching in the native script finds the parameter;
searching a term with no matches shows the "no results" message;
an empty search shows all parameters; Arabic search works RTL.

Commit: `"feat: /[lang]/parameters index page with search"`

---

## TASK 2 — Add search to the language hub page

The `/parameters/[slug]/languages` hub page currently lists
language cards with no search. Add a search box so users can
find their language quickly — especially useful as more languages
are added.

**Update `app/parameters/[slug]/languages/page.tsx`:**

- Add a search input above the Live language cards
- Placeholder: "Search languages..." (English, since this page
  is reached from the English parameter page)
- Filters client-side — searches native name AND English label
- Hides non-matching Live cards; Coming Soon section is always
  visible below regardless of search
- If search produces zero Live matches, show "Language not
  available yet" with a note that more are coming

**TESTS:**

*Positive:* searching "Hindi" shows the Hindi card; searching
"हिंदी" shows the Hindi card; searching "te" shows Telugu.

*Negative:* searching "Japanese" shows zero Live cards and the
"not available yet" message; searching clears correctly on
backspace; Coming Soon section stays visible during any search.

*Edge:* search is case-insensitive; partial matches work ("Ara"
finds Arabic); empty search shows all languages.

Commit: `"feat: search on language hub pages"`

---

## TASK 3 — Fix /languages cards to link to the index

Update `app/languages/page.tsx` so each Live language card links
to `/[lang]/parameters` instead of `/[lang]/parameters/hemoglobin`.

Also update the subtitle on each card from showing parameter chips
to showing "15 parameters available →" as a clear call to action.

**TESTS:**

*Positive:* clicking the Telugu card navigates to
`/te/parameters`; the card subtitle shows the correct parameter
count.

*Negative:* Coming Soon cards still have no link.

Commit: `"fix: /languages cards link to parameter index"`

---

## TASK 4 — Human tester pass

**4.0 — Playwright journey spec (`e2e/lang-index.spec.ts`)**

pageerror AND console-error listeners bound from step 1.
Run at BOTH 390×844 and 1280×800.

*Part 1 — Discovery flow:*
1. Navigate to `/languages`
2. Assert all 9+ Live language cards are `toBeVisible()`
3. Click the Telugu card — assert navigation to `/te/parameters`
4. Assert the H1 is `toBeVisible()` in Telugu script
5. Assert 15 parameter cards are visible — **`toHaveCount(15)`**
6. **Iterate all cards with `.all()`** — assert each has a
   visible native name and a working href

*Part 2 — Search on the index page:*
7. Type "hem" in the search box
8. Assert the Haemoglobin card is `toBeVisible()`
9. Assert other cards are filtered out — count < 15
10. Clear the search — assert all 15 cards return
11. Type "TSH" — assert the TSH card appears
12. Type "zzz" — assert the "no results" message `toBeVisible()`
13. Clear search — assert all 15 return

*Part 3 — Navigate to a parameter:*
14. Click the Haemoglobin card
15. Assert navigation to `/te/parameters/hemoglobin`
16. Assert the Telugu H1 is `toBeVisible()`
17. `page.goBack()` — assert the index page renders with all 15
18. `page.reload()` — assert the index page still renders

*Part 4 — Arabic index (RTL):*
19. Navigate to `/ar/parameters`
20. Assert `dir="rtl"` on the page or wrapper
21. Assert the search input is `toBeVisible()`
22. Type "TSH" in the search — assert the TSH card appears
23. Assert no horizontal scroll at 390px
24. Zero pageerrors

*Part 5 — Hub page search:*
25. Navigate to `/parameters/hemoglobin/languages`
26. Assert the search input is `toBeVisible()`
27. Type "Hindi" — assert the Hindi card is `toBeVisible()`
28. Type "हिंदी" — assert the Hindi card is `toBeVisible()`
29. Type "Japanese" — assert "not available yet" `toBeVisible()`
30. Clear search — assert all Live cards return
31. Assert Coming Soon section is `toBeVisible()` during search

*Part 6 — Signed out:*
32. Sign out completely
33. Navigate to `/te/parameters` directly
34. Assert the index is fully readable — no login wall
35. Navigate to `/languages` — assert readable
36. Zero console errors, zero pageerrors across all steps

**4.1 — Visual inspection at 390px and 1280px.**

Screenshot each new page type and inspect:
- `/te/parameters` — cards wrap cleanly, search box visible,
  no horizontal scroll
- `/ar/parameters` — RTL layout, search aligns correctly,
  no overflow
- `/parameters/hemoglobin/languages` with search visible
- `/languages` with updated card subtitles

**4.2 — Search correctness check.**

For `/te/parameters`, test and state the result:
- Search "hem" → finds Haemoglobin ✓/✗
- Search "TSH" → finds TSH ✓/✗
- Search native script term → finds parameter ✓/✗
- Search "zzz" → shows no-results message ✓/✗
- Clear → all 15 return ✓/✗

**4.3 — Link verification.**

Curl all 9 language index pages:
```bash
for lang in hi te kn ml ta es pt bn ar; do
  echo -n "$lang: "
  curl -s -o /dev/null -w "%{http_code}" \
    https://readmyreport.com/$lang/parameters
  echo
done
```
All must return 200.

**4.4 — Sitemap check.**

The 9 new index pages must appear in the sitemap:
```bash
curl -s https://readmyreport.com/sitemap.xml | grep "/parameters"" | grep -v "understand\|foods" | head -20
```
Assert `/hi/parameters`, `/te/parameters` etc. appear with
`readmyreport.com` domain (not workers.dev). State the count.

**4.5 — Long native-script parameter names.**

Some parameter names in Bengali and Arabic are long. At 390px,
assert parameter card titles wrap rather than overflow or truncate
mid-word. Screenshot the Bengali and Arabic index pages at 390px
and inspect the longest card name.

**4.6 — Empty state.**

Navigate to a language that has zero published parameters
(if any exists after filtering). Assert the empty state renders
a clear message, not a blank page or crash.

**4.7 — Keyboard navigation.**

On `/te/parameters`, tab through the page:
- Search box is reachable by keyboard
- Parameter cards are reachable by keyboard
- Enter on a card navigates to the parameter page
- Back navigates to the index

**4.8 — Cross-surface consistency.**

The parameter count shown on the `/te/parameters` index must
match `langPagesAll("te").length`. State both numbers.
The parameter count shown on `/languages` for Telugu must also
match. State both numbers. All three must agree.

Gate: all checks pass. Commit: `"test: lang index human-tester pass"`

---

## TASK 5 — Final validation and deploy

```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run build
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
git push origin develop
```

**Regression matrix:**

| Check | Result |
|---|---|
| All 9 /[lang]/parameters return 200 | |
| Each index shows correct parameter count | |
| Search filters client-side, no API calls | |
| Arabic index has dir=rtl | |
| Search on hub page works | |
| /languages cards link to index not hemoglobin | |
| Playwright journey passes at 390px | |
| Playwright journey passes at 1280px | |
| Signed-out index pages readable | |
| verify:pii 22/22 + canary | |
| verify:content 0/0 | |
| verify:seo 100% | |
| No horizontal scroll at 390px on any new page | |
| All 9 index pages in sitemap with correct domain | |
| Long names wrap at 390px — Bengali and Arabic | |
| Keyboard: search box and cards reachable by tab | |
| Cross-surface: index count == langPagesAll count | |

Update PROJECT_CONTEXT.md. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not link /languages cards to a specific parameter
- Must not make the search box call any API
- Must not skip the Playwright journey — 4.0 is mandatory
- Must not hide the Coming Soon section during hub search
- Must not use Arabic-Indic numerals anywhere
- Must not block on one failure — five attempts then log and move on
- Must not deploy without all 9 index pages returning 200
- Must not omit the new index pages from the sitemap
- Must not let long Bengali or Arabic names overflow at 390px
