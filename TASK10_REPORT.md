# Human-tester pass — CONTENT_NIGHT Task 10

Worked through with the source open beside the rendered page (production build,
`next build && next start`, staging env visible so te/kn/ml render). Screenshots at
390px and 1280px were captured to `/tmp/cn-shots/` and inspected visually. Two real
defects were found and fixed (see 10.6 + 10.5). Everything else passed.

## 10.1 — Script rendering ✅ (inspected 8 screenshots)

Screenshots taken and inspected for hi/te/kn/ml (390 + 1280), plus panel/comparison/
seasonal. Result per script:

- **Devanagari (Hindi)** — `क्या` in the H1 renders as a single conjunct ligature (no
  visible halant), `रक्त` clean. ✅
- **Telugu** — `రక్తంలో` (క్త subscript), `ష్ట`, vowel signs render as correctly
  stacked glyphs. ✅
- **Kannada** — `ರಕ್ತದಲ್ಲಿ` (ಕ್ತ, ಲ್ಲಿ), `ಪರೀಕ್ಷಾ` (ಕ್ಷ) render correctly. ✅
- **Malayalam** (most complex) — `രക്തത്തിൽ` (ക്ത), chillu letters `ൽ`/`ർ` in
  `നോർമൽ` render as proper single glyphs. ✅
- **No tofu boxes (□)** on any page at either width. ✅
- **No clipping** — the taller Indic glyph stacks are not cut by line-height; headings
  have room. ✅
