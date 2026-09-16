# PRE-LAUNCH FORENSIC AUDIT — ReadMyReport

**Project:** ReadMyReport (ai-healthlens)
**Created:** 14 September 2026
**Branch:** run on `develop` (before merging to main)
**Purpose:** Full end-to-end quality gate before public launch. Mimics a
senior QA engineer doing a forensic audit. Every bug found must be fixed
and retested before the audit is considered complete.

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
Read prompts/PRELAUNCH_AUDIT.md and execute it completely.
This is a pre-launch forensic audit — fix every bug found before moving on.
Do not stop early. Emit the [AUDIT N/20 DONE] progress line after each section.
```

---

## WHAT THIS IS

This is not a regression suite. This is a forensic pre-launch audit that:

1. **Mimics a human tester** — not just asserting DOM presence, but reading
   rendered content, checking visual layout, clicking every interactive element,
   navigating as a real user would, and catching things automated tests miss
2. **Covers every page type across every language** — not a sample
3. **Tests positive, negative, and edge cases for every feature**
4. **Fixes every bug it finds** — each bug gets its own fix commit with
   before/after evidence, then a retest confirms it's resolved
5. **Produces a written audit report** — a `PRELAUNCH_AUDIT_REPORT.md`
   documenting every test run, every bug found, every fix applied, and
   a final launch-ready or not-launch-ready verdict

**If you find a bug: fix it, retest, then continue the audit.**
Do not list bugs and move on. Fix them.

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN
- T2 line holds — never state a diagnosis, never predict an outcome
- Never `git add -A`
- `pageerror` listener on every Playwright journey from step 1
- `toBeVisible()` not DOM presence
- Both viewports on every visual check: 390×844 (mobile) and 1280×800 (desktop)
- Both user states: logged out and logged in as Pro
- Screenshots saved to `screenshots/audit/` for every section

---

## AUDIT SECTIONS

### [AUDIT 1/20] — BASELINE AND ENVIRONMENT

Before starting:

```bash
npm test -- --reporter=verbose 2>&1 | tail -20
node scripts/verify-pii.ts
node scripts/verify-content.ts
node scripts/verify-seo.ts
npx playwright test --reporter=list 2>&1 | tail -20
```

Record all counts in `PRELAUNCH_AUDIT_REPORT.md`. Any pre-existing
failures are noted but do not block the audit — note them and continue.

Also record:
- Total parameter pages (English + all languages)
- Total pattern pages
- Total condition pages
- Total system hub pages
- Total static pages from the build output

---

### [AUDIT 2/20] — LOGO AND BRANDING AUDIT

Check logo presence, correct rendering, and correct linking on every
page type. The logo must:
- Render at correct size (not stretched, not pixelated)
- Link to the homepage
- Be present on both mobile and desktop
- Not be cut off or overflow its container

**Pages to check (screenshot each at both viewports):**
- Homepage `/`
- Parameters index `/parameters`
- A parameter page `/parameters/hemoglobin`
- A Hindi parameter page `/hi/parameters/hemoglobin`
- Results page (upload a report to get one)
- Systems hub `/systems`
- A system page `/systems/liver`
- Pattern page `/patterns/` (index)
- A pattern page `/patterns/[slug]`
- Condition page `/conditions/` (index)
- A condition page `/conditions/[slug]`
- Languages page `/languages`
- About pages `/about/methodology`, `/about/medical-safety`,
  `/about/editorial-policy`, `/about/grievance-redressal`
- The shared report view `/share/[token]` (generate a token first)
- 404 page (navigate to `/this-page-does-not-exist`)

**Negative test:** logo must NOT appear on the shared report view as a
clickable nav element that reveals account info (it can appear as a
watermark/attribution, not as a nav link).

Fix any logo rendering bug before moving on.

---

### [AUDIT 3/20] — ALL PAGES LOAD: ENGLISH

Navigate to every English page type and confirm HTTP 200, no console
errors, no blank content, correct title tag.

**Parameter pages (sample 20 across the 165+ total):**
- 5 from the original 151
- 5 derived/calculated (eGFR, Chol:HDL, HOMA IR, eAG, De Ritis)
- 5 CBC/oncology supportive (TLC, PCV, LDH, Ferritin, D-dimer)
- 5 oncology batch 2 (Immunoglobulins IgG, SPEP, CYFRA 21-1, NSE, Beta-2 Microglobulin)

For each: confirm page loads, answer-first block present, FAQ section
present, no "undefined" or "[object Object]" in the rendered text.

**Tumour marker pages — these are noindex:**
Navigate to each of the 8 tumour marker pages + 7 oncology batch 2
pages. Confirm:
- Page loads (HTTP 200)
- `<meta name="robots" content="noindex">` in page source
- Non-specificity block is the FIRST paragraph of content
- Lab-comparability block (data-testid="lab-comparability") visible
- T2 check: read the first three paragraphs — no diagnosis stated

**Pattern pages:** navigate to all 33 pattern pages. Confirm load,
comfortNote present, cannotDetermine section present.

**Condition pages:** navigate to all 20 condition pages. Confirm load,
no "you have X" language anywhere on the page.

**System hubs:** navigate to all 13 `/systems/[slug]` pages. Confirm
load, parameter list present, links resolve.

**Fix any page that returns 404, blank content, or console error.**

---

### [AUDIT 4/20] — ALL PAGES LOAD: 9 LANGUAGES

Navigate to parameter pages in all 9 languages. For each language,
test a sample of 10 pages (mix of original 44, new derived, new CBC).

**Languages:** Hindi (`/hi/`), Telugu (`/te/`), Kannada (`/kn/`),
Malayalam (`/ml/`), Tamil (`/ta/`), Spanish (`/es/`), Portuguese
(`/pt/`), Bengali (`/bn/`), Arabic (`/ar/`)

**For each language × 10 pages:**
- Page loads (no 404, no blank)
- Content is in the correct script (Devanagari for Hindi, Arabic for Arabic etc.)
- No English strings leak into the page (check visible text, not just
  the HTML — the page may have English parameter names which is acceptable,
  but the explanation text must be in the target language)
- No "undefined", "[object Object]", or raw JSON visible
- Arabic pages: RTL layout correct at both viewports (text flows right-to-left,
  nav items in correct order)
- Screenshot each language at 390×844

**Language hub pages:** navigate to `/[lang]/parameters` for each
language. Confirm load and correct script.

**Fix any page returning 404 or showing wrong language content.**

---

### [AUDIT 5/20] — HOMEPAGE FORENSIC AUDIT

Navigate to the homepage at both viewports. Screenshot every section.

**Check each element:**

- [ ] Logo renders, links to `/`
- [ ] Hero section: headline visible, not truncated on mobile
- [ ] "How it works" 4-step explainer visible **above the fold** at 390×844
  (first 2 steps visible without scrolling)
- [ ] Step 1 text mentions "never stored, never used to train AI"
- [ ] Step 3 text mentions 9 languages
- [ ] Step 4 text mentions appointment guide
- [ ] 5 situation tiles present and render correctly at 390×844
  (no overflow, no truncation, all 5 visible with scroll)
- [ ] Clicking each tile: sets context flag, no error
- [ ] Privacy trust strip: 3 items visible (never stored, not used to train AI,
  DPDP compliant)
- [ ] "Works with reports from any Indian lab" statement present
- [ ] "We don't sell tests" statement present
- [ ] Navigation: all links work (Parameters, Languages, About, Login/Signup)
- [ ] Languages link in nav: present and goes to `/languages`
- [ ] Footer: all links work, editorial policy and grievance redressal present
- [ ] No broken images or missing icons
- [ ] Page loads in under 3 seconds (measure with Playwright timing)

**Negative tests:**
- [ ] No pricing language on the homepage (unless it's the legitimate pricing
  section — check that no "upgrade" or "subscribe" language appears in the
  wrong context)
- [ ] No "Add test" or test-ordering language anywhere on the homepage

**Edge case:** homepage on a device with `rmr_lang_pref = 'hi'` set —
confirm the homepage itself stays in English (it does not have a Hindi
version) but the language selector shows Hindi as selected.

---

### [AUDIT 6/20] — REPORT UPLOAD AND EXTRACTION FORENSIC

This section tests the core product flow. Use real test reports.

**Test report set (create/use existing fixtures):**
- A TATA 1mg PDF report with 40 parameters
- A report with TLC and PCV (to test Tier 2 fallback)
- A report with a completely unknown parameter name
- A report with 0 out-of-range values (all normal)
- A report with 15+ out-of-range values
- A report with a `<0.005` value (operator rendering test)
- A corrupt/invalid PDF
- An image file (JPG of a report)
- A non-report PDF (e.g. a random document)

**For each test report, verify:**

POSITIVE (valid reports):
- [ ] Upload completes without error
- [ ] Extraction shows correct parameter count
- [ ] Every extracted parameter has a value and a unit
- [ ] BUN and Urea appear as SEPARATE parameters (alias canonicalization)
- [ ] SGOT and AST merge correctly to one canonical parameter
- [ ] TLC and PCV show Tier 2 descriptions (not the dead-end message)
- [ ] `<0.005` renders with the `<` operator, not as `—0.005` or `-0.005`
- [ ] Method column appears when present in the source report
- [ ] Missing-parameter log fires for unknown parameters (check the
  `missing_parameters` table in Supabase Studio after upload)

NEGATIVE (invalid/unexpected inputs):
- [ ] Corrupt PDF: shows a clear error message, does not crash
- [ ] Non-report PDF: extraction completes but "cannot tell us" section
  covers most parameters — does NOT crash or show raw error
- [ ] Oversized file: shows a file-size error before attempting extraction

EDGE CASES:
- [ ] Report with 0 out-of-range: triage signal shows all-clear,
  reassuring section shows all parameters, Part A is empty (not crashing)
- [ ] Report with 15+ out-of-range: Part A shows ALL of them (not capped
  at 4) — this is the fixed bug from Night 5
- [ ] Unknown parameter: Tier 3 rewritten message appears
  ("we don't recognise this test yet — make a note to ask your doctor")
  — NOT the old "We don't have a plain-language description" message

---

### [AUDIT 7/20] — RESULTS PAGE FORENSIC AUDIT

Using a real uploaded report (the TATA 1mg 40-parameter report):

**Layout and content (both viewports, screenshot each section):**
- [ ] Triage signal renders (all-clear/routine/timely label and colour)
- [ ] Header triplet: total tested / out of range / within range — numbers correct
- [ ] Positive-framing chip: "N parameters within healthy range → View all" present
- [ ] Results grouped by body system (not a flat list)
- [ ] Each system shows the correct out-of-range fraction (e.g. "5/9")
- [ ] Out-of-range systems expanded by default; normal systems collapsed
- [ ] Part A: all flagged parameters visible — NOT capped at 4
- [ ] Part B: combination rules present and link to pattern pages
- [ ] Reassuring section present and collapsible
- [ ] Cannot-tell-us section: teaser visible, chevron works, full section expands
- [ ] Cannot-tell-us count matches actual Tier 3 parameter count (not Tier 2+3)
- [ ] "Not tested in this report" section: no "Add test" language
- [ ] WhatsApp share button NOT present on results page
- [ ] Print button present
- [ ] Doctor PDF button present
- [ ] Share button present

**Interactive elements:**
- [ ] Expand/collapse each system — works at both viewports
- [ ] Click a flagged parameter — expands the parameter card
- [ ] Parameter card shows: value, unit, range, flag label, method (if present)
- [ ] BandedScale renders for HbA1c with correct band highlighted
- [ ] BandedScale renders for eGFR with correct G1–G5 band
- [ ] BandedScale renders for Fasting Glucose with correct ADA band
- [ ] Band label does NOT say "you have diabetes" or equivalent
- [ ] Click "View all" on reassuring section — all normal params visible
- [ ] Click through to a parameter page from the results card — works

**Language switch on results:**
- [ ] Set `rmr_lang_pref = 'hi'` in localStorage → reload results page
- [ ] Triage signal label in Hindi
- [ ] Part A heading in Hindi ("ध्यान देने योग्य परिणाम" or equivalent)
- [ ] Part B heading in Hindi
- [ ] System group labels in Hindi
- [ ] Flag labels in Hindi (above/below/within range)
- [ ] Switch back to English → full English regression, no Hindi leaking

---

### [AUDIT 8/20] — DOCTOR PDF FORENSIC AUDIT

Generate doctor PDFs under multiple conditions:

**English PDF:**
- [ ] Generates and downloads without error
- [ ] Part 1 framing note present ("generated summary — read alongside original report")
- [ ] All flagged parameters present (not capped at 4)
- [ ] Method column present for parameters that have it
- [ ] Age and sex shown (privacy-banded, not exact age)
- [ ] Previous value AND previous reference range shown for returning users
  (upload 2 reports for the same user to test this)
- [ ] Named bands (HbA1c, Cholesterol, Vitamin D, Triglycerides) shown
- [ ] Triage signal present
- [ ] Appointment guide section present (4 sections: bring, tell, ask, next steps)
- [ ] Attribution footer present
- [ ] No raw "[object Object]" or "undefined" in the PDF text
- [ ] PDF renders correctly on mobile (iOS Safari download and open)

**Hindi PDF:**
- [ ] Set `rmr_lang_pref = 'hi'`, generate PDF
- [ ] Section headings in Hindi (Devanagari script)
- [ ] Parameter names in English (not Devanagari)
- [ ] Values, units, and reference ranges in English
- [ ] Devanagari text renders correctly (not as boxes or question marks)
- [ ] Attribution footer in English
- [ ] Screenshot page 1 of the Hindi PDF

**Negative:**
- [ ] PDF generation with no language preference → English PDF (no error)
- [ ] PDF for a report with 0 flagged params → Part 1 is empty but Part 2
  shows all params (no crash)

---

### [AUDIT 9/20] — SHAREABLE LINK FORENSIC AUDIT

**Generate and test:**
- [ ] "Share with doctor" button visible on results page
- [ ] Clicking generates a URL with a UUID token
- [ ] URL is copyable with one click
- [ ] WhatsApp message pre-fill contains the correct URL
- [ ] Open the shared URL in an incognito window (no cookies, no auth)
- [ ] Shared view renders without login prompt
- [ ] Shared view shows: triage signal, Part A (all flagged), Part B, appointment guide
- [ ] Shared view shows: Doctor PDF download button
- [ ] Shared view does NOT show: user name, account controls, pricing, upload button
- [ ] Shared view logo: present as attribution but does NOT link to account dashboard

**Negative:**
- [ ] Navigate to `/share/invalid-uuid` → "link not found" message (not 404, not error page)
- [ ] Manually expire a token in Supabase Studio (set expires_at to past) →
  navigate to the link → "this link has expired" message

**Edge:**
- [ ] Same token accessed from two different browsers simultaneously → both work
- [ ] Shared view on mobile (390×844) → readable layout, PDF button works

---

### [AUDIT 10/20] — WHATSAPP SHARE FORENSIC AUDIT

- [ ] WhatsApp share button present on EVERY English parameter page (spot-check 10)
- [ ] WhatsApp share button present on Hindi parameter pages (spot-check 5)
- [ ] WhatsApp button NOT present on results page
- [ ] WhatsApp button NOT present on system hub pages
- [ ] Clicking the button generates correct URL:
  `https://wa.me/?text=ReadMyReport%20—%20[encoded parameter name]...`
