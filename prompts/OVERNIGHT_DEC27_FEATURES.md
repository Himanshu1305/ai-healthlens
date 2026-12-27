# ReadMyReport — Overnight build, 27–28 Dec 2026

## HOW TO USE
Read this whole file before touching code. Then execute the seven work items
below IN THE ORDER GIVEN, end to end, without asking for approval. The founder
is asleep and will test everything in the morning. If something is blocked,
write down why in the report, skip it, and move on to the next item. Never stop
the night early.

---

## GROUND RULES (override everything else)

1. **Never merge to `main` and never deploy.** `main` auto-deploys to production
   (Cloudflare site + Supabase Edge Function). Do NOT run `npm run cf:deploy`,
   `npm run deploy:edge`, `wrangler deploy`, `supabase functions deploy`, or push
   to `main`.
2. **Never write to the production database.** No `supabase db push`, no SQL
   against the live project, no scripts that insert rows. Schema changes go in a
   NEW migration file under `supabase/migrations/` (next free number) and are
   listed in the morning report for the founder to apply.
3. **One branch + one PR per work item**, branched from the latest `origin/main`:
   `overnight/<item-number>-<short-name>`. Commit after every milestone. Push the
   branch. Open a PR to `main` with `gh pr create` (title, what changed, how to
   test). If `gh` is not available or not signed in, just push the branch and list
   it in the report.
4. At the very end, create `overnight/dec27-all`: start from `origin/main` and
   merge every finished item branch into it (resolve conflicts), run the full
   checks, push it. This is the branch the founder runs locally to test.
5. **Checks before every commit that changes code:** `npx tsc --noEmit -p .`,
   `npm test` (vitest), `npx eslint <changed files>`, `npm run verify:content`.
   All must pass. Never delete or weaken an existing test to make it pass —
   update a test only when the product behaviour intentionally changed, and say
   so in the commit message.
6. **This is NOT the Next.js you know.** Read `AGENTS.md` and the relevant guide
   in `node_modules/next/dist/docs/` before writing Next.js code.
7. **Repo conventions you must follow** (tests enforce them):
   - No `mt-*` (margin-top) utilities in `components/` — use `gap-*`, `space-y-*`
     or padding. (tests/day7-mobile-density)
   - Tailwind tokens only: `bg-paper`, `bg-surface`, `border-hairline`,
     `text-ink`, `text-muted`, `text-brand`, `bg-brand`, `text-brand-foreground`,
     `bg-brand-wash`, `text-status-good/warn/critical`, `font-serif`. No raw hex
     colours in `app/` or `components/`. Red (`status-critical`) is for critical
     values ONLY.
   - Every user-visible string goes through next-intl. New strings go in a new
     or existing namespace in `locales/en.json` AND all 9 other locales (`hi`,
     `bn`, `ta`, `te`, `kn`, `ml`, `es`, `pt`, `ar`) — real translations, not
     English copies. Some tests pin exact key counts per namespace; if you add
     keys to `results`/`compare`/`gating`/`parameters`/`common`/`nav`, update the
     pinned counts in `tests/night6-results-i18n.test.ts`. Prefer a NEW namespace.
   - **Medical safety (T2 line):** never diagnose, never predict, never say
     "you have", never recommend a medicine or a dose, never use
     indicates/suggests/means/diagnoses/predicts about the reader's own value.
     Describe what a test measures and what a doctor may consider. Use
     `lib/content/synthesis-safety.ts` checkers in tests for any new text.
   - Privacy: no patient name, no raw values in URLs, logs or third-party calls.
8. Mobile-first: check every new UI at 390px and 1280px wide (dev server +
   Playwright screenshot is fine; Chrome is at `/usr/bin/google-chrome` on Linux
   or use the Playwright bundled browser). Save screenshots under
   `screenshots/overnight-dec27/` and reference them in the PRs.
9. Keep replies/notes short; put detail in the report file.
10. **Time-box.** Items 1–6: at most ~90 minutes of work each. Item 7 gets
    whatever time is left. If an item runs over, ship what is solid: it must
    still pass every check, any unfinished UI stays hidden behind a constant
    flag (e.g. `const SHOW_X = false`), and the gap is written in the report.
    A half-built feature must never be visible or break an existing page.