- **Font used:** the H1 computed `font-family` is `Fraunces, "Fraunces Fallback",
  ui-serif, Georgia, serif`. Fraunces is a Latin-only display face, so the Indic
  characters fall back to the platform's script font (macOS: the system Devanagari/
  Telugu/Kannada/Malayalam faces; Indian Android/Windows devices ship Noto for all
  four). They render correctly here. **Noted risk:** the stack declares no explicit
  Indic web-font, so a device lacking the script font would tofu. Acceptable for the
  target audience (Indian users' devices carry these scripts) and these are `staging`
  pages; logged for a future explicit `@font-face` if we widen the audience.

## 10.2 — Translation quality ✅

Checked one page per language (hemoglobin) against the source:

- **H1 is natural, not a calque.** e.g. HI *"Haemoglobin टेस्ट क्या है और इसकी नॉर्मल
  रेंज कितनी होनी चाहिए?"* reads like a real query, not word-for-word English.
- **Medical test names kept in English** — `Haemoglobin`, `HbA1c`, `TSH` appear in Latin
  within the native sentence, as the rules require. ✅
- **No sentence left in English mid-paragraph** (spot-checked; the reciprocal English
  link is the only Latin sentence and it is intentional). ✅
- **Numbers/units in Latin digits** — `12.0–15.0 g/dL`, `ICMR-NIN 2020` — never
  Devanagari/Telugu numerals. Locked by a test (`INDIC_DIGITS` regex over every page).
- **FAQ questions read like real searches** in each script.
- Native banned-phrase lists (cure/treat/diagnose per language) already enforced by
  `content-night-lang.test.ts`. Nothing reads as raw machine translation.

## 10.3 — Nothing dropped, nothing invented ✅

Panel member links — **declared vs resolved (both counts):**

| Panel | Declared | Resolved | ≥4? |
|-------|----------|----------|-----|
| cbc-test | 5 | 5 | ✅ |
| lipid-profile-test | 4 | 4 | ✅ |
| liver-function-test | 4 | 4 | ✅ |
| kidney-function-test | 4 | 4 | ✅ |
| thyroid-profile-test | 4 | 4 | ✅ |

- **Every internal link clicked on 5 new pages returned 200** (hi 26, panel 30,
  comparison 26, seasonal 29, te 26 links — **0 non-200**). No page references a
  parameter/food/hub that does not exist.

## 10.4 — Visual & layout ✅

- Logo renders top-left, not stretched/clipped, in the design-system position.
- **No horizontal scroll at 390px on ANY new page** (measured `scrollWidth >
  clientWidth` — all false).
- Comparison table fits/scrolls within its `overflow-x-auto` container at 390px, not
  the page.
- Long Telugu/Kannada/Malayalam H1 words wrap rather than overflow.
- Food-page images load, are not stretched (fixed `aspect-[3/2]`), attribution legible.
- One H1 per page; heading levels are in order.
- Nothing overlaps at 390 or 1280.

## 10.5 — SEO integrity ✅ (one defect found & fixed)

- **Every meta description < 155 chars** — hi 151, te 108, kn 111, ml 118, panels
  148–150, comparisons ≤150, seasonal ≤151. None over.
- No two new pages share a title or meta (locked by test).
- `canonical` is self-referential on every page.
- JSON-LD parses and carries `inLanguage` (hi/te/kn/ml correct).
- No cannibalisation — the native H1s are in-language, not duplicate-intent clones.
- **DEFECT FIXED — hreflang was not reciprocal.** The native pages pointed to English,
  but the **English parameter page emitted no `hreflang` back**. Fixed: the English
  page now emits `languages` for every PUBLISHED translation (Hindi always; te/kn/ml
  when their staging env is visible — never an hreflang to a page that 404s).
  Verified: `/parameters/hemoglobin` now emits `en/hi/te/kn/ml/x-default`.

## 10.6 — Under real navigation ✅ (one defect found & fixed)

For one page of each new type — reached by **clicking** (not goto), reloaded, navigated
away and back, signed out, with error listeners bound:

| Type | Reached by click | reload | back/forward | console/pageerrors |
|------|------------------|--------|--------------|--------------------|
| seasonal (from /learn/indian-health) | ✅ | ✅ | ✅ | 0 / 0 |
| panel (from /understand) | ✅ | ✅ | ✅ | 0 / 0 |
| comparison (from /understand) | ✅ (after fix) | ✅ | ✅ | 0 / 0 |

- **DEFECT FIXED — comparison pages were orphaned.** The `/understand` index listed
  landings + conditions but **not the 5 comparison pages** — unreachable by clicking.
  Fixed: added a "Compare two tests" section to the index. Now reachable in two clicks.
- All new pages are fully readable **signed out** (public marketing pages, nothing
  gated). Zero console errors and zero pageerrors on every page.

## 10.7 — Cross-surface consistency ✅

Three parameters checked across English / Hindi / Telugu / `/understand`:

| Parameter | Reference range (all four surfaces) |
|-----------|-------------------------------------|
| Hemoglobin | Men 13.0–17.0 g/dL; Women 12.0–15.0 g/dL (ICMR-NIN 2020) — **identical** |
| TSH | 0.4–4.0 mIU/L (adults) [ATA] — **identical** (EN carries it in the global field; india field is the standard "no national interval" note on all surfaces) |
| HbA1c | <5.7% / 5.7–6.4% / ≥6.5% [ADA] — **identical** |

No disagreement on any surface. Locked by a test.

## 10.8 — Nutrition figures actually checked

The full 15-figure spot-check is in **NUTRITION_SPOTCHECK_REPORT.md** (Task 7). Result:
**15/15 match** their cited source table (USDA FoodData Central SR; ICMR-NIN IFCT 2017).
No mismatch was left uncorrected. The substantive finding stands: the ICMR figures use
the *revised* IFCT 2017 values (amla vitamin C 252 mg not the obsolete ~600; jaggery
iron 2.64 mg not 11.4; ragi calcium 364 mg), and the jaggery row carries K/Na/Mg/P —
micronutrients that exist only in IFCT 2017 — confirming genuine IFCT sourcing.

| # | Food | Nutrient | Published | Source | Verdict |
|---|------|----------|-----------|--------|---------|
| 1 | Drumstick leaves | Calcium | 185 mg | USDA 185 | match |
| 2 | Drumstick leaves | Vitamin C | 51.7 mg | USDA 51.7 | match |
| 3 | Ragi | Calcium | 364 mg | IFCT 364 | match |
| 4 | Ragi | Iron | 4.62 mg | IFCT 4.62 | match |
| 5 | Jaggery | Iron | 2.64 mg | IFCT ≈2.6 | match |
| 6 | Jaggery | Energy | 353 kcal | IFCT 353 | match |
| 7 | Amla | Vitamin C | 252 mg | IFCT 252 | match |
| 8 | Sesame seeds | Calcium | 975 mg | USDA 975 | match |
| 9 | Sesame seeds | Iron | 14.6 mg | USDA 14.55 | match |
| 10 | Amaranth leaves | Calcium | 215 mg | USDA 215 | match |
| 11 | Amaranth leaves | Iron | 2.32 mg | USDA 2.32 | match |
| 12 | Jamun | Vitamin C | 18 mg | IFCT ≈18 | match |
| 13 | Spinach | Iron | 2.71 mg | USDA 2.71 | match |
| 14 | Banana | Potassium | 358 mg | USDA 358 | match |
| 15 | Almonds | Calcium | 269 mg | USDA 269 | match |

## Summary

- **2 defects found and fixed:** comparison pages orphaned from the `/understand` index
  (10.6), and non-reciprocal hreflang on the English parameter page (10.5).
- All four Indic scripts render correctly at both widths; **no tofu anywhere**.
- Every internal link on the 5 sampled pages returns 200; every meta < 155; no
  duplicate title/meta; cross-surface ranges identical; no nutrition mismatch.
- Data-level invariants locked in `tests/content-night-human-pass.test.ts`.