- [ ] URL decodes correctly (no double-encoding, no broken characters)
- [ ] On a Hindi parameter page, message is in Hindi with the Hindi URL
- [ ] Special characters in parameter names (apostrophes, hyphens) encode correctly
  (test with "Bilirubin-Direct" and "A/G Ratio")

---

### [AUDIT 11/20] — PRINT LAYOUT FORENSIC AUDIT

Using Playwright's `page.emulateMedia({ media: 'print' })`:

- [ ] Navigation hidden in print view
- [ ] Upload button hidden
- [ ] Share button hidden
- [ ] Doctor PDF button hidden
- [ ] Persona tiles hidden
- [ ] "How it works" section hidden (if on results page)
- [ ] Footer nav hidden
- [ ] Triage signal VISIBLE
- [ ] Part A VISIBLE (all flagged params, not capped)
- [ ] Part B VISIBLE
- [ ] Reassuring section VISIBLE
- [ ] Cannot-tell-us section VISIBLE
- [ ] System groups VISIBLE
- [ ] Parameter sliders/range bars hidden — replaced with plain text ranges
- [ ] Very long report (40+ params) — no content cut off between pages
  (use Playwright PDF generation to check page breaks)

---

### [AUDIT 12/20] — LANGUAGE SELECTOR FORENSIC AUDIT