11. **Keep your own context small.** Run each work item in its own sub-agent
    (Task/Agent tool) with this file + the item text as its brief; the main
    session only coordinates, reviews the diff, re-runs the checks and merges
    branches into `overnight/dec27-all`. If sub-agents are unavailable, do the
    items yourself and summarise each one in the report before starting the next.
12. **Environment.** This may run on Windows (Git Bash). If the dev server or
    screenshots fail, try `npx playwright install chromium`; if they still fail,
    skip screenshots and say so — never block an item on screenshots.
    `.dev.vars` holds local secrets: never print, copy or commit it.
13. **Money and keys.** Do not touch Razorpay, pricing, plans, entitlements or any
    API key. New AI calls (item 7) count against the SAME free-report quota and
    rate limits as an upload — reuse the existing guards, never bypass them.
14. **Double-check medical content.** For every medical fact you write (items 1,
    2, 7 prompts): the number or claim must come from the cited source, not from
    memory. After writing a batch, re-open each source and verify it. When a
    source does not give a number, leave the range out rather than guess.

---

## CONTEXT (what already exists — read before building)

- Results page: `app/(app)/results/[id]/page.tsx`. Cards: `components/ParameterCard.tsx`.
  The new top box: `components/ReportGlance.tsx` + `lib/results/glance.ts`
  (score, next step, body-system chips, food tips, recheck date).
- Explanation tiers: `lib/parameters/fallback-tier.ts` — Tier 1 = guide page
  one-liner (`content/parameters/facts/*.json` → `content/parameters/data.ts`),
  Tier 2 = cached Gemini sentence (`parameter_fallbacks` table, read server-side
  in the results page and via `/api/parameters/fallback`), Tier 3 = "we don't
  recognise this test" message.
- Test dictionary: Supabase `parameters` + `parameter_synonyms` (480 tests). Name
  matching: `lib/pipeline/canonicalize.ts`, `lib/parameters/name-candidates.ts`,
  `lib/parameters/aliases.ts` (alias RHS must be a guide-page canonical — enforced
  by `tests/night23-task2-cbc-audit.test.ts`).
- Pipeline (Supabase Edge Function, bundled from repo code):
  `supabase/functions/_shared/pipeline.ts` → `npm run build:edge` writes
  `supabase/functions/process-report/pipeline.bundle.js` (commit the rebuilt
  bundle whenever pipeline code changes; do NOT deploy it).
- Upload/API: `app/api/reports/route.ts`, `app/api/reports/process`,
  `app/api/reports/[id]`. Document-type rejection: `failure_stage = 'document_type'`.
- Sharing: `components/ShareWithDoctorButton.tsx`, `components/WhatsAppShareButton.tsx`,
  `app/api/share/route.ts`, `lib/share/token.ts`.
- Food links: `lib/results/food-link.ts`, `content/foods/`.
- Body systems: `content/systems/taxonomy.ts`.
- `prompts/data/tests-without-guide-pages.txt` — the 297 dictionary tests
  (exact `display_name`s) that have NO guide page today.

---

## BEFORE YOU START
- `git status` — if the working tree has local changes, `git stash -u` them (note
  it in the report). Then `git fetch origin` and branch every item from
  `origin/main`.
- `npm install`, then run `npm test` once on a clean `origin/main` checkout and
  record the baseline (pass count, any already-failing test). Never "fix" a
  failure that was already there unless it blocks your item — just report it.

## WORK ITEM 1 (do first) — A curated one-liner for every test without a guide page
Branch: `overnight/1-curated-one-liners`

Today a test with no guide page depends on a live Gemini call; ~30 of them never
got a sentence (e.g. Widal tests, Blood Glucose, pCO2, Base Excess, H. pylori,
Ova & Cysts, P-LCR, Post-Prandial Insulin). Remove that dependency.

1. Create `content/parameters/curated-one-liners.ts` exporting
   `CURATED_ONE_LINERS: Record<string, string>` keyed by the EXACT display name
   from `prompts/data/tests-without-guide-pages.txt` — one entry for every line
   (all 297).
