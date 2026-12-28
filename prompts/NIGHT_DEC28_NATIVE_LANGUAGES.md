# ReadMyReport — Night build 28–29 Dec 2026: the whole site in the reader's language

## HOW TO USE
Read this whole file before touching code. Then do Parts 0, A, B, C IN ORDER,
end to end, without asking for approval. The founder is asleep and will check
everything in the morning. If something is blocked, write down why in the
report, skip it, and move on. Never stop the night early.

**You may be one of several runs tonight.** A loop restarts you after a usage
limit. So: first look at what earlier runs already did (open PRs, pushed
branches, `prompts/data/native-progress.json` on `origin/night/C-native-guides`)
and continue from there (see RESUMING). Only when Parts 0, A, B and C are all
finished — or nothing more can be done tonight (e.g. the bundle limit in Part C
is reached) — write the MORNING REPORT and then create the empty file named in
the run command as the DONE marker (`$HOME/rmr-native-DONE`). Never create it
earlier. Every run, before it ends for any reason, pushes its work and updates
the report.

**This file lives outside git** (the run command copies it to
`$HOME/rmr-native-PROMPT.md`), so switching branches never hides it. Give that
path to every sub-agent.

**The goal, in the founder's words:** when someone picks Hindi (or any of our
10 languages), *everything* they see is in Hindi: the homepage, the upload,
their own report explained, and every test guide. And it must be **written
natively in simple everyday words, never translated, never formal or bookish.**

---

## GROUND RULES (override everything else)

1. **Work ONLY inside this folder** (a git worktree, e.g. `~/rmr-native`).
   NEVER touch `~/ai-healthlens` or anything outside this folder. NEVER run
   `git stash`, `git clean`, `git reset --hard`, `git checkout -- .`,
   `git worktree remove` or any `rm -rf` outside `node_modules`/`.next`/
   `.open-next`/`.wrangler-dry` inside this folder. (The founder keeps 2 GB of
   untracked marketing videos in his main checkout — a stash there hid them
   last time.)
2. **Never merge to `main` and never deploy.** `main` auto-deploys to production.
   Do NOT run `npm run cf:deploy`, `npm run deploy:edge`, `wrangler deploy`
   (only `wrangler deploy --dry-run` is allowed), `supabase functions deploy`,
   or push to `main`.
3. **Never touch the production database.** No `supabase db push`, no SQL against
   the live project, no script that inserts rows. Schema changes go in a NEW
   migration file (next free number on `origin/main` is **0036** — 0034/0035 are
   taken by open PR branches). List it in the morning report; the founder
   applies it.