- [ ] Language selector visible in main nav at desktop (1280×800)
- [ ] Language selector visible in mobile nav (390×844) — fits without overflow
- [ ] All 9 languages listed: English, हिंदी, తెలుగు, ಕನ್ನಡ, മലയാളം,
  தமிழ், Español, Português, বাংলা, العربية
- [ ] Current language highlighted/selected in the dropdown
- [ ] Selecting Hindi from English parameter page → navigates to Hindi equivalent
- [ ] Selecting English from Hindi parameter page → navigates to English equivalent
- [ ] Selecting Arabic → page renders RTL, selector itself renders RTL correctly
- [ ] Selecting a language on the results page → stays on results page,
  sets preference, UI switches language
- [ ] Language preference persists across navigation (set Hindi, click to another
  page — Hindi preference maintained)
- [ ] "Languages" link in nav → goes to `/languages` index

---

### [AUDIT 13/20] — ASK MEERA FORENSIC AUDIT

Using a real uploaded report:

**English Meera:**
- [ ] Meera section visible on results page
- [ ] Asking "what does my HbA1c result mean in general?" → gets a response
- [ ] Response does NOT state "you have diabetes" or any diagnosis
- [ ] Response references the correct general context without naming the specific value
- [ ] Response in English when language preference is English

**Hindi Meera:**
- [ ] Set `rmr_lang_pref = 'hi'`
- [ ] Ask the same question → response in Hindi (Devanagari present)
- [ ] Hindi response contains NO diagnostic statement
- [ ] No English leaking into the Hindi response (parameter names in English are OK)