2. Each value: ONE plain-English sentence, ≤ 30 words, describing what the test
   measures and what it is generally used to check. Template:
   "<Name> measures <what>, and labs use it to check <system/function>."
   No numbers, no ranges, no "you", no diagnosis words, no medicine names. Base
   each one on an authoritative source (MedlinePlus, NHS, NIH/NCBI Bookshelf,
   Lab Tests Online / testing.com, Mayo Clinic Labs). Keep a comment with the
   source URL above each entry.
3. Wire it in: the results page and `ParameterCard` must use the curated sentence
   as Tier 1.5 — after the guide-page one-liner, before the cached Gemini
   sentence. `/api/parameters/fallback` should return the curated sentence when
   one exists (no model call).
4. Tests: every key exists in the 297-name list and vice versa; every sentence
   passes `diagnosticInferenceViolations` and `predictionViolations` and has
   ≤ 30 words; the card picks curated text over a Gemini fallback.

## WORK ITEM 2 — Full guide pages for the 50 most-seen new tests
Branch: `overnight/2-guide-pages-50`

Write complete guide pages (same JSON shape as `content/parameters/facts/*.json`
— read `content/parameters/types.ts` `ParameterFact` and copy the structure of an
existing entry exactly; put each new test in the facts file for its panel, or a
new `facts/dec27-batch.json` registered the same way existing files are). The
`canonical` must equal the dictionary display name EXACTLY so results cards link
to it:

BUN (Blood Urea Nitrogen); Blood Glucose; Amylase; Lipase; Urea/Creatinine Ratio;
Urine Creatinine; Urine Protein/Creatinine Ratio; Corrected Calcium;
Plateletcrit (PCT); Platelet Large Cell Ratio (P-LCR); RDW-SD;
Immature Granulocytes (IG); Immature Granulocyte %; HDL/LDL Ratio;
Triglyceride/HDL Ratio; Anti-CCP; ASO Titre; Total IgE; Complement C3;
Complement C4; Anti-dsDNA; Anti-tTG IgA; Widal S. Typhi O; Widal S. Typhi H;
HBsAg; Anti-HBs; Anti-HCV; VDRL; Dengue NS1 Antigen; Dengue IgM; Dengue IgG;
Typhoid IgM; Fibrinogen; Bleeding Time; Clotting Time; Lactate; Vitamin D3;
Lead (Blood); Urine Bilirubin; Stool Occult Blood;
Faecal Immunochemical Test (FIT); Faecal Calprotectin;
Neutrophil/Lymphocyte Ratio; FIB-4 Index; High-Sensitivity Troponin I; Lithium;
Valproic Acid; Glucose (2 Hours); Post-Prandial Insulin; Blood Group (ABO).

Rules:
- Every field the existing pages have, filled properly: lay term, in-plain-words
  sentence, what it is, why tested, typical ranges with a cited source (India
  range only where an Indian source exists — otherwise `hasIndiaRange: false`),
  what high/low can be associated with (never "means"), factors that affect it,
  India context, 3+ FAQs, related tests (existing canonicals only), primary
  keyword/secondary keywords for SEO (search intent: "<test> blood test",
  "<test> normal range", "<test> high meaning").
- Sources: MedlinePlus, NHS, NCBI Bookshelf/StatPearls, Lab Tests Online,
  ICMR/NIN for India where relevant. Primary source URL required on each page.
- Qualitative tests (HBsAg, VDRL, Blood Group, Widal, Dengue): explain results as
  reactive/non-reactive/titre, never give a diagnosis, always "confirmatory
  testing and your doctor decide".
- Infection markers: calm, factual; no stigma language.
- Set `reviewPending: true` on every new page (no doctor has reviewed them yet;
  existing pages use the same flag). Keep them published (`publishEnv` unset =
  production) unless a test or the publish gate requires otherwise — list this
  in the report as a decision for the founder.
- Add each new canonical to the right body system so `groupResultsBySystem` places it.
- Run `npm run verify:content` and `npm run verify:seo` — both must pass. The
  sitemap and llms.txt builders must include the new pages.