4. **No secrets.** There is no `.dev.vars` in this folder — do NOT copy one in,
   do not print or commit any key. Tests that need production skip without it;
   that is expected. For the local dev server create `.env.local` with ONLY:
   `NEXT_PUBLIC_SUPABASE_URL=https://ayoqespnnkoqkxdahihv.supabase.co` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder` (never commit it).
5. **No AI APIs for writing content.** YOU (Claude) write every Hindi, Bengali,
   Telugu, Tamil, Kannada, Malayalam, Spanish, Portuguese and Arabic word in
   Parts A and C yourself. Do not call Gemini, OpenAI or any API to write or
   translate content. (Part B adds a *runtime* Gemini call inside the app for
   uploaded reports — that is product code, mocked in tests, never called tonight.)
6. **One branch + one PR per part**, each branched from the latest `origin/main`:
   `night/A-native-homepage`, `night/B-report-language`, `night/C-native-guides`.
   Commit after every milestone (Part C: every 10 pages). Push often. Open a PR to
   `main` with `gh pr create` (what changed, how to test). If `gh` is not signed
   in, just push and list the branch in the report. Do NOT base anything on the
   open `overnight/*` branches (PRs #51–#58); conflicts with them are sorted out
   in the morning.
7. **Checks before every commit that changes code:** `npx tsc --noEmit -p .`,
   `npm test`, `npx eslint <changed files>`, `npm run verify:content`,
   `npm run verify:seo`. All must pass. Never delete or weaken a test to make it
   pass — change a test only when behaviour intentionally changed, and say so in
   the commit message.
8. **This is NOT the Next.js you know.** Read `AGENTS.md` and the relevant guide
   in `node_modules/next/dist/docs/` before writing Next.js code.
9. **Repo conventions (tests enforce them):** no `mt-*` in `components/` (use
   `gap-*`/`space-y-*`/padding); Tailwind tokens only (`bg-paper`, `bg-surface`,
   `border-hairline`, `text-ink`, `text-muted`, `text-brand`, `bg-brand`,
   `bg-brand-wash`, `text-status-good/warn/critical`, `font-serif`), no raw hex in
   `app/`/`components/` (topic colours already live in `content/home/orbit.ts`);
   red is for critical values only. Locale key parity: some tests pin key counts
   per namespace (`tests/night6-results-i18n.test.ts`) — prefer a NEW namespace;
   if you change a pinned namespace, update the pin and say why.
10. **Medical safety (T2 line) in every language:** never diagnose, never predict,
    never say "you have", never name a medicine or dose, never say a value
    "indicates/suggests/means/proves" something about the reader. Describe what a
    test measures and what a doctor may look at. Ranges are FIXED facts: copy
    them exactly from the English page (`content/parameters/data.ts` /
    `content/parameters/facts/*.json`) — never write a new number.
11. **Mobile-first.** Check new UI at 390px and 1280px (dev server + Playwright;
    Chrome or `npx playwright install chromium`). Include Arabic (right-to-left).
    Save screenshots in `screenshots/night-dec28/` and reference them in the PRs.
    If screenshots fail on this machine, say so — never block a part on them.
12. **Keep your own context small, and never let git collide.** There is ONE
    working folder, so Parts 0, A, B, C run ONE AFTER ANOTHER, each in its own
    sub-agent (brief = this file + the part text). Only in Part C may up to 3
    sub-agents run at the same time, each writing ONLY its own language's files.
    **Only the main session runs git** (checkout, commit, merge, push) — sub-agents
    edit files and run tests, then report back; the main session reviews the
    diff, re-runs checks and commits.
13. **Add no new medical claims.** Every native page and string says only what
    the matching English page/string already says (facts, cautions, food notes,
    FAQ answers), written fresh in simple words. If the English page does not
    say it, the native page does not say it either.
14. **Fresh-eyes review.** After each language in Part A and Part C, start a NEW
    sub-agent that has NOT seen the writing, acting as a native-speaking
    everyday reader. It reads 15 random pages/sections of that language and
    flags: tough or bookish words, translated-sounding sentences, anything that
    sounds like a diagnosis, any number not in the English source. Fix every
    flag, then note "reviewed: N flagged, N fixed" in the progress file.
15. **Time-box:** Part A ≈ 3 h, Part B ≈ 3 h, Part C = all remaining time. Ship
    what is solid; anything unfinished stays hidden behind a constant flag and is
    written in the report. A half-built feature must never break a live page.

---

## HOW TO WRITE (applies to every word in every language)

The founder's rule: **"Do not use tough words. Use the words people use when
they talk."** Write like a kind, sensible relative who works in a hospital,
explaining a report at the dinner table. Not like a textbook, a government
notice or a dictionary.

- Short sentences: one idea each, ideally under 15 words, never over 20.
- Talk to the reader: Hindi "आप", Bengali "আপনি", Telugu "మీరు", Tamil
  "நீங்கள்", Kannada "ನೀವು", Malayalam "നിങ്ങൾ", Spanish "tú", Portuguese
  "você", Arabic — neutral, polite, easy Modern Standard Arabic (no rare words).
- **Use the English medical words people actually say** (written in the native
  script where that is how people write them): test, report, sugar, BP,
  cholesterol, thyroid, kidney, liver, doctor, normal, range. Test names stay as
  printed on Indian/US lab reports (HbA1c, TSH, SGPT, LDL) — explain them in
  simple words, do not replace them.
- Never use a word an average 10th-pass reader would have to look up. If a
  medical idea needs a hard word, use the simple word and, at most once, put the
  term in brackets.
- Same meaning, same safety line as the English — but written fresh, the way a
  native speaker would say it. **Never translate sentence by sentence.**

Tough → simple (examples; build a fuller list per language in
`content/i18n/plain-words.ts` and enforce it with a test):

| Lang | Avoid (tough) | Use (everyday) |
|---|---|---|
| hi | हृदय, रक्त, मूत्र, शर्करा, यकृत, वृक्क, परीक्षण, चिकित्सक, अत्यधिक, उपचार, रक्त वाहिकाएं, तथाकथित, उपरोक्त, घनत्व | दिल, खून, पेशाब, शुगर, लिवर, किडनी, टेस्ट/जांच, डॉक्टर, बहुत ज़्यादा, इलाज, नसें, (drop), (drop), (explain simply) |
| bn | হৃদযন্ত্র, শর্করা, যকৃৎ, বৃক্ক, চিকিৎসক, পরীক্ষণ | হার্ট, সুগার, লিভার, কিডনি, ডাক্তার, টেস্ট |
| te | హృదయం, మూత్రపిండాలు, కాలేయం, చక్కెర స్థాయి, వైద్యుడు, విచ్ఛిన్నం | గుండె, కిడ్నీలు, లివర్, షుగర్, డాక్టర్, (say it simply) |
| ta | இரத்தம், சிறுநீரகம், கல்லீரல், மருத்துவர், பரிசோதனை | ரத்தம், கிட்னி, லிவர், டாக்டர், டெஸ்ட் |
| kn | ಹೃದಯ, ಮೂತ್ರಪಿಂಡ, ಯಕೃತ್, ವೈದ್ಯರು, ಪರೀಕ್ಷೆ | ಹಾರ್ಟ್, ಕಿಡ್ನಿ, ಲಿವರ್, ಡಾಕ್ಟರ್, ಟೆಸ್ಟ್ |
| ml | ഹൃദയം, വൃക്ക, പഞ്ചസാരയുടെ അളവ് | ഹാർട്ട്, കിഡ്നി, ഷുഗർ |
| es | glucemia, hepático, renal, eritrocitos | azúcar en la sangre, del hígado, de los riñones, glóbulos rojos |
| pt | taxa glicêmica, hepático, renal, hemácias | açúcar no sangue, do fígado, dos rins, glóbulos vermelhos |
| ar | rare classical words, long chained clauses | common words used on popular Arabic health sites, short sentences |

Bad (hi): "यह आपके हृदय और रक्त वाहिकाओं की कार्यप्रणाली का मूल्यांकन करता है।"
Good (hi): "यह टेस्ट बताता है कि आपके खून में कितना कोलेस्ट्रॉल है। डॉक्टर इसे दिल की सेहत समझने के लिए देखते हैं।"

Before committing any batch of writing, re-read it once *as a reader* and
rewrite every sentence that sounds like a textbook.

---

## PART 0 — Setup (15 min)

1. `git fetch origin`. Record the baseline: on a clean `origin/main` checkout
   run `npm test` once and note the pass count and any already-failing test.
   Never "fix" an old failure unless it blocks you — just report it.
2. Tiny PR `night/0-ignore-marketing` from `origin/main`: add `/marketing/` to
   `.gitignore` (no file under `marketing/` is tracked — verify with
   `git ls-files marketing` returning nothing). Commit, push, PR.
3. Read: `app/(marketing)/page.tsx`, `components/home/*`, `content/home/orbit.ts`
   (`ORBIT_TOPICS`, `HERO_I18N`), `hooks/useLanguagePreference.ts`,
   `components/HeaderNav.tsx`, `lib/i18n/equivalent-path.ts`, `i18n/request.ts`
   (locale is passed explicitly — reading cookies there would make every page
   dynamic; keep it that way), `app/hi/parameters/*`, `app/ar/parameters/page.tsx`
   (`lang` + `dir` handling), `content/hi/*`, `content/i18n/*`,
   `scripts/gen-lang-pages.ts` (old native-writing rules — keep its spirit, but
   YOU write now), `app/(app)/results/[id]/page.tsx`, `components/ParameterCard.tsx`,
   `components/ReportSummary.tsx`, `lib/types.ts` (`AnalysisOutput`),
   `lib/ai/validate.ts` (`validateAnalysisV3`), `lib/content/synthesis-safety.ts`,
   `lib/ai/providers/gemini.ts` (`callGeminiWithSystem`, JSON mode),
   `lib/parameters/fallback-tier.ts`, `app/sitemap.ts`, `middleware.ts`.

Languages, everywhere below: `hi bn te ta kn ml es pt ar` (+ `en`). Arabic is
right-to-left.

---

## PART A — The homepage, written natively in all 10 languages
Branch: `night/A-native-homepage`

Today only the hero headline, the upload button and one link change language;
every other homepage word is hard-coded English.

1. **One dictionary per language.** Move EVERY user-visible homepage string
   (hero, the 7 orbit topics — label, word, eyebrow, intro, every marker's
   "why it matters" and "ask your doctor" line, flag words, unit toggle — the
   sample report, every section heading and body, "More you can do", calculator
   names and blurbs, questions/FAQ, pricing strip text, trust lines, footer CTA)
   into `content/home/i18n/en.ts` with a typed `HomeDict`, then write
   `hi bn te ta kn ml es pt ar` natively (HOW TO WRITE). Replace `HERO_I18N`
   with the new dictionaries. Numbers, marker values, units, prices (still from
   the plan tables, visitor's own currency only) and links do not change.
2. **Routes.** The English homepage stays at `/`. Add `/hi`, `/bn`, `/te`, `/ta`,
   `/kn`, `/ml`, `/es`, `/pt`, `/ar` — each a static page rendering the same
   homepage components with that language's dictionary, correct `lang`, `dir="rtl"`
   for Arabic (mirror the layout sensibly; numbers stay left-to-right), and the
   native fonts already used by the language guide pages. Header menu, language
   selector and footer on these pages also in that language (use next-intl with
   the locale passed explicitly, as the results page does).
3. **Links go native.** From a language homepage, a test link goes to
   `/<lang>/parameters/<slug>` when that guide exists (Part C fills the rest),
   else the English guide. Search box placeholder/labels native; results may
   stay English test names.
4. **Language selector.** On `/` or any `/<lang>` homepage, picking a language
   goes to that language's homepage and saves the choice in BOTH localStorage
   (existing `rmr_lang_pref` hook) AND the `rmr_lang_pref` cookie at the moment
   of picking. Check `components/LangCookieSync.tsx` and
   `components/LanguageSelector.tsx`: the cookie must be set on every page the
   selector appears on, not only where the results page mirrors it — the upload
   page and the `/` redirect depend on it. A returning visitor whose saved choice is not
   English and who opens `/` is sent to `/<lang>` by `middleware.ts` — ONLY when
   the cookie is present (Google and first-time visitors always get `/`), with
   `Cache-Control: private, no-store` on that redirect. Picking English clears it.
5. **Upload in the reader's language.** The upload page and the processing /
   "reading your report" screen show their words in the saved language (new
   `upload` namespace in all 10 `locales/*.json`, written natively). The
   "Try a sample report" page must also show in that language (it uses the same
   results components — make sure the sample has native text too, written by
   you, since no Gemini call runs for it).
6. **SEO.** Native `<title>` and meta description per language, self canonical,
   `hreflang` alternates for all 10 + `x-default` → `/`, all 9 homepages in
   `app/sitemap.ts`.
7. **Tests:** dictionary key parity (all 10 have every key, none empty); Indic
   dictionaries contain no English sentences (allow test names/units/brand);
   the plain-words test (no "avoid" word from `content/i18n/plain-words.ts`);
   T2 checkers on the English dictionary; every link resolves; each `/<lang>`
   route renders with the right `lang`/`dir`; middleware redirect only with the
   cookie; sitemap + hreflang present. Keep `tests/homepage-orbit.test.ts`
   passing (update it where `HERO_I18N` moved).
8. Screenshots: `/`, `/hi`, `/ta`, `/ar` at 390 and 1280.

---

## PART B — The reader's own report, explained in their language
Branch: `night/B-report-language`

Today the results page labels switch language, but every explanation (summary,
what each value means, questions for the doctor, each test's one-liner) is
English. All 43 reports in the database were explained in English.

Design (keep it): the report is explained in English first exactly as today
(validated by `validateAnalysisV3` + T2 checkers). Then, for a non-English
reader, **Gemini writes that explanation natively in the reader's language**
from the checked English — it does not translate line by line — and the result
is safety-checked again before anyone sees it.

1. **Migration `supabase/migrations/0036_analysis_localizations.sql`** (do NOT
   apply): table `analysis_localizations` (`id uuid pk default
   gen_random_uuid()`, `analysis_id uuid not null references analyses(id) on
   delete cascade`, `language text not null check (language in
   ('hi','bn','te','ta','kn','ml','es','pt','ar'))`, `output jsonb not null`,
   `model text`, `fallback_fields int not null default 0`, `created_at timestamptz
   default now()`, `unique (analysis_id, language)`). RLS: readable exactly by
   whoever may read the parent analysis (copy the `analyses` policy pattern);
   writes only via service role. Add to `tests/session2-schema.test.ts`-style
   checks.
2. **`lib/ai/localize-analysis.ts`:**
   - `buildLocalizePrompt(english, lang, oneLiners)` — system prompt = HOW TO
     WRITE rules for that language (+ the tough→simple list) + T2 rules: "write
     this explanation natively for a reader in <language>; keep the same facts
     and the same cautions; add nothing; never diagnose or predict". Input JSON:
     every prose field of `AnalysisOutput` (`summary`, `reportSummary`, per
     parameter `inPlainWords`, `whatItMeasures`, `whatYourValueMeans`,
     `explanation`, `flagContext`, lifestyle lists, `questionsForDoctor`,
     `questionGroups`) plus the Tier-1/Tier-2 one-liners shown on this report's
     cards. Output: the same JSON shape. `canonicalName`, flags, `direction`,
     `urgentCare`, numbers and units are copied, never model-written.
   - Validation in code: same shape and same keys; every number in the native
     text must appear in the English source (normalise Devanagari/Bengali/Arabic-
     Indic digits; require Western digits in output); no sentence over ~30 words;
     no "avoid" word from `plain-words.ts`.
   - **Safety back-check:** a second Gemini call renders the native prose back
     into plain English; run `diagnosticInferenceViolations` and
     `predictionViolations` on it. Any field that fails → that field shows the
     English original (count it in `fallback_fields`). Whole-response failure
     → retry once, then give up (reader keeps English, with a short native note).
   - Use `callGeminiWithSystem` (JSON mode, ~45 s timeout). PII-free: send only
     the analysis prose, never names/IDs (the analysis already holds none — assert
     it in a test).
3. **API `POST /api/reports/[id]/localize`** `{ lang }`: same access rule as
   viewing that report; idempotent (returns the cached row if present); one
   generation in flight per (analysis, language); at most 3 languages per report;
   reuse the existing rate limiter. Writes with the service-role client.
4. **Results page:** the reader's language comes from `rmr_lang_pref` (already
   read there). If a cached localization exists → render all prose from it
   (summary, glance box texts, cards, questions, doctor questions). If not → show
   the English page plus a small native banner ("आपकी रिपोर्ट हिंदी में लिखी जा रही
   है…"), a client component calls the API, then `router.refresh()`. Failure →
   English stays, with a one-line native note. The PDF for the doctor stays
   English. Prewarm: when the upload/processing screen sees the report finish
   and the saved language is not English, it fires the same POST before
   redirecting. The page must never feel stuck: show the native banner with a
   gentle progress line, poll at most every 4 s for at most 90 s, then fall back.
5. **Simplify the results UI words.** Re-read every string in the 9 non-English
   `locales/*.json` (results, glance, gating, compare, nav, common, …) and rewrite
   tough or bookish ones per HOW TO WRITE. Key sets must not change.
6. **Tests (mock Gemini, never call it):** prompt contains the language rules;
   shape/number/plain-word validation; back-check drops a field with a banned
   English phrase and keeps the rest; API access rules, idempotency, 3-language
   cap; results page renders native prose when a row exists and the banner when
   not; English readers are byte-for-byte unaffected.
7. Edge Function (`supabase/functions/_shared/pipeline.ts`) is NOT changed in
   this part. If you do touch pipeline code, run `npm run build:edge` and commit
   the bundle — never deploy.
8. In the report, estimate Gemini tokens per localization (input/output, from
   prompt sizes of the sample reports in `tests/fixtures`) so the founder can
   cost it.

---

## PART C — Every test guide, written natively, in all 9 languages
Branch: `night/C-native-guides` (the same branch continues on later nights)

Today: English 180 guides; Hindi 79 (`content/hi/parameters.ts`); the other 8
languages 44 each (`content/i18n/<lang>.ts`). Many existing pages use bookish
words (e.g. Hindi "कम घनत्व वाले लिपोप्रोटीन", "तथाकथित", "हृदय", "रक्त
वाहिकाओं").

**Goal:** every one of the 180 English guides (`PARAMETER_PAGES` on
`origin/main`) has a page in each of the 9 languages, all written in simple
everyday words. That is ~1,190 new pages + rewriting the ~430 existing ones.

1. **Progress file** `prompts/data/native-progress.json`:
   `{ "<lang>": { "done": [enSlug…], "rewritten": [slug…] } }`. Read it first;
   skip anything already done. Update + commit it with every 10 pages. This is
   how the work resumes on the next night.
2. **Order:** `hi` → `bn` → `te` → `ta` → `kn` → `ml` → `es` → `pt` → `ar`.
   Inside a language: first the tests people upload most (everything in
   `ORBIT_TOPICS` markers and CBC/lipid/thyroid/liver/kidney/sugar/vitamin
   panels), then the rest. For each language: write the missing pages, THEN
   rewrite that language's existing pages into simple words, then move on.
3. **Shape:** follow the existing models exactly (`HindiParameterPage` in
   `content/hi/types.ts` — include `cannotTellYou`; `LangParameterPage` in
   `content/i18n/types.ts`, `publishEnv: "production"`). `rangeFact` and
   `citation` copied verbatim from the English page; if the English page has
   no clean range, leave the range out — never invent one. Coverage counts by
   `enSlug`: an English slug already covered by an existing page (e.g. Hindi
   `lipid-profile` → `total-cholesterol`) needs no second page. **Never rename or
   remove an existing URL.** New pages use the English slug.
4. **Files:** if a language file grows past ~600 KB, split it
   (`content/i18n/<lang>/part-N.ts` re-exported from one index) — keep all
   imports working.
5. **Safety sidecar (not bundled):** for each page write
   `content/i18n/_checks/<lang>/<slug>.json` with a plain-English rendering of
   `lowMeans`, `highMeans`, `cannotTellYou` and every FAQ answer. A test runs the
   T2 checkers over all sidecars. Make sure `_checks` is never imported by app
   code.
6. **Index + SEO:** each `/<lang>/parameters` index lists all its pages; new
   pages get hreflang alternates (English + other languages that have the test)
   and appear in the sitemap; the English guide links to its native versions
   (existing mechanism).
7. **Bundle size gate (important).** The live Worker is **5.38 MB gzip** (deploy
   log, 28 Dec); Cloudflare's paid limit is 10 MB. After each finished language,
   measure: `npm run cf:build` then `npx wrangler deploy --dry-run --outdir
   .wrangler-dry` and read "gzip:". If the build tool fails on this machine
   (Windows), estimate instead: gzip size of all `content/hi` + `content/i18n`
   files now vs. on `origin/main`, added to 5.38 MB. **If the total would pass
   9.0 MB, stop adding pages to the bundle**, keep writing pages into a
   `content/i18n-pending/` folder that app code does not import, and write in the
   report: "bundle limit reached — move guide text to Supabase/static assets
   before adding more". Never ship a branch that cannot deploy.
8. **Tests:** coverage report test (prints per-language counts, fails only on
   broken shape); every `rangeFact` equals the English source; no "avoid" word;
   no Indic page is mostly English; T2 over sidecars; every URL in the sitemap
   resolves; existing URLs all still resolve.
9. Run checks + push every 10 pages. If you are stopped by a usage limit, the
   progress file is already committed — that is fine.

---

## MERGE + MORNING REPORT (always do this, even if Part C is unfinished)

1. Create `night/dec28-native-all` from `origin/main`, merge A, B, C (and 0) into
   it, resolve conflicts, run all checks, push.
2. Write `prompts/NIGHT_DEC28_REPORT.md` on that branch (push it), short and in
   plain English for a non-technical founder:
   - Table: part → branch → PR → done / partial / blocked (+ why).
   - Part C counts per language: before → after, rewritten count, and what is
     left for the next night.
   - The migration to apply (0036), one line.
   - Bundle size: measured or estimated, vs 10 MB.
   - Gemini cost estimate per non-English report (tokens in/out).
   - **How to test** — numbered, exact local URLs (`npm run dev` →
     http://localhost:3000/hi, /ta, /ar, a sample results page in Hindi…), what
     to click, what he should see.
   - Anything risky or needing his decision.
   - Final `npm test` / `tsc` / `verify:content` / `verify:seo` results.
3. Then stop.

## RESUMING (a later run tonight, or a later night)
1. `git fetch origin`. A part is finished when its branch is pushed, its PR is
   open and its checks pass — skip it. A part whose branch exists but is
   unfinished: check out that branch and continue it (do not start over).
2. Part C: check out `origin/night/C-native-guides`, `git merge origin/main`,
   continue from `prompts/data/native-progress.json`.
3. Then redo MERGE + MORNING REPORT. Same night → update
   `prompts/NIGHT_DEC28_REPORT.md`; a later night → `prompts/NIGHT_<date>_REPORT.md`.
4. A later night's run command deletes the old DONE marker first, so this file
   works unchanged for every night until Part C is complete.