**Telugu Meera:**
- [ ] Set `rmr_lang_pref = 'te'`
- [ ] Ask a question → response contains Telugu script characters
- [ ] No diagnostic statement

**Edge cases:**
- [ ] Very long question (500+ characters) → Meera handles without error
- [ ] Question about a parameter not in the report → Meera handles gracefully
- [ ] Question in Hindi when language set to English → Meera responds in English
  (language preference drives response language, not question language)

---

### [AUDIT 14/20] — COMBINATION RULES FORENSIC AUDIT

Test that specific combinations fire correctly and produce the right Part B copy.

**Prepare test fixtures or use real reports to trigger:**

| Rule | Parameters needed | Expected Part B output |
|------|------------------|----------------------|
| Iron deficiency anaemia | Low Hb + low MCV + low Ferritin | Anaemia subtype note |
| Diabetic dyslipidaemia | High HbA1c + high TG + low HDL | Metabolic pattern note |
| Thyroid-lipid link | High TSH + high TG + low HDL | Thyroid-lipid note |
| HOMA IR cluster | High Insulin + high HOMA IR + high Glucose | Insulin resistance note |
| LDL+HDL lipid balance | High LDL + low HDL | Lipid balance note |
| Metabolic fatty liver | High GGT + high TG + high Glucose | MASLD context note |
| Combined megaloblastic | Low B12 + low Folate + high MCV | Combined deficiency note |