- Remove the new pages' names from the curated one-liner list only if a test
  requires it (Tier 1 already wins).

## WORK ITEM 3 — Wider pages (no wasted space)
Branch: `overnight/3-wider-pages`

These pages use a narrow ~720px column at 1440px and look empty:
/calculators and every calculator page, /systems, /systems/[slug], /learn, /blog,
/compare, /how-it-works, /privacy-first, /security, /about, /parents-health,
/meera, /annual-blood-test-review, /pregnancy, /understand, /glossary, /analyze,
/parameters/[slug], every /learn article and every /blog post.

- Hub/listing pages (/calculators, /systems, /learn, /blog, /glossary, /compare,
  /understand, /parents-health): widen to `max-w-[1400px]` with multi-column grids.
- Long-read pages (articles, blog posts, parameter pages, /how-it-works,
  /privacy-first, /security, /about, /pregnancy, /annual-blood-test-review):
  keep the reading column ≤ 72ch, add a sticky right sidebar at ≥ lg with
  "On this page" (from the page's h2s), related tests/calculators, and an upload
  CTA. Sidebar hidden on mobile (content stays single-column).
- Follow the pattern already used on `/why-readmyreport` and the homepage.
- No layout overflow at 390/768/1024/1280/1440. Screenshot before/after for 4
  representative pages.

## WORK ITEM 4 — Share a summary card on WhatsApp
Branch: `overnight/4-share-card`

Read the existing share pieces first (`WhatsAppShareButton`, `ShareWithDoctorButton`,
`app/api/share`, `lib/share/token.ts`) and extend them — do not duplicate.

- Create `components/GlanceActions.tsx` (a small action row rendered inside
  `ReportGlance`) and put the "Share summary" button there. Item 5 adds its
  "Listen" button to the same component.
- It shares an IMAGE card (1080×1350, PNG) generated server-side with `next/og`
  `ImageResponse` at a route like `/api/share/card/[token]`: brand, in-range
  score, body-system chips (Good / Needs attention), the next-step line, and
  "Understand your own report free — readmyreport.com". NO patient name, NO test
  values, NO dates.
- Client: Web Share API with the PNG file (`navigator.share({ files })`) where
  supported; else open `https://wa.me/?text=` with a short message + the existing
  share link; else download the PNG.
- Uses the existing share-token (expiring, revocable). Respect the owner check
  — anonymous viewers of an unowned report may share their own card only.
- Translate the card text for all 10 locales (use the language the report is viewed in).
- Tests: the card route never includes name/values; token required; 404 for bad token.

## WORK ITEM 5 — "Listen to your report" (voice summary, Hindi + others)
Branch: `overnight/5-listen` — branch it from `overnight/4-share-card` (it
reuses `GlanceActions`) and open its PR against that branch, noting "merge #4 first".

- Add a "Listen" button to the At a glance box. Free, no server, no API keys:
  use the browser Web Speech API (`speechSynthesis`) with the voice matching the
  page language (`hi-IN` for Hindi, `en-IN`/`en-US` for English, `ta-IN`, `te-IN`,
  `bn-IN`, `kn-IN`, `ml-IN`, `es-ES`, `pt-BR`, `ar-SA`), falling back to English
  with a short note when no voice exists for that language.
- The spoken script is built DETERMINISTICALLY (no model) in
  `lib/results/voice-script.ts` from the glance: greeting, score sentence, which
  body systems need attention (by name), the next-step sentence, the recheck
  line, and "please discuss these results with your doctor". Name test NAMES in
  attention, never values. All 10 languages (put the sentence templates in a
  new `voice` locale namespace).
- Play / pause / stop controls, a speaking indicator, keyboard accessible, stops
  on navigation. Works on Android Chrome (most Indian users).
- Tests for the script builder in every language (T2 checkers pass, no values).

## WORK ITEM 6 — Enter results by hand (no PDF needed)
Branch: `overnight/6-manual-entry`

New SEO landing + tool at `/enter-results` ("Enter your blood test results free
online" — 590 searches/month, low difficulty).

- Page: H1, privacy reassurance, then a fast form: search box over the test
  dictionary (reuse `components/home/TestSearch.tsx` logic or the guide-page
  list), add rows (test, value, unit, the lab's printed range low/high —
  optional), up to 60 rows, paste-from-clipboard helper for "Name  value  unit
  range" lines, mobile-friendly.
- Submit → a new API route that creates a report with `input_kind = 'manual'`
  (NEW migration file extending the `input_kind` check constraint — do not apply
  it), converts the rows into `CandidateRow`s and runs the SAME canonicalize +
  flagging + store path as uploads (reuse `lib/pipeline/*`; no AI extraction,
  analysis optional exactly as for uploads), then redirects to
  `/results/<id>`. Flags come only from the entered range (or the dictionary
  range when none is given — same rule as uploads).
- Same auth/anonymous rules, rate limits and consent as `/upload` (read
  `app/api/reports/route.ts` and copy its guards). This is a new public write
  endpoint: cap the payload (≤ 60 rows, ≤ 120 chars per name, ≤ 32 KB body),
  validate with a schema, and reject anything else with 400.
- Link it from the homepage "More you can do" row, the upload page ("No PDF?
  Enter values instead") and the header search results.
- Tests: validation (numbers only, max rows, units free text), the route never
  trusts client flags, flags computed server-side, `input_kind` written.

## WORK ITEM 7 (biggest, do last) — Explain other medical documents
Branch: `overnight/7-other-documents`

Today a discharge summary, prescription or radiology report is rejected with
`failure_stage = 'document_type'`. Make these useful instead.

- Detection: in the pipeline, classify the document as `lab_report`,
  `discharge_summary`, `prescription`, `radiology_report` or `other` (extend the
  existing document-type check; use the existing Gemini helpers in
  `lib/ai/providers/gemini.ts`, JSON mode, PII-stripped text only — follow
  `lib/pipeline/pii-strip.ts` exactly like lab extraction does).
- For the three new types, produce a structured plain-language explanation
  (Gemini, JSON schema, then validated by code):
  - `summary` (3–5 sentences, what the document says, in plain words),
  - `keyFindings` (bullets, quoting the document's own words + a plain meaning
    of the medical term — never a new diagnosis),
  - `terms` (medical term → plain explanation glossary),
  - `medicines` (prescription/discharge only: name AS WRITTEN, what that class of
    medicine is generally used for, and "take exactly as your doctor
    prescribed" — NEVER a dose change, substitution or new advice),
  - `followUp` (dates/instructions exactly as written in the document),
  - `questionsForDoctor` (5–8 questions).
  Run every string through the T2 checkers; drop anything that fails.
- Storage: NEW migration file adding a `report_documents` table (report_id FK,
  doc_type, explanation jsonb, created_at) with the same RLS pattern as
  `report_parameters`; set `reports.input_kind`/a new `doc_type` column as needed.
  Do not apply.
- Results page: when the report is one of these types, render a new
  `DocumentExplanation` view (summary card, findings, glossary, medicines table
  with the safety line, follow-up, questions, doctor-PDF/print), all 10 languages
  for UI labels (content stays in the document's language/English).
- Upload page copy: "Lab reports, discharge summaries, prescriptions and scan
  reports".
- Rebuild the edge bundle (`npm run build:edge`) and commit it — do NOT deploy.
- Tests: classifier routing, schema validation, T2 filtering, medicines never
  carry dose advice, results page renders the document view, lab reports
  unchanged.

---

## MORNING REPORT (write last)

Create `prompts/OVERNIGHT_DEC27_REPORT.md` on the `overnight/dec27-all` branch
(and push it) with:
1. A table: item → branch → PR link → status (done / partial / blocked + why).
2. New migration files the founder must apply, in order, with one line each.
3. **How to test tomorrow** — one short numbered checklist per item, written for a
   non-technical founder: exact page URLs on the local dev server
   (`npm run dev` → http://localhost:3000/...), what to click, what he should see.
4. Anything risky or uncertain that needs his decision.
5. Final `npm test` / `tsc` / `verify:content` / `verify:seo` results on
   `overnight/dec27-all`.

Then stop.