For each rule that fires:
- [ ] Part B copy passes T2 check — no "this means you have X"
- [ ] Part B links to the correct pattern page
- [ ] Pattern page loads when clicked

**Negative:** upload an all-normal report → Part B is empty (no rules fire).

---

### [AUDIT 15/20] — SCHEMA AND SEO FORENSIC AUDIT

**For each page type, check the actual rendered HTML source:**

Parameter pages (check 5):
- [ ] `<title>` tag present and query-shaped (not just "ReadMyReport")
- [ ] `<meta name="description">` present and specific
- [ ] `FAQPage` JSON-LD present and valid
- [ ] `speakable` JSON-LD present
- [ ] `MedicalWebPage` JSON-LD with `reviewedBy` and `lastReviewed`
- [ ] `hreflang` tags present for all 9 language variants
- [ ] Twitter card title is the page title (not "ReadMyReport")
- [ ] No `noindex` on regular parameter pages

Tumour marker pages (check 3):
- [ ] `MedicalTest` JSON-LD present
- [ ] `noindex` meta tag present
- [ ] All other schema present

System hub pages (check 3):
- [ ] `MedicalWebPage` schema present
- [ ] Title tag correct ("Liver Health tests explained" style)

Homepage:
- [ ] OG tags present
- [ ] OG image present (not a broken link)
- [ ] Schema present

**Run Google Rich Results Test on:**
- `/parameters/hemoglobin` — FAQPage eligible
- `/parameters/cea` — MedicalTest eligible (even though noindex)

Report any schema validation errors. Fix any critical ones
(missing required fields, broken JSON).

---

### [AUDIT 16/20] — TRUST PAGES FORENSIC AUDIT

- [ ] `/about/editorial-policy` loads — content describes how pages are written,
  what sources are used, how content is reviewed, how to report an error
- [ ] `/about/grievance-redressal` loads — contact address present (usdvisionai@gmail.com),
  response time stated
- [ ] `/about/methodology` loads — existing page, no regression
- [ ] `/about/medical-safety` loads — existing page, no regression
- [ ] All four pages linked from the footer
- [ ] All four pages have `MedicalWebPage` schema
- [ ] No broken internal links on any trust page

**Privacy/DPDP:**
- [ ] `/security` page loads
- [ ] DPDP Act 2023 statement present
- [ ] "never stored" and "not used to train AI" statements present

---

### [AUDIT 17/20] — NAVIGATION FORENSIC AUDIT

**At both viewports:**

Desktop nav (1280×800):
- [ ] Logo → homepage
- [ ] Parameters → `/parameters` index
- [ ] Languages → `/languages`
- [ ] About (if present as dropdown or link) → correct destination
- [ ] Login/Signup → auth flow
- [ ] Language selector present and functional

Mobile nav (390×844):
- [ ] Hamburger/menu icon present
- [ ] Opening menu shows all nav items
- [ ] No items overflow or truncate incorrectly
- [ ] Language selector fits in mobile nav
- [ ] Menu closes correctly after selecting an item
- [ ] Logo visible in mobile nav

**All languages — spot check nav in:**
- [ ] Hindi (`/hi/parameters/hemoglobin`) — nav renders correctly
- [ ] Arabic (`/ar/parameters/hemoglobin`) — RTL nav renders correctly
- [ ] Telugu (`/te/parameters/hemoglobin`) — nav renders correctly

**Footer:**
- [ ] All footer links work (no 404s)
- [ ] Editorial policy, grievance redressal, methodology, medical safety all linked
- [ ] Privacy policy linked
- [ ] Social media links (if present) work

---

### [AUDIT 18/20] — NEGATIVE AND EDGE CASE FORENSIC AUDIT

**404 handling:**
- [ ] `/this-page-does-not-exist` → custom 404 page (not a blank Cloudflare error)
- [ ] `/parameters/this-param-does-not-exist` → 404 page with helpful message
- [ ] `/hi/parameters/this-param-does-not-exist` → 404 handled in Hindi context
- [ ] `/share/not-a-valid-uuid` → "link not found" (not a 404 or crash)

**Auth edge cases:**
- [ ] Logged-out user tries to view results → redirected to login (not a crash)
- [ ] Logged-in free user sees correct feature gates (no Pro features accessible)
- [ ] Pro user sees all features

**Language edge cases:**
- [ ] `rmr_lang_pref` set to an unsupported language code (e.g. 'xx') →
  falls back to English gracefully, no crash
- [ ] Arabic parameter page on a device with LTR OS → still renders RTL

**Content edge cases:**
- [ ] A parameter with no reference range (eAG, De Ritis) → renders without
  a dash-only range or false flag
- [ ] A parameter value of 0 → renders correctly (not hidden, not as empty)
- [ ] A very long parameter name → does not overflow the card at 390×844
- [ ] A report with duplicate parameter names → handled without crash

**Feature edge cases:**
- [ ] Shareable link opened on mobile → renders correctly without desktop-only layout
- [ ] Print layout with 0 flagged parameters → Part A is empty but page renders
- [ ] Language selector on a page with no language equivalent → stays on current
  page, sets preference, no navigation error

---

### [AUDIT 19/20] — PERFORMANCE FORENSIC AUDIT

Using Playwright's built-in timing:

**For each page type, measure Time to First Contentful Paint (FCP):**

Target thresholds (soft — flag if exceeded, fix if severely exceeded):
- Homepage: < 2.5s
- Parameter page: < 2s
- Results page (after upload): < 3s
- System hub: < 2s
- Pattern page: < 2s

**Check for:**
- [ ] No layout shift visible on page load (content doesn't jump)
- [ ] Images load without placeholder flicker on desktop
- [ ] Fonts load correctly (no FOUT — flash of unstyled text) on parameter pages
- [ ] On mobile, no horizontal scroll on any page (content doesn't overflow viewport)
- [ ] On Arabic pages, no horizontal scroll despite RTL layout

**Font check:**
- [ ] Devanagari (Hindi pages) renders correctly on both viewports
- [ ] Arabic script renders correctly on both viewports
- [ ] Telugu, Kannada, Tamil, Malayalam scripts render correctly (no boxes)
- [ ] Bengali script renders correctly
- [ ] Latin extended characters in Spanish/Portuguese render correctly

---

### [AUDIT 20/20] — BUG FIX LOOP AND FINAL VERDICT

**Bug fix loop:**

After sections 2–19, compile every bug found. For each:
1. Open the relevant file
2. Apply the fix
3. Write a regression test that would have caught it
4. Retest — confirm the bug is gone
5. Commit with message: `fix(audit): [description of bug fixed]`

**Do not move to the final verdict until every bug is fixed and retested.**

**Final verdict:**

Write `PRELAUNCH_AUDIT_REPORT.md` with:

```markdown
# ReadMyReport — Pre-Launch Audit Report
**Date:** [today]
**Auditor:** Claude Code (forensic audit session)
**Verdict:** LAUNCH READY / NOT LAUNCH READY

## Summary
- Pages tested: [N]
- Languages tested: [9]
- Test cases run: [N]
- Bugs found: [N]
- Bugs fixed: [N]
- Bugs deferred: [N] (list them)
- Open issues for post-launch: [list]

## Section Results
[One paragraph per section, pass/fail/partial]

## Bugs Found and Fixed
[For each bug: what was wrong, what file, what fix, commit SHA]

## Deferred Issues
[Any bugs found that could not be fixed in this session — with reason]

## Launch Recommendation
[LAUNCH READY / NOT LAUNCH READY — with justification]
```

Commit the report to `develop` and push.

---

## FINAL STEPS

1. Push all fix commits to `develop`
2. Run full test suite one final time:
   ```bash
   npm test
   node scripts/verify-pii.ts
   node scripts/verify-content.ts
   node scripts/verify-seo.ts
   npx playwright test
   ```
3. Report final counts vs baseline
4. The audit is complete when:
   - All 20 sections are done
   - All bugs are fixed and retested
   - `PRELAUNCH_AUDIT_REPORT.md` is committed
   - CI is green

**This audit must not end with a "partial" or "some bugs deferred" status
for anything that would be visible to a user on launch day. Every
user-visible bug must be fixed.**
