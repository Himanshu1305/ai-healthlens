# PROJECT_CONTEXT.md — ReadMyReport

> **Rebrand to ReadMyReport completed 2026-08-18.** Production domain:
> readmyreport.com (DNS pending). Staging:
> aihealthlens.usdvisionai.workers.dev. Use `brand.deployedUrl` for all URL
> generation. `lib/brand.ts` is the single source of truth for the name/URLs.
> (Formerly "AI HealthLens".)

> **Standing rules.** Read this before any diagnosis, or any prompt that touches
> documented architecture. Update it after every session and after every
> architectural change. This is the single canonical doc.

## Product summary

ReadMyReport helps people **understand their lab reports** without a medical
degree: it reads a report, checks each value against the lab's own reference
range, and returns a plain-language explanation plus questions to bring to a
doctor. It is **informational only — not diagnosis**. Identity never reaches the
AI; originals are deleted within seconds unless the user opts into an encrypted
vault.

## Standing content standards (permanent — Day 7)

These are **permanent rules for ALL content** (existing, future, AND the live AI
analysis output). Enforced by `verify-content` over `lib/content/plain-language.ts`.

**The Plain-Language Standard (S1–S8).** The test for every sentence: would
someone who left school at 16, is worried, and reading on a phone understand it
on first read?

- **S1.** One idea per sentence. **Max 25 words.** No stacked subordinate clauses.
- **S2.** Every parameter opens with an **`inPlainWords`** line — one sentence, no
  numbers, no parentheses, no jargon, ≤20 words, stating what the thing does in
  the body. e.g. *"Haemoglobin is what carries oxygen from your lungs to the rest
  of your body."*
- **S3.** Ground abstractions in lived experience (say what a person might
  notice) — but only where clinically honest; never invent a symptom.
- **S4.** Prefer the everyday word (blood sugar not glycaemia; kidney not renal).
  Where the clinical term matters, introduce it once in brackets: *"blood sugar
  (glucose)"*.
- **S5.** No unexplained abbreviations — first use spells it out.
- **S6.** Active voice, second person.
- **S7.** Numbers are always contextualised — never a bare figure.
- **S8.** Calm register. Escalation phrase is **"Worth discussing with your
  doctor."** No "dangerous/alarming/severe" for a user's likely result. Critical
  values are the sole exception (existing §7a urgent-care wording).

Measurable (verify-content): no sentence >25 words; every parameter has a valid
`inPlainWords` (non-empty, no digits, no parens, ≤20 words); banned jargon
(renal, hepatic, glycaemia, oedema, idiopathic, aetiology, …) never appears
without an adjacent plain-word gloss; average words/sentence per page ≤18; no
paragraph >4 sentences.

**Direction field (good / bad / balance).** Every parameter carries
`direction: 'higher_is_better' | 'lower_is_better' | 'balance'` +
`directionExplanation` (one plain sentence, required) + `directionSource`
(**required whenever direction ≠ balance**). **DEFAULT IS `balance`** — only set
a direction where a named body genuinely supports it; never guess.
**HARD RULE:** the direction label NEVER overrides or contradicts the computed
flag. A very high HDL still shows whatever flag the lab's range produces —
direction is educational context, not a verdict. UI: a labelled chip (colour +
icon + text), **never red**, never replacing the flag chip.

**Doctor questions — no cap, grouped, report-derived.** The old hard cap of 3 is
removed. Questions are `QuestionGroup[]` over four ordered buckets
(`about_this_result`, `what_to_do_next`, `about_retesting`,
`about_the_bigger_picture`), ordered most-important-first, specific (name the
real value), never a drug name/dosage (T7), never self-diagnosis phrasing. On the
results page they are **generated from the user's actual report** — the
deterministic parts (which values, which combinations, what changed) are computed
in code; the model may only rephrase. Every number in a generated question must
exist in the report data.

## Architecture decisions (log)

_Night 1 (2026-08-12):_

1. **Next.js 15** (not 16). create-next-app installed 16; pinned to `^15` for
   `@opennextjs/cloudflare` compatibility (OpenNext targets Next 14/15).
2. **Tailwind v4** (CSS-first). Design tokens live in `app/globals.css` under
   `@theme`, not a `tailwind.config.ts`. This IS the Tailwind config in v4.
3. **next-intl without URL routing.** Single locale (`en`), clean URLs
   (`/pricing`, not `/en/pricing`). Copy is authored as message keys in
   `locales/en.json`; locale-prefixed routing can be layered on later without
   changing how copy is written. Locale ≠ region (`lib/region.ts`).
4. **shadcn/ui, retuned.** `components.json` + `components/ui/*`, themed to the
   botanical-green brand. Default shadcn purple removed. Button avoids Radix Slot
   to keep the dependency surface small.
5. **Self-hosted fonts via `next/font`** (Fraunces + Source Sans 3). Build-time
   inlined subsets = no runtime Google requests. Inter is banned.
6. **Cloudflare deploy = OpenNext.** `wrangler.toml` + `open-next.config.ts`.
   KV (incremental cache) / R2 / Queue `report-pipeline` are authored as
   **commented placeholders** so the base worker deploys without provisioned
   (paid) resources. Custom passthrough image loader (`lib/image-loader.ts`)
   because Workers can't run the default Next optimizer.
7. **Brand identity is centralized** in `lib/brand.ts` — the only place the
   product name/URL may live.
8. **Core types are frozen by name** in `lib/types.ts` — extend, never rename;
   DB check constraints and the safety layer mirror these strings.
9. **Safety layer is an allowlist CONSTRUCTOR, not a scrubber.**
   `buildSanitizedContext` emits only enums, numbers, and canonical tokens from
   allowlists — there is no code path that echoes a raw OCR string. Unrecognized
   parameter names are dropped; PII-shaped values are dropped; units are
   sanitized. `scrub.ts` is defense-in-depth for future narrative text. The
   `verify-pii` gauntlet (22 adversarial fixtures + a canary proving the harness
   can catch leaks) gates this. **Awaits human review before any AI call.**
10. **next-intl without URL routing; copy = message keys.** All user-facing copy
    lives in `locales/en.json`; the product name is interpolated via a `{brand}`
    placeholder so `lib/brand.ts` stays the only home of the name. Legal long-form
    lives in `content/legal/*.md`, rendered by a tiny dependency-free renderer
    (`lib/markdown.tsx`) at build time (static prerender → works on Workers).
11. **Pricing tiers are constants** in `lib/pricing.ts` (INR + USD). Page chrome
    is i18n; tier feature lists are the constants. No dark patterns; safety is
    never paywalled.

_Day 2 (2026-08-13):_

12. **Auth = Supabase SSR** (`@supabase/ssr`). Browser + server + middleware
    clients (`lib/supabase/*`); all cookie ops wrapped in try/catch for the
    Workers runtime. Middleware refreshes the session and gates
    `/dashboard /family /settings*`; open-redirect guard (`lib/auth/redirect`);
    `/api` excluded from the matcher (own auth + large upload bodies).
13. **Sign-in methods:** ~~Google OAuth + email magic link + password~~ →
    **email + password only** (see Fixes, 2026-08-13). New users are detected in
    `app/auth/callback` via a profiles row (created by the `handle_new_user`
    trigger) and sent through `/consent`. The callback route is retained but
    dormant (only OAuth/magic-link email links hit it).
14. **Consent (DPDP):** per-purpose, never pre-ticked, `analysis` required;
    idempotent upsert on a unique `(user_id, consent_version_id)` index (added
    via `scripts/create-consent-constraint.sql`; migrations are frozen).
15. **Auth-aware header is a CLIENT island** (`AuthNav`) so the shared layout
    stays static-friendly — a server-side session read in the layout would make
    every page dynamic and break the legal pages' build-time file reads on Workers.
16. **Uploads:** private `intake` Storage bucket (15MB, pdf/jpeg/png), server-side
    upload via the service role; `reports` created with `owner_id` null for anon
    (session mode). Narrated processing screen mock-completes (Day-3 TODO).
17. **Results page uses mock analysis data** (`fixtures/mock-report.ts`) — the
    single source shared by the page and tests. Summary/ordering logic is pure
    (`lib/results/summary.ts`). Real analyses table wiring is Day 3.
18. **Email = Resend**, 7 templates (`lib/email/templates/*`) via a base template;
    disclaimer in every footer; brand only via the data param; internal
    `/api/email/send` guarded by `INTERNAL_API_SECRET` + rate limit.
19. **AI router + provider stubs** (`lib/ai/*`): Gemini primary (flash/pro),
    OpenAI fallback (fetch, key pending). `analyzeReport` returns mock output;
    real prompt is Day 3.

_Fixes (2026-08-13, post-Day-2):_

20. **Auth simplified to email + password only.** Removed Google OAuth
    (`signInWithGoogle` + button/icon) and the email magic link (`sendMagicLink`
    + check-email UI + password-collapse toggle). The password form is now the
    primary, always-visible sign-in method.
21. **Legal copy is BUNDLED, not read from the filesystem.** Moved
    `content/legal/*.md` into `content/legal/content.ts` (`LEGAL_MARKDOWN`); the
    `.md` files are deleted and this TS module is the single source of truth.
    Fixes the deployed 500s — `readFileSync(process.cwd()/…)` has no filesystem
    on Cloudflare Workers at request time.
22. **No PDF page limit.** Removed the client-side 10-page check
    (`pdfPageCount` / `MAX_PDF_PAGES`); size + MIME limits still apply.
23. **Flagging only flags out-of-range values.** `computeFlag` no longer marks
    in-range values borderline; a value within `[refLow, refHigh]` (inclusive) is
    always `normal`. Borderline/low/high apply only OUTSIDE the range; critical
    still wins; malformed/non-finite → `unparsed`. (Supersedes the "frozen
    flagging" note in decision #9 — this was an explicit, reviewed change.)

_Day 3 pages (2026-08-14):_

24. **Field encryption** (`lib/crypto/fields.ts`): AES-256-GCM, format
    `v1:<iv>:<tag>:<ciphertext>`, key from `FIELD_ENCRYPTION_KEY` (read at call
    time). Columns to encrypt at pipeline write-time (Day 4): `report_parameters.
    raw_value`, `family_members.known_conditions`. Never logs key/plaintext.
25. **Auth completeness:** explicit `/signup` (Supabase `signUp` + email confirm
    → `/auth/callback`), password reset (`/reset-password` → `/reset-password/
    callback` route exchanges the recovery code → `/reset-password/confirm`).
    Login gained Forgot-password + Sign-up links + a reset-success message.
    `password-reset` email template omits the medical disclaimer (security email);
    `lib/email/base` gained a `showDisclaimer` flag.
26. **`(app)` route group:** `app/(app)/` pass-through layout; dashboard, family,
    settings, upload, results, consent moved under it (route-group parens don't
    change URLs; middleware/PROTECTED_PATHS unchanged).
27. **SEO foundation:** `app/sitemap.ts`, `app/robots.ts` (welcomes Googlebot +
    GPTBot/ClaudeBot/PerplexityBot; disallows private), `public/llms.txt`,
    `public/og-default.svg`. `lib/parameters/catalog.ts` mirrors the frozen
    PARAM_ALLOWLIST (slugs). Auth/upload pages are `noindex`.
28. **Content = TypeScript bundles (no filesystem — Lesson #7).**
    `content/learn/{categories,articles}.ts` and `content/parameters/data.ts`
    hold content as bundled TS (HTML strings). Articles carry `reviewed: false`
    + a visible amber "Draft — pending review" banner until founder review.
29. **Interlinking:** `lib/results/article-links.ts` +
    `lib/results/parameter-page-links.ts`. Results → parameter pages + "Related
    reading" (≤3, none for normal); parameter pages → `/upload`. Links carry no
    user/report identifiers.
30. **Admin dictionary UI:** `/admin` (admin-only via `profiles.plan = 'admin'`,
    403 otherwise), dictionary + ranges + review-queue placeholder. `/admin` added
    to PROTECTED_PATHS. The `profiles` plan CHECK was widened to include `'admin'`
    via `scripts/allow-admin-plan.sql` (migrations frozen).
31. **`/how-it-works`** standalone, indexable page with FAQPage JSON-LD; the
    header "How it works" link now targets it (the homepage `#how-it-works`
    section id and footer anchor are unchanged).

_Day 4 core pipeline (2026-08-15):_

32. **Document AI OCR** (`lib/pipeline/ocr.ts`): service-account auth from
    `GOOGLE_APPLICATION_CREDENTIALS_JSON` parsed **in-memory** (never written to
    disk — Workers rule), Form Parser `processDocument`, location-scoped API
    endpoint. `documentToOcrResult` maps tables/form-fields/token-confidence into
    a structured `OcrResult`. Post-extraction: intake file deleted immediately
    (belt-and-suspenders with TTL); encrypted OCR snapshot stored (`ocr_snapshots`,
    30-day `purge_after`). Errors are tagged `ocr_failed:<reportId>` so the
    pipeline sets `failure_stage='ocr'` without leaking the provider error.
33. **Extraction** (`lib/pipeline/extract.ts`): table-first → form-field →
    raw-text regex fallback. `parseNumeric` tolerates `<`/`>` prefixes;
    `parseRange` is dash-safe (unsigned match so "13-17" ≠ negative). Per-row
    `qualityFlags` (`low_confidence`/`missing_unit`/`missing_range`/
    `value_not_numeric`).
34. **Canonicalization** (`lib/pipeline/canonicalize.ts`): exact→synonym→
    fuzzy(Levenshtein ≤2, length-guarded) match ladder against the DB dictionary;
    region-aware reference-range source (IN→ICMR-first, GLOBAL→WHO-first) with
    printed-range fallback; unit conversion via `unit_conversions`; `computeFlag`
    (FROZEN) applied. Unmatched rows are kept with the printed range + `flag='unparsed'`.
35. **Analysis prompt v1** (`prompts/analysis-v1.ts` + `lib/ai/validate.ts`):
    static cache-eligible system prompt (the medical-safety contract) + dynamic
    user prompt (de-identified context, region dietary framing). Gemini called
    with `responseMimeType: application/json`. Untrusted output is validated —
    schema, **no invented parameter names**, banned diagnosis/dosage/medication
    scan, `urgentCare` must equal the deterministic critical decision — with one
    corrective retry, then fail. `analyzeReport` gates prompt params through the
    FROZEN `buildSanitizedContext` allowlist; deterministic flag/range/urgent
    ALWAYS win. Model escalation flash→pro→openai; cost estimated in ₹.
36. **Orchestrator** (`lib/pipeline/run.ts`): `queued→ocr→extracting→analyzing→
    complete|failed`, report-level idempotency (terminal = no-op), per-stage
    `failure_stage`, usage-credit refund on failure, fully dependency-injected
    (every stage mockable). Triggered by `app/api/reports/process` (guarded by
    `INTERNAL_API_SECRET`, fire-and-forget); `/api/reports` self-calls it — no
    Cloudflare Queue needed in dev (TODO: swap for a Queue message).
37. **Encrypt-on-write** (`lib/pipeline/store.ts`): `report_parameters.raw_value`
    is AES-256-GCM encrypted; `canonical_value` stays plaintext numeric (trends).
    `ocr_snapshots.encrypted_text` is written as a `\x`-hex bytea literal.
    `usage_events` gated on `longitudinal_storage` consent; append-only `audit_log`
    entry (`action='report_analyzed'`, `table_name='reports'`). Idempotent (replaces
    a prior result set).
38. **Real results + realtime processing**: results page merges
    `report_parameters` (deterministic flag/range) with `analyses.output` (AI
    prose) via the pure `lib/results/build.ts` — the **DB flag always wins**.
    Processing screen is driven by REAL status via Supabase Realtime + a polling
    backstop (the old time-based mock completion is gone). Post-completion emails
    (`lib/pipeline/notify.ts`) are fire-and-forget and counts-only (never values).

_Day 5 content, discovery & SEO/AEO/GEO (2026-08-16):_

39. **Content truth verifier first (T1–T6).** `scripts/verify-content.ts` gained
    the Day-5 banned-phrase gauntlet (no "never leaves your device"/"fully
    offline"/"zero-knowledge"/"end-to-end encrypted"/"100% secure"/"completely
    safe" absolutes; no "IMA range"; no "medically reviewed"/"doctor-approved";
    no diagnose/cure/screen-for). The two security absolutes are **negation-aware**
    — the honest hedge "no method is 100% secure" (T2) is allowed; the claim form
    is banned. Ran green (0 hits) BEFORE any content was written.
40. **Nav + zero-cost client search.** Header rebuilt (`HeaderNav` client island:
    Learn dropdown, Parameters, How it works, Pricing, search, AuthNav, CTA;
    mobile hamburger → full-screen panel). `scripts/build-search-index.ts`
    (prebuild + cf:build) emits `public/search-index.json`; synonyms come from
    the parameter `aka` lists **and** the frozen `PARAM_ALLOWLIST` tokens (read as
    source text — never imported/edited), so "Hb/HGB/SGPT/FBS" resolve. Ranking is
    pure (`lib/search/filter.ts`), query treated as a literal substring (no regex
    injection), min 2 chars.
41. **~150 parameters via deterministic generation.** Medical FACTS authored as
    JSON (`content/parameters/facts/*.json`, one object per parameter) and expanded
    by a deterministic generator in `data.ts` into full pages — so every page
    uniformly satisfies the SEO/truth invariants (answer-first, unique 120–155
    meta, ≥4 FAQ, ≥1 named source, honest "no India-specific interval published"
    line where none exists). 151 parameters across 14 panels; ESR is multi-panel
    (CBC + Inflammation) with ONE page. Panel pillar pages (`panels.ts` metadata in
    `types.ts` + `/parameters/panels/[slug]`) are the pillar; parameter pages are
    the cluster (`RelatedContent` links pillar ⇄ cluster ⇄ article).
42. **Pregnancy cluster is stricter.** `content/pregnancy/*` (16 antenatal tests +
    3 trimester views + pillar). Every page carries an obstetrician-first amber
    line (`ObstetricianNotice`); reassurance phrasing that could delay care is
    banned and asserted; trimester-specific ranges appear ONLY where genuinely
    published, each with a named source, else an honest no-range note.
43. **Honest privacy page.** `/privacy-first` (content in `content/privacy/*` for
    testability + verifier scanning): 7-step data-flow that STATES the report goes
    to Google Document AI + Gemini, a ChatGPT comparison table (colour+icon+label,
    no red), a "what we will never say" section that **paraphrases** the banned
    absolutes to disavow them (never quotes them), and the T2 promises. Landing
    trust-strip + `/security` links are a FROZEN-file conflict (open item); linked
    from footer + upload microcopy + llms.txt instead.
44. **Ethical engagement, no dark patterns.** `lib/engagement/*` (pure): retest
    reminders (interval + email-consent + idempotency gate), genuine trend
    improvement detection, family completeness as a fact, annual review with **no
    health score**. Dashboard surfaces improvement + completeness; settings has an
    opt-in retest-reminder toggle gated on email consent
    (`profiles.retest_reminders`, post-migration). A test greps app/lib/components
    for streak/badge/leaderboard/gamified-points → zero.
45. **Bounded three-intent assistant.** `lib/ai/assistant.ts`: explain_simpler /
    trend_question / doctor_questions only; deterministic classifier routes
    everything else (symptoms, meds, diagnosis, injection) to a scripted refusal
    with no model call. Trend numbers come from the DB (invented numbers rejected);
    output runs the analysis-path banned-pattern validator with one retry then a
    grounded fallback (never fails open). Gated on a new **optional** `ai_chat`
    consent purpose (kept OUT of the required 3-purpose onboarding union to avoid
    ripple — see lesson #14). `/api/assistant` meters `usage_events`.
46. **Programmatic SEO gate.** `scripts/verify-seo.ts` reconstructs each of the
    186 Day-5 content pages from the same data + JSON-LD builders and asserts the
    13-point checklist. `scripts/build-llms.ts` regenerates `public/llms.txt` (full
    content map + honest privacy summary). Sitemap covers every param/panel/
    pregnancy/article with priorities + `lastModified` from `lastReviewed`.

_Day 7 plain language, report-derived questions & mobile density (2026-08-16):_

47. **Enforcement before content.** `lib/content/plain-language.ts` holds the
    S1–S8 rules as PURE predicates (sentence length, avg words/sentence, paragraph
    length, jargon-gloss, `inPlainWords` constraints, question safety), unit-tested
    directly. `verify-content` runs them over all content and produced a 942-item
    work list on day-open — the rewrite then drove it to 0/0. The sentence-length
    rule is scoped to PROSE: the auto-generated range/factors FAQ answers are data
    readouts (length driven by immutable range numbers) and are excluded; the
    rendered answer-first lede is still length-checked.
48. **Direction is derived centrally, not authored per fact.**
    `content/parameters/directions.ts` maps 15 canonicals to a cited non-balance
    direction (NCEP/AHA-ACC/KDIGO/ADA/AHA-CDC/AHA); everything else defaults to
    `balance` with a misconception-correcting sentence. The generator reads the
    map — no per-fact direction fields to maintain. `DirectionChip` is colour +
    icon + text, never red, and NEVER replaces the flag chip. HARD RULE (tested):
    direction never mutates the computed flag (a high HDL still shows `high`).
49. **Questions are `QuestionGroup[]`, uncapped.** `questionsForDoctor: string[]`
    was replaced by `questionGroups` on parameters/panels/pregnancy; the generator
    emits 7–8 ordered, specific questions across four buckets. `components/
    QuestionGroups.tsx` shows the first group and collapses the rest into
    `Disclosure` accordions on mobile (content stays in the HTML).
50. **Report-derived question engine (`lib/questions/*`).** `combinations.ts` is a
    cited rules table of parameter pairings read together; `generate.ts` builds
    value-specific / cross-parameter / trend / coverage questions DETERMINISTICALLY
    — the numbers come from the report data, never a model (anti-hallucination
    asserted). Wired into the results page; the analysis-v2 model may only rephrase
    these, never add a number.
51. **analysis-v2 (`prompts/analysis-v2.ts` + `validateAnalysisV2`).** Live
    analysis now meets S1–S8: required per-parameter `inPlainWords`, direction
    echoed (never contradicting the flag), the 25-word sentence rule enforced on
    model prose (reject → one retry), grouped questions with no banned content and
    NO invented numbers. `prompt_version` bumped to `v2`. The dosage scan was
    fixed to ignore lab concentration units (`mg/dL`) so a value-specific question
    is not mistaken for a medication dose.
52. **Mobile density.** `@theme` gained responsive spacing tokens
    (`--space-section/block/card`, ~60–70% of desktop at 390px). The results card
    is a 3-row layout with the plain-language line shown ONLY when flagged (normal
    values are shorter). A `margin-bottom`-only convention was swept across ALL of
    `components/` (0 `mt-` utilities). `e2e/mobile-density.spec.ts` enforces D6
    page-height budgets at 390px as regression tests (parameter ≤9000, results-14
    ≤6000, dashboard-3 ≤3500).

_Day 8 exact values, units, report mechanics & publish gating (2026-08-16):_

53. **Publish gating via `NEXT_PUBLIC_PUBLISH_ENV`.** `lib/publish.ts`
    (`isPublished`/`filterPublished`, read live so tests flip it) gates content by
    env. Local dev/`.dev.vars` = `staging` (renders everything); `wrangler.toml`
    `[vars]` = `production` (hides `publishEnv:'staging'` content). Threaded through
    `generateStaticParams`, sitemap, robots, `llms.txt`, the search index, and the
    `/parameters` index via `publishedParameterPages()`/`publishedParametersByPanel()`.
54. **Exact-value bands are the highest-ROI SEO work.** `content/parameters/
    value-bands.ts` — cited bands for 10 parameters ONLY where a real body defines
    them (HbA1c/Fasting Glucose = ADA; LDL/HDL/Triglycerides/Total Cholesterol =
    NCEP ATP III; Hemoglobin/Ferritin = WHO, Hb + HDL sex-specific; eGFR = KDIGO;
    Vitamin D = Endocrine Society). Bands use `[low, high)` semantics so a decimal
    boundary belongs to exactly one band. **One rich page names the searched values
    in prose — NOT a page per value** (that is a doorway-page pattern). The other
    141 params render an honest fallback; no bands were invented. `ValueBands.tsx`
    is server-rendered (real `<table>`, colour+icon+label, red only for `critical`).
    Coverage map in DAY6_REPORT.md.
55. **Unit conversion is a display layer** (`lib/units.ts`, cited CLSI/IFCC
    factors, `SI = value*factor + intercept`, round-trip exact, null-safe). The
    canonical value never changes. `UnitConverterCard` toggles the primary unit via
    a `UnitProvider` context mounted in `app/parameters/layout.tsx`, so the choice
    survives client-side navigation WITHOUT localStorage (banned). Server tables
    stay in conventional units for SEO; the card is the interactive SI view.
56. **Source-in-title only where a body governs.** `SOURCE_IN_TITLE` gives banded
    params a "… Normal Range — <BODY> Thresholds" title/H1/meta, cross-checked
    against the page's actual sources (`sitValid`) so authority is never fabricated.
    The generator also folds distinct band-citation bodies into each page's Sources.
    New bodies recognised: RSSDI, NIN, FOGSI, ACOG (`lib/content/citations.ts`).
57. **Report-mechanics cluster** (`content/learn/report-mechanics.ts`): a pillar +
    7 sub-pages explaining how to physically read an Indian report, plus format
    guides (`report-formats.ts`) describing layout conventions only (non-affiliation
    disclaimer, no lab brands — `BANNED_LAB_BRANDS`). Synthetic `DummyReport` with
    text callouts (accessible, never a real report). Linked from nav/footer/params/
    upload/llms. Article JSON-LD; the MechanicsPage shape is reused by format guides.
58. **Report-analyzer intent** targets high-commercial-intent queries on the pages
    that convert: surgical homepage additions (`/privacy-first` trust link + an
    "Analyse your lab report online, free" section), panel-page analyse CTAs, and a
    dedicated `/analyze` landing (3-step flow, honest privacy summary, FAQ).
59. **Verifiers extended before content (Day-8).** `verify-content` gained T7
    drug-name + drug+dose + dosage-frequency detection (slash lookahead + stoplist),
    T8 `symptoms of <disease>` framing, and T3 citation-adjacency over band prose;
    a few `metformin`/`levothyroxine`/`statin` mentions were reworded out.
    `verify-seo` gained primary-keyword presence + density (< 2.5%, on authored
    pages), JSON-LD required-field checks, ≥2 question-form H2s, a `<title>` ≤60
    check for new page types, and a machine orphan link-graph check. New sitewide
    `e2e/site-coverage.spec.ts` enumerates the sitemap and asserts 200 + one H1 +
    meta + JSON-LD + zero orphans + a browser pass per page type.

_Day 9 pipeline re-architecture + dashboard/comparison (2026-08-26):_

60. **THE PIPELINE MOVED OUT OF CLOUDFLARE WORKERS INTO A SUPABASE EDGE FUNCTION.**
    Root cause of "reports never complete on the deployed Worker": a Worker isolate
    is torn down ~3s after the handler returns, and **`ctx.waitUntil()` does NOT
    extend the isolate lifetime**, so the pending OCR/analysis promise is cancelled.
    Evidence: Cloudflare Observability on `POST /api/reports/process` showed CPU
    84–137ms / wall 89ms–2.79s while the work needs ~29s. This is a platform
    constraint, not our bug. The whole pipeline now runs in
    `supabase/functions/process-report` (Deno), which stays alive long enough —
    **proven live: the previously-stuck report completes in ~9–15s.**
61. **Local PDF text extraction replaces Google Document AI.** `unpdf` (serverless
    pdf.js) extracts text with **positional line reconstruction** (group text
    items by baseline y, order by x) — this recovers the "Parameter Value Unit
    Range" table layout far better than a linear merge, which is what the ported
    regex extractor needs. No OCR API, no per-page cost, and a **stronger privacy
    posture**: the raw document (with the patient's name/contact) is never sent to
    a third-party reader. `_shared/report-meta.ts` parses the report DATE and LAB
    NAME in code (never AI). A `keepQualityMatch` gate drops header/footer/legend
    noise (keeps dictionary matches + real labs that print a range).
62. **Gemini is now the ONLY external AI service.** The privacy sequence inside the
    Edge Function: download PDF → extract text locally → parse rows → canonicalize
    + **compute flags in code (T8)** → build the AI payload via the FROZEN
    `pii-strip.ts` allowlist (T9: only age band, sex, allowlisted conditions, and
    `{canonicalName,value,unit,refLow,refHigh,flag}`) → Gemini for prose →
    validate → store → delete the PDF.
63. **One source of truth across two runtimes via a byte-identical copy +
    frozen-parity test.** `pii-strip.ts` and `flagging.ts` are copied verbatim into
    `supabase/functions/_shared/`; `tests/day9-frozen-parity.test.ts` asserts the
    copies are byte-for-byte identical to the originals (the drift tripwire). The
    rest of the pipeline reuses the app's `lib/*` unchanged.
64. **The Deno function is a pre-built self-contained bundle.** The Supabase deploy
    bundler cannot follow our `@/` alias or reach files outside `supabase/functions`,
    so `scripts/build-edge-function.mjs` (esbuild) bundles `_shared/pipeline.ts` +
    its whole `@/` graph into `process-report/pipeline.bundle.js` — npm deps
    rewritten to `npm:` specifiers, `node:*` external, the two frozen files mapped
    to the `_shared` copies. `pipeline.ts` is written to run in BOTH Deno and Node
    (vitest) with `@/` imports, so it type-checks and unit-tests cleanly; the thin
    `index.ts` (`Deno.serve`) is excluded from tsc/eslint.
65. **DB webhook auto-trigger (pg_net), not a self-call.**
    `0011_process_report_webhook.sql` fires the Edge Function on a report INSERT
    with `status='queued'`, async via `net.http_post`. Because the webhook fires on
    INSERT, the upload route now **uploads the file BEFORE inserting the row** (id
    pre-generated) so the function never races the upload. The URL + shared secret
    live in a locked-down `private.pipeline_config` table (not exposed to PostgREST),
    set out-of-band. `app/api/reports/process` is reduced to a thin manual
    re-trigger (reset a stuck report to queued + call the function, 202).
66. **Dashboard + comparison.** The dashboard is now report-history cards (test
    date / lab / panels / flag count / one headline value), all built in
    `lib/dashboard/report-card.ts`. `/dashboard/compare` is a parameter-centric
    side-by-side of the last 3 reports (`lib/compare/build.ts` + a client
    `CompareTable`): exact values, uncoloured trend arrows, red only for critical,
    grouped/collapsible, sticky parameter column. Authenticated → `noindex`, absent
    from sitemap/llms.txt, reachable from the dashboard (0 orphans).
67. **Post-analysis emails now gate on the `email` consent purpose** (DPDP) and fire
    from the Edge Function; a send failure never changes the report status. The
    5-minute hard client-side stop was added to the processing screen so a genuinely
    stuck report stops polling.

_Flagging / dedup / dictionary fix (2026-08-26):_

68. **Flagging must NEVER depend on a dictionary match — the lab's printed range is
    the authoritative comparison.** A real report produced 32 parameters but only 7
    correct flags: `lib/pipeline/canonicalize.ts` hardcoded `flag:'unparsed'` for
    every UNMATCHED row even when `canonical_value`, `ref_low` and `ref_high` were
    all present. The frozen `flagging.ts` was NOT the bug (it is a pure numeric
    function with no `parameter_id` awareness). Fix: a new caller-side
    `flagFromBounds()` in canonicalize.ts computes the flag from whatever usable
    range exists — for BOTH matched and unmatched rows — and delegates ALL
    comparison to the FROZEN `computeFlag` (no threshold/borderline/critical logic
    reimplemented). It only decides whether a usable range exists and adapts a
    one-sided range by filling the absent bound with a non-triggering finite
    sentinel. `flagging.ts` and its `_shared` copy stay byte-identical (frozen-parity
    green). `unparsed` now means exactly: non-numeric value, OR no usable range
    (both bounds null, or the `0/0` parsing artefact). Dictionary matching is
    enrichment (parameter page, direction chip, related tests) only.
    - **Borderline note:** the frozen 5%-of-bound band means a value just outside a
      bound is `borderline_low`/`borderline_high`, not `low`/`high`. Two of the
      report's rows land there — Calcium 8.5 (range 8.8–10.6 → borderline_low) and
      LDL 102 (range 0–100 → borderline_high). This is the correct frozen behaviour;
      the fix's job was to stop them being `unparsed`, which it does.
69. **Extraction reads the same parameter twice (page-1 summary table + detailed
    panel page) — deduplicate BEFORE storage, in the pipeline, not the display
    layer.** `lib/pipeline/dedupe.ts` (`dedupeMatches`, wired into
    `_shared/pipeline.ts` after `keepQualityMatch`) collapses rows sharing the same
    identity (parameterId when matched, else normalised rawName) AND the same
    canonical value. The more complete copy wins (unit > range > confidence >
    earlier source) and fields MERGE (unit from one + range from the other); the
    flag is recomputed from the merged range. Pure, order-preserving, idempotent.
    Genuine repeats (fasting vs post-prandial glucose; HDL vs LDL) are never merged
    because their value or identity differs.
70. **The DB dictionary was under-seeded (10 of 151 params), so Indian-lab raw
    names didn't match.** `lib/parameters/dictionary-seed.ts` now DERIVES the seed
    from the site's own parameter content (every page + its `aka`) so the dictionary
    and the pages are one source of truth, augmented with the raw names Indian labs
    print (`Cholesterol - HDL/LDL`, `Total Leucocyte Count`, `RBC Count`,
    `Calcium - Serum`, `Creatinine - Serum`, `Hematocrit`, `RDW-CV`, `Hemoglobin
    A1c`, `Vit B12`, …). The originally-seeded 10 keep their `canonical_name` (via an
    override map) so re-seed UPSERTS them (ids stable for reference_ranges /
    existing report_parameters). Global synonym uniqueness is enforced
    (first-param-wins) so no synonym maps to two canonicals (`TG` → Triglycerides,
    not Thyroglobulin). Live DB after seeding: **154 params, 647 synonyms**; the
    failing report's 32 raw names now match **32/32**.
71. **Existing stored reports carry the old wrong flags — backfill flag-only.**
    `scripts/backfill-flags.ts` (+ pure `lib/pipeline/backfill.ts::planBackfill`)
    recomputes `flag` for wrongly-`unparsed` rows via the same frozen path,
    DEFAULTS TO DRY-RUN, writes only with `--apply`, touches ONLY the `flag` column,
    and is idempotent. Ran live: 27 unparsed → 26 recomputed, 1 left unparsed
    (Creatinine, no range); 0 non-flag columns changed. NOTE: the backfill does NOT
    remove historical DUPLICATES (that is only fixed by re-processing) — it is
    scoped to flags, as required.

_Duplication fix (2026-08-27):_

72. **Page-lede duplication fixed with a dedicated `answerLede` field + a permanent
    verifier rule.** The parameter page lede rendered `whatItIs + whyTested` — the
    exact two fields the "What is X?" / "Why is X tested?" sections render below — so
    all 151 pages showed the same sentences twice, always-visible, a few hundred
    pixels apart. Fix: a distinct `answerLede` per parameter
    (`content/parameters/answer-ledes.ts`, keyed by canonical), rendered as the lede;
    the sections keep whatItIs/whyTested. **New PERMANENT `verify-content` PAGE-DUP
    rule:** no two of `{inPlainWords, answerLede, whatItIs, whyTested}` may share > 3
    consecutive words (normalised), and `answerLede` must be non-empty. Six
    pre-existing `whatItIs↔whyTested` overlaps (WBC, Reticulocyte Count, GGT,
    A/G Ratio, Anti-TPO Antibody, Thyroglobulin) were reworded (whyTested only; no
    citation/value/range changed). `verify-seo` was unaffected because its
    keyword-in-first-150 check reconstructs the opening from
    `inPlainWords+whatItIs+whyTested`, not the rendered lede.
73. **`rangeContext` — cited "the range means different things for different people"
    note.** Optional field (`content/parameters/range-context.ts`) shown beneath the
    reference range on BOTH the results card and the parameter page, via
    `components/RangeContextNote.tsx` (muted text + info icon, NEVER red). Applied
    ONLY where a real, citable divergence exists: **HbA1c** [ADA/RSSDI],
    **Fasting Glucose** [ADA], **LDL Cholesterol** [Lipid Association of India],
    **TSH** [ATA]; undefined everywhere else (no note invented). States factual
    context only — never diagnoses, never "you have", never a medication, never the
    reader's target; every note ends by pointing to the doctor. Held to S1–S8 by
    `verify-content`.
74. **Stored duplicate rows are removed by their own repair script, not a backfill.**
    Reports processed before `lib/pipeline/dedupe.ts` existed still carried duplicate
    `report_parameters` rows. `scripts/dedupe-stored-reports.ts` (pure planner in
    `lib/pipeline/stored-dedup.ts`, reusing the LIVE dedup rule —
    `dedupe.identityKey`/`valueKey`/`dedupeMatches`, adapting the DB row shape at the
    boundary) removes them: defaults to `--dry-run`, keeps the more-complete row,
    merges the loser's fields first, deletes only from `report_parameters`, appends
    one `audit_log` entry, idempotent. Ran live: report `0700951d` 32 → 29 rows
    (total 54 → 51); the three affected parameters now have exactly one row each with
    a non-null unit.

_Session B — paid product layer: gating, blur/unlock, doctor PDF (2026-08-27):_

75. **Entitlements are the single source of truth for gating.** `lib/entitlements.ts`
    (`entitlementsFor`/`isPaid`/`canUploadReport`) is the ONLY place the free/pro
    line lives — no component checks `plan === 'pro'` inline; pages read via
    `lib/plans/current.ts` (`getUserEntitlements`). An UNKNOWN plan value FAILS
    CLOSED to `free` entitlements. `lib/pricing.ts` `REPORT_LIMITS` is now DERIVED
    from entitlements (not a duplicated literal). Plans: `free`
    (maxReports 2, all else off), `pro`/`unlimited`/`admin` (maxReports null, all
    tools on, 4 family members).
76. **The gating line: data always visible, interpretation gated, safety never
    gated.** Every value/unit/range/flag/trend-arrow and every critical/urgent-care
    message is ALWAYS free and unblurred (asserted). Only interpretation + tools are
    gated: trend summary (dashboard improvement surface), comparison-derived
    cross-report questions (results), doctor PDF, assistant, family, retest
    reminders, report 3+. Per-parameter single-report questions stay FREE
    (`generateReportQuestions` without priorReports); the cross-report set is
    `generateComparisonQuestions`.
77. **`LockedSection` never puts gated text in the DOM.** When locked it does NOT
    render children — it renders inert placeholder shapes + a calm unlock overlay
    (`components/UpgradePrompt`, no urgency/scarcity, never red). CSS blur is
    trivially removed; if the real text is in the DOM it is not gated. Every gated
    area uses this one component.
78. **Free tier is 2 reports EVER (was 1/month).** Enforced at upload in
    `app/api/reports/route.ts` (count own non-failed reports → structured **402**
    `{error:"report_limit_reached",limit,plan}`, never a 500) and pre-checked on the
    upload PAGE so the gated state shows before the file picker. Grandfathering:
    the limit governs NEW uploads only — existing reports are never hidden/deleted.
    Guests are metered per-browser via an httpOnly cookie (a "try it" gate, not a
    security boundary; real enforcement is per-account). Failed reports don't count.
79. **Doctor-visit PDF via Cloudflare Browser Rendering.** `lib/pdf/doctor-summary.ts`
    (pure, print-safe HTML: A4, system fonts, `thead {display:table-header-group}`,
    status = colour+ICON+WORD for greyscale, S-6 disclaimer, ranges-from-your-own-lab
    line) → `lib/pdf/browser-rendering.ts` (REST `.../browser-rendering/pdf`, Bearer
    `BROWSER_RENDERING_TOKEN`, `CF_ACCOUNT_ID`, 10s timeout, **verifies `%PDF-` magic**).
    IMPROVEMENT ON BORNCLOCK: on failure return a clear typed error, NEVER HTML
    masquerading as a PDF. Metered once per report+month in `usage_events`
    (kind `doctor_pdf`, migration 0013 widened the CHECK + a partial unique index)
    + one `audit_log` entry; a failed render writes nothing (idempotent).
80. **Country detection is header-only.** `lib/region.ts` `countryFromRequest`
    reads Cloudflare's `cf-ipcountry` (`XX`/`T1` → unknown); `currencyForCountry`
    maps `IN`→INR, else USD. NO external geolocation service (ipapi.co etc.). The
    detected country is a DEFAULT, overridable at registration + in settings.
81. **Pricing page stays static + cacheable despite per-country currency.** Both
    currencies live in the DOM; the visitor's currency + the truthful founding-seat
    count are resolved client-side from `/api/pricing-context` (`force-dynamic`,
    `no-store`). This is why one visitor's country never sets the currency for
    everyone (the Phase 6.0 edge-caching trap). Seats: a real number only when
    readable, else the offer without a number; `claimed >= cap` shows a calm
    sold-out state and hides the buy action. `lifetime_seats` (migration 0012, RLS
    public-read / service-write) is the counter Session A will increment.
82. **The name is PII: encrypted at rest, never in the AI payload.** Registration
    now requires a name + country. The name is stored ENCRYPTED
    (`lib/profile/name.ts` over `lib/crypto/fields`; reads are defensive for legacy
    plaintext) and never reaches the AI (the frozen `pii-strip.ts` allowlist
    constructs the AI context from enumerated fields only — a name is not one).
    Country is the ISO code (`lib/countries.ts`), prefilled from `cf-ipcountry`.
83. **The seam to Session A is exactly `profiles.plan`.** Payments are NOT built
    here. Session A will wire Razorpay and flip `profiles.plan` ∈
    `free|pro|unlimited|admin` (and increment `lifetime_seats.claimed`); everything
    in this session gates on that single field, read fresh each request (so a
    free→pro change lifts every gate immediately, no re-login). Pricing "buy"
    buttons link to `/signup?plan=…` placeholders Session A wires.

_Session A — payments, subscriptions, invoicing, emails (2026-08-27):_

84. **The money layer, and the seam is exactly `profiles.plan`.** Razorpay
    subscriptions + one-time lifetime Orders, server-side HMAC verification, an
    idempotent webhook, GST invoices → PDF, transactional emails, cancellation,
    and GST credit notes. The whole downstream (Session B) already reads
    `profiles.plan`; Session A only sets it. Subscriptions grant `pro` (with a
    `subscription_id`, downgradable at period end); founding lifetime grants
    `unlimited` (no subscription — permanent, never swept). TEST MODE ONLY — all
    plan IDs/keys are `rzp_test_*`; going live is a deliberate founder step.
85. **Plan IDs live in exactly one file** (`lib/payments/plans.ts`), the single
    source of truth. `planIdFor`/`amountFor` pick founding vs standard by the IST
    founding-window boundary `2026-09-30T23:59:59+05:30` (inclusive), compared as
    ABSOLUTE INSTANTS so a UTC-supplied date can't cause the off-by-one. Amounts
    are in the smallest unit (paise/cents). The two ignored plan IDs appear
    nowhere (asserted by grep).
86. **Invoicing is an APPLIED migration** (`0014_invoicing.sql`), verified against
    the live DB — the BornClock bug that must not recur. `invoice_counters` is a
    plain table, NOT a SEQUENCE, so a rolled-back insert never burns a number.
    `issue_invoice` is SECURITY DEFINER, atomic, idempotent by `payment_id`, and
    allocates under a row lock; it burns the number ONLY after a successful
    insert. Caught + fixed the `lpad('10000',4)`→`'1000'` truncation with
    `greatest(4, char_length())`. `invoices` has `invoices_foots` +
    `invoices_export_shape` CHECKs. Series: `RMR/26-27` (domestic),
    `RMR/EXP/26-27` (export), `RMR/CN/26-27` (credit notes).
87. **`grant_payment(jsonb)` is the ONE atomic grant transaction**
    (`0015_payment_grant.sql`). Idempotency guard = the `payments` row on
    `razorpay_payment_id` (a replay re-grants nothing, no 2nd invoice/usage/audit).
    Grants on `profiles.id` (correct key column, asserted). Lifetime seat claim is
    atomic + cap-respecting (`WHERE claimed < cap`); over-cap sets
    `lifetime_capped` (no auto refund). Calls `issue_invoice` + writes
    `usage_events` + `audit_log` in the same txn. The verify route calls this ONLY
    after HMAC verification + reading the authoritative amount from Razorpay.
88. **Tax logic.** Buyer state `36` (Telangana, supplier's own) → CGST 9%+SGST 9%;
    other Indian state → IGST 18%; USD + no Indian state → EXPORT (zero-rated under
    LUT ARN AD360726011878N, `fx_rate` required); INR + no state → IGST. GST is
    back-calculated from the inclusive gross; SGST is the plug so the invoice foots
    to the paise. `lib/invoices/gst.ts` is the pure source; the invoice TEMPLATE
    renders only stored values and NEVER recomputes tax.
89. **Currency integrity.** Currency + plan are derived SERVER-SIDE from the region
    the user DECLARES in `CheckoutRegionModal` (place of supply, needed for a
    correct tax invoice) — never from a client currency param. The declared region
    wins; the modal re-renders the price before Checkout opens; the invoice
    currency always equals the payment currency. The browser only ever receives
    the subscription/order id + the PUBLIC key id — the key secret never leaves the
    server (asserted).
90. **Idempotent webhook** (`/api/razorpay-webhook`). Signature verified over the
    RAW body (never re-serialised JSON). `webhook_events` (reused from 0008,
    `event_id` UNIQUE) is the dedup guard: 23505 → 200 `{duplicate}`; ANY other
    record error → 5xx (retry) and the event is NOT processed. `charged`/reconcile
    reuse the same idempotent `grant_payment`, so a charge arriving via verify AND
    webhook grants exactly once. `cancelled` sets status but keeps access until the
    period end; the sweep downgrades later.
91. **The BornClock FX + PDF fixes.** No hardcoded FX (`lib/invoices/fx.ts` fetches
    live USD→INR, stores the rate on the invoice, and `fx_is_fallback` makes the
    PDF state plainly when a labelled fallback was used). PDF via the SAME Browser
    Rendering path as the doctor PDF; retry once then fail loudly; NEVER HTML
    masquerading as a PDF (verifies `%PDF-`). Invoice download is authenticated +
    owner-only (`/api/invoices/[...invoiceNo]`, catch-all so `RMR/26-27/0001` lives
    in the path).
92. **Refunds are operator-only** (`scripts/issue-refund.ts`, dry-run by default) —
    NO self-serve refund button (abuse vector, and the policy says requests are
    reviewed). Under GST a refund needs a CREDIT NOTE (`0016_credit_notes.sql`):
    own series `RMR/CN/26-27`, references the original invoice, `issue_credit_note`
    is idempotent by `payment_id` and can never exceed the original.
93. **Downgrade sweep protects manual grants** (`lib/plans/downgrade.ts`,
    `scripts/downgrade-sweep.ts`, dry-run default). Never downgrades
    `unlimited`/`admin`; a NULL plan is `free` (never `pro`); a `pro` with no
    `subscription_id` is a manual grant left alone + flagged for review; a
    cancelled subscription is downgraded ONLY after
    `subscription_current_period_end`. Data is NEVER deleted on downgrade.

_DB migration — free staging → paid production Supabase (2026-08-28):_

94. **Production Supabase is now the PAID project `ayoqespnnkoqkxdahihv`**
    (`https://ayoqespnnkoqkxdahihv.supabase.co`, region ap-south-1). The old FREE
    project `cpgopirrlqivkbtyupkl` (`staging-ai-healthlens`) is **retained as the
    rollback** and must NOT be deleted/paused/modified until the new one has run
    cleanly for some days. Rollback tag: `pre-dbmigrate`. Reverting = point env
    back at the free ref + re-set the 3 Supabase Worker secrets + redeploy. This
    was a **SCHEMA-ONLY, fresh-start** migration — no users/reports/rows copied
    (auth ids don't transfer; encrypted fields need the matching
    `FIELD_ENCRYPTION_KEY`, which was kept identical). All 16 migrations + the 5
    post-migration `scripts/*.sql` were applied; dictionary seeded (154 params /
    **630** synonyms — 630 is the current `DICTIONARY_SEED` truth; the free
    project's 647 was a stale earlier-code figure); `lifetime_seats` founding +
    3 `invoice_counters` series present; `verify:rls` 7/7 against the new project.
    **Proven end-to-end live:** a real PDF POSTed to production `/api/reports`
    reached `status=complete` with 11 params + 1 analysis, correct frozen flags
    (LDL 148 → high); test row cleaned up (0 reports — clean start preserved).
95. **Everything that points at Supabase (the migration inventory).** So a future
    move is not archaeology: (1) `wrangler.toml [vars] NEXT_PUBLIC_SUPABASE_URL`;
    (2–5) Worker secrets `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
    `SUPABASE_URL`, `SUPABASE_DB_URL` (via `wrangler secret put`); (6) local
    `.dev.vars` (gitignored); (7) Edge Function secrets (`supabase secrets set` —
    NOT `SUPABASE_*`, those are auto-injected); (8) DB webhook `private.pipeline_config`
    row (edge function URL + `INTERNAL_API_SECRET`); (9) Storage `intake` bucket +
    policies (`scripts/create-buckets.ts`); (10) Auth URL config (Site URL +
    redirect allow-list); (11) Auth custom SMTP (Resend); (12) parameter dictionary
    (`scripts/seed-dictionary.ts`); (13) `lifetime_seats` seed (migration 0012);
    (14) `invoice_counters` seeds (0014/0016); (15) Realtime — `reports` added to
    the `supabase_realtime` publication (+ `replica identity full`); (16) scheduled
    jobs — **none are actually cron'd** (downgrade sweep + retest reminders are
    manual `tsx` scripts, no project ref); (17) Razorpay dashboard webhook →
    points at `readmyreport.com`, not Supabase (no change); (18) PITR — paid-tier,
    off by default (**founder must enable**); `package.json deploy:edge` + the
    Supabase CLI linked-project also carried the ref.
96. **Auth config on the new project (founder dashboard — pending).** Site URL must
    be `https://readmyreport.com` (the free project's `localhost` Site URL is a live
    bug — reset/confirm links resolve to localhost). Redirect allow-list:
    `https://readmyreport.com/**`, `https://www.readmyreport.com/**`,
    `https://aihealthlens.usdvisionai.workers.dev/**`, `http://localhost:3000/**`.
    Custom SMTP → Resend: host `smtp.resend.com`, port 465, user `resend`, pass =
    Resend API key, sender `hello@readmyreport.com`, name `ReadMyReport`. SMTP
    changes the SENDER only — Supabase's own email TEMPLATES still supply content
    (branding them is separate, under Authentication → Email Templates).

_Bug-fix session — auth/session, currency, units, summary, profile, schema (2026-08-28):_

97. **THE SESSION BUG WAS COOKIE SCOPE, NOT REFRESH (most valuable lesson).**
    Users signed in then appeared signed out later. Root cause: auth cookies were
    HOST-ONLY (no `domain`), and `readmyreport.com` + `www.readmyreport.com` are
    BOTH bound to the Worker with NO canonicalising redirect (verified live: both
    200, no `Location`). A cookie set on one hostname is invisible on the other,
    and because `NEXT_PUBLIC_APP_URL` is the apex, email/reset links land on the
    apex while a visitor may be on `www` (or vice-versa) → signed out. Fix:
    `lib/auth/cookie-domain.ts::cookieDomainForHost` returns `.readmyreport.com`
    when the request host is under that registrable domain, `undefined` otherwise
    (workers.dev is a public suffix a cookie CANNOT scope to; localhost stays
    host-only). Applied in BOTH cookie writers — `lib/supabase/middleware.ts`
    (refresh) and `lib/supabase/server.ts` (sign-in/up/callback/signout). Chosen
    over a canonicalising redirect because it changes no URLs and is purely
    additive (a wrong domain would REJECT the cookie and log everyone out — the
    helper only ever scopes to a domain the host is actually under). When "signed
    in but later signed out across an apex/www or multi-host setup," suspect
    host-only cookie scope before session refresh.
98. **`/auth/callback` is signup-confirmation-only, so a failed exchange is NOT an
    error.** OAuth + magic-link were removed (decisions #13/#20), so the only thing
    reaching the callback is the email confirmation link. Supabase has ALREADY
    verified the email by the time it redirects to us, so a failed
    `exchangeCodeForSession`/`verifyOtp` (link opened in a different browser
    without the PKCE verifier, or clicked twice) means "confirmed — please sign
    in," never "something went wrong signing in." `decideCallbackRedirect` takes a
    `confirmationContext` flag and routes those to
    `/login?message=email_confirmed` (a calm banner). The route now also handles
    BOTH the `code` (PKCE) and `token_hash`+`type` (verifyOtp) shapes.
99. **A still-processing report must render the PROCESSING screen WITHOUT the
    ownership read.** The post-upload "We couldn't load this report" was the
    results page enforcing ownership BEFORE checking status: the session cookie can
    lag a beat behind a just-completed upload, `getUser()` returns null, and the
    ownership check threw `forbidden`. `lib/results/access.ts::decideResultsView`
    renders processing for any non-terminal report (it shows no private data, so it
    needs no ownership), and gates ONLY terminal content. Real errors preserved:
    missing → 404, failed → failure state, non-owner terminal → forbidden. The
    post-upload `?processing=true` hint also covers a row that lags the redirect.
100. **Currency: keep both in the DOM, show one, toggle is admin-only.** Session
    B's caching design (both currencies static in the HTML so the page is
    country-independent and cacheable — decision #81) is PRESERVED. The fix hid the
    non-matching currency (`hidden` attribute → in HTML, out of visible text),
    removed the "≈ other currency" line, and gated the switcher behind
    admin/unlimited (`/api/pricing-context` now returns `canToggleCurrency` from
    the plan, failing closed). A non-India visitor never sees INR.
101. **The lab's PRINTED unit is authoritative on display; convert nothing
    silently.** Platelet "1.61 Lakhs/cumm" rendered as "1.61 /µL" because
    `build.ts` always showed the dictionary `canonical_unit` for a matched row
    while the value stayed the printed value. Display now shows value+unit+range in
    ONE scale — printed unless the reference range itself came from the canonical
    dictionary. AND extraction was truncating: positional text reconstruction emits
    "Lakhs/ cumm" (a space where `cumm` is a separate token) and `LINE_RE`'s unit
    group stopped at the space, storing "Lakhs/" (the live DB held exactly "Lakhs/"
    and "Millions/"). `LINE_RE` now allows space-separated continuation tokens and
    `normalizeUnit()` collapses the whitespace around the slash back to
    "Lakhs/cumm". Indian conventions handled: Lakhs/cumm, Millions/cumm, /cumm,
    cells/cumm, thousands/cumm, and their space-split forms.
102. **The summary leads with what's WRONG.** The results summary opened with the
    within-range count; it now leads with "N of M results are outside your lab's
    range," and borderline+critical fold into the above/below breakdown (the
    founder's expectation), while the borderline distinction stays on the cards.
    `computeSummary` derives above/below/outside; the accounting invariant asserts
    outside + within + uncomparable == total AND above + below == outside.

_Synthesis session — report summary, analysis v3, glossary, compare, pregnancy V2, auth verification (2026-08-28):_

103. **THE REPORT SUMMARY IS DETERMINISTIC — that is the safety boundary.**
     `lib/results/synthesis.ts` builds a calm reading of the WHOLE report in three
     parts: **Part A** (what stands out — flagged values in a deterministic order:
     critical first, then furthest-outside as a proportion of the range), **Part B**
     (what is read together — cross-parameter statements from `combinations.ts`, each
     with a citation), **Part C** (what is steady — the within-range count). Code
     decides WHICH parameters are named, WHICH pairings fire, and the ORDER; a model
     may only rephrase. This is T1/T2: the AI never selects a parameter (a clinical
     judgement) and never asserts a flag. Rendered by `components/ReportSummary.tsx`
     on the results page, gated behind Pro (`trendInsights`) via `LockedSection`;
     the critical urgent-care callout stays ABOVE, always unblurred for free users
     (T8). Renders for EVERY report incl. a single report.
104. **THE T2 LINE (synthesis is not diagnosis) is a shared pure detector.**
     `lib/content/synthesis-safety.ts::diagnosticInferenceViolations` flags a
     condition NAMED as an inference from values ("suggests metabolic syndrome",
     "consistent with insulin resistance", "points to hypothyroidism", "signs of
     anaemia") — an inference verb within a few words of a condition noun. Shared by
     `verify-content` (scans the glossary + the deterministic Part B templates), the
     summary builder (self-check), and the analysis-v3 validator. The rule: describe
     what a doctor reads together and WHY; never say what the pattern MEANS.
105. **Analysis prompt v3 = tone parity + the rephrased opening.** `prompts/
     analysis-v3.ts` carries v2 forward and adds the Content V2 stance (warmth
     without softness; no "don't worry") and a `reportSummary` field. The
     deterministic Part A/B/C is given as INPUT; the model may only rephrase Part A
     into `reportSummary`, never change which parameters are named or add a number.
     `validateAnalysisV3` reuses the whole v2 contract (no drift) + requires a
     non-empty reportSummary, enforces the T2 line across ALL prose, and holds
     reportSummary to the 25-word rule + "no invented number" (numbers ⊆ the
     stand-out lines + input values). `prompt_version` → **v3**; edge bundle rebuilt.
     Token delta for a representative report: system +292 (cache-eligible), user
     +171/report, output +~40 → marginal ≈ +210 tokens (~₹0.03 at flash rates).
     OLDER reports (v2 analysis) are NOT missing a summary — the deterministic
     summary renders for them too; only the optional warm opening is absent and the
     page falls back to Part A (`reportSummaryOpening` is null-safe).
106. **Glossary = anchors, not tooltips.** `content/glossary/data.ts` (19 terms) +
     `app/glossary/page.tsx`: each term is a plain-language S1–S8 definition, a
     citation where it makes a factual claim, a unique `#anchor` and a real
     search-phrase H2 — so `/glossary#inflammation` resolves and each term is its own
     long-tail target. Inline links from parameter pages: the PURE
     `lib/content/glossary-links.ts` segmenter (tested; `.tsx` can't import into
     vitest — lesson #41) links each term's FIRST appearance per page across
     purpose/whatItIs/whyTested, never the page's own subject. Indexed page — all SEO
     rules pass.
107. **The comparison table is DERIVED from entitlements.** `content/compare/data.ts`
     builds the gated rows from `entitlementsFor('free'|'pro')` — the single source
     of truth — so the table can never claim a feature the model does not grant. The
     always-free rows are the data/safety guarantee (every value/unit/range/flag +
     critical alerts, both plans). `app/compare/page.tsx` is a real `<table>` reusing
     `PricingPlans` (both currencies in the DOM, only the visitor's shown). Indexed
     page (Article JSON-LD).
108. **Homepage privacy declaration = a section, not a restructure.** `app/(marketing)/
     page.tsx` gained a privacy section before Features (hero H1 unchanged, asserted):
     identity never reaches the AI, the file is deleted within seconds, providers
     barred from training, never sold — and the differentiator "Safety information is
     never behind a paywall." No banned absolute.
109. **Pregnancy cluster brought to Content V2 parity, stricter framing kept.** All 16
     antenatal tests gained `purpose` (cited) + `analogy`; consequences as mechanism
     where citable; dual-region food on the 4 nutrient tests only (omitted where a
     dose would be needed — T4). `scanPregnancyContentV2()` gates it. The
     obstetrician-first line stays on every page; reassurance phrasing banned; no
     trimester range without a citation; no supplement dose. No food URLs invented
     (lesson #39).
110. **Account deletion cascade verified LIVE; the confirmation email was unwired.**
     A throwaway-user orphan audit against the paid DB proved `deleteUser` cascades
     ALL personal data (reports/params/analyses/ocr_snapshots/family/consents/usage/
     deletion_requests/profiles + the intake storage folder → 0 orphans). Tax records
     (payments/invoices/credit_notes) are RETAINED via `ON DELETE SET NULL`;
     `audit_log` is intentionally retained (append-only, no FK by design, no PII).
     FIX: `deleteAccountAction` now actually SENDS the `account-deleted` email
     (best-effort, before erasure) — the renderer existed but was never called.
     Password reset traced end-to-end and working; the reset link resolves back to
     readmyreport.com via `redirect_to` (needs the Supabase allow-list entry —
     decision #96, pending founder).

_Camera session — Gemini vision, patient name, third-party consent (2026-08-29):_

111. **THE PIPELINE NOW BRANCHES ON MIME TYPE, THEN CONVERGES.**
     `supabase/functions/_shared/pipeline.ts` classifies the intake file
     (`classifyInput`): `application/pdf` → the unchanged `unpdf` path;
     `image/jpeg|png|webp` → Gemini vision (`extractFromImage`); HEIC/HEIF or
     anything else → fail cleanly at `ocr`. **After both paths produce
     `CandidateRow[]` they CONVERGE** — canonicalisation, code-computed flags
     (T8), dedupe, the frozen `pii-strip` allowlist, analysis and storage are
     byte-for-byte the same. The image path is the ONLY place PII (name/phone/
     doctor) is seen, and only in **call 1** (vision, transcription-only); **call
     2** (analysis) gets an anonymous numeric payload the frozen allowlist builds
     from scratch, so **the name can never reach the AI (T1)** — asserted against
     the real `analyzeReport` outbound body. The image is **deleted immediately
     after extraction, before canonicalisation** (T4). No frozen file was touched;
     `verify:pii` 22/22 + canary and frozen-parity stay green.
112. **Gemini vision is TRANSCRIPTION, never interpretation (T5).**
     `_shared/vision-extract.ts` (`extractFromImage`) reuses the SAME
     `GEMINI_API_KEY` + model aliases and fails over flash→pro like the analysis
     path (`callGeminiVision` in the provider). The prompt instructs Gemini to
     transcribe values exactly as printed, flag anything unreadable rather than
     guess, read the **current-visit column only** (ignore historical columns, omit
     on ambiguity), and add no interpretation. `parseVisionResponse` validates:
     valid JSON+shape, **no interpretation language**, no value without a parameter
     name, every readable value numeric-parseable, and **rejects an empty/all-
     unreadable extraction** rather than completing with zero parameters. On
     failure it retries once with a corrective instruction, then fails at `ocr`.
     The vision call is injectable, so **no unit test ever hits the live API** —
     the only real vision call is the founder's manual proof.
113. **`patient_name` is the patient's name, extracted and stored ENCRYPTED.**
     Migration 0017 adds `reports.patient_name` (nullable text), written encrypted
     via `lib/crypto/fields.ts` exactly as `report_parameters.raw_value` is —
     from images (`extraction.patientName`) AND PDFs (`extractPatientName` in
     `report-meta.ts`, a conservative label-based parser that NEVER returns a lab
     or doctor name). Decrypted for **display only** (`decryptName`) on the results
     header ("Report for …"), the doctor PDF header, and the comparison columns;
     null → render nothing (never "null"/"Unknown"). It is never in an AI payload,
     a log, or an error. Migration 0018 adds `reports.input_kind` ('pdf'|'image')
     so an image report's higher vision cost is attributable without a second
     `usage_events` row (vision tokens fold into `reports.tokens_in/out/cost`).
114. **Image size + format gating.** `lib/upload/validation.ts` caps images at
     **10MB** (phone photos; tighter than the 15MB PDF cap) with a clear message,
     accepts `jpeg/png/webp`, and **rejects HEIC/HEIF** (by mime OR extension) with
     a how-to-convert message — iPhones shoot HEIC by default and Gemini vision
     can't reliably read it, so we reject rather than fail silently. The pipeline
     enforces the size ceiling as a server backstop before spending a vision call.
     `create-buckets.ts` syncs the intake bucket's mime allow-list to add WebP.
115. **Third-party consent is PER-MEMBER, recorded in `user_consents`.** Uploading
     or deleting a family member's report requires an authorisation attestation:
     TWO separate checkboxes (never pre-ticked) + a typed-name signature, the minor
     checkbox shown ONLY for a minor age band (T6). `lib/consent/third-party.ts`
     holds the pure `decideAttestation`/`validateAttestation` + the recording
     helpers. Migration 0019 adds NEW purposes `third_party_upload` /
     `third_party_deletion` (widened CHECK), `user_consents.member_id` +
     `signature`, and **re-keys the unique index to `(user_id, consent_version_id,
     member_id) NULLS NOT DISTINCT`** — member-less onboarding consents stay
     idempotent (a null member collapses to one row; `write.ts` updated to the
     3-col conflict target), member rows are unique per member. The upload route
     verifies member ownership + validates the attestation server-side before
     uploading; the profile delete action does the same, records a
     `third_party_deletion` consent, and — when the member has no reports left —
     revokes the `third_party_upload` consent the deleted data covered (6.3). The
     account-deletion cascade is REUSED, not rebuilt (live orphan audit re-run:
     `{profiles,reports,report_parameters,analyses,family_members,user_consents}`
     all 0).
116. **`/privacy-first` is now an honest TWO-PATH disclosure.** Data-flow step 2
     (Reading) states plainly: a PDF is read on our own server (no third party
     sees the document); a photo is sent to Google's Gemini under a business API
     that prohibits training, solely to read the numbers off the page, then deleted
     immediately, with identifying details removed before any analysis. The lede,
     the "does my report go to the internet?" FAQ and a new photo FAQ say the same;
     the banned absolutes and the "what we will never say" disavowal section are
     untouched. `verify:content` 0/0, `verify:seo` 100%. **Deployed both halves:**
     Edge Function version 4 (vision code) + Worker Version `8a244e8e`; live-
     verified on readmyreport.com. The `deploy:edge` script was fixed to `npx
     supabase` (Phase 0) so it no longer fails on a machine without a global CLI.

_infra1 session — Gemini failover, assistant grounding, admin dashboard (2026-08-29):_

117. **GEMINI KEY FAILOVER IS A TRANSPORT-ONLY RETRY, DECIDED BY THE ERROR CLASS.**
     `lib/ai/router.ts` picks a model TIER (flash/pro/openai); the API KEY lived in
     `lib/ai/providers/gemini.ts`, which only read `GEMINI_API_KEY`. Now every
     Gemini call (analysis, vision, assistant, plain) tries the primary key and, on
     a TRANSPORT failure, retries ONCE on `GEMINI_API_KEY_FALLBACK` (separate GCP
     project + billing). `isTransportFailure()` = quota / auth (401·403) / 5xx /
     timeout / network → fail over (a different key can fix it). A 400/validation
     error is NOT a transport failure — a second key would fail identically, so
     retrying would only mask a real bug and double the cost. Content/validation
     failures NEVER reach this layer (the model responded), so failover is
     impossible for them by construction. `callWithKeyFailover`: primary → at most
     ONE fallback attempt, in order; both-fail propagates into the EXISTING
     `failed('analysis')` path (no new failure path). `readEnv()` reads
     `process.env` then `Deno.env`, so the fallback key resolves in the Edge
     Function WITHOUT editing the `process-report/` env bridge (untouched — the
     founder was manually testing camera code there in parallel). Failover logs the
     `[gemini][FAILOVER]` prefix. `gemini_key_used` ('primary'|'fallback') threads
     `analyzeReport` meta → `store.ts` → new `analyses` column (migration 0020;
     older rows NULL → primary). **The fallback key must be set as BOTH a Worker
     secret AND an Edge Function secret to actually fire; absent = safe no-op.**
118. **The assistant now has VERIFIED flag grounding — the computed flag always
     wins.** `explain_simpler` validated only banned patterns; nothing stopped the
     model contradicting the report's flag or naming an off-report value. Fixed at
     the VALIDATOR (the real cause), not the prompt: `validateAssistantOutput` now
     takes `allowedNumbers` (value + range + digits in name/unit/stored explanation)
     AND the `flag`. `contradictsFlag()` rejects a directional verdict that opposes
     the flag (high↛low/normal; low↛high/normal; normal↛high/low; an UNPARSED value
     ↛ high/low/normal at all) — verdicts anchored to a copula / "above|below …
     range" so a plain range statement is not a verdict. Violations → one retry →
     the deterministic grounded fallback (never fails open). `fallbackExplain`
     states an unparsed value as UNCOMPARABLE (never guessed) and keeps a CRITICAL
     flag's prompt-to-doctor urgency (never softened). Refusal path unchanged + calm
     (S1–S8). GAP recorded (not fixed, out of scope): the assistant does NOT
     successfully meter `usage_events` — the route inserts `{event_type:'ai_chat',
     metadata}` but the table has no such columns, its `kind` CHECK excludes
     `ai_chat`, and `period_month` is NOT NULL, so the insert fails and is swallowed.
119. **The admin route gate REDIRECTS (not a 403 view) and is server-side on the
     fresh plan.** `lib/admin/access.ts` (`adminGate`/`canAccessAdmin`, pure, tested
     — .tsx can't import into vitest, lesson #10) is used by BOTH `app/admin/
     layout.tsx` and the new `app/admin/page.tsx`. Only `plan='admin'`; free/pro/
     unlimited/null fail closed. A non-admin is REDIRECTED to `/dashboard` (unauth →
     `/login`) rather than shown a 403 view, so the business-sensitive area is never
     revealed — the layout's old 403 view was replaced and the one e2e assertion
     updated. **FOUNDER DECISION:** the founder stays `unlimited`, NOT `admin` —
     `admin` == unlimited entitlements PLUS the dashboard (strictly higher), granted
     deliberately in Studio, never auto-assigned. The admin route is NOT in the
     sitemap, so `site-coverage` (which enumerates sitemap routes) never flags it an
     orphan; `robots.ts` disallows `/admin/`.
120. **The admin dashboard is aggregate-only; the DB does the group-by.**
     `app/admin/page.tsx` renders four cards (Users / Reports / Conversion+revenue /
     Content-signal) from PRE-COMPUTED aggregates — never an individual name, email,
     or report value. Bounded dimensions (per plan/status/input_kind, date windows,
     totals) are exact-count HEAD queries; unbounded ones are DB group-by RPCs
     (migration 0021: `admin_country_breakdown` — null→Unknown bucket so it SUMS to
     the total; `admin_top_parameters` — canonical-or-raw name, unmatched handled;
     `admin_revenue_this_month` — sum per currency, minor units; `admin_free_users_
     at_limit` — join+having). The RPCs are SECURITY INVOKER with EXECUTE REVOKED
     from public/anon/authenticated and GRANTED to service_role only (no RLS bypass
     for a signed-in user). `lib/admin/metrics.ts` is the PURE shaping layer
     (labels, ordering, conversion math, zero-states, invariants);
     `lib/admin/queries.ts` the server-only data layer (service role; selects NO
     identity column). Migrations 0020 + 0021 applied live + verified.

_ratelimit session — application-level upload rate limiting (2026-08-29):_

121. **UPLOAD RATE LIMITING IS A TWO-LAYER DEFENCE; THE APP LAYER IS PER-SUBJECT,
     NOT PER-IP.** Layer 1 (pre-existing) is a **Cloudflare** rule — per-IP, 2
     requests / 10s, scoped to `/api/reports`, Free plan, dashboard-configured
     out-of-band (not in `wrangler.toml` — Free-plan rate rules live in the
     dashboard). It stops an unauthenticated IP flood at the edge, before the
     request ever reaches the Worker. It does NOT stop a logged-in session
     (one IP, or rotating IPs carrying one valid session token) scripting uploads
     — every upload costs Gemini tokens, the image/vision path most of all. Layer
     2 (this session) is an **application** limit in `app/api/reports/route.ts`:
     **3 uploads / 60s per SUBJECT** — per authenticated `user_id`, or per hashed
     guest IP — independent of IP. The two do not conflict: different layers,
     different keys; a Cloudflare-blocked request simply never runs the app check
     (correct — the app check is a strict SECOND gate for what the edge can't
     see). 3/60s is deliberately not lower: a real user retries a failed upload or
     uploads two family members' reports in quick succession.
122. **THIS IS DISTINCT FROM THE FREE-TIER 402 — never conflated.** A rate-limited
     request is a **429** `{error:'rate_limited', retryAfterSeconds}` (+ a
     `Retry-After` header); the free-tier 2-reports-EVER plan limit is a **402**
     `{error:'report_limit_reached', limit, plan}` (decision #78). Different
     failures, different codes, different messages, different causes. The 429 body
     carries NO user identity. The calm S1–S8 message (`upload.errorRate` /
     `upload.errorRateWait{seconds}`) never blames — most people who hit it are
     retrying a failed upload — and locks the submit action, not the page.
123. **THE COUNT-THEN-INSERT IS ATOMIC IN THE DB, NOT THE APP (race-safety).** A
     plain SELECT-then-INSERT is NOT race-safe: a double-click / retry race could
     read a stale count and both insert a 4th row. Migration 0022 puts the check
     in `check_upload_rate_limit(uuid, text, int, int)` — a transaction-scoped
     `pg_advisory_xact_lock` keyed on the subject serialises concurrent same-
     subject calls, then it prunes the subject's expired rows, counts the window,
     and inserts ONLY when permitted. Proven live: 8 concurrent same-user calls →
     exactly 3 allowed, exactly 3 rows. `upload_attempts` is RLS-on / zero-policies
     (service-role only, like `webhook_events`); `ip_hash` is a **salted** SHA-256
     (salt = `RATE_LIMIT_IP_SALT` or `INTERNAL_API_SECRET`), never a raw IP. The
     table self-prunes per subject (uploads are rare → row count stays tiny), so
     no scheduled sweep is needed; `prune_upload_attempts()` exists for an operator
     who wants one. The check runs BEFORE any report row is created, so a blocked
     request never triggers the pipeline (no Gemini call) and writes no
     `usage_events` (nothing happened yet) — locked in by
     `tests/ratelimit-downstream.test.ts`.

_resultsfix session — results-page crash resilience, in-range explanations,
gated-box clipping (2026-08-29):_

124. **THE RESULTS PAGE NOW HAS PER-SECTION ERROR BOUNDARIES — one bad field can
     no longer blank the whole page.** The founder hit "Application error: a
     client-side exception has occurred" on a v3 report; it resolved on refresh.
     Diagnosis (not assumed): the server returned **200** for every request in the
     `wrangler tail` evidence, and every field read on the page is null-safe
     (`?.`/`??`/typeof) — the exact live shape (68d4cd08: v3, BOTH `summary` +
     `reportSummary`, 3 analysis params over 18 rows) renders server-side without
     throwing (proven by `tests/resultsfix-crash.test.ts` exercising the pure
     build/synthesis path against the verbatim shape + every distinct live shape +
     malformed/partial/unknown-flag inputs). The crash signature — 200 each time,
     resolves on hard refresh, repeated identical RSC requests while cycling
     `/login → / → /pricing → /upload` (SPA navigation) — is consistent with a
     **transient client-side chunk/RSC load failure** (e.g. a stale JS chunk after
     a deploy), not a data-shape exception. So the fix is **structural**: a new
     client `components/SectionErrorBoundary.tsx` wraps the report-summary section
     AND each parameter card in its own boundary, so a render/hydration error in
     one section degrades to a calm S1–S8 note (muted, hairline, **never the
     critical-red token**) while the rest of the page keeps rendering. Healthy, the
     boundary renders `children` DIRECTLY (zero DOM, no layout impact). The
     always-visible urgent callout stays **outside** any boundary so it can never
     be swallowed (T8). On catch it logs a greppable `[results-render-error]
     report=… section=…` line — interim monitoring; **a client/hydration error
     logs to the BROWSER console, not `wrangler tail`** (only an error that also
     throws during SSR surfaces server-side), and **Sentry is deferred** — stated
     plainly, not implied as full monitoring.
125. **IN-RANGE (normal) parameters now render their stored explanation like
     flagged ones.** The card computed `explanation = enrich ? explanationFor(…) :
     ""` where `enrich = realFlagged && p.matched`, so a NORMAL matched parameter
     never surfaced its prose — the founder's Platelet Count (`flagContext
     "normal"`) had full `whatItMeasures`/`inPlainWords`/`whatYourValueMeans`
     stored but the card hid it. Fix: a pure, testable `cardExplanation(p,
     analysisParam)` in `lib/results/build.ts` returns the explanation for ANY
     matched, non-`unparsed` parameter — including in-range — and the card renders
     it on row 3 for normal params (no calm-flag blurb; there is no flag to
     soften). The direction chip + "Learn about" link stay tied to flagged rows
     (`enrich`), so mobile density is unaffected. The doctor PDF + assistant
     ALREADY read explanations matched-gated (not flag-gated), so this makes the
     results page **consistent** with them; neither had the bug.
126. **A GATED BOX MUST GROW TO FIT ITS CONTENT, NOT CLIP IT.** The "two About
     retesting-style boxes with content cut off, no scrollbar" were
     `LockedSection`: an `absolute inset-0` unlock overlay over a fixed-height
     placeholder block inside an `overflow-hidden` container. At 390px the unlock
     panel (heading + body + benefits + CTA) wraps taller than the ~144px
     placeholder box, so its lower half — including the CTA — was clipped with no
     way to reach it. Every gated area on the results page uses this one component,
     so all were affected (visible to a free user, or a founder whose session
     briefly resolved to free — decision #99 session lag). Fix: stack the
     placeholders and the overlay in **ONE grid cell** (`col-start-1 row-start-1`)
     so the box height is the MAX of the two; top-align the overlay (`items-start`)
     so content loads from the top; `overflow-hidden` now clips only the decorative
     placeholder child's blurred bars to the rounded corners. The QuestionGroups
     "About retesting" accordions use a display toggle (not a clip), so no change
     was needed there.
127. **The crash + missing summary + missing in-range explanation were NOT one
     root cause.** The working hypothesis (a single v3-shape mishandling) was
     tested and rejected: the summary is read and merely gated behind the Pro
     `trendInsights` entitlement (unlocked for the founder's `unlimited` plan — it
     rendered once the crash was fixed); the in-range explanation was a distinct
     `enrich`-gating bug (#125); the crash was a separate transient client failure
     (#124); the truncation was the LockedSection clip (#126). Four independent
     issues, fixed independently, each with its own test.

_Redesign session — results page built from the reader's perspective (2026-08-30):_

128. **THE RESULTS PAGE IS NOW A TRIAGE BY ATTENTION, NOT A LIST BY PANEL.**
     `lib/results/triage.ts` splits parameters into: critical (rendered first,
     expanded, visible to free users, OUTSIDE any error boundary / accordion /
     LockedSection — S1), attention (out-of-range, non-critical — full expanded
     cards), within-range (collapsed by panel group via `components/PanelGroup.tsx`;
     the header answers "what will I find?" = panel name + count + "all within
     range"), and uncomparable (its own honest collapsed group). A group with any
     flagged value is never collapsed — those parameters are in the attention
     section. Research basis (cited): number lines beat tables and reduce
     unnecessary alarm about near-normal values (Zikmund-Fisher et al., JMIR 2018;
     Torsvik et al., BMC Med Inform Decis Mak 2018); colour-coding alone is
     insufficient (BMC 2018); visual-search efficiency IS comprehension; progressive
     disclosure needs an informative collapsed header. Measured: results-14 height
     at 390px 4962px → 3833px (−23%).
129. **THE HARM ANCHOR IS DELIBERATELY NOT BUILT AND NEVER WILL BE.** The research
     supports a second marker ("many doctors are not concerned until here") but the
     founder rejected it, correctly: we do not speak for doctors collectively (S3) —
     that would undermine a real doctor's judgement and is the "AI doctor"
     positioning this product avoids. The reassurance comes from visual proportion
     (11.4 sitting barely left of a 12–15 band), never a claim about clinical
     opinion. `ValueLine` builds the line; never the anchor.
130. **`components/ValueLine.tsx` + `lib/results/value-line.ts` — the number line.**
     Pure geometry model (marker %, band geometry, range shape) kept in a `.ts`
     module so vitest tests the maths; the `.tsx` renders it and Playwright asserts
     visibility. It DISPLAYS the frozen flag and only computes the marker's PIXEL
     POSITION — never status (S2). Red only for critical (S5). Honest no-range state
     (both bounds null / the 0/0 artefact); one-sided ranges; a 10×-outside value
     clamps to the visible edge. `aria-hidden` bar + a screen-reader sentence +
     colour/icon/text label.
131. **EVERY PARAMETER SHOWS ITS ONE-LINER, IN RANGE OR NOT (the founder's point 1).**
     `components/ParameterCard.tsx` + `lib/results/parameter-card.ts`. The one-liner
     ("what this parameter IS") is sourced from Content V2 `inPlainWords` via the
     CONTENT page — so it renders even for an in-range value the model never wrote
     analysis for (MCV was the shipped bug). The content lookup is UNCONDITIONAL by
     canonical: a row un-matched to the dictionary whose printed name still resolves
     to a content page keeps its one-liner, range-context note and Learn link; a name
     with no page resolves to nothing (never invented). RESULTSFIX had only broadened
     the AI prose; it never sourced the one-liner onto the card.
132. **THE SUMMARY EXPLAINS "SO WHAT?", DETERMINISTICALLY.** Part A of the report
     summary (`lib/results/synthesis.ts`) now leads each named parameter with its
     cited one-liner (`inPlainWords`, via a new optional `bodyRole` on `SynthParam`)
     before stating the value: "Hemoglobin is what carries oxygen… Your Hemoglobin is
     a little below your lab's range, at 11.4 g/dL." Code still decides WHICH
     parameters are named and the order — the safety boundary (decision #103) is
     untouched. **Fixed at the DISPLAY layer, not by re-versioning the model prompt**:
     the model's stored `reportSummary` rephrase WAS the flat restatement the founder
     rejected, old reports can't be re-run (no backfill), and only a deterministic
     display fix improves the founder's EXISTING report. `ReportSummary` no longer
     renders the flat stored opening; token delta is 0 (no model change). The golden
     set is therefore unchanged and still green.
133. **TABS FOR THE SECONDARY SECTIONS ONLY.** `components/Tabs.tsx` (role tablist/
     tab/tabpanel, arrow + Home/End keyboard nav, roving tabindex, 44px targets)
     holds Questions / What this means overall / For your doctor — things a reader
     goes to deliberately. Fixes "the doctor PDF is almost not visible." Tabs are
     NEVER used for the parameters (a reader must never tap a panel to discover
     their creatinine is out of range). Gating unchanged: a free user sees the tab
     with a LockedSection inside, not a hidden tab.
134. **THE DOCTOR PDF RENDERS IN-RUNTIME (pdf-lib), NOT VIA CLOUDFLARE BROWSER
     RENDERING.** Root cause of the broken button (reproduced): the PDF depended on
     `CF_ACCOUNT_ID` + `BROWSER_RENDERING_TOKEN`, never configured, so every request
     returned `pdf_service_unconfigured` → "We couldn't make the PDF just now." A
     prior session claimed it worked; it depended on an external service that could
     be silently unconfigured. `lib/pdf/doctor-summary-pdf.ts` now renders the PDF
     with pdf-lib (pure JS, Worker-compatible, no browser, no secrets): A4,
     Helvetica, status = colour marker + WORD (greyscale-legible), red only for
     critical, carrying the enriched reading + flagged values + changes + questions +
     all results + disclaimer. Verified by a REAL download assertion (no mock) and by
     extracting the PDF text with unpdf. The invoice PDF (Session A, test-mode) still
     uses the Browser-Rendering path; untouched.
135. **THE COMPARISON PAGE GETS THE SAME TREATMENT.** `lib/compare/summary.ts` +
     `components/CompareSummary.tsx` add a deterministic "what changed" reading
     (which values moved, direction rose/fell — uncoloured, never good/bad — and what
     each parameter does), gated as interpretation; `CompareTable` shows the one-liner
     for every row (always visible). Patient names already rendered when present — the
     founder's "missing name" is a genuinely-null `patient_name` (never extracted),
     rendered as nothing, never "null"/"Unknown".

_FIXES2 session — results/comparison fixes, age/sex, tumour markers (2026-08-30):_

136. **VALUE BEFORE EXPLANATION EVERYWHERE (findings 1, 5).** The reader needs the
     anchor first (what am I looking at, what is the number), then the elaboration.
     `synthesis.ts` Part A now emits the value sentence before the cited body-role;
     `compare/summary.ts` emits the from→to movement before the role;
     `CompareTable` moved the one-liner OUT of the sticky parameter `<th>` into a
     full-width row BELOW the value row. Reverses decision 132's lead-with-role.
137. **RANGES IN THE COMPARISON ARE PER-LAB-AWARE (finding 2).** `compare/build.ts`
     decides `rangeMode`: `column` (one Reference-range column) only when every
     report shares one IDENTIFIED lab AND the printed bounds are identical;
     otherwise `per-cell` (the range under each value). **A null lab_name on ANY
     report → per-cell** (the honest default — we cannot assert a shared range when
     we do not know where a report came from). Even within one lab, a row whose
     bounds differ falls back to per-cell (`rangeVaries`). Chose plain text over a
     per-cell ValueLine (a 3-col grid at 390px can't fit number lines legibly).
138. **`about_changes` — a DISTINCT question bucket (finding 6).** The two "About
     retesting" sections were the free single-report set AND the gated cross-report
     set both emitting `about_retesting`. The cross-report set now uses
     `about_changes` ("Changes since your last report"). New `QuestionGroupKey`.
139. **FEWER, GENUINELY USEFUL DOCTOR QUESTIONS (finding 7).** Removed the
     explanatory "…what does that mean for me specifically?" questions (they asked
     the app to re-explain a value it already explains). Cap 12 → 6. Added
     SEX-SPECIFIC cited questions ONLY where a body publishes a sex threshold
     (Hemoglobin [WHO], HDL [NCEP ATP III]); absent sex → skipped, never implied.
140. **AGE BAND + SEX FROM THE REPORT, NEVER COLLECTED, NEVER EXACT (finding 8).**
     `report-meta.ts` `extractAgeSex` (PDF) + the vision prompt (image) read age +
     sex from the report. The exact age is converted to a coarse BAND at extraction
     and DISCARDED; only the band + sex are stored (migration 0023, nullable). They
     reach the AI via the FROZEN pii-strip allowlist, fed a BAND-MIDPOINT year of
     birth (never the exact age), which the allowlist re-bands. Absent → null, never
     inferred. `verify:pii` 22/22 + canary and frozen-parity stay green (the frozen
     files were not touched). A linked family member still takes precedence.
141. **LAB NAME REJECTS PACKAGE NAMES (finding 9).** `report-meta.ts` rejects
     package/panel language (Wellness, Package, Profile, Checkup, Panel, Health
     Plan, …) on the cleaned candidate and uses accreditation-marker (NABL/CAP/…)
     proximity + lab keywords as signals. `sanitizeLabName` applies the same
     rejection to the VISION path — the actual source of the "MDx Joints & Bones
     Wellness" bug (the PDF heuristic already returned null). Returns null over a
     wrong name because Phase 2's shared-range decision depends on lab identity.
142. **TUMOUR MARKER CATEGORY STANDARD (permanent).** C1 lead with what it cannot
     tell you (cited, first); C2 benign causes before serious, each cited with a
     document title; C3 trends over one value; C4 the calm banner
     (`TumourMarkerBanner`, info icon, NEVER red); C5 a critical marker's urgent
     message is unsoftened and first; C6 age/sex only where citable; no value band
     unless a named source publishes one, else the honest no-band fallback. Enforced
     by `verify-content.ts::scanTumourMarkers`. On the results page a `markers`
     triage bucket renders every non-critical marker EXPANDED, never collapsed
     (11.1) — an in-range marker is exactly the result a reader most wants context
     on. Published: PSA, Free PSA, Free-to-Total PSA Ratio, CA-125. Held back
     (staging): Beta-hCG (pregnancy-dominant), Thyroglobulin, and the GI/breast/
     haem/thyroid/other markers not yet authored to the cited standard — see
     `FIXES2_REPORT.md`. Publishing 4 well beats shipping many weak pages.

_FIXES3 session — sign-in state, dashboard, toggles, pattern-layer summary
(2026-08-30):_

143. **THE HEADER'S SIGNED-IN STATE IS A READABLE COOKIE BRIDGE, NOT A CLIENT
     getUser().** The Supabase session cookies are httpOnly, so the browser
     header CANNOT read them; the old `AuthNav` called the client `getUser()`
     (a flaky NETWORK validation) and rendered "Sign in" during its `!ready`
     window. Fix: the middleware (which has the authoritative server-side
     getUser on every request) stamps a readable, non-httpOnly `rmr_auth=1/0`
     cookie (`lib/auth/auth-cookie.ts`, scoped to the registrable domain like
     the session cookie). `hooks/useSignedIn` reads it — and because the header
     lives in the PERSISTENT layout (does not remount on an RSC navigation), it
     RE-READS on every `usePathname` change. `onAuthStateChange` only ever
     PROMOTES to signed-in (never demotes on the browser client's null
     INITIAL_SESSION); the client getUser() is gone. The loading state renders a
     NEUTRAL placeholder, never "Sign in". The auth actions (login, callback,
     signout — `lib/auth/auth-cookie-server.ts::stampAuthFlag`) stamp the flag
     directly alongside the session so it is correct the instant a server-action
     login redirect lands. Verified live via `e2e/fixes3-journey-pro`.
144. **FAILED REPORTS ARE RETAINED BUT NEVER LISTED.** Dashboard query gains
     `.neq('status','failed')` + a pure `visibleReports()` filter; processing
     states still show. The free-tier count already excluded failed.
145. **THE DASHBOARD CARD DROPS THE HEADLINE VALUE (one param out of many
     implied a priority we hadn't earned) AND the cherry-picked improvement
     banner.** `ReportCardVM` no longer carries `headline`; `pickHeadline` stays
     for the summary/PDF. Cross-report links became ≥44px buttons.
146. **STALE PACKAGE-NAME LAB VALUES ARE NULLED BY THEIR OWN SCRIPT.** The
     FIXES2 extractor was verified correct on fresh data; existing rows carried
     the stale value. `scripts/cleanup-stale-lab-names.ts` (pure planner
     `lib/pipeline/lab-name-cleanup.ts` reusing `looksLikePackageName`) nulls
     ONLY package-name values, dry-run by default, idempotent. Ran live: report
     68d4cd08 "MDx Joints & Bones Wellness" → null; MedPlus kept.
147. **THE NUMBER-LINE BAND HAS REAL CONTRAST + EDGE GOALPOSTS.** `bg-status-good/20`
     → `/35` + inset ring + two 2px boundary bars, so a marker sitting outside
     the band reads as deliberately below/above (`data-beyond`), not broken.
     Geometry model unchanged (S2 holds).
148. **A PAGE-LESS PARAMETER STILL GETS A ONE-LINER.** Absolute Monocyte/
     Eosinophil/Basophil Count are seeded in the dictionary WITHOUT a content
     page, so the card showed no explanation. `content/parameters/one-liners.ts`
     supplies a page-less one-liner (no Learn link); `getParameterPageByCanonical`
     now also resolves via a normalized canonical + aka index (RDW-CV → RDW); the
     card renders an honest note when neither exists — no card is ever blank.
149. **THE ASSISTANT TOGGLE'S SILENT FAILURE WAS A 2-COLUMN onConflict.** After
     migration 0019 re-keyed `user_consents` to `(user_id, consent_version_id,
     member_id) NULLS NOT DISTINCT`, `setConsent` was updated but
     `setAiChatConsent` was not — its 2-col `onConflict` matched no index →
     Postgres 42P10, swallowed. Fixed to the 3-col target + `member_id:null` +
     the error is now SURFACED. Reminders default ON for entitled users
     (`scripts/default-reminders-on.sql`: column default true + backfill entitled
     plans); the assistant stays the deliberate consent exception (Gemini data).
150. **THE SUMMARY NAMES THE PATTERN, IT DOES NOT RESTATE THE CARDS (findings 7/14).**
     Part A dropped the `bodyRole` one-liner (verbatim the card text below).
     `combinations.ts` gained an optional cited pattern layer — `patternName` +
     `nextTests` — and a `normocytic-anaemia` rule (the founder's own shape).
     `synthesis.ts` Part B now appends "Doctors call this pattern X — it
     describes the shape of the result, not a diagnosis [src]. <next tests> are
     the usual next tests … [src]." Deterministic selection unchanged (the safety
     boundary); the DISPLAY is deterministic (decision #132) so the model prompt
     is unchanged (token delta 0). The comparison summary
     (`lib/compare/summary.ts`) drops the per-change one-liner and reuses the same
     pattern layer on the current values + a steady statement. Hard limits held:
     name the pattern, never "you have X", no probability, no treatment, no
     prediction, no claim about what doctors think.

151. **THE TAGLINE IS PERMANENT AND SINGLE-SOURCED (2026-08-30).** "Understand
     your results. Ask better questions." (verbatim, 46 chars) lives ONLY as
     `brand.tagline` in `lib/brand.ts`. Everything imports it — footer, homepage
     hero, every email footer (`base.ts`), the OG image, the doctor PDF footer.
     Never hardcode it elsewhere; an earlier two-line version was rejected by the
     founder. A vitest scans `app`/`components`/`lib`/`locales` and fails if the
     literal appears outside `lib/brand.ts`.

152. **THE HEADER IS MARK-IMAGE + LIVE-TEXT WORDMARK, NO LOCKUP SVG (2026-08-30).**
     `SiteHeader` composes `public/logo.svg` as a decorative `aria-hidden` `<img>`
     (empty alt) + "ReadMyReport" as live Fraunces text (`{brand.name}`). WHY:
     the name stays selectable, scalable, adaptable to dark mode, and is read
     ONCE by screen readers (the mark must not duplicate it). If the SVG fails to
     load the wordmark still identifies the brand. `public/Logo.svg` was renamed
     to lowercase `logo.svg` — Cloudflare/Linux is case-sensitive; macOS hid it.

153. **THE WELCOME EMAIL FIRES ON CONFIRMATION, NEVER SIGNUP (2026-08-30).**
     `app/auth/callback/route.ts` sends it only for a just-confirmed NEW account
     (`!profileExists`), so an unconfirmed typo'd address never gets a bounce and
     existing users are never re-emailed — critical on a new sending domain with
     no reputation. Do not move the trigger to a signup handler.

154. **EMAIL COMPLIANCE IS IN THE SHARED LAYER (2026-08-30).** `send.ts` sets
     `replyTo: brand.supportEmail` (the "just reply" promise → the Cloudflare
     Email Routing forward) and always sends a plain-text alternative
     (`htmlToText` fallback). `base.ts` puts the logo PNG + tagline in every
     email; the live `<h1>` brand name keeps it comprehensible with images off
     (B6). Each template sets a deliberate preheader. `account-deleted` stays
     link-free by design — do not add footer links to `base.ts`.

155. **PRO vs RENEWAL SPLIT ON THE INVOICE PIPELINE (2026-08-30).**
     `DeliverCtx.isRenewal` chooses `pro-welcome` (first payment, verify route)
     vs `subscription-renewal` (recurring, webhook `subscription.charged`). Both
     attach the invoice via the existing `deliverPaymentInvoice`; the first
     webhook cycle arrives `already_processed`, so no double-send.
     `payment-confirmation` was renamed to `pro-welcome`. `subscription-activated`
     (webhook activation notice, no invoice) is intentionally kept distinct.

156. **THE OG IMAGE IS A PNG; THE DOCTOR-PDF MARK IS VECTORS (2026-08-30).**
     Social platforms don't reliably render SVG previews, so `public/og-default.png`
     (1200×630, `scripts/build-og-image.ts` via sharp) is what the metadata
     references (absolute URL; SVG kept as source). The doctor sheet draws the
     mark as pdf-lib vector primitives (no image embed, no I/O) in BRAND green so
     it is greyscale-legible and costs no clinical space. Fraunces is unavailable
     to both rasteriser and pdf-lib, so the OG wordmark is Georgia and the PDF is
     Helvetica — rendered once; crawlers/printers only get the finished artefact.

157. **THE INCOGNITO SIGN-IN REPORT WAS A ONE-TIME COOKIE MIGRATION, NOT A BUG
     (2026-08-31, ACCOUNT session).** The founder could sign in in incognito but
     not the normal browser. Root cause: stale cookies from before FIXES3 changed
     the auth cookie scope to `.readmyreport.com` — the old host-scoped cookie won
     over the new registrable-domain one. Clearing cookies fixed it; **FIXES3's
     fix is correct and was NOT touched.** Expected one-time effect: any user who
     signed in before the FIXES3 deploy may need to clear cookies once. The
     sign-in flow was deliberately NOT re-diagnosed or re-fixed this session.

158. **PROFILE OWNS YOUR DATA; SETTINGS OWNS YOUR PREFERENCES (2026-08-31,
     ACCOUNT — finding A).** The two overlapped. Profile now: name/country/email,
     plan (+ Manage subscription), report COUNT, the report list + single-report
     delete, Family members (embeds the one FamilyManager the /family page uses),
     Delete account (the existing action, not reimplemented). Settings now: the 3
     privacy consents, retest-reminder + assistant toggles, Newsletter (moved from
     Profile), Invoices. The duplicate profile-edit form and delete-account were
     removed from Settings. Report deletion stays a single implementation.

159. **FAMILY: A DROPDOWN PERSON SELECTOR, NOT TABS (2026-08-31, ACCOUNT —
     finding D).** Tabs suit a fixed small set; the family list is user-defined
     and variable, and at 390px tabs compete for width. More importantly a person
     selector implies you are looking at ONE person's record — the accurate, less
     misreadable framing (S4). The selection lives in `?person=` (a reload holds
     it), the selected name is shown as a heading + on every card (not only in the
     dropdown), the selector is hidden with no family, and a report whose
     member_id is null (own or unmatched name) always stays under the account
     holder — never hidden from everyone.

160. **COMPARISON IS PER-PERSON AND EXPLAINS ITSELF (2026-08-31, ACCOUNT —
     finding E).** With one report the link explains ("needs at least two")
     instead of vanishing. The compare page scopes by member_id (self → member_id
     IS NULL), so it can never line up a parent's result against your own.

161. **ADMIN CONSOLE PRIVACY LINE + MANUAL GRANTS (2026-08-31, ACCOUNT —
     finding G).** The console adds operational user records (email, plan, signup,
     last login, report count, country, subscription status) under one /admin nav,
     asserted to expose NO health data. Grant/revoke Pro is a MANUAL grant: writes
     ONLY `plan`, never a subscription field — so it neither creates nor cancels a
     Razorpay subscription and, with subscription_id left null, is protected from
     the downgrade sweep (planDowngradeSweep → review_manual_pro). Requires
     confirmation; every change and every view is audit-logged. Only free↔pro on
     non-subscription accounts; unlimited/admin/subscription-managed are untouched.

162. **INVOICE ATTRIBUTION = THE SESSION SATISFIES IT, NOT THE NOTES (2026-09-01,
     FIXES4 — finding A).** A Razorpay per-charge order/payment carries NO notes,
     so `notes.userId`/buyer are empty on the verify order-branch and the reconcile
     webhook — which orphaned the invoice. The verify route now resolves the paying
     user from the REQUEST SESSION (the checkout callback fetch carries their
     cookies) and sources buyer name + place of supply from the profile; the webhook
     enriches attribution from `profiles.subscription_id`. buyer_name is NEVER put in
     Razorpay notes (a name must not travel to a third party). It WAS a subscription;
     the invoice merely recorded the per-charge order_id.

163. **CONSENT AT SIGNUP + WELCOME BOTH FAILED FOR THE SAME REASON (2026-09-01,
     FIXES4 — findings C, G).** Both were gated on `!profileExists`, but the auth
     callback WAITS for the profiles trigger, so `profileExists` is already true for
     a new user — the welcome was skipped and the consent screen never showed. The
     fix routes on the REAL signal (an append-only welcome marker; whether the
     onboarding consent was actually recorded — `hasCompletedOnboardingConsent`),
     never the profile-exists proxy. Consents stay affirmative (S3); newsletter +
     reminders default on (S4, column default only — existing rows untouched).

164. **ONE PATTERN TREATMENT ACROSS THREE SURFACES (2026-09-01, FIXES4 — findings
     M, N, O).** Questions ask WHAT TO DO in the patient's voice (never "how do you
     read mine"), using age/sex only where citable; HbA1c shows both diabetic and
     non-diabetic thresholds (ADA + RSSDI) and the question never decides which the
     reader is. The annual review applies the FIXES3 pattern layer to CHANGE —
     grouped by cited COMBINATION_RULE relations, ValueLine for movement, and NEVER
     a verdict on the reader ("your health improved" is forbidden). Results,
     comparison and annual review now share the cited, no-verdict treatment.

165. **CLASSIFY BEFORE EXTRACTION, PER-PATH (2026-09-01, MULTIPAGE Part A —
     document gate).** A new gate (`document-gate.ts` `checkLabReportStructure`)
     rejects non-lab-reports before the pipeline spends money.
     `supabase/functions/_shared/pipeline.ts`: on the PDF path it runs on the FREE
     `unpdf` text before canonicalisation/Gemini (zero AI cost on rejection); on
     the image path it is two-tier — a byte heuristic (`imageHeuristicGate`:
     dims/aspect/blank/corrupt, no Gemini) then the SAME structural check on the
     vision transcription before the analysis call (one transcription cost, no
     analysis cost). Calibrated against the fixtures' REAL units/range shapes, not
     guesses; a borderline case defaults to PASS (it is a rejector of obvious
     non-lab-reports, NOT a strict validator — abandon trigger: any real fixture
     rejected). Rejection = new terminal `failure_stage='document_type'` with a
     calm document-specific message; it NEVER counts toward the free tier (the
     upload gate counts `.neq('status','failed')`) and records one PII-free
     `report_rejected` usage_event (0025).

166. **MULTI-PAGE UPLOADS + EXTRACTION REVIEW (2026-09-01, MULTIPAGE Part B).** A
     report is now a SET of ordered pages: images stored under `page-NN__` keys
     (order in the key — no table; intake is transient), capped at 10 (a cost +
     latency ceiling — one vision call per image) with a 50MB total cap.
     `supabase/functions/_shared/pipeline.ts` runs one vision call PER image, tags
     rows with `sourcePage`, merges + dedupes across the WHOLE set, and makes ONE
     analysis call. One image = one page (never ask vision to read one photo as
     many). The EXTRACTION REVIEW is the valuable half: an IMAGE report PAUSES at
     `status='review'` (0026, `reports.review_candidates jsonb`); the user
     confirms/corrects the transcription (the human check against a vision
     hallucination) before the single analysis call. Corrected value is analysed
     (9.3); flag ALWAYS recomputed in code by frozen flagging (9.4, `lib/review/apply.ts`);
     shown by default, skippable (9.6); PDFs skip review (deterministic unpdf,
     9.5). The pipeline SPLITS: `stage='extract'` (pause or, for PDF, complete) and
     `stage='analyze'` (resume from confirmed candidates, via `/confirm-review`).
     A multi-page upload is ONE report (free-tier +1) and ONE upload (rate limit).

167. **INVOICE PDF IN-RUNTIME; IA BY DOING-vs-CHANGING; reference_ranges STAYS
     EMPTY (2026-09-01, FIXES5 Part A).** (a) The invoice PDF now renders in-runtime
     with `pdf-lib` (`lib/invoices/invoice-pdf.ts`), following the doctor-summary
     path; Cloudflare Browser Rendering is DELETED — it broke two separate paths
     (doctor PDF, then the invoice's `pdf_render_http_400`). A GST invoice must not
     depend on a third party being reachable. The Rupee sign is not in Helvetica's
     WinAnsi, so INR amounts read `INR 199.00` (USD `$99.00`). Renders ONLY stored
     values, never recomputes tax. (b) Information architecture: the Dashboard owns
     REPORTS (list + the single deletion handler, `dashboard/actions.ts`), Profile
     owns IDENTITY (no report list), Settings owns PREFERENCES. The resolving test
     is "come here to DO something with reports, or CHANGE something about the
     account?". (c) **`/admin/ranges` REMOVED and `reference_ranges` is
     INTENTIONALLY EMPTY** — for 147 of 151 parameters no published Indian national
     reference interval exists, so the product compares against the range printed
     on each user's OWN report. An admin editor for that table would only invite
     inventing ranges. **Do not re-add the page and do not populate the table.**

168. **TUMOUR MARKER PAGES ON A DEDICATED PANEL, CITED, BENIGN-FIRST (2026-09-01,
     FIXES5 Part B).** Twelve tumour markers now live on their own `tumour` panel
     (not "hormones"), each to the category standard: C1 what it CANNOT tell you
     leads the page (cited); C2 benign causes render before serious, every cause
     cited to an approved body (ASCO, NACB, NCCN, AASLD, EASL, SGO, ACOG, ATA, AUA,
     EAU, ACS); C3 a trend note; C4 the calm banner; C5 a critical flag is never
     softened; C6 age/sex where citable. No value band unless a named source
     publishes one — the honest no-band fallback otherwise. Eight authored this
     session (see lesson 80 for what was held back). `publishEnv` is flipped
     staging→production ONE marker at a time after it passes verify:content, never
     a blanket replace.

169. **THE INVOICE IS A FIRST-CLASS, SELF-CONTAINED GST DOCUMENT (2026-09-01,
     INVOICE).** Consolidates the invoice work: (a) rendered in-runtime with
     pdf-lib + an embedded DejaVu subset so the ₹ sign is real (see lesson 81), no
     Browser Rendering, no network, no "INR" fallback; (b) one renderer for
     invoices AND credit notes, matching the USD Vision AI reference with the green
     accent (lesson 82); (c) stored values only, never a render-time recompute —
     the stored row is the legal record; (d) the buyer email in BILLED TO is
     injected at render time (display only), never written to the tax row. The
     download route returns a typed error (never HTML-as-PDF) and, unauthenticated,
     401/403 — verified live returning 401, not 500.

170. **VERIFY OWNS THE PAYMENT EMAIL; THE WEBHOOK IS THE IDEMPOTENT BACKSTOP
     (2026-09-01, FIXES6).** Live evidence proved the webhook grant ORPHANED the
     founder's invoice (user_id=null) because a per-charge reconcile event carries
     no buyer identity, so deliverPaymentInvoice silently no-oped and the
     invoice-less subscription-activated email (which DOES carry identity in its
     own notes) sent instead. Decision: **verify owns the customer payment email**
     — it has the authenticated session, the only reliable attribution — and the
     webhook grants + backstops but no longer sends its own email. The old
     recommendation (webhook owns it) was overturned on this evidence. The single
     sender, deliverPaymentInvoice, is now IDEMPOTENT (email_payment_invoice marker
     keyed by invoice_no → verify + webhook + Razorpay's 4 retries = one email),
     REPAIRS orphaned attribution before sending, chooses first-vs-renewal from the
     data, is LOUD on every exit, and runs even on already_processed (the founder's
     exact replay). subscription-activated (email + template) was removed. See
     lessons 84–85. Standing: an email failure never fails a payment or a grant.

171. **SEVEN REGRESSIONS THAT PASSED TESTS WHILE BROKEN — WHY THE FIXES DIDN'T
     HOLD (2026-09-01, REGRESSIONS).** Each had been "fixed" by an earlier session,
     stayed broken in production, and passed its test. The through-line: the test
     asserted something OTHER than what the user experiences. Root causes + fixes
     (full detail in REGRESSIONS_REPORT.md):
     - **A (false upload error):** decideResultsView's ownership-race escape is
       keyed on the `?processing=true` hint, but the poller's completion
       `router.replace` DROPPED it → false `forbidden` → error.tsx. Fix:
       `resultsHref` preserves the hint on the completion nav. Verified live.
     - **B (consents not seen):** /consent was only reached via the unreliable PKCE
       callback; no gate. Live proof: the founder uploaded BEFORE his consent rows.
       Fix: a middleware consent gate (`lib/auth/consent-gate.ts`) forces /consent
       on any protected surface until consented.
     - **C (Pro upsell invisible):** `bg-brand/5` (5% tint) on paper was not a
       visible card; the test asserted class STRINGS, not visibility. Fix: a solid
       brand rail + `bg-brand/10` + shadow + opaque overlay. Never the critical
       colour.
     - **D (report list "gone"):** the Dashboard code was CORRECT — verified live
       (2 reports → 2 cards). Not reproducible; the founder's account was empty.
       Locked with the regression the prior test lacked (non-empty when reports
       exist, not just the testid string).
     - **E (patient name null):** live query decisive — extraction failed on the
       MedPlus `Name : X   Lab No : N` line because Pass 2 skipped the whole line
       for containing "Lab". Fix: disqualify only the label's own prefix. Edge
       Function redeployed.
     - **F (toggle defaults):** newsletter + reminders already default ON (verified
       live on a new profile); consents correctly stay OFF (affirmative act). Not a
       bug — the bug was presenting them (B).
     - **G (wrong price):** two sources of truth — the page used PRICE_MINOR
       (standard ₹299) while checkout used amountFor (founding ₹199). Fix:
       `planAmountsForDisplay` (same tables as checkout) via /api/pricing-context;
       the Founding tag is gated on the window. Verified live (₹199).

172. **THE FALSE UPLOAD ERROR WAS A MISSING CLIENT ENV, NOT A RENDER RACE
     (2026-09-02, UPLOADFIX).** After three sessions "fixed" the processing-phase
     race, the real cause was reproduced live on PRODUCTION: `lib/supabase/client.ts`
     builds the browser client from `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY`, which are
     inlined into the CLIENT bundle at `next build` — but they existed only as
     RUNTIME Cloudflare Worker vars, invisible to the build, so `cf:build` baked
     `undefined` and `createBrowserClient` threw "URL and API key are required".
     Its ONLY client caller is the processing screen's realtime channel, so the
     throw fired on exactly one surface — the post-upload results view — and
     crashed it into "We couldn't load this report", while the pipeline finished
     server-side (so the report opened fine from the dashboard). Fix: (a)
     `next.config.ts` inlines the PUBLIC values at build (the anon key is a
     client-side key by design); (b) the processing screen builds realtime in a
     try/catch and falls back to the polling backstop — realtime is never
     load-bearing. Verified live: post-fix production render has zero pageerrors.
     **Standing requirement:** `e2e/results-no-pageerror.spec.ts` (a pageerror +
     console listener across the upload journey, both viewports) runs on every
     deploy — see lesson 90.

173. **THE PRO HEALTH AGENT — GROUNDED, GUARDED, CHEAP (2026-09-02, AGENT).** A
     warm, free-form conversational agent (results-page tab, Pro-only) grounded in
     the SELECTED report's actual values — distinct from the bounded intent-
     classifier assistant (lib/ai/assistant.ts), built on the same safety stack.
     - **Context (PII-STRIPPED, A1/G5):** profile ageBand/sex, every parameter
       (name/value/unit/range/flag/one-liner/page-slug) and the deterministic
       pattern summary. NEVER the patient name — lib/ai/agent-context.ts. Owner-
       scoped: 403 not-owner, 404 missing.
     - **System prompt** (lib/ai/agent.ts, verbatim from the spec, tightened once
       in Phase 2 for parameter-page brevity): the primary guardrail. Two-layer
       safety — a post-response scanBannedPatterns + synthesis-safety backstop on
       the FULL buffered response substitutes a warm decline on any medication/
       dose/diagnosis, so a violation can never reach the user even if the model
       slips. Buffered (not streamed) so the guardrail always scans the whole text.
     - **Route** app/api/agent/route.ts: 401 / 403 free (before any model call) /
       400 / owner check / a 20-message-per-user-per-report-per-UTC-day cap counted
       in the append-only audit_log (bypass-proof). gemini-flash; every request
       logs `[agent] tokens in=/out=`.
     - **Guardrail probes** (tests/agent-guardrails.test.ts) run against REAL
       Gemini: medication, diagnosis, supplement-dose, fabricated value, alarm,
       parameter-link — stable. The deterministic guarantees are locked with
       mocked violating models in agent-core.
     - **Cost:** measured worst case (40 params + 10 exchanges) = 2712 in / 98 out
       ≈ $0.00023/message, ~$0.0047 per 20-message session — negligible vs ₹199.
     See lesson 91.

174. **ADMIN DELETE USER IS A SERVER ACTION, NOT A SQL RPC (2026-09-02, CLEANUP).**
     `auth.admin.deleteUser` is not callable from SQL, so the admin "Delete User"
     control on `/admin/users` is an admin-gated server action (`deleteUserAction`
     → `requireAdminUser` → `lib/admin/delete.ts`), NOT a SECURITY DEFINER RPC. It
     reuses the shared `deleteAccount` so the cascade is byte-identical to
     self-deletion (C2): reports/analyses/consents/files go, invoices+payments
     survive via `ON DELETE SET NULL`. `canAdminDelete` refuses self-deletion (C3)
     and the button is ABSENT on the admin's own row; every delete writes an
     `admin_delete_user` audit_log entry (C5); a subscription-managed user needs a
     second Razorpay acknowledgment before Confirm enables (C4). See lesson 92.

175. **A CI GUARD NOW FAILS ANY e2e THAT `createUser` WITHOUT `deleteUser`
     (2026-09-02, CLEANUP).** Eight test accounts leaked into production because
     `e2e/fixes4-deletion-journey.spec.ts` created auth users and never cleaned
     them up. `tests/cleanup-deletion.test.ts` walks `tests/` + `e2e/` and fails
     any file that calls `auth.admin.createUser` without a matching
     `auth.admin.deleteUser`. See lesson 93.

176. **THE `pay_del_*` PAYMENT ROWS WERE TEST SEEDS, NOT REAL MONEY (2026-09-02,
     CLEANUP).** The four `fixes4-del-*` accounts each carried a `payments` row,
     contradicting the spec's "no payment records." They were `pay_del_*` seeds —
     fake IDs, no `order_id`/`subscription_id`, no linked invoice. Since account
     deletion `SET NULL`s payment rows (never removes them), deleting was safe and
     lost no real payment. Verified live: invoices 3 / payments 11 unchanged.

177. **RMR/26-27/0002 BACKFILL TOUCHED ONLY `user_id` (2026-09-02, CLEANUP).** A
     real GST invoice (`pay_TWgmPjDUM6pcWr`) had an orphaned `user_id` after the
     buyer re-registered, so it never surfaced in Settings. `scripts/backfill-
     invoice-user.ts` set only `user_id` to the current account id and re-reads the
     row to assert every other column is byte-identical before reporting success
     (C6 — never deleted, amounts/tax_mode/payment_id untouched).

178. **PLAN-ID TESTS IMPORT THE PLANS.TS TABLES, NEVER HARDCODE (2026-09-02,
     CLEANUP).** The six plan-ID assertions broke when plans.ts switched to live
     Razorpay IDs. Fix: `export const FOUNDING_PLAN_IDS`/`STANDARD_PLAN_IDS` and
     have `sessionA-plans`/`sessionA-cancellation` import them (C7) — the single
     source of truth, so the tests can never drift again. The "no plan ID appears
     outside plans.ts" leak test still passes (it scans `app/lib/components/
     scripts/supabase`, not `tests/`).

179. **MEERA IS THE NAMED HEALTH GUIDE; THE AGENT LIMIT IS 10/DAY PER USER
     (2026-09-03, OVERNIGHT).** The Pro health agent is branded "Meera" — a
     dedicated indexed `/meera` page (app/(marketing)/meera), an "Ask Meera" nav
     link (authenticated) + results tab, and two-way signposting between the
     "Report summary" and "Ask Meera" tabs. The message cap is **10 per user per
     UTC day, across ALL reports** (not per session, not per report — a deliberate
     daily-return driver), enforced from the audit_log count in app/api/agent/route.ts.
     The counter reads "X questions remaining today", seeded server-side via an
     `initialRemaining` prop so it survives a reload with the true count. See
     lesson 96.

180. **RESULTS TABS: Report summary → Ask Meera → For your doctor (2026-09-03,
     OVERNIGHT).** The three secondary tabs (ids overall/agent/doctor) render in
     that order; Report summary is active by default with a bold label and a
     botanical-green indicator element (tab-active-indicator). The old labels
     "What this means overall" and "Ask the agent" appear nowhere. The doctor PDF
     stays in the (now third) doctor tab.

181. **THE WELCOME EMAIL COPY IS FINAL — VERBATIM (2026-09-03, OVERNIGHT).** The
     welcome email (lib/email/templates/welcome.ts) opens "Welcome to ReadMyReport."
     with the name in the SUBJECT ("Welcome to ReadMyReport, [name]"). It still
     fires on confirmation via ensureWelcomeSent and still logs. The consent label
     "Email me my results" became "Email me reminders" ("A gentle nudge when a
     retest is due. No marketing emails.") — consent.c3Label/c3Desc +
     settings.purpose_email.

182. **BOLD BUT HONEST SECURITY + THE ChatGPT/GEMINI PAGE (2026-09-03, OVERNIGHT).**
     The homepage gained a six-claim security trust strip (AES-256, deleted-in-
     seconds, name-never-reaches-AI, Google-can't-train, SOC 2 infrastructure,
     no-ads). SOC 2 is attributed to the providers (Supabase + Cloudflare), NEVER
     to ReadMyReport (N2). `/why-readmyreport` names ChatGPT and Gemini explicitly,
     with a real link to Google's API terms and an honest "what we won't claim"
     section (N3/N4). See lesson 97.

183. **"CANCER MARKER" ON THE 12 TUMOUR PAGES VIA whatItIs (2026-09-03, OVERNIGHT).**
     The 12 published tumour markers now use "cancer marker" naturally in their
     whatItIs body copy, which also feeds the built "What is X?" FAQ and the meta —
     one edit, three surfaces. Each clause is worded differently; the panel H1 stays
     "Tumour Markers"; the C1 benign-first framing is untouched. Five new Content V2
     articles (creatinine, blood-test prep, LFTs, uric acid, B12) shipped to
     production, all cited and 800–1500 words.

184. **NO FLAG WITHOUT A PARSED RANGE — A PERMANENT SAFETY INVARIANT (2026-09-03,
     RANGES).** A parameter whose reference range did not parse (both bounds null)
     is ALWAYS `flag="unparsed"` — never low/high/normal. The frozen flagging path
     (`computeFlag`/`flagFromBounds`) already guarantees this in code and needs no
     edit. Every surface treats "unparsed" as no-flag: results shows the value + a
     "no range printed" note, the summary counts it UNCOMPARABLE (not normal/
     flagged), questions generate none, the doctor PDF says "Not compared", the
     comparison never tones it, and Meera is told "NO REFERENCE RANGE WAS PRINTED —
     do not infer one". The founder's phantom "Low" was NOT a stored flag (it was
     already "unparsed"): a band label leaked into the UNIT ("mg/dL Low"), fixed by
     `sanitizeUnit` at extraction + display. See lesson 98.

185. **BANDED REFERENCE RANGES: PARSE THE DESIRABLE BAND; KEEP THE FULL TEXT
     (2026-09-03, RANGES).** `parseRange` now handles bounded (`< 200`, `>= 240`,
     `>/= 240`), en-dash (`200–239`), and multi-tier banded ranges — the DESIRABLE
     band (keyword desirable/normal/optimal/low risk/target, skipping "Above/Below
     desirable") becomes ref_low/ref_high, and ambiguous banded text with no target
     band parses as NO range (R3, never a guess). Simple `min - max` is untouched
     (R6). The raw-text LINE_RE now captures ALL trailing text as the range (not
     just digit-dash-digit) and the unit token continues only across a slash, so a
     band label stays in the range text instead of polluting the unit. The full
     printed text is stored in `report_parameters.ref_text` (migration 0027) and
     shown as bands on the results page. See lesson 99.

186. **/pricing OWNS PRICE; /compare OWNS FEATURES; /privacy-first OWNS THE JOURNEY;
     /security OWNS THE STACK (2026-09-03, RANGES).** The site's trust/pricing pages
     were de-duplicated: the feature table left /pricing for /compare (the single
     source of truth, now listing Meera); the encryption + provider-certification
     claims left /privacy-first for /security. "Why us" (/why-readmyreport) entered
     the nav; /privacy-first moved to the footer. The "encrypted vault" claim was
     removed everywhere (no such feature — history keeps extracted VALUES, never the
     file). Self-defeating "no service can promise perfect security" disclaimers and
     the "is safety free?" tier-implying FAQ were deleted; the compliance section is
     confident (DPDP/GDPR/HIPAA, HIPAA doesn't cover a consumer app).

187. **NUTRIENT HUBS — the `/foods/` traffic engine + the food→hub map (2026-09-03,
     FOODS).** A new public content type, the **nutrient hub**, targets high-volume
     "X-rich foods" searches (~977k/mo India + ~700k/mo US). Five hubs shipped, each
     a per-food composition table where EVERY figure is cited, an absorption section,
     a vegetarian section, ≥6 FAQ, and a conversion link to its matching parameter
     page. **Global product, India first:** both ICMR-NIN and USDA data on one page;
     Indian foods (ragi, bajra, sesame, drumstick/moringa leaves, amaranth) covered
     properly.

     **The five hubs and their parameter links:**
     - `/foods/iron-rich-foods` → `/parameters/hemoglobin`
     - `/foods/vitamin-b12-rich-foods` → `/parameters/vitamin-b12`
     - `/foods/vitamin-d-rich-foods` → `/parameters/vitamin-d-25-oh`
     - `/foods/calcium-rich-foods` → `/parameters/calcium`
     - `/foods/magnesium-rich-foods` → `/parameters/magnesium`

     **Content type & locations.** Type `NutrientHub` in `content/foods/types.ts`;
     one file per hub (`content/foods/{iron,b12,vitamin-d,calcium,magnesium}.ts`);
     registered in the `FOOD_HUBS` array in `content/foods/data.ts`
     (`publishedFoodHubs()`, `getFoodHub(slug)`, `foodSummaryForParameter(paramSlug)`).
     Route: `app/foods/[slug]/page.tsx` (force-static, `generateStaticParams`,
     Article+FAQPage+BreadcrumbList JSON-LD); index `app/foods/page.tsx`. The
     parameter-page card is `components/FoodSummaryCard.tsx`, injected in
     `app/parameters/[slug]/page.tsx` via `foodSummaryForParameter(p.slug)`. Reachable
     from the Health-Library nav dropdown and the footer (so not an orphan).

     **Citation format.** Each `FoodRow.source = { body, detail }` where `body` is
     `"ICMR-NIN"` or `"USDA"` (the ONLY allowed figure sources) and `detail` is the
     document title (`"Indian Food Composition Tables 2017"` / `"FoodData Central"`).
     In prose/FAQ, inline `[ICMR-NIN]` / `[USDA]` / `[WHO]` markers; every prose figure
     (mg/µg/IU/%) MUST carry one. The Sources section uses `HubSource {label, document,
     url}` with absolute https URLs.

     **verify:content rules (`scanFoods()` → `validateHub` in `lib/foods/validate.ts`,
     the single source of truth, also used by the tests):** title ≤60; meta 120–155;
     every FoodRow figure cited to ICMR-NIN/USDA with a document; ≥6 FAQ; ≥1 parameter
     link; sources https; images Wikimedia + licensed + attributed + real alt (F6);
     banned health-claim/hedge/diagnosis phrases rejected (F2/F3/F4 — no "best food for
     X", "eat X to fix Y", "will raise your…", "you are deficient", "widely
     considered"); `parameterSummary` picks must resolve to real FoodRows and its note
     must be figure-free. The Day-8 **T7 dosage guard also applies** — never write
     "`<n> mg per day`" (an RDA is phrased "about 11 mg for an adult man", no frequency
     word after the figure). The guard lives in `lib/` (NOT `content/`) so its
     banned-word regexes ("cure"/"treat") don't trip verify-content's own scan of
     `content/`.

     **Planned food→hub map (for the future individual `/foods/<food>` page session —
     do NOT re-derive):**
     - spinach → iron + calcium + magnesium
     - sesame (til) → iron + calcium + magnesium
     - ragi (finger millet) → iron + calcium + magnesium
     - almonds → iron + calcium + magnesium
     - pumpkin seeds → iron + magnesium; cashews → iron + magnesium
     - bajra (pearl millet) → iron + magnesium; peanuts → iron + magnesium
     - chia seeds → calcium + magnesium
     - soybeans / rajma (kidney beans) → iron + magnesium; quinoa → iron + magnesium
     - dark chocolate → iron + magnesium
     - amaranth leaves (chaulai) → iron + calcium; drumstick/moringa leaves → iron +
       calcium; kale → iron + calcium; broccoli → iron + calcium; tofu → iron + calcium
     - lentils (masoor) / chickpeas (chana) → iron; dates / dried apricots / raisins →
       iron
     - pomegranate → iron; amla → iron (vitamin-C/absorption angle); jaggery → iron
     - beef liver / chicken liver → iron + B12 + vitamin D; sardines → iron + B12 +
       vitamin D
     - oysters / clams → iron + B12; salmon / mackerel → B12 + vitamin D
     - egg → B12 + vitamin D (yolk); mushrooms (UV-exposed) → vitamin D
     - cow's milk → B12 + calcium + vitamin D (fortified); curd/yogurt → B12 + calcium;
       cheese → B12 + calcium + vitamin D; paneer → B12 + calcium
     - dried figs / white beans → calcium

     **Deliberately NOT built (so it is not assumed missing):** (1) individual food
     pages (`/foods/spinach`, `/foods/pomegranate`, …) — a later session; (2) the
     remaining nine nutrient hubs — zinc, potassium, fibre, omega-3, protein, folate,
     vitamin C, vitamin A, selenium; (3) food cards on the other ~145 parameter pages
     (only the five with a matching hub carry one); (4) Wikimedia images on the hubs —
     every hub ships `images: []` because CC licences could not be verified live (F6);
     the model + verifier already enforce attribution when images are added later.
     Figure accuracy is my responsibility per F1 — values are standard published
     ICMR-NIN IFCT 2017 / USDA FoodData Central figures and should be spot-checked
     against the source tables before the next major content pass (see lesson 100).

188. **NAV RESTRUCTURE — Explore, the Parameters mega menu, Pricing dropdown,
     /compare vs /pricing, /meera polish (2026-09-03, NAV).** The primary nav was
     restructured (decisions N1–N8, all shipped & deployed, Version cd0ac13a):
     - **N1 "Explore".** The old "Health Library" dropdown label is now "Explore"
       (`nav.learn` in locales/en.json; the /foods body link too). Label only — the
       dropdown's contents are unchanged.
     - **N2 nav → footer.** "How it works" and "Security" were removed from the
       header nav (desktop + mobile) and are reachable from the footer (A7). The
       footer "How it works" link now points to the real `/how-it-works` page (was
       the `/#how-it-works` homepage anchor). Both pages still return 200.
     - **N3/N7 Parameters mega menu.** Desktop: a hover two-column mega menu
       (`components/ParametersMegaMenu.tsx`) — panels left, the hovered panel's
       parameters right, "View all parameters →", the param column scrolls within its
       container, closes on outside-click + Escape (focus returns to the trigger),
       arrow-key panel nav. Mobile: a tap accordion (`ParametersAccordion.tsx`), one
       panel open at a time, ≥44px rows, state survives re-render, toggles
       `stopPropagation` so they don't close the full-screen menu. **Both are driven
       by `lib/nav-panels.ts` → `getNavPanels()`, computed on the SERVER at build
       time** (16 panels, ~151 parameter memberships) and passed to the client as a
       prop — no runtime/client fetch (2.4). The mega menu is `hidden md:block`; at
       390px only the accordion renders (A1).
     - **N4 Pricing dropdown.** "Pricing" is a dropdown with Plans → `/pricing` and
       Compare free vs Pro → `/compare`. The Plans item shows a founding-price
       **note** (NOT "badge" — see lesson 101) whose date is derived from
       `FOUNDING_WINDOW_ENDS` in `lib/payments/plans.ts`, never hardcoded (A6). The
       dropdown is auth-independent.
     - **N5 /pricing vs /compare.** `/pricing` owns price cards + FAQ + one
       "Compare all features →" link (no feature table — RANGES C11 already moved it).
       `/compare` owns the feature table + one "See pricing →" link and carries **no
       price cards** (removed `<PricingPlans/>`; dropped the duplicate Pricing link
       from its related nav). Prices always come from `planAmountsForDisplay()` (the
       same founding/standard tables `amountFor` charges from).
     - **N6/N8 /meera.** Tightened spacing (hero `py-8/py-12`, section gaps `mt-10`);
       the Pro callout moved into the hero (2nd element, above the fold at 390px);
       the confusing "Meera is a Pro feature / …upgrade to ask Meera about them" copy
       was replaced with "Meera is available on the Pro plan / Your first two reports
       are free to upload and read. To ask Meera about your results, upgrade to Pro.";
       added a 3-step "Start here" flow; and two original SVG illustrations
       (`public/meera-hero.svg`, `public/meera-conversation.svg`) — vector, alt text,
       site `--brand` palette (#1f6b4a, not the spec's #0F6E56, for visual
       consistency), placed in `public/` so their hex literals stay out of
       verify:content's scanned roots.

189. **EXTRACTION ROBUSTNESS — the four universal Indian-lab-report failure modes
     (2026-09-03, EXTRACTION).** The third extraction-fix session; instead of one
     lab's format, it hardened the extractor against the patterns every Indian LIS
     produces. Root cause of the founder's Medplus failures: `unpdf` emits reports in
     a VERTICAL layout (parameter name, value+unit, and reference range on SEPARATE
     lines), but `extractFromRawText` required name+value on one line — so it produced
     ZERO rows. The fix (all in `lib/pipeline/extract.ts`, the single source the Edge
     Function bundles via `deploy:edge`):
     - **F-MODE 1 — split unit / vertical layout.** `joinContinuationLines()` joins a
       unit split across text runs ("Millions/" + "cumm"; guarded so "70 /" + "100"
       and "Method:" lines are left alone). A new line-grouping assembler
       (`assembleRawRecords`) reconstructs logical rows from the vertical layout:
       name line → value+unit line → range line(s); method lines skipped; band lines
       routed to the range; the range terminated at an interpretation marker. **Band
       lines are checked BEFORE the self-contained LINE_RE match** so "Moderate:
       200-239" is range content, never a new "Moderate" parameter. Single-line rows
       still parse exactly as before.
     - **F-MODE 2 — Indian units.** `normalizeUnit()` canonicalises the haematology
       units keyed on the whitespace-stripped, lower-cased form: `mill/cumm` /
       `million/cumm` → `Millions/cumm`, `lakh/cumm` / `L/cumm` → `Lakhs/cumm`,
       `cells/cumm`, `K/cumm`. "/cumm" is inherently haematology, so "L/cumm" is
       unambiguously Lakhs.
     - **F-MODE 3 — unspaced hyphen.** `normalizeRangeText` spaces a digit-flanked
       hyphen ("1.5-4.0" → "1.5 - 4.0"); a text-flanked hyphen (a name like "Glucose
       - Fasting") is untouched. `parseBound` accepts a negative lower bound.
     - **F-MODE 4 — interpretation tables.** A line matching `interpretation of
       results` / `result … interpretation` starts a table; everything after it, to
       the next name, is metadata. `parseRange` ALSO cuts at the marker (so the VISION
       path is covered when Gemini transcribes the table), and the table's band rows
       are kept in `printedRangeText` → `ref_text` for display — HbA1c parses 0-5.7,
       never the "< 5.7 : Normal" band.
     - **Dedup (E7).** `lib/pipeline/dedupe.ts` prefers the Medplus DETAIL page (a
       printed-range-TEXT richness tiebreak — the detail carries the full bands /
       interpretation; the summary is truncated). A same-identity value discrepancy
       across pages is flagged `value_mismatch` (surfaced for review, never silently
       picked).
     - **Vision parity (E4).** `parseVisionResponse` runs the vision unit through the
       same `sanitizeUnit(normalizeUnit(...))`; range parsing was already shared. Both
       paths produce identical unit + range (`tests/extraction-vision-parity.test.ts`).
     Proven by `tests/extraction-{units,ranges,interpretation,dedup,vision-parity,
     fixtures}.test.ts` — the mandatory fixture suite (7/7) uses the founder's
     verbatim text. `flagging.ts` UNTOUCHED (E5). E6: HbA1c dual thresholds live in
     `content/parameters/value-bands.ts` (content layer, untouched — extraction stores
     the printed range, the content adds clinical context). Deployed: Worker
     d3aed065, Edge Function process-report **version 13**.

190. **BIGBATCH — nav hover-intent, consent-gate e2e sweep, 48 Gemini food pages,
     parameter food sections, Meera food context (2026-09-04).** A two-part session.
     **Part A:** (1) the Parameters mega menu closed on the 8px trigger→panel gap —
     since it closes on JS `onMouseLeave`, the fix is a 150ms close DELAY (cancelled
     on re-entry), not a CSS bridge; added an "All parameters →" link at the top of
     the mega menu AND the mobile accordion. (2) The search placeholder / "Email me
     reminders" consent label / welcome-email copy were already correct (confirmed
     with tests). (3) The e2e consent-gate sweep: ~57 specs authenticated a fresh user
     but never recorded the onboarding `analysis` consent, so the middleware gate
     bounced them off protected paths — added `seedOnboardingConsent(admin, uid)` (a
     shared e2e/seed-consent.ts helper) after each createUser; a full run afterward had
     0 consent/login bounces (see the Open Item for the pre-existing non-consent
     residuals). Deployed Worker 02e673f2.
     **Part B — the food content type + generator.** A NEW content type, the
     individual FOOD PAGE (`content/foods/food-page-types.ts`; registry
     `content/foods/food-pages.ts`; route dispatch in `app/foods/[slug]` — food slugs
     never collide with hub slugs; `components/FoodPageView.tsx`). `scripts/
     generate-food-pages.ts` calls Gemini (**gemini-flash-latest** — 1.5-flash and
     2.5-flash are retired for new keys) for ONLY the cited nutrition table + FAQ;
     everything structural (title ≤60, meta, opening, sources) is constructed in the
     script, and the nutrient→parameter LINKS are built from `content/foods/
     food-mesh.ts` (NUTRIENT_MESH + FOOD_LIST) so a page can NEVER invent a
     food↔parameter connection (G2). `validateFoodPage` (lib/foods/, unscanned) gates
     every page (≥8 cited nutrients, ≥5 FAQ, ≥1 real parameter link, banned-phrase +
     cited-figure checks) before it is written; failures log + skip (G6). All 48 foods
     generated, 0 validation failures, ≈$0.014 total. **Figure accuracy is
     Gemini-sourced** ICMR-NIN/USDA — validated for citations, NOT for numeric
     correctness; spot-check before a major content pass (as FOODS lesson 100). Food
     sections extended to the iron-studies + vitamin/mineral parameters via
     `content/foods/parameter-food-map.ts` (reusing the food pages' cited figures);
     uric-acid gets an honest "Foods to be mindful of" note; parameters with no
     connection get nothing (E3). Meera is food-aware: `agent-context` adds a
     `foodHub` slug per parameter and the system prompt gained a FOOD QUESTIONS rule
     (link + name foods, never "eat X to fix"). Deployed Worker d52a3143. verify:seo
     264 pages; sitemap 53 food URLs (5 hubs + 48 pages).

## Numbered lessons

1. **`SECURITY DEFINER` masks `current_user`.** A trigger meant to distinguish
   the caller's role (service_role vs authenticated) must be **SECURITY INVOKER**
   (the default). Under `SECURITY DEFINER`, `current_user` becomes the function
   owner (`postgres`), so a role-allowlist check silently always passes.
   Caught by `verify-rls` N3 (own-plan update wasn't blocked). Fix: drop
   `security definer` from `guard_premium_columns`. Functions that read
   `auth.uid()` (e.g. `owns_report`) are unaffected — `auth.uid()` reads the JWT
   claim regardless of the security context.
2. **Playwright `reuseExistingServer` reuses a STALE server.** With
   `reuseExistingServer: true` (the `!CI` default), a leftover `next start` on
   :3000 from a prior/older build is reused, so the suite tests stale HTML and
   fails confusingly (404s on new routes, missing new copy). Fix: set
   `reuseExistingServer: false` so Playwright always builds + starts fresh. When
   debugging e2e failures, first confirm which build is actually being served.
3. **Playwright cold-start contention** — with 4 workers hammering a just-started
   server, the first navigation per worker times out (~30s), even on static
   pages. Fix: `workers: 2`, `retries: 1`, and longer timeouts. Retries absorb
   the cold-start flake without weakening assertions.
4. **Gemini `gemini-1.5-*-latest` ids are retired** on the v1beta API (404). Use
   the version-agnostic aliases `gemini-flash-latest` / `gemini-pro-latest`;
   query `.../v1beta/models?key=` to see what a key can actually call.
5. **Async server components can't render inside a client error boundary.**
   `MedicalDisclaimer` is an async RSC; `error.tsx` is `'use client'`. Inline the
   shared i18n disclaimer key there instead of rendering the component.
6. **Next 15 `searchParams`/`params` are Promises** in pages/route handlers —
   must be awaited.
7. **No runtime filesystem on Cloudflare Workers.** `readFileSync(process.cwd()/…)`
   inside a route/component 500s on the deployed site even when the page looks
   "static" — bundle file content as a TS module instead (see decision #21).
8. **`.dev.vars` can accumulate duplicate keys.** `export VAR=$(grep '^KEY=' …
   | cut -d= -f2-)` then returns multiple newline-joined values, inlining garbage
   into the client bundle at `cf:build`. Use `grep -m1` (first occurrence) when
   exporting `NEXT_PUBLIC_*` for the OpenNext build; `loadDevVars` already
   first-wins, so scripts/tests are unaffected.
9. **Frozen-table CHECK constraints block new enum values.** `profiles.plan`
   only allowed `free/pro/unlimited`, so setting `'admin'` silently failed the
   `profiles_plan_check` constraint (update affected 0 rows). Widen via a
   post-migration script (`scripts/allow-admin-plan.sql`), not by editing frozen
   migrations. When a service-role write "does nothing," check for a CHECK/where
   mismatch before assuming an RLS/permission issue.
10. **vitest (node env) cannot import `.tsx` pages** — the JSX transform errors.
    Test pure logic, server actions, and route/data modules (`.ts`) in vitest;
    test page rendering + redirects via Playwright. (Applies to metadata exports
    that live inside a page.tsx too — assert `noindex` via the rendered meta tag.)
11. **Document AI processors are IAM-scoped.** A valid service-account key still
    gets gRPC `NOT_FOUND` / `PERMISSION_DENIED` on `processDocument`/`getProcessor`
    if the SA lacks a Document AI role on that processor (or the processor lives in
    another project). A *structured gRPC* error (not an auth error) proves auth
    succeeded — the resource/permission is the problem. Diagnose with
    `getProcessor`/`listProcessors` before assuming a code bug.
12. **Supabase Realtime obeys RLS.** Anon/session reports (`owner_id IS NULL`)
    can't be delivered to the anon browser client — the select policy is
    `auth.uid() = owner_id`, which is false for a null owner. Keep the
    service-role-backed polling GET as the reliable backstop; realtime is a
    best-effort enhancement for authenticated owners.
13. **`bytea` via PostgREST needs a `\x`-hex literal.** Inserting an arbitrary
    string into a bytea column (`ocr_snapshots.encrypted_text`) requires
    `"\\x" + Buffer.from(s).toString("hex")`, not the raw string.
14. **Grow an enum union sparingly — ripple.** Adding `ai_chat` to the required
    `CONSENT_PURPOSES` union (`lib/consent/write.ts`) would have forced every
    consumer (ConsentForm's 3 hardcoded checkboxes, the settings consents literal,
    `Record<ConsentPurpose,boolean>` sites) to change. Instead `ai_chat` is a
    standalone OPTIONAL purpose (`lib/ai/assistant-consent.ts`) reusing the same
    `consent_versions`/`user_consents` tables — opt-in only, no onboarding churn.
15. **Word-boundary greps false-positive on compounds.** A "no gamification" gate
    grepping bare `points` hit `doctorDiscussionPoints` (camelCase — safe) but
    also "entry points"/"data points" (real English). Scope such greps to a
    gamification CONTEXT (`(reward|loyalty|xp|gamified) points`), not the bare word.
16. **A banned-phrase verifier scans your own comments/tests too.** The privacy
    page's docstring quoted the banned absolutes to explain the discipline — the
    verifier (scans `content/`) flagged them. Paraphrase banned phrases in source
    comments; keep literal banned strings only in `tests/` (not a scanned root).
17. **Responsive nav breaks viewport-naive e2e.** Moving primary links behind a
    mobile hamburger broke existing tests that asserted them at the default
    390px Playwright viewport. The links moved to the desktop nav, so those tests
    assert at a desktop width — same assertions, correct surface.
18. **A word-level dosage regex flags lab values.** `\b\d+\s?(mg|mcg|iu|...)\b`
    matches "140 mg/dL" (a concentration) as if it were a "140 mg" dose, because
    `/` is a word boundary. A medication dose is NOT followed by `/`; a lab
    concentration is. Add a negative lookahead `(?![/a-zA-Z])` so a dose still
    fires ("500 mg daily") but a lab value ("140 mg/dL", "18 ng/mL") does not.
    This bit BOTH the plain-language question check and the analysis banned-scan.
19. **"treat" and "treats" differ under `\btreat\b`.** After a plain-language
    rewrite, "many guidelines treat X as low" tripped the banned-verb guard
    (bare "treat" in the regard-as sense), but "the ICMR treats folate as a
    priority" did NOT (trailing "s" removes the word boundary). Reword bare "treat"
    (→ "regard/consider") when it means "consider", not medicate.
21. **`dynamicParams = false` 404s prerendered dynamic routes on OpenNext/
    Cloudflare Workers.** Adding `export const dynamicParams = false` to
    `parameters/[slug]` (and the new mechanics/format `[slug]`s) worked under
    `next start` (valid slug → 200, unknown → 404) but every `/parameters/<slug>`
    returned **404 on the deployed Worker**, while sibling routes that DON'T set it
    (`pregnancy/[slug]`, `panels/[slug]`) served fine. OpenNext's edge routing
    doesn't match fully-static prerendered dynamic segments. Fix: **remove
    `dynamicParams = false`** and rely on the in-page guard (`if (!p ||
    !isPublished(p)) notFound()` for params; `notFound()` for unknown mechanics/
    format slugs). Valid slugs are still prerendered; unknown/gated slugs render
    on-demand and the guard returns 404 — the correct behaviour on Workers. When a
    deploy 404s a whole dynamic route class, suspect `dynamicParams`, not the data.
20. **Scope a prose rule to prose.** The 25-word sentence rule must exclude
    generated DATA readouts — a reference-range enumeration ("Fasting <100 mg/dL;
    2-hour <140 mg/dL…") or a joined factor list is not a sentence of prose and its
    length is driven by immutable range data. Check the authored prose fields + the
    rendered lede; exclude the range/factors FAQ answers, or the verifier can never
    reach 0 without editing frozen range numbers.
22. **A top-level import of a Workers-incompatible Node package breaks the whole
    route's handler under OpenNext ("handlerNN is not a function").** The deployed
    `POST /api/reports/process` 500'd with `TypeError: handler32 is not a function`
    and reports stayed stuck at `queued`. The export shape was already correct
    (direct `export async function POST`); the real cause was **`lib/pipeline/ocr.ts`
    value-importing `@google-cloud/documentai` at the top level**. That heavy gRPC
    client is pulled into the route's module-evaluation graph (route → `runPipeline`
    → `runOcr` → ocr.ts), and it cannot initialise on the Workers runtime, so the
    bundled route module fails to evaluate and its `POST` export resolves to
    `undefined` → OpenNext's generated `handlerNN` is not a function. The sibling
    `/api/reports` route worked precisely because it never imports the pipeline.
    **Fix:** make it a **type-only** import (`import type { … }`, erased at compile
    time) and **lazy-load the client with `await import("@google-cloud/documentai")`
    inside `makeDocAiClient()`** so the package only loads at real OCR-call time,
    never in the route's eval graph. Also pass **`fallback: true`** to the client:
    gRPC does not run on Workers, so the REST/HTTP transport is required. Lesson:
    when a single route 500s with "handlerNN is not a function" but its export is a
    plain named function, suspect a Workers-hostile package pulled in *transitively*
    at module top level — defer it behind a dynamic `import()`. Guarded by
    `tests/process-route.test.ts` (asserts POST is a named async export AND that
    ocr.ts has no top-level value import of the package).
23. **Document AI sync `processDocument` caps at 15 pages/shard on this processor
    version.** After the handler32 fix the pipeline runs and OCR is attempted, but a
    real 18-page report fails at the OCR stage: first `PAGE_LIMIT_EXCEEDED` ("15 got
    18, try imageless mode → limit 30"), and with **`imagelessMode: true`** added
    (correct anyway — we only consume text/tables/form-fields, never page images) it
    gets past that gate but then hits "**this processor version only supports up to
    15 pages per document shard … use the batch prediction API**". So sync OCR of
    >15-page docs is blocked by the processor version itself, independent of the
    handler32 bug. Reaching `complete` for such reports needs `batchProcessDocuments`
    (async, GCS in/out) or client-side PDF sharding into ≤15-page chunks — tracked
    as an open item. ≤15-page reports process fine via sync. **SUPERSEDED (Day 9):
    Document AI is removed entirely; local extraction has no page limit and the
    real report processes end-to-end.**
24. **`ctx.waitUntil()` does not extend a Worker isolate's life (Day 9).** A
    fire-and-forget async job registered with `waitUntil` after responding 202 is
    still cancelled when the free-plan isolate is torn down (~3s), so a ~29s job
    never finishes. Long-running work does not belong in a Worker request — move it
    to a runtime that stays alive (a Supabase Edge Function here). When "the handler
    returns fine but the background work never completes on the deployed Worker,"
    suspect isolate teardown, not your code.
25. **A DB webhook that fires on INSERT races a later file upload.** The webhook
    fires the instant the report row is inserted; if the app inserts the row THEN
    uploads the PDF, the Edge Function downloads before the file exists and fails at
    ocr. Fix: pre-generate the id, **upload first, insert last**. (Trigger is
    AFTER INSERT only, so you cannot "insert then update to queued" — an UPDATE does
    not fire it.)
26. **The Supabase deploy bundler won't follow a tsconfig path alias or escape
    `supabase/functions`.** Deploying an Edge Function whose entry imports
    `@/lib/...` fails ("Relative import path @/... not prefixed with ./"). deno.json
    import maps weren't applied either. Fix: pre-bundle with esbuild into ONE
    self-contained file under the function dir, rewriting npm deps to `npm:`
    specifiers and keeping `node:*` external. Keeps a single source of truth (the
    bundle is generated from the real `lib/`).
27. **`build-llms` / `build-search-index` default to PRODUCTION gating when
    `NEXT_PUBLIC_PUBLISH_ENV` is unset.** A plain local `npm run build` (which runs
    the prebuild) regenerates `public/llms.txt` WITHOUT the staging-gated cancer
    markers, and `git add -A` then commits that production artifact — breaking
    `phase7-seo`/`day5` tests that expect the staging map. The committed repo copy
    must be the **staging** version. Regenerate with
    `NEXT_PUBLIC_PUBLISH_ENV=staging npm run gen:llms && npm run search:index`
    before committing after any local build. Production deploy generates the gated
    version at `cf:build` time — that's correct for the deploy, wrong for the repo.
28. **Error 1102 "Exceeded CPU Limit" on prerendered pages = the OpenNext
    incremental cache defaulting to `"dummy"`, NOT a missing `ASSETS` binding
    (Day 9).** `wrangler tail` showed `Exceeded CPU Limit` on every parameter/
    learn page, including every `?_rsc=` client navigation. The `ASSETS` binding
    was already present in `wrangler.toml`; that was a red herring. The real cause:
    `open-next.config.ts` was `defineCloudflareConfig()` with **no arguments**, so
    `incrementalCache` resolved to `"dummy"` (see `resolveIncrementalCache(value =
    "dummy")`) and `enableCacheInterception` was `false`. With no readable cache,
    the Worker RE-RENDERS each SSG page through React on every request. A ~96 KB
    page (`parameters/rbc`, big value-band tables) exceeds the 10 ms free-plan CPU
    limit. **These pages are NOT emitted as `.rsc`/`.html` into `.open-next/assets`
    at all** — OpenNext stores prerendered output as `.cache` files in
    `.open-next/cache/<buildId>/…`. Fix: wire
    `incrementalCache: staticAssetsIncrementalCache` (import from
    `@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache`)
    + `enableCacheInterception: true`. The build stays the same; `cf:deploy`
    (via `populateCache`) copies `.open-next/cache/` → `.open-next/assets/cdn-cgi/
    _next_cache/` so the `ASSETS` binding serves the prerendered HTML+RSC straight
    from the CDN — a cheap I/O read, no re-render, no paid resource. Correct ONLY
    because the whole content site is pure SSG with no ISR/`revalidate` (the
    static-assets cache is read-only). Evidence after fix: all pages HTTP 200 in
    <0.6 s, RSC nav returns `text/x-component`, `wrangler tail` shows 0 CPU errors
    across 12 requests. The read-only cache logs a harmless
    "Failed to set to read-only cache" on on-demand 404s (e.g. an unknown slug) —
    `set()` logs and returns, never throws. Guarded by
    `tests/day9-asset-routing.test.ts` + `e2e/asset-routing.spec.ts`. When a whole
    prerendered route class burns CPU on Workers, check the OpenNext cache config
    BEFORE the wrangler asset config.
29. **A content rule must match what the USER SEES on the rendered page, not just
    what the data model suggests (2026-08-27).** The Batch-2 "repetition" rule
    compared `inPlainWords` against the FIRST FAQ answer (`whatItIs + whyTested`) —
    a real pairing — and drove 79 rewrites. But the duplication the user actually
    reported came from the LEDE, which concatenated `whatItIs + whyTested` and was
    then rendered AGAIN as the "What is X?" / "Why is X tested?" sections a few
    hundred pixels below. The rule was measuring the wrong pair. When adding a
    content/anti-duplication rule, verify it against the rendered DOM (what appears
    on screen), then encode it over the fields those elements actually read. Fixed
    by a dedicated `answerLede` + a PAGE-DUP rule over all four rendered prose
    fields (decision #72).
30. **A backfill that repairs a FIELD does not repair a STRUCTURAL problem like
    duplicate rows — that needs its own migration/repair script (2026-08-27).**
    `scripts/backfill-flags.ts` recomputed the `flag` column on wrongly-`unparsed`
    rows but, by design, left historical DUPLICATE rows in place. Removing them
    required a separate, idempotent, dry-run-by-default repair
    (`scripts/dedupe-stored-reports.ts`, decision #74) that deletes rows rather than
    editing a column. Don't expect a column backfill to fix row-count/shape bugs.
31. **Postgres `lpad(x, 4, '0')` TRUNCATES a longer string** — `lpad('10000',4)`
    returns `'1000'`, silently corrupting an invoice number at seq ≥ 10000. Pad to
    a MINIMUM width without truncating: `lpad(x, greatest(4, char_length(x)), '0')`.
    Caught by the Phase-2 "9999→10000" edge test (2026-08-27).
32. **A SECURITY-DEFINER function that RETURNS a composite row must be selected with
    `select * from func(...)`, not `select func(...) as r`.** The latter yields the
    tuple as one opaque text value, so field access returns NaN/undefined. A
    function returning `jsonb` (e.g. `grant_payment`) is fine via `select func()`;
    one returning a table row (e.g. `issue_credit_note` → `credit_notes`) needs
    `select *`. (2026-08-27.)
33. **Test money-critical DB writes inside a ROLLED-BACK transaction so live
    counters stay pristine.** The invoicing/verify/refund tests call the real RPCs
    over the `postgres` client wrapped in `sql.begin(… throw Rollback)`, then assert
    OUTSIDE the block — so the real `RMR/26-27` counter never leaves `next_value=1`
    and the manual proof still gets invoice `0001`. Never wrap assertions inside the
    rolled-back callback (a failing assertion would be swallowed by the rollback).
    Genuine-concurrency and cap tests that must commit use a DISPOSABLE series/row
    they delete afterwards. (2026-08-27.)
34. **The `SUPABASE_` secret prefix is RESERVED on Edge Functions.** `supabase
    secrets set SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=…` errors — the platform
    auto-injects both (plus `SUPABASE_ANON_KEY`, `SUPABASE_DB_URL`, `SUPABASE_JWKS`,
    …) into every function. Set ONLY the non-reserved secrets (`GEMINI_API_KEY`,
    `INTERNAL_API_SECRET`, `FIELD_ENCRYPTION_KEY`, `RESEND_API_KEY`,
    `NEXT_PUBLIC_APP_URL`). Worker (Cloudflare) secrets are the opposite — there you
    DO set `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_DB_URL` yourself.
    (2026-08-28, DB migration.)
35. **Live-DB tests must not hardcode project-specific data.** `tests/batch2-phase1.
    test.ts` pins the old founder id `9780446f-…` and asserts `plan='unlimited'`;
    on the fresh-start paid project (0 profiles) all 3 live-DB assertions fail while
    every pure-logic assertion passes. A `describe.runIf(hasDb)` block that presumes
    seeded rows breaks the moment the DB changes. Fix after the founder re-registers:
    update `FOUNDER_ID` to the new id (or make the block self-contained with a
    throwaway user like `verify-rls`). Logged in Open items. (2026-08-28.)
36. **Prove the pipeline webhook FIRES — never assume.** After a DB move, inserting
    a `status='queued'` report and watching `net._http_response` (pg_net) return 200
    + the row advance past `queued` is the honest check. A misconfigured
    `private.pipeline_config` (wrong project URL) or a missing `pg_net` extension
    leaves reports stuck at `queued` forever, silently. (2026-08-28.)
37. **Content V2 — the "so what?" layer + writing stance.** Parameter pages carry
    a `purpose` (all 151), `analogy` (49, honest-only), `consequencesHigh/Low`
    (67, mechanism-only), `foodSources` (19, India+international), `groupRanges`
    (7, real `<table>`), and `comparedWith` (9 confusable pairs). The stance is
    **warmth without softness**: address the specific confused reader, no "don't
    worry", no exclamation, calm — WITHOUT raising the reading level (S1–S8 still
    holds; short sentences help anxious readers). See CONTENT_V2_REPORT.md.
38. **Mechanism, never prediction (T7).** A consequence states what a level DOES
    in the body ("low iron means fewer red cells, so blood carries less oxygen"),
    never what WILL happen to the reader. Banned in `verify-content`: "will
    develop/cause", "leads to <disease>", disease-as-outcome, "dangerous/alarming".
    This is the line between health information and medical advice.
39. **Citations: document title required, never invent a URL.** Every Content-V2
    citation carries a full document title (verifier-enforced). A URL is attached
    ONLY after it is fetched and confirmed to resolve — a fabricated/404 URL is
    worse than no link. Unverifiable docs (paywalled, bot-blocked) get the full
    citation with NO link. Never construct a URL from a pattern or adapt one from
    a different document. Spot-check honestly (state sample size + result).
40. **Anti-padding + dual-region food.** Food/group-range sections are added ONLY
    where meaningful and citable — creatinine/eGFR/MCV/RDW/ratios get none, and
    the report states which parameters got each section and which did not. Food
    always shows BOTH an Indian entry (ICMR-NIN IFCT) and an international entry
    (USDA FoodData Central) — a reader in Hyderabad and one in Toronto both find
    their food, both cited. Foods only: no doses, no supplement products, no brands.
41. **Direction chip label lives in `lib/content/direction.ts` (pure .ts).** The
    Next.js tsconfig sets `jsx:"preserve"`, so vitest cannot import a `.tsx`
    component. Keep shared UI CONSTANTS in a pure `.ts` module that both the
    component and the test import; assert rendered HTML in Playwright, not vitest.
42. **A host-only→domain cookie migration leaves BOTH cookies briefly.** After
    scoping the session cookie to `.readmyreport.com`, a user's old host-only
    cookie (same name, different scope) coexists with the new domain cookie until
    it expires/is overwritten. This is inherent to the standard Supabase
    multi-subdomain setup and self-heals on the next refresh; it is NOT a reason to
    avoid the fix. Do NOT scope to a public suffix (`.workers.dev`) — the browser
    rejects it, which WOULD log everyone out.
43. **Adding a required field to a shared interface breaks only object LITERALS.**
    Extending `Summary` with `above`/`below`/`outside` was safe because every
    consumer builds it via `computeSummary`, not a literal — `tsc` confirmed. When
    widening a shared type, grep for literal constructions first; computed builders
    absorb the change for free.
44. **A test fixture that sets `value ≠ canonical_value` for an UNMATCHED row is
    unrealistic.** Unmatched rows never convert, so the two are equal in reality.
    When a display-preference change (printed vs canonical) flips such a fixture's
    expectation, fix the FIXTURE to be self-consistent — don't weaken the assertion.
45. **`grep`/`Bash` from a temp dir can't resolve the repo's `node_modules`.** A
    one-off `tsx`/`node` audit script that imports `@supabase/supabase-js` must
    live inside the repo tree (or run with cwd = repo) or it throws
    ERR_MODULE_NOT_FOUND. Write throwaway audit scripts under the project dir and
    delete them after.

46. **`NULLS NOT DISTINCT` (PG15+) re-keys a unique index to add a nullable
    dimension WITHOUT breaking a column-list `onConflict` (2026-08-29).** Adding
    per-member third-party consents to `user_consents` needed uniqueness on
    `(user_id, consent_version_id, member_id)` while keeping the member-less
    onboarding consents idempotent. A partial index would have broken supabase-js's
    `onConflict: "user_id,consent_version_id"` (which can't attach the index
    predicate). Instead: a single `(user_id, consent_version_id, member_id) NULLS
    NOT DISTINCT` index — a null member collapses to one row (onboarding stays
    idempotent), member rows are unique per member — and update the upsert callers
    to the 3-col conflict target with an explicit `member_id: null`. PG 17 here.
47. **A per-type limit supersedes a test that asserted the old flat limit — correct
    the fixture, don't weaken it (2026-08-29).** Capping images at 10MB (PDFs stay
    15MB) made `phase3-upload`'s "accepts a file exactly at the 15MB boundary"
    (which used `image/png`) fail correctly. The output was right by the new spec;
    the test encoded a now-superseded expectation. Fixed by pointing the 15MB
    boundary cases at `application/pdf` and covering the image cap in the new
    camera tests — not by relaxing an assertion.
48. **The margin-bottom-only convention (D4) is grep-enforced — new UI must use
    `space-y-*`/`mb-*`, never `mt-*` (2026-08-29).** The consent/attestation blocks
    reached for `mt-` and `day7-mobile-density`'s "no component uses a margin-top
    utility" grep caught it. Use a `space-y` container + `mb-` labels; for a small
    checkbox alignment nudge use `translate-y-*`, not `mt-*`.
49. **Fail over on the ERROR CLASS, not on "any error" (2026-08-29, infra1).** A
    key/endpoint failover must distinguish a TRANSPORT failure (quota/auth/5xx/
    timeout — a different key/endpoint could succeed) from a CONTENT/validation
    failure (the peer responded; the output was wrong). Retrying the latter against
    a second key cannot help, doubles the cost, and can MASK a real bug. Here the
    two are naturally separated: transport errors throw inside the provider (caught
    → failover); validation failures are a non-throwing "model responded but wrong"
    handled one layer up. Classify explicitly (`isTransportFailure`) and let content
    failures never reach the failover layer.
50. **Read a key from `process.env` THEN `Deno.env` to avoid editing the edge env
    bridge (2026-08-29).** The Edge Function's `process-report/index.ts` forwards
    only an ALLOWLIST of Deno.env → process.env keys. A new key (e.g.
    `GEMINI_API_KEY_FALLBACK`) added to a reused `lib/*` module would be undefined in
    Deno unless added to that allowlist. A small `readEnv(name)` that falls back to
    `globalThis.Deno?.env?.get(name)` resolves it in BOTH runtimes without touching
    the (parallel-owned) edge wrapper — and is null-safe under Node where `Deno` is
    undefined.
51. **A group-by metric belongs in the DB (SECURITY INVOKER + revoke/grant), not a
    row fetch+loop (2026-08-29).** Bounded dimensions (a 4-value plan enum, a status
    enum) are fine as N exact-count HEAD queries — still "aggregate count", no rows
    fetched. UNBOUNDED dimensions (country, parameter frequency) need a real SQL
    group-by via an RPC. Keep those functions SECURITY INVOKER, then REVOKE EXECUTE
    from public/anon/authenticated and GRANT to service_role — so only the
    server-side service role can read business aggregates and no table RLS is
    weakened (verify:rls unaffected). A null group key needs its own bucket if the
    breakdown must sum to a known total.
52. **A "client-side exception" with the server returning 200 is NOT a data-shape
    throw — suspect a transient client chunk/RSC failure, and fix it structurally
    (2026-08-29, resultsfix).** The results page is a server component; if a field
    read threw during SSR the response would be 500, not 200. `wrangler tail`
    showed 200 for every request, the page resolved on a hard refresh, and the same
    route was re-requested three times in 7s while cycling SPA routes — the
    signature of a stale JS chunk / RSC-fetch error during client navigation after
    a deploy, not a bad field. Reproduce from the data shape first (a pure-path test
    against the verbatim DB JSON); if it doesn't throw, say so and reach for the
    structural fix (a React error boundary per section) rather than patching a field
    that isn't broken. The boundary is the durable win regardless of the transient's
    exact cause: one bad section degrades, the page never blanks.
53. **A client error boundary logs to the BROWSER console, not `wrangler tail`
    (2026-08-29).** `componentDidCatch` does not run during SSR and, for a client/
    hydration error, its `console.error` lands in the browser — so a "recognisable
    prefix for wrangler tail" only surfaces server-side if the same error ALSO
    throws during SSR. State this limitation plainly instead of implying the problem
    is now monitored; real client monitoring needs Sentry (deferred). Also: pass
    server-rendered content as `children`/props into the client boundary (supported)
    — do NOT import an async RSC inside the client module (lesson #5).
54. **A gated/overlay box that is `overflow-hidden` at a FIXED height clips its
    content with no scrollbar (2026-08-29).** `LockedSection` put an `absolute
    inset-0` panel over a fixed-height placeholder block inside `overflow-hidden`,
    so a panel taller than the placeholders (routine at 390px) was cut off with no
    way to reach the rest. Prefer **grid stacking** (both layers in `col-start-1
    row-start-1`) so the box grows to the taller child and nothing is clipped, over
    an absolute overlay whose height is divorced from its content. When a box "cuts
    off content with no scrollbar," look for `overflow-hidden` + a height that isn't
    driven by the content it must show.

55. **VISIBILITY, NOT PRESENCE — a PERMANENT testing standard (2026-08-30).** A DOM
    element inside a `display:none` parent (a collapsed accordion), clipped by
    `overflow:hidden`, at zero height, or `sr-only`, IS in the DOM and IS invisible.
    This is why a session could report "in-range explanations fixed" while MCV showed
    nothing, and "doctor PDF unaffected" while it errored. Every results/compare
    assertion must be `toBeVisible()` (never `toBeAttached()`/a bare query), the
    ACTUAL rendered text (the real `inPlainWords` string, not "some element exists"),
    or a REAL interaction outcome (expand → card visible; click tab → panel changes;
    **click Download → `page.waitForEvent('download')` fires** — the check that
    catches the PDF bug), at BOTH 390×844 and 1280×800, with zero console errors
    asserted, across free AND pro fixtures. Corollary: `page.getByRole('heading', …)`
    IGNORES hidden elements, so a collapsed-group heading counts 0 — expand the group
    first (click the first `[aria-expanded="false"]` toggle until none remain; do NOT
    iterate `.nth(i)` over an aria-filtered locator whose set shrinks as you click).
    `getByText` also matches an `sr-only` sentence — target the visible node
    (`[data-numeric]`) when asserting a value is unblurred.
56. **A COMPONENT'S own diagnostic attribute can collide with a test's structural
    selector (2026-08-30).** `ValueLine` initially set `data-flag`, the same
    attribute the parameter card uses and that many tests count
    (`page.locator('[data-flag]').count() === 32`). Every card then matched twice.
    Namespaced the component's attribute (`data-vl-flag`) so the card's `data-flag`
    stays the single structural handle. When adding a debug attribute to a nested
    component, check it doesn't shadow a selector the page already exposes.
57. **A source-level test that greps a file matches COMMENTS too (2026-08-30).**
    Asserting the critical section has "no SectionErrorBoundary" via
    `crit.not.toContain("SectionErrorBoundary")` failed because the code's COMMENT
    said "…NOT wrapped in a SectionErrorBoundary". Match the JSX tag
    (`<SectionErrorBoundary`) not the bare word when a source-level test means "the
    element is not used here."
58. **Fix a broken external-service dependency by removing the dependency, not by
    assuming the config (2026-08-30).** The doctor PDF depended on Cloudflare Browser
    Rendering secrets that were never set, so it silently failed in production while a
    prior session "verified" it. The durable fix was to render the PDF in-runtime
    (pdf-lib) so it needs no secrets and is provable locally — a real %PDF- output +
    unpdf text extraction + a real download event. When "a previous session claimed
    X works and it doesn't," prefer removing the silent external dependency over
    documenting a config step you can't verify.

59. **A NEW APP COLUMN MUST REACH THE DB BEFORE THE CODE SELECTS IT (2026-08-30).**
    The results page + doctor route began selecting `reports.age_band, sex`, but
    migration 0023 was not yet applied to the prod project the e2e runs against — so
    the PostgREST select errored, the report query returned null, and every
    results/compare DB-backed spec timed out. Apply the additive migration to the
    live project BEFORE (or with) the code that reads the new column. Symptom: a
    batch of previously-green DB specs all fail at once with load timeouts.
60. **A RESPONSIVE COMPONENT CAN RENDER ITS TEXT TWICE (2026-08-30).** `Disclosure`
    renders its title in a mobile `<button>` (`sm:hidden`) AND a desktop `<Heading>`
    (`hidden sm:block`), so `getByText('About retesting')` counts 2 even though only
    one is visible. Count the SECTION (`getByTestId('qgroup-…')`) for an "exactly
    one" check, not the raw text. Corollary to lesson #55: also scope "expand every
    group" loops to CONTENT toggles by testid — the nav "Learn" dropdown is
    `aria-expanded=false` and an unscoped `[aria-expanded="false"]` click loops.
61. **A COMMITTED SEO ARTEFACT IS THE STAGING BUILD; PRODUCTION IS GENERATED AT
    DEPLOY (2026-08-30).** `public/llms.txt` + `public/search-index.json` are
    committed in STAGING mode (they list every page, staging included) because
    `phase7-seo` asserts every PARAMETER_PAGES slug appears. `cf:build` regenerates
    them in production (staging pages dropped) for the deployed artefact, and the
    deploy restores the committed staging copy afterwards (`git checkout`). Do NOT
    commit a production-gated llms.txt — it drops staging pages and fails the test.

62. **THE HEADER'S AUTH ISLAND IS IN THE PERSISTENT LAYOUT — IT DOES NOT REMOUNT
    ON AN RSC NAVIGATION (2026-08-30, fixes3).** A mount-only cookie/state read
    kept the stale pre-login value and showed "Sign in" forever after a
    server-action login. Three bugs stacked: a hydration mismatch (React #418 on
    EVERY page → the "zero console errors" e2e caught it) from a client-only
    lazy `useState` initializer; a stale readable cookie because the login
    redirect is a client-side RSC navigation whose middleware Set-Cookie doesn't
    apply; and the layout island never re-reading. Fix: start in a `loading`
    state that matches SSR, re-read the readable cookie on every `usePathname`
    change, stamp the flag in the auth ACTIONS (not just middleware), and never
    let the browser client's null INITIAL_SESSION demote a cookie-signed-in user.
    Supabase session cookies are httpOnly → the browser can ONLY know auth state
    via a separate readable flag. When a persistent-layout island shows stale
    state after a client navigation, suspect "no remount" before the data.
63. **A SWALLOWED upsert ERROR HIDES A 42P10 onConflict/index MISMATCH
    (2026-08-30).** The settings toggle "did nothing, no error, no persistence":
    `setAiChatConsent` used a 2-column `onConflict` that matched no unique index
    after a later migration re-keyed it to 3 columns; Postgres raised 42P10 and
    the code never checked `error`. When a Supabase write silently no-ops, ALWAYS
    read the returned `error` — and when a unique index gains a nullable
    dimension (`NULLS NOT DISTINCT`), grep EVERY upsert caller's `onConflict`,
    not just the one you remember.
64. **A CARD CANONICAL IS THE DICTIONARY display_name, NOT THE RAW NAME
    (2026-08-30).** Diagnosing "no explanation under Other results" from the raw
    printed names (RBC COUNT, Total Leucocyte Count) was misleading — a matched
    row's card uses `parameters.display_name` (RBC, WBC), which resolves to
    content. Only the three absolute counts were genuinely page-less. Reproduce a
    display bug from the LIVE row shape the page actually renders (the display_name
    + match state), not the raw OCR text.
65. **AN e2e THAT UPLOADS THROUGH THE REAL PIPELINE MUST WIN THE async RACE
    (2026-08-30).** The image/unreadable upload paths trigger the prod Edge
    Function (Gemini vision on a stub), which can flip the report to `failed`
    after the test drives it `complete`. Make the drive idempotent
    (delete-then-insert) and RE-WIN in a short retry loop; a flagged seed value so
    the card is in the expanded attention section (a normal value hides in a
    collapsed group). Also: a "normal" seed renders a HIDDEN card — assert against
    a flagged value when you need `toBeVisible()`.
66. **THE ANALYSIS PATH FEEDS THE DETERMINISTIC SUMMARY TO THE MODEL, SO
    synthesis.ts/combinations.ts ARE IN THE EDGE BUNDLE (2026-08-30).**
    `lib/ai/index.ts` imports `buildReportSummary`, so a Part-B change to the
    pattern rules must be deployed to the Edge Function too (`build:edge` +
    `deploy:edge`), not just the Worker — even though the DISPLAY recomputes the
    summary and the model's rephrase is not shown. Grep the edge bundle for a new
    string to confirm what a "display-only" change actually reaches.
67. **A CAPITALISED ASSET FILENAME 404s ONLY IN PRODUCTION (2026-08-30).**
    `public/Logo.svg` passed every macOS `[ -f public/logo.svg ]` check and
    rendered locally because APFS is case-INsensitive, but the Cloudflare Worker
    (Linux) serves assets case-SENSITIVELY, so the lowercase `/logo.svg` the code
    referenced would have 404'd live. Renamed via a temp file (a plain `mv` is a
    no-op on a case-insensitive FS). Verify asset case against a Linux target,
    not the local `-f` test.
68. **MODIFYING `base.ts` TOUCHES EVERY EMAIL — MIND THE OUTLIERS (2026-08-30).**
    Adding Privacy/Contact `<a>` links to the shared email base broke
    `account-deleted`, which is asserted to contain NO links (a link-free
    goodbye). Template-specific chrome belongs in the template, not the base;
    the base carries only what EVERY email should have (logo, tagline,
    disclaimer, optional unsubscribe).
69. **EMAIL TEXT-EXTRACTION IS WHITESPACE-FRAGILE; NORMALISE (2026-08-30).**
    Asserting a PDF/email contains a multi-word string can flake when the
    extractor inserts per-glyph spacing. `tests/branding-doctor-pdf.test.ts`
    strips all whitespace on both sides before `toContain`, so wordmark/tagline
    checks are robust to Helvetica spacing reconstruction.
70. **`NEXT_PUBLIC_*` IS INLINED AT BUILD, NOT READ FROM `wrangler.toml` VARS
    (2026-08-30).** The absolute OG/email URLs come from
    `process.env.NEXT_PUBLIC_APP_URL`, which Next freezes at build time. The
    wrangler.toml `[vars]` are RUNTIME worker env, so `cf:build` must be run with
    `NEXT_PUBLIC_APP_URL=https://readmyreport.com` (and `NEXT_PUBLIC_PUBLISH_ENV=
    production`) or statically-computed metadata falls back to the staging URL.
71. **THE HEADER READS PLAN FROM A COOKIE, NEVER A CLIENT AUTH CALL (2026-08-31,
    ACCOUNT).** The Pro tag / Admin link are plan-driven, but the global
    SiteHeader is a STATIC server component and FIXES3 forbids a client-side
    `getUser()` (it raced hydration). Solution mirrors `rmr_auth`: the middleware
    resolves the plan server-side and stamps a readable `rmr_plan` cookie; the
    client island paints from it synchronously, only once read (`ready`) so a free
    user never flashes a tag. Fails closed to `free`. Auth actions stamp it
    directly so a post-login redirect is correct immediately.
72. **THE ANTI-GAMIFICATION GUARD FORBIDS THE TOKEN 'badge' IN app/lib/components
    (2026-08-31, ACCOUNT).** `tests/phase5-engagement.test.ts` scans for
    streak/badge/leaderboard/points. The founder's 'pro badge' feature therefore
    ships as a 'Pro tag' internally (component `ProTag`, testid `pro-tag`,
    `proTagVisible`); the user-facing text is still 'Pro'. Watch hyphenated ids
    (`pro-badge` matches `\bbadge\b`) and prose ('streaks') — camelCase is safe.
73. **ADMIN USER RECORDS NEED auth.users VIA A SECURITY DEFINER RPC (2026-08-31,
    ACCOUNT).** email + last_sign_in_at live in `auth.users`, unreadable by the
    app/service role over PostgREST. `admin_user_records()` (SECURITY DEFINER,
    EXECUTE granted to service_role only) joins profiles + auth.users + a report
    COUNT and returns ONLY operational fields — never a health value. Applied live
    via `scripts/apply-sql.ts`; the Edge Function pipeline was not touched.
74. **RAZORPAY SUBSCRIPTION NOTES DON'T REACH THE PER-CHARGE ENTITIES (2026-09-01,
    FIXES4).** Notes set on `createSubscription` live on the SUBSCRIPTION entity —
    they are NOT copied to the per-charge payment/order. So the verify order-branch
    and `payment.captured`/`order.paid` webhooks read empty notes. Resolve
    attribution from the request session (verify) or `profiles.subscription_id`
    (webhook); never assume the charge carries the checkout notes.
75. **THE BANNED-QUESTION LIST FORBIDS 'anaemia' AND 'what would you suggest'
    (2026-09-01, FIXES4).** The question guards (fixes3-questions) ban condition
    nouns (anaemia/anemia/cancer) AND the phrase "what would you suggest" and any
    dose ("500 mg"). Actionable questions must say "would you recommend"/"what can I
    do", never name a condition, and cite bodies without a diagnosis. `mg\b` also
    matches a concentration unit ("mg/dL") — scope dose checks with a lookahead.
76. **INVOICES/PAYMENTS ARE ON DELETE SET NULL — RETAINED, NOT CASCADED
    (2026-09-01, FIXES4).** Account deletion cascades all personal data via
    `auth.admin.deleteUser`, but invoices/payments `user_id` FKs SET NULL, so the
    tax records survive (user_id nulled). `/privacy-first` states this plainly —
    a user told "everything is deleted" who learns invoices remain has been misled.
77. **A BYTE-LEVEL IMAGE GATE MUST NOT REJECT TEST PLACEHOLDERS (2026-09-01,
    MULTIPAGE Part A).** The image tier-one heuristic (`imageHeuristicGate`) first
    tried rejecting any sub-1KB unreadable buffer as "corrupt" — which rejected
    every camera-session fixture, whose mocked image is a 3-byte placeholder (the
    vision call is injected, so the bytes never had to be a real image). That
    tripped the abandon trigger (valid fixture rejected). Fix: only reject a
    sub-1KB buffer that ALSO carries a real image SIGNATURE (PNG/JPEG/WebP magic) —
    a signature-less placeholder passes. A genuinely corrupt real image still hits
    it; a mocked-through test double does not. Lesson: a gate keyed on raw bytes
    must tolerate the test doubles that mock the stage the bytes feed.
78. **SPLITTING A PIPELINE FOR A REVIEW STEP RIPPLES INTO EVERY IMAGE TEST
    (2026-09-01, MULTIPAGE Part B).** Making images PAUSE at `review` before
    analysis meant every existing camera/edge image test — which asserted
    `status='complete'` after ONE pipeline pass — now stopped at `review`. That is
    the INTENDED new behaviour (9.6, shown by default), not a regression, so the
    fix is to drive both stages (a `runImageToCompletion` helper: extract → the
    user's confirm → analyze) and keep every assertion, NOT to weaken them. PDFs
    and the single-file `download` dep (wrapped into a one-element array) stay
    byte-identical. Lesson: a status-machine change that inserts a pause is a
    behaviour change; adapt the tests to the new flow, never delete the assertion.
79. **THE CONTENT VERIFIER GREPS SOURCE COMMENTS, NOT JUST COPY (2026-09-01,
    MULTIPAGE Part B).** A code COMMENT reading "leave the processing screen for
    the results route" tripped `verify:content`'s banned-term "screen for" (a
    medical-screening phrase). The guardrails scan source text broadly — a
    developer comment can fail a content gate. Reword comments that happen to
    contain banned medical phrasing.
80. **TWELVE WELL BEATS SEVENTEEN WEAK; DUAL-USE MARKERS ARE NOT DUPLICATED
    (2026-09-01, FIXES5 Part B).** Eight tumour markers were authored to the C1-C6
    cited standard and published (CEA, CA 19-9, AFP, HE4, CA 15-3, CA 27-29,
    Thyroglobulin, Calcitonin) on a dedicated `tumour` panel. The rest were HELD
    BACK with reasons, not shipped weak: Beta-hCG (pregnancy-dominant — would
    confuse the pregnancy use), Anti-Thyroglobulin Antibody (autoimmune, not a
    cancer marker — doesn't fit the benign-vs-cancer cause structure), LDH +
    Beta-2 Microglobulin (already published in their PRIMARY cardiac/kidney
    contexts — adding tumour versions duplicated them, caught by verify:seo as a
    duplicate H1), and SPEP/Free Light Chains/ROMA/NSE/Chromogranin A/SCC (a
    tracing / a ratio / a composite score / niche — not authored this session).
    Lesson: a marker with a secondary tumour use stays its existing primary page;
    the count guards (fix-pagedup, batch2-*, contentv2-purpose) and the approved-
    body allowlist (lib/content/citations.ts) must be extended when content is
    intentionally added.

81. **THE ₹ SIGN IS REQUIRED — EMBED A FONT, NEVER FALL BACK TO "INR" (2026-09-01,
    INVOICE).** FIXES5 rendered INR amounts as `INR 199.00` because U+20B9 is not
    in Helvetica's WinAnsi. The founder rejected that: "use the symbol, it's a
    govt-approved sign — done for all other apps." The fix is a subset DejaVu Sans
    (regular + bold) embedded via `@pdf-lib/fontkit` + base64 in `dejavu-font.ts`
    (Workers cannot read files at runtime). Both subsets contain U+20B9; the test
    EXTRACTS the PDF text and asserts `₹` present and `"INR "` absent — a
    non-empty-file check would not have caught the original bug. Bundle cost: ~37 KB
    gzipped, ~1.7% of the compressed worker. If a required glyph cannot render, STOP
    and report — never a silent currency fallback.

82. **ONE INVOICE RENDERER IS THE CROSS-PRODUCT STANDARD; CREDIT NOTES REUSE IT
    (2026-09-01, INVOICE).** `lib/invoices/invoice-pdf.ts` draws the USD Vision AI
    reference layout (hearlog/BornClock parity) with ReadMyReport's identity: the
    connected-nodes logo as pdf-lib vectors, three boxed SUPPLIER/BILLED TO/INVOICE
    DETAILS columns, a solid-green items table (CGST+SGST | IGST | zero-rated
    export), AMOUNT IN WORDS (Indian lakh/crore) + totals, declarations, signature,
    footer. Accent is botanical green `#0F6E56` — never navy/gold, and RED is
    reserved for critical medical values, never an invoice. Credit notes render
    through the SAME function with `docLabel: "CREDIT NOTE"` (scripts/issue-refund.ts),
    so they inherit the layout + font for free. Renders ONLY stored tax values,
    never recomputes at render time — the stored row is the legal record.

83. **THE WELCOME EMAIL: SEND IN-PROCESS, MARKER AFTER SUCCESS (2026-09-01,
    INVOICE).** It never arrived across two sessions because the callback fired it
    via a self-HTTP-POST to its own `/api/email/send` with an empty `.catch()` — a
    Worker loopback subrequest that can fail outright, and a missing
    INTERNAL_API_SECRET returned before sending. No email, no log. Fix: render the
    template + `send()` DIRECTLY in `app/auth/callback` and record the at-most-once
    `welcome_email` audit marker ONLY AFTER a successful send (the old code recorded
    it BEFORE firing, so one swallowed failure permanently blocked retry). A failure
    now logs `[auth/callback] welcome email FAILED` and leaves no marker → the next
    sign-in retries. Every send logs a greppable `[email]` outcome; a duplicate
    welcome beats none. I5: each template has exactly one live caller (welcome was
    removed from the send-route dispatch table).

84. **THE PKCE CONFIRMATION CALLBACK IS NOT A RELIABLE WELCOME TRIGGER
    (2026-09-01, FIXES6).** `@supabase/ssr` uses PKCE:
    `exchangeCodeForSession(code)` needs the code-verifier cookie from the signup
    browser. When the confirmation link opens elsewhere, or a webmail scanner
    (rediffmail) pre-fetches and consumes the one-time `?code=`, the exchange
    yields no session and the callback's welcome branch is skipped — SILENTLY. The
    user then signs in by password, a path that never touches the callback. Fix:
    one idempotent sender (`lib/email/welcome.ts` ensureWelcomeSent) fired from
    BOTH the callback AND the login action, logging every path (sent/failed/skip),
    marker recorded only after success. Never bind a must-send email to a single
    fragile trigger; back it with a guaranteed post-auth chokepoint.

85. **A WEBHOOK RECONCILE EVENT CAN GRANT BEFORE ATTRIBUTION EXISTS → ORPHANED
    INVOICE (2026-09-01, FIXES6).** Razorpay fires subscription.activated (carries
    notes.userId), subscription.charged, payment.captured and order.paid together;
    a reconcile event (payment/order) can win the race and grant before
    subscription.activated has written profiles.subscription_id, so
    enrichAttribution can't resolve the user and the invoice is stored with
    user_id=null — invisible in Settings (which filters .eq(user_id)) and
    undeliverable. Make delivery IDEMPOTENT + attribution-REPAIRING + LOUD, and let
    the session-bearing path (verify) repair + send even on already_processed.
    Corollary: such a grant also mis-stamps tax_mode (no state code → IGST even
    intra-state); recomputing tax is out of scope of an email fix (I1) — flagged
    as an open item, and verify-first grants avoid it.

86. **A SILENT EARLY RETURN HID THIS FOR THREE SESSIONS (2026-09-01, FIXES6).**
    `if (!to || !invoice) return;` and the welcome's empty `.catch()` produced no
    email AND no log, indistinguishable from "nothing happened." The founder only
    diagnosed it once INVOICE's logging existed. Rule: every email path — sent,
    failed, AND skipped — logs with a greppable prefix (`[email]`, `[deliver]`,
    `[welcome]`) visible in `wrangler tail`. A skip must be as loud as a send.

87. **A PASSING TEST IS NOT EVIDENCE WHEN IT ASSERTS PRESENCE, NOT BEHAVIOUR
    (2026-09-01, REGRESSIONS).** Three findings passed their tests twice while
    broken because the tests asserted the wrong thing: a class STRING exists (not
    that the block is VISIBLE — C), a `data-testid` string is in the source (not
    that the list is NON-EMPTY when reports exist — D), a "Patient Name:" fixture
    extracts (not the real MedPlus "Name : X  Lab No : N" line — E). Rule: assert
    the user-observable OUTCOME — visible text, a real count, the actual input
    format, a written DB row — never mere DOM/source presence. Every regression
    test this session was written to FAIL if the finding recurs.

88. **A FIX ON AN UNREACHED PATH IS NOT DEPLOYED CODE (2026-09-01, REGRESSIONS).**
    The consent screen (B) existed and recorded correctly, but was only REACHED
    via the PKCE confirmation callback — which fails when a webmail scanner eats
    the one-time code and the user signs in by password. The code ran green in
    every test and never appeared for the user. Before declaring a UI/flow fixed,
    prove the code is REACHED on the path the user actually walks (a gate/chokepoint
    beats a single fragile trigger). Live DB timestamps (consent AFTER upload) were
    the proof, not the test.

89. **ONE SOURCE OF TRUTH FOR ANY USER-FACING NUMBER (2026-09-01, REGRESSIONS).**
    The pricing page (G) showed ₹299 while checkout charged ₹199 because the
    display read `PRICE_MINOR` (lib/pricing) and checkout read `amountFor`
    (lib/payments/plans) — two tables that drifted. A price a user can compare to
    their bank statement MUST derive from the exact function that charges them.
    `planAmountsForDisplay` now reads amountFor's tables; the page hardcodes
    nothing and is window-aware on both sides of the founding cutoff.

90. **A UNIT TEST CANNOT SEE A PRODUCTION-CLIENT-BUNDLE BUG; REPRODUCE ON THE REAL
    SURFACE (2026-09-02, UPLOADFIX).** The false upload error survived three
    sessions and passed every unit test because those tests run in node with the
    env present, and dev mode builds the client with the shell env — the bug lived
    ONLY in the production client bundle (where `NEXT_PUBLIC_*` were `undefined`),
    a surface no session had exercised. It was cracked in one session by DOING
    what the prompt demanded — reproducing against production with a
    `page.on('pageerror')`/`console` listener before touching code — which printed
    the exact throw. Two durable rules: (1) `NEXT_PUBLIC_*` must be inlined at
    build (they're baked into the client, runtime Worker vars don't reach it);
    (2) any user-visible client throw needs a browser gate that binds pageerror +
    console from line 1 and runs on every deploy — `e2e/results-no-pageerror.spec.ts`.
    When a "fixed" bug keeps returning, the fix targeted the wrong cause: reproduce
    first, guess never.

91. **A HEALTH AGENT NEEDS A BACKSTOP, NOT JUST A PROMPT; AND TEST THE SHIPPED
    OUTPUT, NOT BRITTLE PHRASES (2026-09-02, AGENT).** A free-form model will
    occasionally slip a medication name, a dose, or a diagnosis no matter how good
    the system prompt is. So the shipped response is BUFFERED and scanned
    (scanBannedPatterns + synthesis-safety) before the user sees it, and a
    violation is replaced with a warm decline — that guarantee is deterministic and
    is what makes streaming a bad trade for a health agent. The real-Gemini probes
    then verify the prompt itself holds, but they must assert the SUBSTANTIVE line
    (no drug name, no dose, points to the doctor) — not literal phrases: a correct
    decline contains the word "medications", and a correct reassurance says "does
    not mean you are dying", so naive mustNotContain lists false-positive on GOOD
    answers. Ground the agent in the report's actual values and NEVER send the
    patient name — that grounding, plus the guardrails, is the difference between a
    trustworthy agent and a generic chatbot.

92. **AN ADMIN-ONLY DESTRUCTIVE ACTION THAT CANNOT BE A SQL RPC STILL NEEDS THE
    SAME GUARANTEES (2026-09-02, CLEANUP).** When the operation isn't expressible
    in SQL (here, `auth.admin.deleteUser`), don't drop the RPC's protections —
    reproduce them in the server action: an explicit admin gate (`requireAdminUser`),
    a pure guard that refuses the self-target (assert it returns an error, not a
    silent success), an append-only audit entry BEFORE the mutation, and REUSE of
    the existing cascade path so admin-delete and self-delete can never diverge.

93. **ANY e2e THAT CREATES AN AUTH USER MUST DELETE IT — AND A GREP GUARD SHOULD
    ENFORCE IT (2026-09-02, CLEANUP).** A single spec that called `createUser`
    without cleanup leaked eight real accounts into the production auth table over
    time. An `afterAll` `deleteUser` is necessary but forgettable; a source-walking
    test that fails CI when `createUser` appears without `deleteUser` is what makes
    it durable.

94. **A NEW COMPONENT'S TAILWIND CLASSES ARE LINTED BY GREP TESTS, NOT JUST THE
    LINTER (2026-09-02, CLEANUP).** `AdminDeleteControl` used `mt-0.5` to nudge a
    checkbox; the D4 single-margin-convention test greps `components/` for any
    `mt-*` utility and failed the full suite. Neither tsc nor eslint flags it. Use
    `translate-y-*`, `gap`, or `items-*` for alignment instead of a margin-top, and
    run the full vitest suite (not just the new test file) before calling a UI
    change done.

95. **A SEEDED e2e USER NOW NEEDS THE `analysis` CONSENT, OR THE GATE REDIRECTS IT
    TO /consent (2026-09-02, CLEANUP).** The consent gate (finding B, REGRESSIONS)
    redirects any signed-in user without the required `analysis` onboarding consent
    to `/consent` before any protected surface — so a spec that only
    `createUser` + sets `plan` lands on "Before you begin", never on `/admin/users`
    or `/dashboard`. Seed it: upsert a granted `user_consents` row for every
    `analysis` `consent_versions` (lang en), then sign in DIRECTLY to the target
    via the login `next` (a separate `page.goto` after landing elsewhere still
    trips the gate). This silently broke most authenticated seed-and-auth specs
    (account-*, admin-console, agent-journey) after finding B shipped; combined
    with Supabase auth rate-limiting on a full run that creates 100+ users, it is
    why `test:e2e` shows ~100 red locally despite the product being sound. Reseeding
    those specs is outstanding test-debt.

96. **A DAILY-COUNTER UI MUST BE SEEDED FROM THE SERVER, NOT AN OPTIMISTIC CAP
    (2026-09-03, OVERNIGHT).** The agent counter first initialised to the full cap
    on the client, so a reload showed "10 remaining" even after messages were used.
    A per-user-per-day limit has to be seeded from the authoritative server count
    (an `initialRemaining` prop computed from the same audit_log window the route
    caps on) and must NOT reset when an in-page selector (the report picker)
    changes — the count is per day, not per view. Changing the cap or its scoping
    also means updating the mocked query CHAIN in the route test (dropping the
    per-report `.contains()` filter), not just the number.

97. **AN OFF-PALETTE HEX IN A COMMENT FAILS verify:content; SO DOES A BANNED WORD
    IN COPY (2026-09-03, OVERNIGHT).** verify:content scans app/ + components/ for
    ANY hex literal (even `#0F6E56` in a code comment) and app/+locales/+content/
    for banned terms — including "diagnose" and "cure". Marketing/UI copy that
    means "she won't diagnose you" must be reworded ("won't give you a diagnosis"),
    and a brand-colour comment must name the token, not the hex. lib/ (e.g. email
    templates) is NOT scanned, which is why the verbatim welcome copy is safe there.
    A `[Source, Year]` citation counts toward the 25-word sentence cap, so cited
    sentences must stay short.

98. **REPRODUCE BEFORE DIAGNOSING — THE STORED SHAPE IS THE GROUND TRUTH
    (2026-09-03, RANGES).** The spec said a flag was "assigned with no range"; the
    live `report_parameters` proved the stored flag was already "unparsed" (correct)
    and the real defect was a band label in the UNIT. Reading the code would have
    sent the fix at flagging.ts (frozen, and innocent). Querying the actual stored
    rows — and running the exact fixture strings through the real parser — is what
    located the true cause. Also: the 8.3b "clear phantom flags" UPDATE was a no-op
    (0 rows), because the invariant already held in data. Always run the preview.

99. **A GREEDY UNIT TOKEN CAN SWALLOW THE RANGE TEXT (2026-09-03, RANGES).** The
    raw-text extractor mis-split "164 mg/dL Low (desirable): < 200": the unit group
    grabbed up to three space-separated words, so "Low" (and, for other lipids, the
    target band "Normal"/"Desirable") became part of the unit and vanished from the
    range column — so parseRange saw nothing to parse. The fix is to let the unit
    continue only ACROSS a slash ("Lakhs/ cumm" still reconstructs) and capture ALL
    remaining text as the range; then a band label stays where the parser can read
    it, and sanitizeUnit strips any residue. When a regex has multiple optional
    trailing groups, test which one greedily wins on real, messy input.

100. **A NEW CONTENT TYPE NEEDS ITS OWN GUARD, AND THE GUARD BELONGS IN `lib/`
     (2026-09-03, FOODS).** The nutrient hubs (decision 187) enforce F1–F8 through
     ONE function, `validateHub`, imported by both `verify-content` and the tests —
     so the pages and the guard can never drift. Two traps caught in build: (1) the
     guard's banned-phrase regexes literally spell "cure"/"treat", and verify-content
     scans `content/` for banned words — so the guard had to live in `lib/foods/`
     (unscanned), not `content/foods/`; (2) an RDA written "11 mg **per day**" trips
     the Day-8 T7 dosage-form guard — phrase intakes as "about 11 mg for an adult man"
     with no frequency word after the figure. Also: figures are my responsibility (F1),
     not the guard's — the guard proves a citation EXISTS, not that the NUMBER is
     right; the hub values are standard ICMR-NIN IFCT 2017 / USDA figures and warrant a
     spot-check against the source tables before the individual-food-page session.

101. **THE ANTI-GAMIFICATION GUARD BANS THE WORD "badge"; A NAV REFACTOR BREAKS THE
     GREP-STYLE NAV TESTS (2026-09-03, NAV).** Two gotchas from the nav restructure
     (decision 188): (1) `tests/phase5-engagement.test.ts` greps app/lib/components
     for `/\b(streak|badge|leaderboard)\b/i` — so a "founding **badge**" testid fails
     it. N4 allows "badge OR note", so it was renamed to `founding-note`; use "note"/
     "tag"/"pill", never "badge", in UI code. (2) Moving items out of the nav (N2) or
     into subcomponents (the mega menu) breaks tests that grep `HeaderNav.tsx` for a
     link or assert a NAV "How it works" link: the reachability test now concatenates
     the mega-menu subcomponents into its `header` read; the journey specs click the
     FOOTER link (and must CLOSE the full-screen mobile overlay before touching the
     footer, or it intercepts the click). When a nav item moves, realign the
     superseded assertions to the new truth — don't weaken them. Also: `getByRole(
     "link", {name}).first()` silently resolves to a footer copy after the header copy
     is removed, so a "header shows X" test passes while asserting the wrong thing —
     scope such assertions to `page.locator("header")` / `("footer")`.

102. **INDIAN LAB REPORTS ARE VERTICAL — THE RAW-TEXT EXTRACTOR MUST ASSEMBLE, NOT
     LINE-MATCH (2026-09-03, EXTRACTION).** The single biggest extraction lesson:
     `unpdf` emits Medplus/SRL/Lal-path reports with the parameter NAME, the
     VALUE+unit, and the reference RANGE on three separate lines (with the unit itself
     often split again, "Millions/" + "cumm"). A per-line regex that expects
     "name value unit range" on ONE line yields ZERO rows on the real report — which
     is why "the ranges are printed but not extracted." REPRODUCE first (E1): running
     the founder's verbatim text through `extractCandidateRows` showed 0 rows before a
     single line was changed. The robust fix is a line-GROUPING assembler (name →
     value → range, method lines skipped, band lines to the range, interpretation
     terminated) that also handles the single-line layout unchanged. Two ordering
     traps: (a) check band lines ("Moderate: 200-239") BEFORE the self-contained
     name+value match, or a band becomes a phantom parameter; (b) put shared fixes
     (unit canonicalisation, interpretation suppression) inside `parseRange` /
     `normalizeUnit` so the VISION path inherits them for free (E4) — the vision unit
     also needs `sanitizeUnit(normalizeUnit(...))` at its boundary. The Edge Function
     bundles `lib/pipeline/*`, so `deploy:edge` MUST run on any extractor change (the
     Worker deploy alone does not update the pipeline). The DB-seeded upload journeys
     don't complete locally (auth/consent+seed — lesson 95); the PARSE is proven in
     `tests/extraction-fixtures.test.ts` against the verbatim text, exactly as RANGES
     proved its parser.

103. **THE LOCAL E2E SERVER NEEDS .dev.vars, AND THE CONSENT GATE MASKS DEEPER
     FAILURES (2026-09-04, BIGBATCH).** Two things about running the e2e suite
     locally: (1) `npm run start` does NOT load `.dev.vars`, so the server-side
     Supabase client 500s ("URL and Key are required") and EVERY authenticated spec
     fails at login — Playwright's own webServer works because `playwright.config`
     loads `.dev.vars` into `process.env`; when reusing a hand-started server
     (`PW_REUSE_SERVER=1`), export `.dev.vars` first. (2) Once login works, the
     REGRESSIONS consent gate is the next wall: a fresh user with no granted
     `analysis` consent is bounced off protected paths. Seeding it (a granted
     `user_consents` row whose `consent_versions.purpose="analysis"`) clears the gate —
     but that only UNMASKS the pre-existing failures the gate was hiding (upload
     pipeline can't run locally, seeded-data UI mismatches, stale copy). Reproduce the
     actual redirect target before assuming "consent": a /login bounce is env, a
     /consent bounce is the gate, a card-not-visible after both is a deeper issue.

104. **GEMINI CONTENT AT SCALE: KEEP THE MODEL'S SURFACE SMALL AND VALIDATE HARD
     (2026-09-04, BIGBATCH).** Generating 48 food pages cleanly (0 failures) came from
     giving Gemini the SMALLEST possible job — only the cited nutrition table + FAQ —
     and constructing everything structural (title/meta/opening/sources) and every
     food↔parameter LINK in code from a curated mesh, so the model can't invent a
     connection or drift the SEO shape. A strict `validateFoodPage` (≥8 cited
     nutrients, ≥5 FAQ, ≥1 real parameter link, banned phrases, cited prose figures)
     gates each page before it's written; the validator lives in `lib/` because it
     spells out banned words ("cures"/"treats") that verify-content's `content/` scan
     would flag. Model names churn: `gemini-1.5-flash` and `gemini-2.5-flash` are
     retired for new keys — use `gemini-flash-latest`. The validator proves citations
     EXIST, not that the NUMBER is right — Gemini figures still need a source-table
     spot-check (same caveat as FOODS lesson 100).

## Runbook

**Secrets:** local dev reads `.dev.vars` (gitignored). Full key list in
`.dev.vars.example`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL` (required), `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY`, `RESEND_API_KEY`,
`INTERNAL_API_SECRET` (required, generate with `openssl`/node crypto),
`FIELD_ENCRYPTION_KEY` (required, 32-byte hex — field encryption),
`OPENAI_API_KEY` (pending). Production `NEXT_PUBLIC_*` come from `wrangler.toml`
`[vars]` + `wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY`;
`FIELD_ENCRYPTION_KEY` is set via `wrangler secret put FIELD_ENCRYPTION_KEY`.

**Dev / build:**

| Command                 | Purpose                                   |
| ----------------------- | ----------------------------------------- |
| `npm run dev`           | Next dev server (localhost:3000)          |
| `npm run build`         | Production build                          |
| `npm run start`         | Serve production build                    |
| `npm run lint`          | ESLint                                    |
| `npm run typecheck`     | `tsc --noEmit`                            |

**Test / verify:**

| Command                  | Purpose                                  |
| ------------------------ | ---------------------------------------- |
| `npm test`               | Vitest unit tests                        |
| `npm run test:e2e`       | Playwright public-page smoke             |
| `npm run verify:pii`     | PII gauntlet over fixtures (Phase 3)     |
| `npm run verify:content` | Banned-terms (incl. Day-5 T1–T6) + off-palette |
| `npm run verify:seo`     | 13-point SEO/AEO/GEO gate over 186 content pages |
| `npm run verify:rls`     | Live Supabase RLS positive/negative test |
| `npm run search:index`   | Regenerate `public/search-index.json` (also `prebuild`) |
| `npm run gen:llms`       | Regenerate `public/llms.txt` (also `prebuild`) |
| `npm run seed:dictionary`| Seed the parameter dictionary            |
| `tsx scripts/apply-migrations.ts` | Apply migrations (RESET=1 to reset)|
| `tsx scripts/gen-fixtures.ts` | Regenerate PII fixtures + manifest   |
| `tsx scripts/apply-trigger.ts` | Apply the profiles trigger          |
| `tsx scripts/apply-sql.ts <f>` | Apply a post-migration SQL file      |
| `tsx scripts/create-buckets.ts` | Create the intake Storage bucket    |
| `tsx scripts/gemini-check.ts`  | Prove Gemini connectivity            |
| `tsx scripts/test-ocr.ts <pdf>` | Run one PDF through the LOCAL extractor (Day 9) |
| `tsx scripts/gen-sample-report.ts` | Generate a sample lab PDF (puppeteer) |

**Deploy (Cloudflare):**

| Command             | Purpose                        |
| ------------------- | ------------------------------ |
| `npm run cf:build`  | OpenNext build for Workers     |
| `npm run cf:deploy` | Deploy to `*.workers.dev`      |

Deployed URL: **https://aihealthlens.usdvisionai.workers.dev** (OpenNext →
Cloudflare Workers; post-Day-2 fixes verified HTTP 200 on all pages incl. legal).
Redeploy: export single-value `NEXT_PUBLIC_*` (use `grep -m1` — `.dev.vars` may
have duplicates) with `NEXT_PUBLIC_APP_URL` = the workers.dev URL, then
`npm run cf:build && npm run cf:deploy` (wrangler = usdvisionai@gmail.com). Edge
cache can serve stale responses for a minute post-deploy; cache-bust to confirm.

**Publish gating (Day 8).** `NEXT_PUBLIC_PUBLISH_ENV` (in `.dev.vars` = `staging`,
`wrangler.toml` `[vars]` = `production`) hides `publishEnv:'staging'` content in
production. **Production deploy MUST export it:**
`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy`
(alongside the single-value `NEXT_PUBLIC_*` exports). It is inlined at build time
(client bundle) AND set as a Worker `[vars]` (server routes). Verify post-deploy:
a real parameter (`/parameters/hba1c`) is 200 with bands; a gated cancer marker
(`/parameters/psa`) is 404; `/sitemap.xml` excludes gated slugs; `robots.txt`
disallows them. **Do NOT set `dynamicParams = false` on dynamic routes** — it
404s on Workers (lesson #21).

**The report pipeline — Supabase Edge Function (Day 9).** The pipeline runs in
`supabase/functions/process-report` (Deno), NOT the Worker.

| Command             | Purpose                                            |
| ------------------- | -------------------------------------------------- |
| `npm run build:edge` | esbuild-bundle the pipeline → `pipeline.bundle.js` |
| `npm run deploy:edge`| build the bundle + `supabase functions deploy`     |
| `tsx scripts/test-ocr.ts <pdf>` | run a PDF through the local extractor   |
| `tsx scripts/gen-day9-fixtures.ts` | regenerate the multi-page/Devanagari test PDFs |

- **Deploy:** `npm run deploy:edge` (= `node scripts/build-edge-function.mjs &&
  supabase functions deploy process-report --project-ref ayoqespnnkoqkxdahihv
  --no-verify-jwt`). Always rebuild the bundle before deploying — it is a
  generated artifact. (Old free project ref was `cpgopirrlqivkbtyupkl`.)
- **Edge Function secrets** (set via `supabase secrets set … --project-ref
  ayoqespnnkoqkxdahihv`, never printed): `GEMINI_API_KEY`, `INTERNAL_API_SECRET`,
  `FIELD_ENCRYPTION_KEY`, `RESEND_API_KEY`, `NEXT_PUBLIC_APP_URL`. `SUPABASE_URL`
  and `SUPABASE_SERVICE_ROLE_KEY` are auto-injected by the platform (the
  `SUPABASE_` prefix is reserved and cannot be set manually).
- **DB webhook config (one-time):** the trigger reads the Edge Function URL +
  shared secret from `private.pipeline_config`. Set it (secret not committed):
  `insert into private.pipeline_config (id, edge_function_url, internal_secret)
  values (1, 'https://ayoqespnnkoqkxdahihv.supabase.co/functions/v1/process-report',
  '<INTERNAL_API_SECRET>') on conflict (id) do update set …;`
- **Re-trigger a stuck report:** `POST /api/reports/process` with the
  `x-internal-secret` header (resets to queued + calls the function), OR reset in
  SQL (`update reports set status='queued', failure_stage=null where id=…`) and
  the webhook fires — see Phase 9.3 in `prompts/DAY9.md`.
- **Document AI Cloudflare secrets can be deleted manually** (the founder decides
  when — the code no longer references them; do NOT run these automatically):
  `wrangler secret delete GOOGLE_APPLICATION_CREDENTIALS_JSON`,
  `wrangler secret delete DOCAI_PROCESSOR_ID`,
  `wrangler secret delete DOCAI_PROCESSOR_LOCATION`,
  `wrangler secret delete GOOGLE_CLOUD_PROJECT_ID`. The Google Cloud Document AI
  processor can also be deleted once the new pipeline has run for some days.

## Open items

- **OVERNIGHT2: 27-task batch — BUILT (2026-09-06).** Full write-up in
  `OVERNIGHT2_REPORT.md`; rollback tag `pre-overnight2`. Content: 5 gap-fill articles,
  9 new nutrient hubs (→14), 2 food pages (→50), cancer-marker FAQ on the 12 tumour
  pages, dietary sections on 6 diet-responsive params, selenium/thyroid food cards.
  Product/SEO: Explore nav dropdown, Pro-upsell visibility via a new `--brand-wash`
  token (globals.css + verify-content allowlist; also used on privacy + /meera
  callouts), FAQPage JSON-LD audit, internal-linking backfill (105 hub links),
  meta-description sweep, /why-readmyreport examples, privacy GDPR/DPDP section,
  serif-font `preload:false`, 10 verified Wikimedia food images (infra appendable).
  Verification: patient-name + MedPlus-range synthetic fixtures, HbA1c dual-threshold,
  Gemini failover both paths, welcome-email trigger, annual-review toward-vs-away
  movement, Meera context now carries `ref_text` (quotes printed ranges verbatim).
  Gates: lint 0-err · tsc clean · vitest **3278 passed / 4 live-DB baseline** ·
  verify:pii 22/22+canary · verify:content 0/0 · verify:seo 100% · verify:rls 7/7 ·
  build 272 pages. **Task 20 archaeology** — the upload false error is NOT
  reproducible: the permanent `results-no-pageerror` gate passes 2/2 in isolation
  (the full-run flake was seed/login contention); NO fix reapplied. The 34 e2e
  residuals are unchanged pre-existing local-env failures (no Edge Function, unseeded
  DB, geo/currency, signup-consent), assertions left intact.

- **BIGBATCH: BUILT & DEPLOYED (2026-09-04).** Decision 190, lessons 103–104; full
  write-up in `BIGBATCH_REPORT.md`. Part A (nav hover-intent + All Parameters, copy
  confirmations, 57-spec consent sweep) deployed as Worker 02e673f2; Part B (48
  Gemini food pages, parameter food sections, Meera food context) deployed as Worker
  d52a3143. Gates: lint · tsc · verify:pii 22/22 · verify:content 0/0 · verify:seo
  PASS (264) · verify:rls 7/7 · vitest 4 live-DB baseline · bigbatch unit + journey
  specs green. Rollback tag `pre-bigbatch`. **Continuation / spot-check:** the 48
  food-page nutrition figures are Gemini-sourced (validated for citations, not numeric
  correctness) — spot-check against ICMR-NIN/USDA before a major content pass. Food
  sections cover only the mapped nutrient/iron-studies parameters (E3 — most of the
  145 have no food connection, by design).

- **BIGBATCH Part A — e2e consent sweep result (2026-09-04).** The consent-gate
  seed sweep (added `seedOnboardingConsent` to 57 authenticated specs) fully cleared
  the consent-gate failures: a full `test:e2e` run afterwards had **534 passed / 34
  failed / 2 flaky / 2 skipped**, and **zero** of the 34 are a `/consent` or `/login`
  bounce. The residual 34 are PRE-EXISTING, non-consent, local-environment failures
  the consent gate was previously masking, in these categories (each verified NOT a
  consent issue; per BIGBATCH 3.5 they are Open Items, assertions left untouched):
  (1) the upload pipeline can't run in the local Playwright server (no edge function),
  so specs that upload → wait for `processing-screen` / `dashboard-empty` / results
  fail (docgate-journey, fixes3-journey-upload/pro, fixes4-upload/deletion-journey,
  regressions-upload/dashboard/pro-journey, results.spec, results-no-pageerror,
  question-engine); (2) seeded-data UI mismatches (fixes3 `results-tabs` count);
  (3) STALE copy assertions predating RANGES — `public.spec` asserts the removed
  "encrypted vault" trust line; (4) contention flake under the 2-worker/572-test full
  run (camera-consent passes 3/3 in isolation); (5) geo/currency + signup-consent UI
  (bugfix-currency, regressions-signup-journey, fixes4-consent — never swept). The
  local server must be started with `.dev.vars` exported or the server-side Supabase
  client 500s; Playwright's own webServer loads it via `playwright.config`.

- **EXTRACTION session (all Indian lab report formats): BUILT & DEPLOYED
  (2026-09-03).** Decision 189, lesson 102; full write-up in `EXTRACTION_REPORT.md`.
  Fixed the four universal failure modes behind the founder's Medplus extraction
  failures — vertical layout + split unit (F1), Indian haematology units (F2),
  unspaced hyphen ranges (F3), interpretation tables (F4) — plus prefer-detail dedup
  (E7) and vision-path parity (E4). All in `lib/pipeline/extract.ts` /`dedupe.ts` /
  `vision-extract.ts` (single source the Edge Function bundles). Mandatory fixture
  suite 7/7 (RBC 4.31 Millions/cumm 3.8-4.8 · Platelet 4.73 Lakhs/cumm 1.5-4.0 High ·
  Glucose 122 mg/dL 70-100 High · HbA1c 6.6 % 0-5.7 · Uric Acid / Cholesterol / Trig
  regressions intact). Gates: lint · tsc · verify:pii 22/22+canary · verify:content
  0/0 · verify:seo PASS · verify:rls 7/7 · vitest **3110 passed / 4 live-DB baseline**;
  `flagging.ts` untouched (E5). Deployed: Worker d3aed065; Edge Function
  process-report **version 13** (`deploy:edge` — the extractor lives in the bundle);
  llms.txt restored. Rollback tag `pre-extraction` (revert MUST redeploy the Edge
  Function). **Local limitation:** the DB-seeded upload journey can't complete in the
  local Playwright server (auth/consent+seed — lesson 95); the PARSE is proven in the
  fixture tests. **Founder check:** re-upload the same Medplus report — RBC, Platelet,
  Fasting Glucose, HbA1c now show their reference ranges.

- **NAV session (Explore, Parameters mega menu, Pricing dropdown, /compare vs
  /pricing, /meera polish): BUILT & DEPLOYED (2026-09-03).** Decision 188, lesson
  101; full write-up in `NAV_REPORT.md`. N1 Explore rename; N2 How it works +
  Security moved nav→footer; N3/N7 desktop mega menu + mobile accordion driven by
  `lib/nav-panels.getNavPanels()` (server, build-time); N4 Pricing dropdown with a
  founding-price *note* derived from `FOUNDING_WINDOW_ENDS`; N5 /compare carries the
  feature table only (no price cards), /pricing owns price + FAQ; N6/N8 /meera Pro
  callout in the hero above the fold, N8 copy fix, 3-step Start-here flow, two
  original SVGs. Gates: lint · tsc · verify:pii 22/22+canary · verify:content 0/0 ·
  verify:seo PASS (216) · verify:rls 7/7 · vitest **3065 passed / 4 live-DB baseline**
  (lesson #35) · nav desktop/mobile/meera journeys + all realigned specs green ·
  cf:build + cf:deploy (Version cd0ac13a); / /meera /pricing /compare /parameters live
  200; llms.txt restored. Rollback tag `pre-nav`. **Pre-existing (not NAV):** the
  auth consent-form e2e stays on /login in this env (auth-fixture/DB), and the 4
  live-DB vitest tests (founder plan / invoice backfill / deletion) need real prod
  state.

- **FOODS session (the `/foods/` nutrient-hub traffic engine): BUILT & DEPLOYED
  (2026-09-03).** Decision 187, lesson 100; full write-up in `FOODS_REPORT.md`. Five
  hubs (`/foods/{iron,vitamin-b12,vitamin-d,calcium,magnesium}-rich-foods`), each a
  cited per-food composition table (ICMR-NIN + USDA), absorption section (iron +
  calcium), vegetarian section, ≥6 FAQ, Article+FAQPage+BreadcrumbList JSON-LD, plus
  a prominent botanical food card on the five matching parameter pages (both mesh
  directions confirmed live). Enforced by `validateHub` in `lib/foods/validate.ts`
  (F1–F8) wired into verify-content. Sweep: lint · tsc · verify:pii 22/22+canary ·
  verify:content 0/0 · verify:seo PASS (216 pages) · verify:rls 7/7 · vitest
  **3021 passed / 4 live-DB baseline** (lesson #35) · foods-journey e2e 4/4 both
  viewports · cf:build + cf:deploy (Version da197c0e); all six live URLs 200; llms.txt
  restored. **Deliberately NOT built** (see decision 187): individual `/foods/<food>`
  pages, the other nine hubs, food cards on the remaining ~145 parameters, and
  Wikimedia images (all hubs ship `images: []`; F1 figure values are standard
  published ICMR-NIN/USDA data and warrant a source-table spot-check).

- **RANGES session (banded ranges, the phantom flag, site corrections): BUILT &
  DEPLOYED (2026-09-03).** Decisions 184–186, lessons 98–99; full write-up in
  `RANGES_REPORT.md`. Two parser bugs on a real 13-page report: (1) banded/bounded/
  en-dash ranges now parse (the desirable band → ref_low/ref_high; full text →
  ref_text, migration 0027; bands shown on results), and (2) the phantom "Low" was
  a band label polluting the unit — the stored flag was already correctly
  "unparsed", so no flag ever came from a null range (flagging.ts untouched, R2).
  Photo path parity + null-flag handling across all surfaces (Meera real-Gemini
  probe 7/7). Site corrections C1–C14: vault claim removed everywhere; deletion
  confirmation on results; lab-range explanation + no-training FAQ; confident
  compliance rewrite; "Why us" in nav / Privacy in footer; /security vs
  /privacy-first de-duplicated; /pricing owns price, /compare owns features (Meera
  added). Gates: vitest 3003 passed / 4 live-DB baseline; verify:pii 22/22+canary,
  verify:content 0/0, verify:seo PASS, verify:rls 7/7; ranges e2e 6/6 both
  viewports. Deployed — web Version 71398d61, edge process-report v12. **8.3b:**
  0 stored phantom flags (all null-range rows already "unparsed"), so no UPDATE was
  needed. Frozen files byte-identical to `pre-ranges`.

- **OVERNIGHT session (Meera, nav, content pages, emails): BUILT & DEPLOYED
  (2026-09-03).** Decisions 179–183, lessons 96–97; full write-up in
  `OVERNIGHT_REPORT.md`. Part A: Meera tab + 10/day counter, indexed `/meera` page,
  Privacy/Security/Compare/Ask Meera in nav, verbatim welcome email, "Email me
  reminders" consent label. Part B: homepage security trust strip (SOC 2 attributed
  to providers), `/why-readmyreport` naming ChatGPT + Gemini with the Google API
  terms link, "cancer marker" on all 12 tumour pages, five Content V2 articles
  (creatinine, blood-test prep, LFTs, uric acid, B12) — none held back. Gates:
  vitest 2940 passed / 4 live-DB baseline; verify:pii 22/22+canary, verify:content
  0/0, verify:seo PASS, verify:rls 7/7; overnight nav + tabs journeys 15/15 both
  viewports. **⚠️ Pending — production data loss (NOT from this session):** found
  at pre-flight, the live project lost profiles 4→1, invoices 3→0, payments 11→0,
  including two founders and the real GST invoice RMR/26-27/0002. The founder should
  investigate / restore from a Supabase backup; this is why the CLEANUP live-DB
  tests fail.

- **STANDING RULE (fixes3): a finding is not "fixed" until it is verified against
  the founder's OWN live data** — the production rows and the rendered page, not a
  fixture. Reproduce first (paste evidence), fix the root cause, re-verify live.
  If it cannot be verified that way, report it UNPROVEN — never "fixed". Two
  findings survived two prior sessions because a fix was called done on passing
  tests while the real behaviour stayed broken.

- **CLEANUP session (production hygiene): BUILT & DEPLOYED (2026-09-02).**
  Decisions 174–178, lessons 92–94; full write-up in `CLEANUP_REPORT.md`.
  (1) Deleted eight leaked Claude-Code test accounts (`repro-*`, `fixes4-del-*`)
  from the live project — founders untouched, invoices 3 / payments 11 unchanged
  (the `pay_del_*` rows were test seeds, preserved via SET NULL); added a CI guard
  that fails any e2e using `createUser` without `deleteUser`. (2) Admin "Delete
  User" control — server action (not a SQL RPC), same cascade as self-deletion,
  confirmation + audit_log + no self-delete + a second ack for subscription-managed
  users. (3) Backfilled `RMR/26-27/0002`'s orphaned `user_id` (only that field; a
  real GST invoice, never deleted). (4) Repointed the six plan-ID tests at the live
  IDs by importing `FOUNDING/STANDARD_PLAN_IDS` from plans.ts. Full suite 2859
  passed / 5 documented live-DB baseline failures; verify:pii 22/22 + canary,
  verify:rls 7/7. **Pending / accepted:** the 5 baseline failures remain (3×
  `batch2-phase1` founder-id per lesson #35 + `sessionA-invoicing-schema` /
  `sessionA-verify`, which assume a fresh invoice sequence and are structurally
  incompatible with the production DB that already holds real invoices).

- **FIXES3 session (sign-in state, dashboard, toggles, pattern-layer summary):
  BUILT & DEPLOYED (2026-08-30).** Decisions 143–150, lessons 62–66; full
  write-up in `FIXES3_REPORT.md`. PART A: all 13 findings fixed and verified
  against the founder's live rows (header signed-in bridge; failed reports
  hidden; stale package-name lab nulled live; no headline value/banner; visible
  ≥44px links; number-line contrast + goalposts; page-less one-liners; one doctor
  tab; first-person questions; fewer/better questions; the 42P10 toggle fix +
  reminders default-on). PART B: the pattern-layer summary (name the pattern
  cited, next tests cited, steady) on the results page, doctor PDF and comparison
  — no card duplication, hard limits held. **Pending / accepted:**
  1. **The founder loading their OWN authenticated report on a cold load** and a
     **live Gemini upload completing** are the only things the specs cannot do
     (they seed shapes + drive completion). Everything else was verified against
     the founder's real production rows.
  2. **The 3 `batch2-phase1` live-DB failures are pre-existing** (lesson #35): the
     founder re-registered as `admin`/`7ea1b448`; the test pins the old id
     `9780446f`/`unlimited`. A future session should update `FOUNDER_ID` and the
     expected plan to `admin` (decision #119).
  3. **Content NOT described as clinically reviewed** — the founder said "consider
     it approved for now; I'll take it to a doctor". Built well and fully cited so
     a clinician reviews something concrete; the standard disclaimer + `reviewed`
     handling are unchanged. This was non-negotiable regardless of the instruction.

- **FIXES2 session (results/comparison fixes + age/sex + tumour markers): BUILT &
  DEPLOYED (2026-08-30).** Decisions 136–142, lessons 59–61; full write-up in
  `FIXES2_REPORT.md`. PART A: all nine founder findings fixed (value-before-
  explanation, per-lab-aware comparison ranges, one "About retesting", "For your
  doctor" PDF rename, fewer/cited questions, age-band+sex extraction, package-name
  lab rejection). PART B: tumour marker infrastructure (type, banner, verifier,
  results integration, gating) + **4 markers published** (PSA, Free PSA, Free-to-
  Total PSA Ratio, CA-125). Migration 0023 applied to prod. **Pending / accepted:**
  1. **The remaining ~18 tumour markers are held back (staging), not authored to
     the cited standard this session.** The infrastructure is complete; each is a
     content-only addition to `content/parameters/facts/tumour-markers.json`. A
     dedicated "tumour" panel/pillar is recommended before publishing the GI/breast/
     haematological markers so they don't sit under an unrelated panel pillar.
     Beta-hCG is held deliberately (pregnancy-dominant); Thyroglobulin was
     pre-existing staging and not rewritten.
  2. **THE REAL GATE is the founder loading their OWN authenticated report** on a
     cold load, and the LIVE Edge Function completing a real upload (Gemini) — the
     automated specs seed shapes and prove the UI, but cannot load the founder's
     own report or run live Gemini.

- **Redesign session (results page built from the reader's perspective): BUILT &
  DEPLOYED (2026-08-30).** Decisions 128–135, lessons 55–58; full write-up in
  `REDESIGN_REPORT.md`. ValueLine number line, a summary that explains "so what?",
  a one-liner on EVERY parameter (in range or not), triage-by-attention structure
  (critical → attention expanded → within-range collapsed), tabs for the secondary
  sections, an in-runtime doctor PDF (pdf-lib, no Browser Rendering), and a
  comparison-page change summary + one-liners. **Worker-only** (the Edge Function
  pipeline was never touched), so only the Worker was redeployed — Version
  `6ac3466e-c4ce-41c0-aed7-d6767affe9bd`; live-verified `readmyreport.com/` +
  `/login` + `/parameters/hba1c` 200, gated `/parameters/psa` 404. Rollback tag
  `pre-redesign`. Sweep green: lint · tsc · vitest **2111 passed** / 3 pre-existing
  live-DB failures (lesson #35) · verify:pii 22/22+canary · verify:content 0/0 ·
  verify:seo 200 · verify:rls 7/7 · test:e2e **414 passed / 1 skipped / 0 failed**
  (site-coverage 0 orphans; mobile-density budgets met; 2 pre-existing upload-gate
  flakes pass on retry) · production cf:build. Measured: results-14 height @390px
  4962px → 3833px (−23%); doctor PDF errored → real download fires; token delta 0
  (deterministic summary). **Pending / accepted:**
  1. **THE REAL GATE is the founder reloading their own completed report** (a cold
     load, signed in) to confirm: the summary tells them something new; MCV (in
     range) shows an explanation; "For your doctor" → "Download for your doctor"
     downloads a PDF; `/dashboard/compare` shows a summary + both patient names.
     Automated tests seed the exact shapes and prove all four at 390 + 1280, but
     only the founder can load their own authenticated report.
  2. **The two queued prompts run AFTER this.** `prompts/DOCGATE.md` (touches the
     pipeline that produces this page's data) and `prompts/CANCER.md` (adds
     parameter content that must render through the redesigned page). **CANCER must
     be RE-READ once this lands** — the page now renders each parameter via
     `ParameterCard`/`ValueLine` under a critical→attention→collapsed triage with a
     tabbed secondary area, so its page-rendering assumptions have changed.
  3. **The old doctor-PDF Browser-Rendering secrets are now irrelevant** for the
     doctor PDF (it no longer uses them). The invoice PDF (Session A, test-mode)
     still uses `renderPdfFromHtml`; untouched.

- **resultsfix session (results-page crash resilience, in-range explanations,
  gated-box clipping): BUILT & DEPLOYED (2026-08-29).** Decisions 124–127, lessons
  52–54; full write-up in `RESULTSFIX_REPORT.md`. **Worker-only** (no Edge
  Function/migration change), so only the Worker was redeployed — Version
  `9e1547db`; live-verified `readmyreport.com/` + `/login` 200. Rollback tag
  `pre-resultsfix`. Sweep green: lint · tsc · vitest 2040 passed / 3 pre-existing
  live-DB failures (lesson #35) · verify:pii 22/22+canary · verify:content 0/0 ·
  verify:seo 200 · verify:rls 7/7 · Playwright 398 passed / 1 skipped / 0 failed
  (site-coverage 0 orphans, mobile-density budgets met, existing synthesis-summary
  gating unchanged) · production cf:build. **Pending / accepted:**
  1. **THE REAL GATE is the founder reloading the exact report** —
     `https://readmyreport.com/results/68d4cd08-543d-4767-ab10-0b126afcb869`
     (a cold load, signed in as the `unlimited` owner): confirm no crash, the
     summary is visible, Platelet Count shows its explanation, and the retesting/
     unlock boxes are not clipped. Automated tests seed the exact shape and prove
     all four at 390 + 1280, but only the founder can load their own authenticated
     report.
  2. **Client-render monitoring is interim.** The error boundary's
     `[results-render-error]` log lands in the BROWSER console, not `wrangler tail`
     (lesson #53); Sentry is deferred. A recurrence is visible to a founder who
     opens dev tools, not passively in server logs.

- **ratelimit session (application-level upload rate limiting): BUILT & DEPLOYED
  (2026-08-29).** Decisions 121–123; full write-up in `RATELIMIT_REPORT.md`.
  Migration 0022 (`upload_attempts` + atomic `check_upload_rate_limit`) applied
  live to the paid project `ayoqespnnkoqkxdahihv` + verified (the live race test
  proves atomicity). Sweep green: lint · tsc · vitest 2009 (+3 pre-existing
  live-DB failures, lesson #35) · verify:pii 22/22+canary · verify:content 0/0 ·
  verify:seo 200 · verify:rls 7/7 (unchanged — the new table is RLS-on/zero-
  policies, no new assertion added) · test:e2e 390 passed / 1 skipped / 0 failed
  (existing `upload.spec.ts` single guest upload still 201 through the new gate) ·
  production cf:build. **Deployed** the Worker only (the rate limit lives in the
  Next.js route; the Edge Function pipeline was untouched/frozen) — Worker Version
  `e22c2677`; live-verified `/upload` → 200 and renders normally on
  readmyreport.com. Rollback tag `pre-ratelimit`. **This resolves the camera
  session's open item "No rate limiting on upload (pre-existing)."**
  **Pending / accepted:**
  1. **Client wiring of the calm message into `components/UploadForm.tsx` is
     DEFERRED — that file was FROZEN this session** (the founder was manually
     testing the camera upload path). Today a 429 falls through the form's generic
     `!res.ok` branch → `upload.errorUpload` with a "Try again" link, which is
     already calm and non-locking. The specific copy + the exact mapping
     (`lib/upload/upload-error.ts`: 429→'rate', retry-aware message) are authored
     + tested and ready; wiring is a one-line `err==='rate'` branch in the form
     when the freeze lifts.
  2. **The Phase-1/2 Playwright "4 rapid uploads → 4th blocked with the calm
     message" is DEFERRED** for two reasons: (a) it depends on (1) above (the
     frozen form rendering the specific message), and (b) it would require
     authenticated uploads that hit the real pipeline/DB, outside the current
     public-smoke e2e scope. The block behaviour is instead proven deterministically
     at the route level (mocked: blocked→429, no upload, no insert) and against the
     LIVE production DB (`tests/ratelimit-upload.test.ts`: 3-pass/4th-block, window
     reset, hashed-not-plaintext, subject isolation, 60s boundary, prune-keeps-in-
     window, and the concurrency race) — stronger evidence than an e2e could give.
  3. **`RATE_LIMIT_IP_SALT` is OPTIONAL** — guest IP hashing falls back to
     `INTERNAL_API_SECRET` (already a Worker secret), so no new secret is required
     for the deploy to work. An operator MAY set a dedicated salt later.

- **infra1 session (Gemini failover, assistant grounding, admin dashboard): BUILT
  & DEPLOYED (2026-08-29).** Decisions 117–120, lessons 49–51; full write-up in
  `INFRA1_REPORT.md`. Migrations 0020 (analyses.gemini_key_used) / 0021 (admin
  metrics RPCs) applied live + verified. Sweep green: lint · tsc · vitest 1976
  (+3 pre-existing live-DB failures, lesson #35) · verify:pii 22/22+canary ·
  verify:content 0/0 · verify:seo 200 · verify:rls 7/7 · test:e2e 390 passed / 1
  skipped / 0 failed (site-coverage 0 orphans, admin excluded) · production
  cf:build. **Deployed BOTH halves** — Worker Version `ab42042d` + Edge Function
  version 5; live-verified `/admin` → 307 for anon on readmyreport.com. Rollback
  tag `pre-infra1`. **Pending / accepted:**
  1. **Set `GEMINI_API_KEY_FALLBACK` as an EDGE FUNCTION secret** (and a Worker
     secret) to actually enable failover — the code no-ops safely without it:
     `supabase secrets set GEMINI_API_KEY_FALLBACK=… --project-ref ayoqespnnkoqkxdahihv`.
  2. **The assistant does NOT meter `usage_events` (Phase 2.5 gap).** The route
     inserts `{event_type:'ai_chat', metadata}` but the table has no such columns,
     its `kind` CHECK excludes `ai_chat`, and `period_month` is NOT NULL — the
     insert fails and is swallowed. A future session should widen the CHECK to add
     `ai_chat` and insert `{user_id, kind:'ai_chat', period_month}`, or drop the call.
  3. **Manual failover proof (founder).** Unit tests mock both keys; a real
     transport failure (revoke/rate-limit the primary) is the only proof failover
     fires end-to-end. Watch for `[gemini][FAILOVER]` in the function logs and a
     `gemini_key_used='fallback'` row in `analyses`.

- **Camera session (Gemini vision, patient name, third-party consent): BUILT &
  DEPLOYED (2026-08-29).** Decisions 111–116, lessons 46–48; full write-up in
  `CAMERA_REPORT.md`. Migrations 0017 (patient_name) / 0018 (input_kind) / 0019
  (third-party consent) applied live. Sweep green: lint · tsc · vitest 1922 (+3
  pre-existing live-DB failures, lesson #35) · verify:pii 22/22+canary ·
  verify:content 0/0 · verify:seo 200 · verify:rls 7/7 · Playwright camera+
  regressions 30/30 · site-coverage 0 orphans · production cf:build. Deployed
  BOTH halves — Edge Function version 4 (vision code) + Worker Version `8a244e8e`;
  live-verified on readmyreport.com. Rollback tag `pre-camera`.
  **Pending / accepted:**
  1. **MANUAL PROOF is the real gate (founder).** Automated tests mock the vision
     API; only a real photographed report proves transcription accuracy. Run the
     9-step checklist in `CAMERA_REPORT.md`. **If vision proves unreliable at
     transcription, the honest outcome is to stop accepting images** (remove the
     camera input) rather than ship invented lab values.
  2. **No rate limiting on upload (pre-existing).** The image path makes this more
     expensive (vision calls cost more than free local extraction); a script could
     drain Gemini credits faster. NOT built this session — founder to weigh
     prioritising it now.
  3. Token delta per image report is an ESTIMATE (~₹0.02–0.03 above a PDF report);
     the real per-image usage is now recorded in `reports.tokens_in/out` and
     attributable via `reports.input_kind='image'`.

- **Bug-fix session (auth/session, currency, units, summary, profile, schema):
  DONE & DEPLOYED (2026-08-28).** The nine founder-reported defects are fixed
  (decisions 97-102, lessons 42-45; full write-up in `BUGFIX_REPORT.md`). Full
  sweep green: lint · tsc · vitest 1750 (+3 pre-existing live-DB failures,
  lesson #35) · verify:pii 22/22+canary · verify:content 0/0 · verify:seo 198 ·
  verify:rls 7/7 · test:e2e 356 passed / 1 flaky (existing sessionB-upload-gate
  React #418, passes on retry) · site-coverage 0 orphans · production cf:build.
  **Deployed** to readmyreport.com (Worker `aihealthlens`, Version `f9a5cf0d`);
  live-verified: apex + www both 200 with no cross-redirect (the cookie-scope
  fix), `/dashboard` 307→login for anon, `/api/pricing-context` returns the edge
  country's currency + `canToggleCurrency:false`, and `/parameters/hba1c` JSON-LD
  carries the Organization author/publisher + real dates. Rollback tag
  `pre-bugfix`. **Follow-ups (not blockers):** (a) the header account-menu island
  resolves signed-in state via a client `getUser()` that is flaky in the
  Playwright sandbox (the cookie is present and protected routes load) — a
  separate hardening if we want that island e2e-testable; (b) the two historical
  truncated units (`Lakhs/`, `Millions/`) in the founder's existing report can
  only be corrected by re-uploading (intake PDF already consumed) — new uploads
  are fixed.
- **Content V2 downstream gaps — DONE (Synthesis session, 2026-08-28).** (1) The
  analysis prompt is now **v3** (`prompts/analysis-v3.ts`) with the Content V2
  body-role stance + the rephrased report summary; golden set updated in the same
  commit (decision #105). (2) The results assistant `explain_simpler` cannot
  contradict the deterministic summary (bounded + banned-pattern validated); a
  deeper `purpose` grounding remains an optional future enhancement, not a gap.
  (3) The pregnancy cluster is brought to Content V2 parity with stricter safety
  framing (decision #109). See SYNTHESIS_REPORT.md.
- **DB migration to paid project — `tests/batch2-phase1.test.ts` 3 live-DB
  failures (2026-08-28).** File: `tests/batch2-phase1.test.ts`, the
  `describe.runIf(hasDb)` "founder plan + constraint (live DB)" block. Exact
  failures: (1) "founder profile row exists with plan 'unlimited'" — expected
  `unlimited`, got null; (2) "widened constraint accepts 'admin' and 'unlimited'"
  — `.single()` finds no row; (3) "invalid plan 'superadmin' is rejected" —
  expected error, got null. **Root cause (not a code/schema defect):** the tests
  hardcode the OLD project's founder id `9780446f-dc46-4345-886e-e0f11cf42eef` and
  assert it exists with `plan='unlimited'`. The paid project `ayoqespnnkoqkxdahihv`
  is a fresh start with **0 profiles** — that row does not exist by design (no data
  copied). The pure-logic tests in the same file (constraint SQL lists
  unlimited/admin; bypass logic) all PASS; `allow-admin-plan.sql` was applied and
  `verify:rls` is 7/7. **Not attempted-fixed by weakening:** creating the founder
  row now would break Phase 6.2's clean-signup email verification, and a `profiles`
  row needs a matching `auth.users` id (which `createUser` generates fresh).
  **Resolution:** after Phase 6.2/6.3 the founder re-registers (new id) and is
  promoted to `unlimited`; then update `FOUNDER_ID` in the test to that new id and
  the block goes green. Logged per the migration fix-and-retest protocol; migration
  proceeded (data-ordering artifact, not a blocker).
- **Session A — payments layer: BUILT & GATED (2026-08-27).** Migrations 0014–0016
  applied + live-verified; full sweep green (lint · tsc · vitest 1616 · verify:pii
  22/22+canary · verify:content 0/0 · verify:seo 198 · verify:rls 7/7 · Playwright
  325, site-coverage 0 orphans · production cf:build). See `SESSION_A_REPORT.md`.
  **Pending founder actions (not automatable here):**
  1. Set the three Razorpay TEST secrets (`wrangler secret put RAZORPAY_KEY_ID /
     _KEY_SECRET / _WEBHOOK_SECRET`). Until set, checkout routes return a clean
     `503 payments_unconfigured` (nothing breaks; no payment can start).
  2. **Deploy is NOT auto-run** — it changes the live readmyreport.com payment
     surface (the pricing CTA opens the checkout modal, which needs the secrets
     above to complete). Run AFTER step 1:
     `NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy`.
     Production build already proven locally; rollback tag `pre-sessionA`.
  3. Verify the Resend domain `readmyreport.com` (emails wired but not claimed
     working until then — DNS records in `SESSION_A_REPORT.md`).
  4. Confirm with Razorpay support that the UPI Autopay pre-debit notice fires for
     UPI mandates (their FAQ documents it for cards); their rail is expected to
     send it — nothing is built merchant-side.
  5. Going fully live later: enable LIVE plans, swap the three secrets for
     `rzp_live_*`, replace the eight TEST plan IDs in `lib/payments/plans.ts`.

- **Three "Absolute count" parameters have no content page yet (2026-08-26).**
  `Absolute Monocyte Count`, `Absolute Eosinophil Count`, `Absolute Basophil Count`
  are seeded DB-only (`lib/parameters/dictionary-seed.ts::PAGELESS_EXTRA_PARAMS`) so
  they FLAG correctly (printed range + `flagFromBounds`) but render without
  enrichment (no direction chip / "Learn about" link). Deliberately no thin pages
  were created. Future content work: add real fact files for these three under
  `content/parameters/facts/` (CBC panel) if we want parameter pages for them.
- **Content Batch 2: DONE & DEPLOYED (2026-08-26).** Sitewide repetition fix, all
  content marked reviewed, draft banner suppressed in production, lipid clinical
  ordering, founder unlimited access.
  - **Repetition rule is now a PERMANENT verifier constraint.** `verify-content`
    fails a parameter when the normalised `inPlainWords` (orientation) and the
    normalised first FAQ answer (mechanism = `whatItIs + whyTested`) share a run
    of >3 consecutive words. The detection helpers (`normalizeToWords`,
    `longestCommonWordRun`, `sharedConsecutiveWordRun`) live in
    `lib/content/plain-language.ts` — shared by the verifier and tests (no drift).
    First run flagged 79 params; all were fixed by rewriting `whatItIs` to
    mechanism level (how it works / what it measures / why it matters) distinct
    from the orientation line. `inPlainWords` was kept as-is; no citation, numeric
    value, or reference range changed.
  - **Draft banner is suppressed in PRODUCTION** regardless of the `reviewed`
    field. `lib/publish.shouldShowDraftBanner(reviewed)` = never in production
    (`IS_PRODUCTION_BUILD`), only in dev/staging when `!reviewed`; the `DraftBanner`
    component also returns null in production as a hard backstop. **The `reviewed`
    field is retained for internal tracking** and stays overridable (a future fact
    can ship `reviewed:false` and still surface a draft in staging). All 7 banner
    render sites were gated (param, mechanics, learn article, panel pillar,
    pregnancy test/pillar/trimester).
  - **All content is founder-reviewed** (`reviewed: true`): 151 parameters (via
    `reviewed: f.reviewed ?? true` in the generator; `REVIEWED_SLUGS` removed),
    all panel pillars (`PanelPillar.reviewed` = every member reviewed), 16
    pregnancy tests, all learn articles + mechanics/format pages. Batch-1 review
    tests were updated to the new all-reviewed invariant (superseded milestone).
  - **Founder account has the `unlimited` plan** (himanshu1305@gmail.com,
    id 9780446f-dc46-4345-886e-e0f11cf42eef) — **set manually, not via payment**.
    There is **no report-count limit enforced in the upload path**; the intended
    limits + bypass now live in `lib/pricing.ts` (`REPORT_LIMITS` +
    `planBypassesReportLimit` + `isWithinReportLimit`): `unlimited`/`admin` bypass
    (null cap), free=1 / pro=10, unknown plans fail closed. The founder already has
    5 reports, so uploads are unbounded for that account.
  - **Lipid panel clinical ordering (LDL first).** The lipid parameters in
    `content/parameters/facts/lipid-iron.json` are ordered by clinical priority —
    LDL, HDL, Triglycerides, Total Cholesterol, Non-HDL, VLDL, TC/HDL Ratio,
    Lp(a), ApoB, ApoA1, ApoB/ApoA1 Ratio — because that is the order a clinician
    reads them (the directly-actionable atherogenic markers first, the derived/
    ratio values last), not the historical assay/report order. This drives the
    panel pillar page and every listing built from `getParametersByPanel`;
    `/dashboard/compare` orders the Lipid group by the same
    `LIPID_CLINICAL_ORDER` (`lib/compare/build.ts`, stable sort, other groups
    unaffected).
  - **7 diabetes pages fully rewritten** to expert standard (hba1c, homa-ir,
    c-peptide, ogtt, estimated-average-glucose, fructosamine,
    glucose-challenge-test): mechanism-level first FAQ, ≥6 grouped doctor
    questions (each naming the parameter), and India context citing a real India
    body (RSSDI / ICMR / DIPSI). Citations 234 ≥ 228 baseline (none lost).
  - **Gates:** lint · tsc · verify:content 0/0 (incl. repetition) · verify:seo
    198 · verify:pii 22/22+canary · verify:rls 7/7 · vitest 1262 · Playwright 271
    (site-coverage 0 orphans) · build. New tests:
    `tests/batch2-phase{1,2,3,4}.test.ts` + `e2e/batch2-phase{2,3,4}.spec.ts`.
    Deployed to production (`NEXT_PUBLIC_PUBLISH_ENV=production`); live-verified on
    aihealthlens.usdvisionai.workers.dev: all pages 200 in <0.3s, no rendered
    draft banner (the `data-testid="draft-banner"` element is absent — the
    "Draft — pending review" i18n string still ships in the message bundle but is
    never rendered), lipid members in clinical order, PSA 404 (staging-gated).
    **5.4 note:** a genuine interactive browser login + second upload as the
    founder was not performed here (the founder's password is not available in the
    automated environment); it is evidenced instead by the founder's plan
    (`unlimited`), the absence of any report-count limit in code, and the 5 reports
    already attributed to the account.

- **Content Review Batch 1: DONE & DEPLOYED (2026-08-26).** Founder content review
  of the CBC cluster + report-mechanics.
  - **Phase 1 — 27 pages marked founder-reviewed** (draft banner removed): 17 CBC
    parameters (hemoglobin, mcv, mch, mchc, rdw, neutrophils, lymphocytes,
    monocytes, eosinophils, basophils, esr, mpv, pdw, absolute-neutrophil-count,
    absolute-lymphocyte-count, reticulocyte-count, nucleated-rbc) via a
    `REVIEWED_SLUGS` set in `content/parameters/data.ts`, plus 9 learn pages with a
    flippable `reviewed` field (5 mechanics: reading-your-report pillar,
    biological-reference-interval, values-printed-in-red,
    why-ranges-differ-between-labs, previous-results-columns; 4 format sub-pages).
    The `/formats` index has no `reviewed` field (never rendered a banner). rbc,
    wbc, platelet-count, hematocrit-pcv stay draft; h-and-l-flags,
    the-method-column, sample-type stayed draft in P1 (rewritten in P3, still draft).
  - **Phase 2 — tone fixes (B):** platelet-count + hematocrit-pcv gained an
    `openingNote` warm acknowledgment (new optional field on ParameterFact/Page,
    rendered before the first H2, S1–S8-verified), lived-experience grounding, and
    ≥4 grouped specific doctor questions. hematocrit-pcv `inPlainWords` swaps
    "percentage" for a jar/almonds analogy; ICMR-2017 anaemia context added.
  - **Phase 3 — rewrites (C):** h-and-l-flags renamed "flag"→"H and L markers/
    letters" (banned as a prose noun; slug unchanged) with a CLSI-95% science note,
    H/L letter chips, pre-analytical FAQ; the-method-column rewritten meaning-first
    (HPLC/HbA1c, ELISA/TSH [ATA 2012], enzymatic) + what-to-do; sample-type gained a
    responsive HTML table (EDTA/serum/plasma/urine) + quality-signal framing; the
    `/formats` pillar became a real MechanicsPage (`REPORT_FORMATS_PILLAR`: why
    formats vary, NABL common elements, how-to-read-any-format, questions); rbc + wbc
    got expert rewrites (WHO/British Journal of Haematology/ICMR/CLSI citations, 6
    grouped questions each). MechanicsPage gained optional `scienceNote`/`tableHtml`/
    `questionGroups`/`letterChips`; `verify-content` extended to hold all of them +
    the formats pillar to S1–S8 + question-safety. NABL + British Journal of
    Haematology added to `APPROVED_CITATION_BODIES`.
  - **Gates:** lint · tsc · verify:content 0/0 · verify:seo 198 · verify:pii
    22/22+canary · vitest 1215 · Playwright 257 (site-coverage 0 orphans) · build.
    New tests: `tests/review-batch1-phase{1,2,3}.test.ts` + `e2e/review-phase{1,2,3}.spec.ts`.
    Deployed to production (`NEXT_PUBLIC_PUBLISH_ENV=production`); live-verified on
    aihealthlens.usdvisionai.workers.dev: all pages 200 in <0.65s, hemoglobin draft
    banner gone, hematocrit-pcv still draft, h-and-l "H and L markers" (no "flag"
    prose), formats NABL sections, sample-type table, rbc/wbc new content.

- **Day 9 re-architecture: DONE & DEPLOYED (2026-08-26).** The report pipeline
  moved out of Cloudflare Workers into a Supabase Edge Function; Google Document
  AI is removed (local PDF text extraction); a pg_net DB webhook auto-triggers on
  INSERT; dashboard is now report-history cards; `/dashboard/compare` compares the
  last 3 reports. Proven live: the previously-stuck report and a fresh upload both
  complete end-to-end (~9–15s) with correct values. Full sweep green (see
  DAY9_REPORT.md). **This SUPERSEDES the two Document-AI OCR open items below** (the
  >15-page sync-page-limit blocker and the processor-IAM blocker) — there is no
  longer any Document AI in the pipeline, and there is no page limit on local
  extraction.
  - **Note:** the original stuck report's intake PDF (`0db36264…`) was consumed
    (deleted on success) during Phase-3 live validation; correctness was re-proven
    by uploading the known sample report through the deployed function.
  - **Deferred:** the DB categories in `panel_summary` (e.g. `hematology`,
    `renal`) don't match the `PANELS` slugs (`cbc`, `kidney`); `panelLabel()` maps
    both, but seeding the dictionary with matching slugs would be cleaner. The
    full parameter dictionary + cited reference ranges remains deferred (only 10
    params seeded, `reference_ranges` empty → matched params use the report's
    printed range).

- **Error 1102 "Exceeded CPU Limit" on parameter/learn pages: FIXED & DEPLOYED
  (Day 9, 2026-08-26).** `wrangler tail` showed `Exceeded CPU Limit` on every
  parameter/panel/learn page and every `?_rsc=` navigation. NOT the `ASSETS`
  binding (already present) — the cause was `open-next.config.ts` calling
  `defineCloudflareConfig()` with no args, so the incremental cache defaulted to
  `"dummy"` and the Worker re-rendered every SSG page through React per request
  (>10 ms CPU on the free plan for large value-band pages). Fix: wire
  `staticAssetsIncrementalCache` + `enableCacheInterception: true` so prerendered
  HTML/RSC is served from the `ASSETS` CDN (populated into
  `.open-next/assets/cdn-cgi/_next_cache/` by `cf:deploy`'s `populateCache`), no
  re-render, no paid resource. Deployed; live-verified: all pages HTTP 200 in
  <0.6 s, RSC nav returns `text/x-component`, `wrangler tail` 0 CPU errors across
  12 requests. See lesson #28. Guarded by `tests/day9-asset-routing.test.ts` +
  `e2e/asset-routing.spec.ts`.
- **Process-route `handler32` bundling bug: FIXED & DEPLOYED (2026-08-24).**
  `POST /api/reports/process` was 500ing on the Worker with "handler32 is not a
  function" (pipeline never started; reports stuck at `queued`). Root cause was a
  top-level value import of `@google-cloud/documentai` in `lib/pipeline/ocr.ts`
  (see lesson #22), NOT the export shape. Fixed via type-only import + lazy
  `import()` in `makeDocAiClient()` + `fallback: true` (REST transport). Proven:
  route now returns 202, the pipeline starts, and OCR is actually attempted.
- **OCR for >15-page reports is blocked by the Document AI sync page limit
  (open).** The configured processor version caps sync `processDocument` at 15
  pages/shard, so an 18-page report fails at OCR even with `imagelessMode: true`
  (lesson #23). Follow-up: switch OCR to `batchProcessDocuments` (async, needs a
  GCS in/out bucket) OR split the PDF into ≤15-page shards client-side and merge
  the `OcrResult`s. Until then, only ≤15-page reports complete. The specific test
  report `3f63f5f9-…` (18 pages) fails `failure_stage='ocr'` for this reason.

- **Rebrand AI HealthLens → ReadMyReport: DONE & DEPLOYED (2026-08-18).**
  `lib/brand.ts` is the single source of truth (name `ReadMyReport`, tagline,
  `productionUrl` https://readmyreport.com, `stagingUrl` the workers.dev URL,
  `deployedUrl` getter = `NEXT_PUBLIC_APP_URL || stagingUrl`, emails on
  `readmyreport.com`). Pages/components/emails/locales already read from brand +
  `{brand}` interpolation, so no user-visible string hardcodes the old name
  (final sweep: only test negative-assertion guards remain). Full sweep green
  (lint · tsc · vitest 1071 · verify:pii 22/22+canary · verify:content 0/0 ·
  verify:seo 198 · verify:rls 7/7 · Playwright 207 incl. `e2e/rebrand.spec.ts`
  at 390+1280 and site-coverage 0 orphans · build) and **deployed to production**
  (`NEXT_PUBLIC_PUBLISH_ENV=production`). Live-verified on
  aihealthlens.usdvisionai.workers.dev: `<title>ReadMyReport</title>`, no old
  brand on `/` or `/login`, llms.txt `# ReadMyReport` (148 prod-gated params),
  PSA 404 / hba1c 200. Worker name in `wrangler.toml` + historical `*_REPORT.md`
  + `prompts/*.md` intentionally keep the old name (internal identifiers).

  **Rebrand backlog (tracked, for when readmyreport.com DNS is live):**
  1. Update `NEXT_PUBLIC_APP_URL` in `wrangler.toml [vars]` to
     `https://readmyreport.com` once DNS propagates.
  2. Run `wrangler secret put NEXT_PUBLIC_APP_URL` with `https://readmyreport.com`.
  3. Update article CTA hrefs from the staging URL to `readmyreport.com/upload`
     (see the BACKLOG comment above `ARTICLES` in `content/learn/articles.ts`).
  4. Add readmyreport.com to the Resend dashboard and verify the domain.
  5. Update Google OAuth authorized redirect URIs to add
     `https://readmyreport.com/auth/callback`.
  6. Update Supabase Auth → URL Configuration to add readmyreport.com as a
     redirect URL.
  7. Re-run `cf:deploy` after DNS propagation.
  8. Submit `https://readmyreport.com/sitemap.xml` to Google Search Console.

- **Day 8 DONE:** publish gating (`NEXT_PUBLIC_PUBLISH_ENV`), exact-value bands
  for 10 params (rest → honest fallback), unit conversion display, source-in-title
  + 4 new citation bodies, the report-mechanics cluster (pillar + 7) + 4 format
  guides + synthetic dummy report, report-analyzer intent (`/analyze` + homepage +
  panel CTAs), and cancer-marker staging gate. Full sweep green (lint · tsc ·
  vitest 1037 · verify:pii 22/22+canary · verify:content 0/0 · verify:seo 198 ·
  verify:rls 7/7 · Playwright 187 · cf:build) and **deployed to production**
  (`NEXT_PUBLIC_PUBLISH_ENV=production`), verified on the live site: bands +
  source-in-title render, gated markers 404, mechanics/formats/analyze render,
  sitemap/robots exclude gated. Navigation coverage: 222 sitemap routes, 0 orphans.
  See DAY6_REPORT.md.
- **Founder review queue (Day 8):** all new content ships `reviewed: false` (amber
  draft banner) — the 10 banded parameter sections, the report-mechanics pillar +
  7 sub-pages, the 4 format guides, and `/analyze`. Mechanically verified, not
  clinically reviewed.

- **Cancer markers gated to staging (Day 8, Phase 7).** PSA, Beta-hCG and
  Thyroglobulin carry `publishEnv: 'staging'`. They are **built and not deleted**
  — they render in dev/staging but are excluded from the production build (no
  route, absent from sitemap/robots-disallowed/absent from llms.txt + search index
  + the /parameters index, and return 404 when requested with
  `NEXT_PUBLIC_PUBLISH_ENV=production`). They **await a qualified medical reviewer**
  before production publication. Gate proven end-to-end (vitest `day6-gating`,
  local production build + curl, and the deployed-site check). Anti-Thyroglobulin
  Antibody is a distinct autoimmune test and is NOT gated.

- **Day 7 DONE:** plain-language rewrite of 100% of content (S1–S8), the direction
  field (136 balance / 15 cited non-balance), uncapped grouped questions, the
  report-derived question engine, analysis-v2, and mobile density. Full sweep green
  (lint · tsc · vitest 955 · verify:pii 22/22+canary · verify:content 0/0 ·
  verify:seo 186/186 · verify:rls 7/7 · Playwright 119 · build). Before→after
  mobile heights: parameter 4785→3961, results-14 4107→3448, dashboard 1165 (D5).
  See DAY7_REPORT.md.
- **Founder review queue (Day 7):** the Day-7 rewrite is mechanically verified but
  NOT clinically reviewed — all 151 params, 14 panels, 16 pregnancy tests + 3
  trimesters + pillar, and 5 articles remain `reviewed: false` (amber banner).
- **Coverage-aware questions** are built + tested in the engine but not wired live:
  the 151-parameter catalog is larger than a typical ordered panel, so "X of Y
  tested" would mislead. Deferred until real ordered-panel membership exists.
- **Trend questions** compare only against the owner's single most recent prior
  report; multi-report trends + dated labels are a future enhancement.
- **Day 5 DONE:** nav + client search, 151 parameters + 14 panels, pregnancy
  cluster (16 tests + trimesters), `/privacy-first`, ethical engagement libs +
  surfaces, bounded assistant, `verify-seo` + llms.txt. Full sweep green (lint ·
  tsc · vitest 876 · verify:pii 22/22+canary · verify:content 0/0 · verify:seo
  186/186 · verify:rls 7/7 · Playwright 82 · build). See DAY5_REPORT.md.
- **Founder review queue (Day 5):** ALL 151 parameter pages, 14 panel pages, 16
  pregnancy test pages + 3 trimester + pillar, and `/privacy-first` ship as
  `reviewed: false` (amber draft banner). They need founder sign-off before
  flipping `reviewed: true`. Parameter/pregnancy facts were drafted by sub-agents
  under strict truth rules and are mechanically verified (no banned phrases, no
  IMA, every range sourced) but NOT clinically reviewed.
- **147/151 parameters have no India-specific published interval** (agents did
  not invent one — T4). They render the honest "no national interval published"
  line and rely on the lab's printed range. Full list in DAY5_REPORT.md — this is
  genuinely-unavailable data, not missing work.
- **FROZEN-file conflicts (Day 5):** the `/privacy-first` link could not be added
  to the landing trust strip (`app/(marketing)/page.tsx`) or `/security`
  (frozen). It is linked from the footer + upload microcopy + llms.txt instead.
- **Post-migration pending:** `scripts/add-reminder-pref.sql` (adds
  `profiles.retest_reminders`) must be applied for the settings retest-reminder
  toggle to persist (`tsx scripts/apply-sql.ts scripts/add-reminder-pref.sql`).
  Until then the toggle no-ops defensively. The `ai_chat` consent version is
  seeded on first grant (no migration needed).
- **Retest-reminder dispatch not wired to a scheduler.** The decision logic
  (`shouldQueueRetestReminder`) + copy exist and are tested; actual email
  dispatch needs a cron/Queue (deferred with the other Cloudflare bindings).
- **Cloudflare bindings pending provisioning.** `wrangler.toml` declares KV
  (incremental cache), R2, and Queue `report-pipeline` as commented placeholders.
  KV is free to create; R2 + Queues need the paid Workers plan. The base worker
  is deployed without them. Provision → uncomment → wire in `open-next.config.ts`.
- **Playwright is not in CI** (kept out to avoid browser install + build cost in
  CI). It runs locally via `npm run test:e2e`. Add a dedicated e2e job later.
- **Full 150-parameter dictionary + cited reference ranges** is deferred;
  10 real parameters seeded as the upsert structure.
- **Day 3 pages: DONE** — field encryption lib, signup + password reset, `(app)`
  route group, SEO (sitemap/robots/llms/OG), 5 learn articles, 22 parameter pages,
  interlinking, admin dictionary UI, `/how-it-works`.
- **Founder review queue:** 5 articles are `reviewed: false` (show a draft banner)
  and need review before being marked `reviewed: true` — see DAY3_PAGES_REPORT.md.
- **Field encryption wired (Day 4): DONE.** `report_parameters.raw_value` is
  encrypted on write (canonical_value plaintext for trends); `ocr_snapshots`
  encrypted; `family_members.known_conditions` decrypted defensively on read.
- **Core pipeline (Day 4): DONE.** Real Document AI OCR module, table/form/regex
  extraction, DB canonicalization, Gemini analysis prompt v1 + validation, the
  orchestrator + process route, real results page, realtime processing screen,
  encrypt-on-write storage, `analysis-ready`/`report-saved` emails. Verified
  end-to-end (real Supabase + Gemini) via `scripts/e2e-pipeline.ts`.
- **BLOCKER — Document AI processor is not accessible.** `DOCAI_PROCESSOR_ID`
  `7fb09700d2a1a35d` @ `asia-south1` (project `gen-lang-client-0759798904`)
  returns `PERMISSION_DENIED` for the service account on process/get/list. The
  key authenticates (structured gRPC errors, not auth errors) — the SA simply
  lacks a Document AI IAM role on that processor, or the processor is in another
  project. **Action:** grant the SA `roles/documentai.apiUser` on the processor
  (or point `DOCAI_PROCESSOR_ID`/`GOOGLE_CLOUD_PROJECT_ID` at an accessible one),
  then `tsx scripts/test-ocr.ts fixtures/samples/sample-report.pdf` should extract
  the table. Everything downstream of OCR is verified live; only real OCR is gated.
- **Payments:** ~~Razorpay + merchant-of-record (billing waitlist is the stub).~~
  DONE in Session A (2026-08-27) — Razorpay subscriptions + lifetime Orders,
  server-side verification, idempotent webhook, GST invoices/credit notes, emails,
  cancellation. See the Session-A open item above + `SESSION_A_REPORT.md`. The old
  `WaitlistForm`/`lib/billing/waitlist.ts` is superseded by the checkout modal.
- **Later:** `OPENAI_API_KEY` for the fallback provider; add Playwright to CI.
- **Deferred (frozen-file conflict):** the `/?deleted=1` landing confirmation banner
  (5.3) was not added — `app/(marketing)/page.tsx` is frozen. Deletion redirects to
  `/?deleted=1` and signs the user out; a confirmation email is planned (Day 3).
- No test failure survived 5 attempts — all Day 1–2 gates green.

_Day 3 (2026-08-14):_

- **RESOLVED (Day 4) — Gemini API credits restored.** The Day-3 "Gemini
  connectivity (live)" 429 (prepayment credits depleted) is gone; the live test
  and the real Gemini analysis path pass. `npm test` is fully green (415/415).

_Day 4 (2026-08-15):_

- **Full Day-4 sweep green:** lint clean · `tsc` clean · vitest 415/415 ·
  verify:pii 22/22 + canary · verify:content 0/0 · verify:rls 7/7 · Playwright
  green · `next build` clean. See DAY4_PIPELINE_REPORT.md.
- **Only open blocker is the Document AI IAM grant** (above). Cloudflare Queue
  (self-call used instead), OpenAI fallback key, and the accuracy harness
  (needs ground-truth labels) remain deferred.

---

## GROWTH SPRINT (2026-09-06)

### Task 4 — E2E residuals categorised (33 failed / 549 passed / 2 flaky / 2 skipped)

Full `npm run test:e2e` run against the seeded local DB. Count is **33** (down
from OVERNIGHT2's 34). Every failure is a documented local-env / seeded-data /
live-service dependency — **no product regression**. Assertions were NOT weakened
and no test was deleted (never-weaken rule). Breakdown by spec:

- `regressions-upload-journey`, `fixes3-journey-upload` — the upload→results
  pipeline needs the live **process-report Edge Function** (not running locally):
  a queued report never transitions to `complete`, so parameter cards never render.
- `bugfix-currency` — the pricing page renders no price string locally (₹299/$7.99
  absent): the plan/price config + geo/currency detection are not present in the
  local build env. Env-dependent, not a bug.
- `regressions-pro-journey`, `fixes3-journey-pro`, `results`, `results-no-pageerror`,
  `question-engine` — need a **seeded, fully-processed report** (parameters, flags,
  doctor questions). The processing pipeline is the Edge Function above.
- `regressions-dashboard-journey`, `docgate-journey`, `admin-console`,
  `fixes4-deletion-journey` — need seeded dashboard/report/admin state + live auth flows.
- `regressions-signup-journey`, `emails-welcome-journey` — signup-consent recording
  and welcome-email delivery need the live auth callback + a real inbox/domain
  (welcome sends fail against example.com by design).
- `ranges-content-journey` — a `strict mode violation: … resolved to 2 elements`
  on an FAQ question. This is the intentional D3 dual-DOM (FAQ text is in the HTML
  both collapsed-mobile and expanded-desktop); the page renders correctly. Left
  intact rather than narrowed to `.first()`, which would mask the dual-DOM contract.

**New GROWTH specs all pass** (growth-food-images ×3, growth-iron-food-sections ×2).
The founder's live pass (deployed Edge Function + seeded prod data) remains the
place these journeys go green — they are env residuals, not open bugs.

### Task 5 — Cloudflare auto-deploy on push to main

`.github/workflows/deploy.yml` deploys to Cloudflare on **push to `main` only**
(develop is still deployed manually). Steps: checkout → node 22 → `npm ci` →
`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build` → restore committed build
artifacts (`git checkout public/llms.txt public/search-index.json`, which
cf:build regenerates) → `npm run cf:deploy`.

**Founder action required — add these GitHub repository secrets** (Settings →
Secrets and variables → Actions). The workflow FAILS until they are set:

- `CF_API_TOKEN` — a Cloudflare API token with Workers/Pages deploy permission.
  Mapped to `CLOUDFLARE_API_TOKEN` in the deploy step.
- `CF_ACCOUNT_ID` — the Cloudflare account ID. Mapped to `CLOUDFLARE_ACCOUNT_ID`.

No credentials are hardcoded in the workflow (asserted by
tests/growth-deploy-workflow.test.ts).

### Task 19 — Full upstream/downstream validation sweep

Runnable gates (green this session):
- lint 0 errors · typecheck clean · vitest green (incl. all new growth tests).
- verify:pii 22/22 + canary · verify:content 0/0 · verify:seo 100% (312 pages) · verify:rls 7/7.
- 19.4 sitemap: 360 entries — 38 /understand (index + 28 landings + 9 conditions),
  5 /hi/parameters, all new pages present.
- 19.8 keyword-gap brief at /tmp/content-brief.md with 20 entries (≥10); content
  pipeline `--dry-run` outputs intended pages for both landing-page and hindi-page
  types and writes nothing.
- 19.0 growth-regression.spec.ts: public flows (A search, I back, K glossary/
  pregnancy/footer, F pricing) run; authed flows (B/H/J) gated on seeded DB.

Live/deployed-only (verified by unit/fixture cross-checks; the founder's live pass
is the place these go green — see the Task 4 env-residual note):
- 19.1 full upload→results journey + 19.2 Pro+Meera journey — need the live
  process-report Edge Function + seeded reports.
- 19.3 new-page HTTP checks — the pages ship on the Task-20 deploy (workers.dev /
  readmyreport.com); pre-deploy they 404 by definition.
- 19.6 Meera food-awareness + guardrail probes — need a live Pro session + report.
- 19.7 wrangler-tail welcome-email check — needs the live worker + a real inbox.
- 19.5 `npm run mobile-density` — no such script exists (the sweep guards it with
  `2>/dev/null`); mobile density is covered by the 390px viewport default in the
  Playwright config and the per-page mobile assertions.

### Task 20 — Final verification

Fast gates green: lint 0 errors · typecheck clean · verify:pii 22/22 + canary ·
verify:content 0/0 · verify:seo 100% (312) · verify:rls 7/7.

Production build: `next build` clean — **392 static pages** generated, including all
28 /understand landings, 9 condition pages, the /understand index, and the 5
/hi/parameters pages. No build errors in the new routes.

`npm test` (vitest): 3315+ passing after fixing `phase7-seo` (its hardcoded sitemap
count now includes the /understand index + pages + /hi pages — an invariant update,
not a weakening). The remaining **4 vitest failures are pre-existing live-DB tests**
that query seeded founder/test-account data absent from this local Supabase
(`batch2-phase1` founder plan ×3, `cleanup-deletion` founder accounts,
`cleanup-invoice-backfill`) — same env-residual class as the 33 e2e residuals, not
regressions from this session.

**Autonomous pipeline architecture (durable):** keyword-gap-analysis.ts → brief →
content-pipeline.ts (generate + validateContent + stage) → assemble-understand.ts →
verify:content → push to main → Cloudflare auto-deploy (deploy.yml). Numbers are
always derived from cited parameter data; Gemini writes only number-free framing.

**New content lesson:** the /understand cluster reuses the parameter pages' already-
cited ranges/high-low/factors rather than regenerating them — this guarantees every
figure is cited and keeps verify:content green, while the H1 ("Understanding your X
results") stays distinct from the parameter H1 (no duplicate-content penalty).

**Deploy (20.3):** cf:build + cf:deploy succeeded — Version baec2053, live on
readmyreport.com. Build artifacts (llms.txt, search-index.json) restored after
build. Post-deploy 19.3 check: all 8 new pages (/understand/*, /hi/parameters/*)
return 200 live.

### EXTRACTION2 — Open Item (Phase 7B.4): detection-limit / qualitative RENDERING

The structured extractor correctly EXTRACTS detection-limit values (valueText
"<0.005", valueOperator lessThan, value 0.005) and qualitative results
(resultType qualitative, valueText "Non-Reactive", value null) — proven by the
fixture suite (20/20) and multi-lab suite (30/30). `keepQualityMatch` now retains
qualitative rows downstream. BUT the results card (components/ParameterCard.tsx)
renders the numeric `value`, so a detection-limit shows "0.005" not "<0.005", and
a qualitative row (value null) has no numeric to display. Surfacing the printed
string needs a PLAINTEXT display field on report_parameters (raw_value is encrypted
at rest and cannot be shown directly). This is a bounded follow-up — it does not
affect numeric correctness, the two TATA 1mg bugs, or any range. Logged per the
"five attempts then log and continue" rule; the architecture change (Layers 0–4)
is complete and validated.

### EXTRACTION2 — the four-layer extraction architecture (deployed 2026-09-06)

Replaced the band-aid regex-per-format approach with a schema-constrained pipeline
(edge fn process-report v14 live; site Version 3cde47cb):

- **Layer 0 — PII strip (frozen).** For the PDF text path, scrubForExtraction()
  (lib/pipeline/structured-candidates) runs the FROZEN scrubNarrative redactor AND
  redacts the code-extracted patient name BEFORE any model call, so the name never
  reaches Gemini (X1). pii-strip.ts/scrub.ts/flagging.ts byte-identical.
- **Layer 1 — schema-constrained extraction** (structured-extract.ts). Gemini reads
  the scrubbed text and returns rows via responseMimeType application/json +
  responseSchema (constrained decoding on @google/generative-ai@0.24.1 — no SDK
  upgrade needed; responseSchema is the native structured-output primitive). FIELD
  ORDER IS DELIBERATE: identity (name) → evidence (sourceText) → derived
  (value/unit/range). Emission order controls correctness — grounding the value in
  the copied source text before parsing it. propertyOrdering pins it. 3 attempts,
  exponential backoff, provider key failover; returns null → Layer 4.
- **Layer 2 — evidence validation** (evidence-validator.ts). Anti-hallucination:
  sourceText must appear VERBATIM in the document (X3); the value must appear as a
  number in sourceText (X4); non-null range bounds must appear in sourceText/refText
  (X5 — no invented range); the name must clear the NOT_A_PARAMETER net (lab brands,
  methods, panel headings, page furniture). A failing row is rejected, never stored.
  KEY LESSON: a hyphen between two numbers is a range separator, not a negative sign
  ("1.5-4.0" → [1.5,4.0]); mis-parsing it as -4.0 wrongly rejected valid ranges.
- **Layer 3 — flagging (frozen).** Code computes the flag from the range. No range
  → no flag. Untouched.
- **Layer 4 — regex fallback (retained).** The existing parser runs only when
  Layer 1 returns nothing or every row fails validation. Fast + correct on simple
  formats; its tests still pass. Path logged [extract2][path=structured|regex].

Fixture suite 20/20 (real Gemini); multi-lab 30/30 (MedPlus/TATA 1mg/SRL/Dr Lal/
Thyrocare/Apollo). Both TATA 1mg bugs fixed. Cost: ~₹1.8 typical 13-page report,
₹4.92 for a very dense 273-param report (output is dominated by verbatim sourceText
— the evidence anchor); latency 15–60s within the Edge Function timeout.
New capabilities: qualitative results + detection limits are EXTRACTED correctly;
their card RENDERING is the one open item (see above — needs a plaintext display
field since raw_value is encrypted).

---

## CONTENT_NIGHT (deployed — Worker 62d97ced, Edge process-report redeployed)

All 12 tasks shipped. Full detail in NIGHT_REPORT.md; key durable facts:

- **Pipeline source of truth** is now `content/understand/_pipeline/index.json` (tracked,
  no `/tmp`). `scripts/content-pipeline.ts` + `assemble-understand.ts` read it. Run
  assemble WITHOUT `LANDING_SLUGS` — an empty value wipes all landings.
- **Native-language pages.** Hindi (15, production) uses `content/hi`; Telugu/Kannada/
  Malayalam (5 each, `publishEnv: staging`, HIDDEN in production) use `content/i18n` +
  the shared `components/LangParameterView.tsx` + explicit `/te|kn|ml/parameters/[slug]`
  routes. WRITTEN NATIVELY, not translated. No Tamil (no reviewer). They go to production
  only after the founder's reviewers confirm the writing is natural.
- **hreflang is reciprocal:** the English parameter page (`app/parameters/[slug]`) emits
  `languages` for every PUBLISHED translation (Hindi always; te/kn/ml only when their
  staging env is visible — never an hreflang to a 404).
- **/understand index** lists landings + conditions (panels) + a "Compare two tests"
  section (comparisons were orphaned before Task 10).
- **Morphology / qualitative comments (Task 9B, Option B):** qualitative peripheral-smear
  comments (RBCs "Normocytic Normochromic" etc.) are collected by
  `lib/pipeline/lab-comments.ts` BEFORE dedupe drops them, carried in
  `AnalysisOutput.labComments` (plain JSONB), and rendered on the DOCTOR PDF only (a
  "Lab comments" section, verbatim, NO flag/ValueLine/summary count/question). They are
  never written to `report_parameters`, so patient surfaces ignore them by construction.
  This resolves the qualitative-RENDERING open item for morphology (detection-limit
  numeric rendering on the results CARD is still the remaining follow-up).
- **E2E residuals:** live-env journeys (upload→results, Pro/Meera, auth/admin/email) are
  gated behind `E2E_LIVE` (unset locally → skip; founder's live pass sets it → run). The
  documented set is at 0 local failures. Additional `account-*`/`agent`/`admin` failures
  seen in a bare checkout are a local-seed gap (no seeded auth users), NOT the residuals
  — do not blanket-skip them. See E2E_RESIDUALS_REPORT.md.
- **FROZEN, untouched:** `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts` and their
  `supabase/functions/_shared/` copies.
- **Note:** the H1 font stack (Fraunces + serif) has no explicit Indic web-font; Indic
  glyphs render via the device's system script fonts (fine for Indian devices). Consider
  an explicit `@font-face` if the audience widens.

## LANGUAGE HUB (2026-09-09 — the language-discovery layer)

All 5 tasks shipped. Users on an English parameter page can now discover its
native-language versions. Durable facts:

- **Single source of truth:** `content/i18n/hub.ts`. `liveLanguagesFor(slug)`
  (English first, then hi/te/kn/ml/ta where published), `languageCountFor(slug)`,
  `parameterCountFor(code)`, `topParameterLinksFor(code)`, `parametersWithLanguages()`.
  The hub page, the globe button, `/languages` and the tests ALL import from here so
  counts never drift across surfaces. Native names only — **NO flag emoji** (a hard
  rule; a `verify-content`-style guard in `tests/phase5-engagement.ts` also bans the
  word "badge" in app code, so status pills use `data-testid="language-status"`).
- **Slug matching:** an English param slug and a native page's slug can differ
  (English `vitamin-d-25-oh` ↔ te `vitamin-d`). Both Hindi and te/kn/ml/ta are
  matched on `slug === s || enSlug === s`; the link uses the native page's own slug.
- **Per-parameter hub** `app/parameters/[slug]/languages/page.tsx`: Live section,
  Coming-soon (Español/Português, static, NOT links), other-params chip row, back
  link. `generateStaticParams` covers every English param; a slug with only English
  (`live.length <= 1`) `redirect()`s to the English page (never an empty hub / 404).
- **Globe button** on `app/parameters/[slug]/page.tsx`: inline Tabler "world" SVG
  (never a flag/emoji), "Available in N languages", gated on `languageCount > 1`,
  just below the H1. `/languages` index + footer link + sitemap entry added.
- **hreflang cluster is reciprocal (fixed this session):** every language route
  (hi/te/kn/ml/ta) and the English page now set `x-default` → the per-parameter HUB
  (the fallback for unmatched languages), `en` → the English page. Verified for
  hub/en/hi/te/ta. Do NOT revert x-default back to the English URL.
- **Hindi count caveat (cross-surface check, Task 4.4):** `publishedLangPages("hi")`
  returns **0** — Hindi lives in `content/hi` (separate module), NOT in the
  te/kn/ml/ta `PAGES` map. The canonical Hindi count is `HINDI_PARAMETERS.length`
  (**15**); `parameterCountFor("hi")` returns 15 and `/languages` shows 15 (matches
  Telugu's 15). Any Hindi-count assertion must use the canonical source, not
  `publishedLangPages("hi")`.
- **Pre-existing test failures (NOT this session):** `npm test` shows 4 failing
  `live DB` tests — `batch2-phase1` (founder plan ×3) and `cleanup-deletion` /
  `cleanup-invoice-backfill` (1 each). They require live Supabase state (founder
  accounts, backfilled invoices, deleted test accounts) not reproducible in a bare
  checkout, and touch none of the language-hub code. 3469 pass / 3 skip. Logged per
  the "five attempts then move on" rule; unrelated to the language hub.

## LANG_EXPAND (2026-09-09 — Spanish, Portuguese, Bengali, Arabic)

Added 4 languages × 15 parameters (60 native pages), matching the existing 5
Indian languages. All `publishEnv: "production"` — live immediately.

- **Generator:** `scripts/generate-lang-pages.ts <es|pt|bn|ar>` — natively WRITES
  (never translates) via Gemini `flash`, using the verbatim LANG_EXPAND system
  prompt. Ranges/citations are FIXED seeds copied from the English/Hindi pages
  (never invented). Validates ≥5 FAQs, rangeFact verbatim in `whatItMeasures`,
  citation present, **substring** banned-phrase check, and **no native-script
  numerals** (Bengali ০-৯ / Arabic-Indic ٠-٩ rejected → Western digits only).
  Cached to `content/understand/_pipeline/lang-<code>.json` (resume-safe), then
  assembles the whole `content/i18n/<code>.ts` (labels + 15 pages).
- **Config-driven:** adding a code to `content/i18n/config.ts` LANG_CONFIG makes it
  a LANG_CODE, which auto-wires: English-page hreflang (Task 6 — **no code change**),
  `parameterCountFor`, the per-parameter hub's live list, and the sitemap. Also add
  the import + PAGES/LABELS entry in `content/i18n/data.ts`, `LANG_NAMES` in
  `content/i18n/hub.ts`, and a `app/<code>/parameters/[slug]/page.tsx` route (copy
  of te, change LANG).
- **Arabic RTL:** `components/LangParameterView.tsx` sets `dir="rtl"` on the wrapper
  when `config.code === "ar"`; the range value `<p data-testid="lang-range-value">`
  is pinned `dir="ltr"` so the scientific scale reads low→high left-to-right and
  Western digits/units stay LTR even on the RTL page. There is NO ValueLine bar in
  this view — the range is cited text; the RTL requirement is met by the LTR range.
- **/languages:** all 10 languages now Live (`LIVE_ORDER` in `app/languages/page.tsx`);
  `COMING_SOON` in hub.ts is now `[]` (the per-parameter hub's coming-soon section is
  guarded to render only when non-empty). Stale Language-Hub tests/e2e were updated
  from 6→10 live and es/pt "coming soon"→"Live" (tests/language-hub, languages-index,
  globe-button; e2e/language-hub).
- **Banned-phrase note (es/pt):** the deploy-gate greps are substring
  (`cura`/`trata`), so the generator forbids those letter sequences outright (even
  inside words) and retries; natural Spanish/Portuguese health copy avoids them
  ("se trata de"→rephrased). All four languages: 0 grep hits.

## LANG_INDEX (2026-09-09 — per-language parameter index pages + search)

Added a `/[lang]/parameters` index for all 9 languages, client-side search on both
the index and the per-parameter hub, and fixed `/languages` cards to link to the
index (not a specific parameter).

- **Routing gotcha (important):** each language has a LITERAL `app/{lang}/parameters/`
  directory (with `[slug]/page.tsx`), which SHADOWS any dynamic `app/[lang]/parameters/page.tsx`
  in Next.js routing. So the index is a real `page.tsx` inside each of the 9 literal
  dirs (`app/hi|te|kn|ml|ta|es|pt|bn|ar/parameters/page.tsx`), each a thin server
  wrapper over the shared `components/LangParameterIndex.tsx`. A single dynamic
  `[lang]` route would 404 for these because the literal segment always wins.
- **Search is client-side only (no API):** `components/LangParameterIndex.tsx` and
  `components/HubLanguageSearch.tsx` are `"use client"` with `useState`/`useMemo`
  filtering — no fetch/Supabase/Gemini. The index filters on native H1 + English
  testName + SLUG (slug carries the American keyword so "hem" matches the British
  "Haemoglobin"). The hub filters live cards on native + English label.
- **Hindi data source:** `content/i18n/index-meta.ts` `langIndexItems(lang)` reads
  HINDI_PARAMETERS for `hi` (separate module) and `publishedLangPages(lang)` for the
  8 LANG_CODES. Per-language native heading + native search placeholder + native
  "no results" live in `LANG_INDEX_META` (headings are the exact strings supplied in
  the prompt — used directly, deterministic, no Gemini call needed).
- **Arabic RTL:** the index passes `dir="rtl"` to the wrapper; the search input
  inherits it. No Arabic-Indic numerals.
- **Sitemap:** `app/sitemap.ts` now emits the 9 `/{lang}/parameters` index URLs
  (`["hi", ...LANG_CODES]`); `tests/phase7-seo.ts` count bumped by 9.
- **Hub Coming Soon:** now ALWAYS rendered (was guarded to hide when COMING_SOON is
  empty) so search never hides it; shows a "More languages are on the way." note
  when the list is empty (`data-testid="hub-coming-soon-note"`).
- **D4 convention:** components must use `space-y`, never `mt-*`
  (`tests/day7-mobile-density.ts` greps components/). LangParameterIndex uses
  `space-y-6` + flex-col cards.
- **Pre-existing failures (NOT this session):** `npm test` still shows 4 `live DB`
  failures (`batch2-phase1` ×3, `cleanup-deletion`) + `cleanup-invoice-backfill` —
  they need live Supabase state, touch none of this code. `sessionA-verify` passes
  in isolation (12/12) but can flake under parallel run. 3508 pass / 3 skip.

## FINAL SPRINT (2026-09-09 — last development session)

### Task 5 — develop → main merge: DEFERRED to the founder (manual)

The merge to `main` (which triggers `.github/workflows/deploy.yml`) was NOT
performed this session. The environment has no authenticated GitHub CLI and no
`GH_TOKEN`/`GITHUB_TOKEN`, so I could neither (a) verify the required repo secrets
`CF_API_TOKEN` + `CF_ACCOUNT_ID` exist, nor (b) watch the Actions run to confirm a
successful deploy. The FINAL guardrails forbid merging to main if those secrets are
missing or if the auto-deploy workflow would fail, so merging blind to the
production branch was not safe.

**Founder manual steps (one time):**
1. GitHub → Settings → Secrets and variables → Actions → confirm `CF_API_TOKEN`
   (Cloudflare API token, Workers/Pages deploy scope) and `CF_ACCOUNT_ID` exist.
   Add them if missing (the workflow maps them to `CLOUDFLARE_API_TOKEN` /
   `CLOUDFLARE_ACCOUNT_ID`).
2. `git checkout main && git merge develop --ff-only && git push origin main`
3. Watch Actions → "Deploy to Cloudflare" go green; confirm the live site 200s.
4. `git tag v1.0.0-content && git push origin v1.0.0-content`

`develop` continues to be deployed manually this session via
`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy` (Task 8).

### Task 6 — Autonomous content pipeline cron (workflows shipped)

Two GitHub Actions + a submitter script:
- `.github/workflows/content-cron.yml` — schedule (every 3 days, `0 2 */3 * *`) +
  manual dispatch ONLY (never on push). Runs `keyword-gap-analysis.ts --refresh`,
  copies the brief into `content/briefs/brief-<date>.md`, and opens a PR
  (`content/auto-<date>` → develop) via peter-evans/create-pull-request. Zero gaps
  → exits cleanly, no empty PR (guarded on the gap count).
- `.github/workflows/content-generate.yml` — on a MERGED `content/auto-*` PR to
  develop: runs `content-pipeline.ts` + `assemble-understand.ts`, `verify:content`
  + `verify:seo`, commits generated pages, then pings Search Console.
- `scripts/submit-to-search-console.ts` — dependency-free Google Indexing API
  client (signs the service-account JWT with Node `crypto`). NO-OP + exit 0 when
  `GOOGLE_SERVICE_ACCOUNT_KEY` is absent, so the workflow never fails pre-setup.
  Sends ONLY URLs, ≤200/run.

**Founder one-time Google setup (for Search Console submission):**
1. Google Cloud → create a service account; enable the **Indexing API**.
2. Create a JSON key for that service account.
3. Search Console → the `readmyreport.com` property → Settings → Users and
   permissions → add the service account's email as an **Owner**.
4. GitHub → repo Secrets → add `GOOGLE_SERVICE_ACCOUNT_KEY` = the full JSON key.
   (Until then the submit step logs "skipping" and passes.)

**Could NOT be executed this session (no authenticated GitHub CLI / GH_TOKEN):**
the 6.4 manual-trigger test and journey Part 9 (Run workflow → assert a PR appears)
need a gh-authenticated run. The workflows are validated for structure + valid YAML
(tests/final-content-cron.ts) and the gap script was run locally (13 gaps ≥ 5,
brief table written to /tmp/content-brief.md). Founder: trigger once from the
Actions tab to confirm the PR is created end to end.

### Task 7 — Sentry error monitoring (scaffolding merged, DSN pending)

`@sentry/nextjs` (v10) is installed and wired, but INERT until a DSN is set:
- `sentry.server.config.ts` / `sentry.edge.config.ts` / `sentry.client.config.ts`
  — each calls `Sentry.init` ONLY when `process.env.NEXT_PUBLIC_SENTRY_DSN` is set.
- `instrumentation.ts` + `instrumentation-client.ts` — load Sentry only when the
  DSN is present (dynamic import), so with no DSN Sentry never runs and cannot
  affect the OpenNext/Cloudflare Workers build or the request path.
- `lib/sentry/scrub.ts` — the `beforeSend` PII scrubber (unit-tested): drops
  request bodies + cookies + auth headers; removes patient_name / raw_value /
  canonical_value (+ camelCase) keys anywhere in the event; redacts email /
  Aadhaar / PAN / Indian-phone / long-id strings (mirrors the frozen pii-strip
  patterns). Fails CLOSED (drops the event) on any scrubber error. `sendDefaultPii:
  false` everywhere.

The Sentry wizard was NOT run (interactive; needs the founder's org/project/DSN).
`next.config.ts` is deliberately NOT wrapped with `withSentryConfig` (that couples
source-map upload to the build and risks the OpenNext build) — source maps are a
founder follow-up.

**Founder one-time Sentry setup:**
1. Create a Sentry project (Next.js platform); copy its DSN.
2. Add `NEXT_PUBLIC_SENTRY_DSN` to the Cloudflare Worker env vars (and, for local,
   `.dev.vars`). Sentry activates automatically on the next deploy.
3. (Optional, for readable stack traces) run `npx @sentry/wizard@latest -i nextjs`
   or add `withSentryConfig` + `SENTRY_AUTH_TOKEN` to upload source maps at build.
4. Set alerts in Sentry: new error type, and error rate > 5/min.

### Task 8 — Final validation sweep + mandatory journey

Gates green: lint 0 errors · typecheck clean · verify:pii 22/22 + canary ·
verify:content 0/0 · verify:seo 100% (333 pages) · verify:rls 7/7 · next build
clean · cf:build + cf:deploy succeeded. vitest 3542 pass / 3 skip; the only
failures are the documented env-residual set (4 `live DB` tests) + the
`agent-guardrails` real-Gemini probe (passes in isolation 7/7, flakes under
parallel load) — none are regressions.

- **Mandatory journey** `e2e/final-sprint.spec.ts`, both viewports (390/1280),
  pageerror + console-error listeners. Parts 3/4/5/8 (search placeholder, Hindi
  count, per-language Noto fonts, signed-out public pages) run everywhere and PASS.
  Parts 1/2/6/7 (detection-limit card + doctor PDF + Meera + dashboard + free user)
  are gated behind `hasDb && E2E_LIVE` (the founder's live pass) — the same
  convention every upload/results journey uses. Part 9 (content-cron trigger) needs
  a gh-authenticated Actions run.
- **Task-4 font fix found during the sweep:** Tailwind v4 compiles `.font-serif`→
  `var(--font-fraunces)` and `.font-sans`→`var(--font-source-sans)` (the raw
  next/font vars), so a native page wrapper must override `--font-fraunces` +
  `--font-source-sans` (not `--font-serif`/`--font-sans`) for headings AND body to
  render in Noto. `langFontStyle(code)` in `content/i18n/fonts.ts` sets all four;
  applied on LangParameterView, LangParameterIndex (via a `fontStyle` prop from each
  route), and the Hindi route. Verified: Telugu H1 computes "Noto Sans Telugu…",
  English H1 stays "Fraunces…".
- **The `/languages` live-card count is 10** (en + hi/te/kn/ml/ta/es/pt/bn/ar), not
  the 9 the FINAL prompt guessed — Spanish/Portuguese shipped in LANG_EXPAND. The
  journey asserts 10.

See FINAL_SPRINT_REPORT.md for the founder's remaining manual tasks (migration 0028
+ edge redeploy, develop→main, Google service account, Sentry DSN, language reviews).

## PANELS (2026-09-09 — CBC/LFT/KFT/Lipid parameter language expansion)

Filled the language gap for the four most common Indian panels: **261 new pages
(29 slugs × 9 languages)**. Every language went from 15 → **44** parameter pages
(hi/te/kn/ml/ta/es/pt/bn/ar).

- **Slugs added:** CBC (rbc, wbc, hematocrit-pcv, mcv, mch, mchc, neutrophils,
  lymphocytes, monocytes, eosinophils, basophils); LFT (sgot-ast,
  alkaline-phosphatase, ggt, bilirubin, albumin, total-protein, globulin);
  KFT (egfr, sodium, potassium, chloride, phosphorus, bicarbonate);
  Lipid (ldl-cholesterol, hdl-cholesterol, triglycerides, vldl, non-hdl-cholesterol).
- **enSlug ≠ slug for 4:** the native slug matches the PANELS prompt (so
  /[lang]/parameters/sgot-ast resolves) but links to the real English page via
  enSlug: sgot-ast→ast-sgot, alkaline-phosphatase→alkaline-phosphatase-alp,
  bilirubin→total-bilirubin, vldl→vldl-cholesterol. All 29 English targets verified
  present in publishedParameterPages() before generating.
- **Generator:** `scripts/add-panel-lang-params.ts` (modeled on
  add-extra-lang-params.ts). Handles all 9 langs incl. Hindi's separate
  HindiParameterPage type (content/hi/parameters.ts, no lang/publishEnv field) vs
  the i18n LangParameterPage (content/i18n/<code>.ts, with lang + publishEnv:
  "production"). Reference ranges are FIXED verbatim from prompts/PANELS.md — the
  model never invents a figure (validator requires rangeFact verbatim in
  whatItMeasures). Validates ≥5 FAQs, citation present, panel name mentioned, zero
  banned substrings per language, and NO Arabic-Indic (٠-٩) / Bengali (০-৯)
  numerals. Cache: content/understand/_pipeline/lang-panels.json (resume-safe).
  Run per panel: `--panel cbc|lft|kft|lipid`. 261/261 generated, 0 failures.
- **Data-driven routing:** appended pages auto-appear on the /[lang]/parameters
  index (langIndexItems) and /[lang]/parameters/[slug] detail (generateStaticParams
  over langPagesAll / HINDI_PARAMETERS) — no route changes needed.
- **Derived params state they are calculated:** globulin (Total Protein − Albumin),
  eGFR (from creatinine/age/sex), VLDL (TG÷5), non-HDL (Total − HDL). HDL states
  higher-is-better. Percentage differentials (neutrophils 40–70% etc.) are framed
  as a share of WBC, not a concentration.
- **Validation:** mandatory Playwright journey e2e/panel-pages.spec.ts passes at
  390 + 1280 (CBC-hi discovery, LFT-es SGOT/AST, KFT-te eGFR derived, Lipid-bn HDL,
  Lipid-ar LDL RTL + Western digits, hi index = 44 cards, signed-out ar). Banned
  grep: 0 hits all 9 langs. Range spot-check: all match. verify:pii 22/22 + canary,
  verify:content 0/0, verify:seo 100% (333), typecheck clean, lint 0 errors.
  Stale "15"-count test assertions bumped to 44 (content-night-lang, final-hindi-count,
  lang-ar/bn/es/pt, lang-index, languages-index); one Hindi egfr meta padded 119→138
  (growth-hindi needs 120–155). npm test: 3543 pass, only the 4 documented live-DB
  env-residuals fail.
- **Deploy:** cf:build + cf:deploy — Version 922de16c, live on readmyreport.com.
  All 9 langs × {rbc, ldl-cholesterol} return 200.

---

## SESSION 1 — Product Intelligence Improvements (2026-09-10)

Eight tasks on the deterministic report-summary intelligence layer, each its own
commit, T2 line (no diagnosis/prediction) held throughout. All new summary strings
pass `diagnosticInferenceViolations()` + `predictionViolations()`.

- **Task 1 — summary opener (aggregate count).** `ReportSummary` gains
  `opener?`, `flaggedCount`, `comparableCount`. `buildSummaryOpener()` is
  deterministic: comparableCount 0 → no opener; 0 flagged → "All N results with a
  reference range are within your lab's ranges."; 1 → singular; else "[f] of [c]
  results are outside…". Counts ONLY params with a printed range (refLow/refHigh);
  qualitative/no-range excluded. Rendered muted before Part A (`summary-opener`).
- **Task 2 — reassuring findings.** `reassuring: string[]` — up to 3 within-range
  clinically-meaningful params ("Your X (v u) is within your lab's range."), gated
  by a curated `REASSURING_PRIORITY` set (trivial RDW/MCHC/MCH/MPV/MCV excluded),
  preferring those with a bodyRole. Section after Part B (`summary-reassuring`).
- **Task 3 — what this report cannot determine.** `cannotDetermine: string[]` +
  `CombinationRule.cannotConclude`/`cannotConcludeSource` (populated on all 9
  existing rules). Built from fired Part B rules' cannotConclude + a global
  sentence (symptoms/medications/history → your doctor), deduped. Collapsible
  `<details>` closed by default (`summary-cannot-determine`).
- **Task 4 — comparison new/persistent/resolved.** `CompareChange.changeClass`
  (new|persistent|resolved|improved|worsened|stable) via `classifyChange(current,
  previous, arrow)`. Class sentence appended to the movement text; a calm chip
  (`change-class-tag`, never red for worsened — amber status-warn). Existing
  "moved" gating preserved so the exact-match compare tests still pass; persistent
  /new-without-history rows additionally surfaced.
- **Task 5 — cannotTellYou on regular pages.** Only tumour markers had it. Added a
  central `content/parameters/cannot-tell-you.ts` (20 clinical params: HbA1c, TSH,
  ALT, creatinine, eGFR, LDL, ferritin, vit D, B12, uric acid, CRP, bilirubin,
  albumin, Na, K, Ca, phosphorus, bicarbonate, GGT, ALP), merged in data.ts (a
  per-fact value still wins). Surfaced on `ParameterCard` (`card-cannot-tell-you`,
  non-tumour) and the parameter page (`cannot-tell-you`, below explanation, above
  FAQ). Not S1–S8/C1-cited-scanned (non-tumour), but all pass T2/T3.
- **Task 6 — new combination rules.** 13 genuinely-new rules added (22 total). Two
  of the prompt's fifteen — High TSH + normal FT4 (subclinical hypothyroid) and
  High ALT + high GGT — ALREADY existed as `tsh-ft4`/`alt-ggt`, so they were NOT
  duplicated (a second identical rule would double-fire Part B). New: iron-deficiency
  triad, macrocytic, anisocytosis, neutrophilia, low-plt+low-MPV (CBC/BSH/ICMR-NIN);
  overt-hypothyroid, hyperthyroid, anti-TPO (ATA/AACE-ATA); metabolic triad,
  acute-vs-chronic glucose (ADA/RSSDI); hepatocellular, cholestatic (AASLD);
  normal-creatinine+low-eGFR (KDIGO). Every rule cited; named patterns carry
  cannotConclude; all pass scanSynthesis (verify:content synthesis 0 hits).
- **Task 7 — doctor PDF.** `DoctorSummaryData` gains `trends` (Task-4 class per
  mover, prev flag read against the current range when the prior row carries none)
  + `previousReportDate`. New sections in BOTH the HTML builder and the pdf-lib
  renderer: "Trend since last report", existing "Questions", "What this report
  cannot determine"; footer line "This summary was generated by ReadMyReport
  (readmyreport.com). It is educational and not a clinical diagnosis." Route passes
  previousReportDate.
- **Task 8 — validation.** Mandatory Playwright journey `e2e/session1.spec.ts`
  (5 parts × 2 viewports, pageerror+console listeners, gated hasDb+E2E_LIVE like
  the other fixtured journeys): Pro summary flow (opener/Part A/Part B-cited/
  reassuring/collapsible cannot-determine/reload/390px), cross-surface cannotTellYou
  (card + public page), Ask Meera references report params & no diagnosis (live-AI
  gated), doctor PDF %PDF download, compare change-class tags, free-user summary +
  upsell, dashboard + annual-review, signed-out public page.

**Two guard-test regressions found & fixed during Task 8:** the word "badge"
tripped the anti-gamification grep (phase5-engagement) → renamed to chip/tag
(`change-class-tag`); a `mt-3` tripped the margin-top-only-forbidden rule
(day7-mobile-density) → `pt-3`.

### Regression matrix
| Check | Result |
|---|---|
| Summary opener shows correct count | PASS (unit) |
| Reassuring section shows named parameters | PASS (unit) |
| Cannot determine section present, collapsible | PASS (unit + e2e) |
| 13 new combination rules fire correctly (2 pre-existed) | PASS |
| Comparison shows new/persistent/resolved | PASS (unit) |
| cannotTellYou on parameter pages | PASS |
| Doctor PDF has trends + questions + limitations | PASS (unit, %PDF render) |
| Zero T2 violations in new content | PASS |
| verify:pii 22/22 + canary | PASS |
| verify:content 0/0 | PASS |
| verify:seo (333 pages) | PASS |
| verify:rls 7/7 | PASS |
| lint 0 errors / typecheck clean | PASS |
| cf:build (production) | PASS |
| npm test | 3599 pass, 3 skipped; only the 4 known live-DB env-residuals fail |

**Known residuals (pre-existing, NOT from this session):** batch2-phase1 (founder
profile row), cleanup-invoice-backfill, cleanup-deletion — all "(live DB)" tests
asserting specific seeded production rows absent from this environment.

---

## SESSION 2 — SEO/AEO/GEO Improvements (2026-09-10)

Nine tasks making the content the most extractable/citable, each its own commit,
T2 line held on every new page (verified by tests + verify:content). Pattern and
condition content is authored DETERMINISTICALLY from the cited combination rules
(no Gemini) — safer for T2 and fully testable.

- **Task 1 — answer-first blocks (all 151 params).** `ParameterPageContent.answerBlock`,
  assembled in `data.ts` from name/aliases/range/citation/direction (no model). 40–90
  words, cited inline, distinct from inPlainWords/whatItIs/answerLede. Rendered as the
  first meaningful text (before the H1) on `/parameters/[slug]` (`answer-block`). Banded
  or inference-carrying ranges (HbA1c, CRP, PSA, lipids) fall back to a concise cited
  form so the block never crosses T2 or blows the word budget.
- **Task 2 — 20 pattern pages** (`/patterns/[slug]` + index). `content/patterns/`:
  self-contained cited definitions (params, patternName, whyTogether, source, nextTests,
  cannotDetermine, ≥4 FAQs, panel+condition links). H1 describes the combination; title
  ≤60; meta 120–155; ≤60-word cited answer. Registered in sitemap + verify-seo (full
  checks incl. MedicalWebPage). Footer link makes `/patterns` reachable.
- **Task 3 — 8 condition pages** (`/conditions/[slug]` + index). All 8 conditions
  already exist as result-intent `/understand/*-tests`; the new pages are the distinct
  PRE-test "which tests when evaluating X" angle, linking to the understand counterpart
  (no duplication). H1 = "Blood tests commonly used when evaluating [X]" — "evaluating",
  never "diagnose"/"diagnos". PCOS page explicitly never says "you have PCOS". Bare verb
  "diagnose" is a banned term (verify-content) — reworded to "confirm"/"identify"
  everywhere (the noun "diagnosis" is allowed).
- **Task 4 — MedicalWebPage schema.** Enhanced the shared `medicalWebPage()` builder
  (auto-applies to parameter, pattern, condition pages): `reviewedBy` (Organization
  content team, honest), `medicalAudience` (Patient), `inLanguage` (default en),
  `usedToDiagnose: []` on MedicalTest (never diagnose; omitted for MedicalCondition),
  `citation`. Added `MedicalOrganization` (Laboratory Medicine) to the homepage. Language
  pages already carry `inLanguage`; Arabic already `dir="rtl"`.
- **Task 5 — Romanised Hindi FAQ.** `content/hi/romanized.ts` injects one Latin-script
  search-query FAQ ("<Test> test kya hota hai aur normal range kya hai?") with a
  Devanagari answer at the render + FAQ-schema layer of `/hi/parameters/[slug]` — so the
  source `HINDI_PARAMETERS` keeps its Devanagari-only-question invariant (growth-hindi).
  Applied to all 44 Hindi pages.
- **Task 6 — editorial pages.** `/about/methodology` (source hierarchy, ranges, what AI
  does/does not do, human oversight, conflicting guidelines, updates, report-an-error,
  the T2 line) and `/about/medical-safety` (does/does-not, a carefully worded
  when-to-seek-care list, privacy). Footer links + sitemap. No T2, verify:content clean.
- **Task 7 — extended llms.txt.** Rewrote `scripts/build-llms.ts`: intro blockquote,
  editorial standards (source hierarchy + methodology URL), Allowed/Privacy, core guides,
  panels, top-20 parameters with descriptions, pattern pages, conditions, languages,
  "what this site does not do", full enumeration. Production domain (readmyreport.com).
  Kept "## Allowed"/"## Disallowed"/"informational only"/"/analyze" for existing tests.
- **Task 8 — internal linking.** `lib/parameters/related-network.ts` derives read-together
  params (from combination rules + patterns), relevant patterns, and relevant conditions
  for a parameter; `RelatedParameters` renders them below the FAQ (`related-parameters`).
  Standalone markers with no pattern/condition (e.g. uric acid) correctly show no section.
- **Task 8B — Playwright journey** `e2e/session2.spec.ts`: all 37 steps, both viewports,
  ALL PUBLIC (no auth) — **ran green locally against a dev server (2 passed)**. Covers
  answer blocks (first + cited + ≤90 words), pattern pages, condition "evaluating"
  framing + no "you have PCOS", MedicalWebPage schema (reviewedBy/lastReviewed/inLanguage),
  Hindi Romanised FAQ, internal linking (ferritin click-through), editorial pages + llms.txt.
  Duplicate-title check as a unit test (zero dupes across parameters/patterns/conditions).

### Regression matrix
| Check | Result |
|---|---|
| Answer blocks on all 151 parameter pages | PASS |
| 20 pattern pages live, all 200 | PASS (built + e2e) |
| 8 condition pages live, all 200 | PASS (built + e2e) |
| MedicalWebPage schema on parameter/pattern/condition pages | PASS |
| Romanised FAQ on all Hindi pages (44) | PASS |
| Methodology + medical-safety pages live | PASS |
| llms.txt updated + accessible | PASS |
| Internal linking on parameter pages | PASS |
| verify:pii 22/22 + canary | PASS |
| verify:content 0/0 | PASS |
| verify:seo 100% (361 pages) | PASS |
| No T2 violations anywhere (new content) | PASS |
| Zero duplicate titles across new pages | PASS |
| Playwright journey passes at 390px + 1280px | PASS (dev server) |
| Signed-out methodology + safety readable | PASS |
| Schema: MedicalWebPage + lastReviewed + reviewedBy + inLanguage | PASS |
| Sitemap includes all new pages | PASS |
| lint 0 errors / typecheck clean / cf:build | PASS |
| npm test | 3648 pass, 3 skipped; only 4 known live external residuals fail |

**Known residuals (pre-existing, NOT from this session):** batch2-phase1, cleanup-deletion,
cleanup-invoice-backfill (live-DB rows absent in this env) and agent-guardrails
"against real Gemini" (needs a live Gemini API key). None involve this session's code.

---

## FUTURE SESSIONS — backlog (Session 3 Task 9)

Documented-but-not-built ideas, captured so a later session can pick them up. Each
must hold the T2 line (no diagnosis, no prediction, no prescription) if built.

- **Appointment preparation guide** — a dedicated patient-facing screen/page that
  aggregates, for a report: what to bring, what to tell the doctor upfront, the top
  questions from this report, and what the doctor will likely do next. Patient-facing,
  not doctor-facing (distinct from the doctor PDF).
- **Medication and supplement interference** — a `medicationNote` field on parameter
  pages listing common medications/supplements that affect the test: biotin → TSH,
  metformin → B12, NSAIDs → creatinine, exercise → ALT, dehydration → creatinine.
  Informational ("can affect this test"), never advice to start/stop anything.
- **Progress tracker** — when a user has 3+ reports, a timeline with a plain-language
  reading of the trend ("Your HbA1c has dropped from 7.2 to 6.8 over six months — a
  meaningful improvement at this pace"). Factual movement only, never good/bad framing
  beyond the neutral direction.
- **Family context notes** — a `familyNote` field suggesting, where evidence supports
  it, whether family members might consider testing for a parameter. Never alarming.
- **Time context** — a `timeContext` field, e.g. "Iron stores typically take several
  months to rebuild even with treatment [BSH]." Sets realistic expectations; cited.
- **Pattern pages in Hindi and Spanish** — the top 10 patterns in Hindi first, then
  Spanish. Native writing via Gemini, reviewed; same comfortNote/commonCauses/
  cannotDetermine structure, all cited, no diagnosis.
- **Language preference** — a localStorage-based language preference: user picks once,
  remembered; a banner on parameter pages ("View in Telugu →") offers a one-click
  switch. No server state; honours the existing hreflang set.

---

## SESSION 3 — Patient-First Pattern Pages + Lifestyle + Food (2026-09-10)

Ten tasks making the pattern/parameter experience patient-first. Each its own
commit; the T2 line held on every new string (synthesis-safety run on every
comfortNote, commonCause, triageText, lifestyleNote and question template — tests
+ verify:content). Pattern/lifestyle content is authored DETERMINISTICALLY (no
Gemini) — safer for T2 and fully testable.

- **Task 1 — PatternPage comfort/causes/food/lifestyle.** Added `comfortNote`,
  `commonCauses` (benign-first, cited, no serious condition), optional `foodHubSlug`
  and optional `lifestyleNote`+`lifestyleSource` to all 20 patterns. Lifestyle set
  ONLY where evidence is strong (lipid/diabetes/metabolic + the KDIGO hydration note
  on normal-creatinine-low-egfr); never on CBC/thyroid.
- **Task 2 — patient-first pattern UI.** Rewrote `app/patterns/[slug]/page.tsx`:
  comfortNote first (calm brand tint, no warning colour) → what-it-means → common
  reasons → what-doctors-look-at → FoodSummaryCard (via `foodSummaryForHub`) →
  lifestyle → cannotDetermine (moved AFTER food/lifestyle) → FAQs → related.
- **Task 3 — patient-perspective FAQs.** All 20 patterns' FAQs rewritten: Q1 always
  "Should I be worried?", first-person, no unit/number in questions, answers <50
  words, non-prescriptive, cited; anaemia patterns include "Should I take iron
  supplements on my own?" (answer: not before the cause is known).
- **Task 4 — worry triage signal.** `ReportSummary.triageLevel` (all-clear/routine/
  timely) + `triageText`, deterministic from flags (borderline-only → routine; any
  critical → timely). Rendered at the top of the summary and in the doctor PDF; never
  red (timely = amber status-warn), never "urgent/danger/serious".
- **Task 5 — borderline context.** `lib/results/borderline.ts` (CLSI 95% reference-
  interval note). Rendered on parameter cards ONLY for borderline flags, and once in
  the doctor PDF when any flagged value is borderline.
- **Task 6 — lifestyleNote on 8 parameters.** `content/parameters/lifestyle-notes.ts`
  (LDL, HDL, triglycerides, non-HDL, HbA1c, fasting-glucose, vitamin-d, uric-acid),
  merged in data.ts; rendered below the food card, above the FAQ. Never on thyroid/
  kidney/CBC.
- **Task 7 — Part B → pattern links.** `PartBStatement.patternPageSlug` via a curated
  rule-id→slug map (`patternSlugForRule`); "Learn more →" (neutral text) in the
  summary when a pattern page matches.
- **Task 8 — patient-perspective doctor questions.** Combination questions now lead
  with the experience and the plain groupLabel ("Two of my results came back flagged
  together — the lipid markers…"), never numbers; individual questions rewritten
  ("My iron store result came back below range…"). `actionable.ts` no longer takes a
  value/unit; direction/severity conveyed in words. Updated the fixes2/fixes4/day7
  question tests + synthesis-downstream to the no-units invariant.
- **Task 9 — backlog** documented under "FUTURE SESSIONS".
- **Task 10 — validation.** `e2e/session3.spec.ts` — all 71 steps, both viewports,
  split into a PUBLIC journey (patterns, lifestyle/food, Hindi/Arabic, signed-out,
  screenshots) that **ran green locally (2 passed)** and a gated AUTHENTICATED
  journey (triage, borderline, questions, doctor PDF, Meera cross-surface, compare,
  free user). Two 390px pattern screenshots captured and visually inspected:
  comfortNote first, food card on iron / none on thyroid, no overflow, no red.

### Regression matrix
| Check | Result |
|---|---|
| comfortNote first on all 20 pattern pages | PASS |
| commonCauses render, benign only, cited | PASS |
| FoodSummaryCard on iron/lipid/vitamin patterns | PASS |
| lifestyleNote on LDL/HDL/triglycerides/HbA1c/VitD (+ fasting-glucose, non-HDL, uric-acid) | PASS |
| Triage signal all-clear/routine/timely | PASS |
| Triage: no red, no "urgent", no T2 | PASS |
| Borderline context on borderline flags only | PASS |
| Part B links to pattern pages | PASS |
| FAQ/questions contain no units (g/dL, fL) | PASS |
| Questions describe experience not numbers | PASS |
| Zero synthesis-safety violations | PASS |
| verify:pii 22/22 + canary | PASS |
| verify:content 0/0 | PASS |
| verify:seo 100% (361) | PASS |
| Playwright public journey 390 + 1280 | PASS (dev server) |
| Screenshots: comfortNote first, no red, no overflow | PASS (inspected) |
| Doctor PDF: triage text + no-unit questions | PASS (unit-level) |
| Hindi renders, Arabic RTL not broken | PASS |
| lint 0 errors / typecheck clean / cf:build | PASS |
| npm test | 3690 pass, 3 skipped; only the known live-external residuals fail |

**Known residuals (pre-existing, NOT this session):** batch2-phase1, cleanup-deletion,
cleanup-invoice-backfill (live-DB rows absent here) and, intermittently,
agent-guardrails "against real Gemini" (needs a live API key). None involve this
session's code. The authenticated Playwright journey + Meera cross-surface run only
with SUPABASE creds + E2E_LIVE (a seeded, AI-backed env), as with Sessions 1–2.

---

## MANUAL TASKS REQUIRING FOUNDER CREDENTIALS (Session 4 Task 9)

These cannot be completed from the codebase — they need the founder's accounts/
credentials. Exact steps below.

### 9.1 — Cloudflare API token (deploy error 10000 = wrong permissions)
1. dash.cloudflare.com → My Profile → API Tokens → Create Token.
2. Use the **"Edit Cloudflare Workers"** template.
3. Under Zone Resources, **Include → All zones** (or the readmyreport.com zone).
4. Create → copy the token.
5. GitHub → repo → Settings → Secrets and variables → Actions → update
   **`CF_API_TOKEN`** with the new value.
6. Re-run the deploy workflow (or push to `develop`).

### 9.2 — Google service account (Indexing API; submit-to-search-console.ts is a no-op)
1. Google Cloud Console → create a project (or reuse one).
2. APIs & Services → Enable the **Indexing API**.
3. IAM & Admin → Service Accounts → Create service account → create a **JSON key**,
   download it.
4. Google Search Console → the readmyreport.com property → Settings → Users and
   permissions → add the service account email as an **Owner**.
5. GitHub → add the JSON key contents as the secret **`GOOGLE_SERVICE_ACCOUNT_KEY`**.
6. `scripts/submit-to-search-console.ts` then submits new/updated URLs on deploy.

### 9.3 — Sentry DSN (scaffolding present, DSN unset)
1. sentry.io → create a **Next.js** project.
2. Copy the **DSN**.
3. Cloudflare dashboard → the Worker (aihealthlens) → Settings → Variables → add
   **`NEXT_PUBLIC_SENTRY_DSN`** = the DSN (and re-deploy).

### 9.4 — Founder verification tests (manual, in a real browser/inbox)
- Upload the **TATA 1mg** report → confirm `<0.005` renders WITH the `<` operator,
  not as a plain `0.005`.
- Upload the **MedPlus 13-page** report → Calcium shows `8.8-10.6`, and there is no
  "Couldn't read this value" card.
- Register a **fresh account** → the welcome email arrives in the inbox.
- Open **annual review with 3+ reports** → the progress tracker (Session 4 Task 6)
  shows above the compare table.
- Open the **appointment guide on mobile** (390px) → all four sections readable and
  printable.

## SESSION 4 — FINAL FEATURE SESSION (2026-09-10 — deployed)

The last development session. Ten tasks, each its own commit; full detail +
commit table in `FINAL_FEATURE_REPORT.md`. Deployed to production (Worker
`aihealthlens`, Version `2bfa25f0-81a3-420d-8407-7a3a72ceeb59`; edge
`process-report` redeployed). The T2 line held on every new string (synthesis-
safety in each task test + `verify:content`); all new content is deterministic
(no Gemini); FROZEN files untouched.

- **Task 1/8 — upstream regression.** Baseline verified (all upload paths, family
  selector, consent, error states, concurrent sessions); no regressions. Evidence
  in `UPSTREAM_REGRESSION_REPORT.md` (baseline + Task-8 "NONE required" table).
- **Task 2 — language preference.** `hooks/useLanguagePreference.ts` (`rmr_lang_pref`,
  SSR-safe, fallback `en`). Dismissible, **never-auto-redirect** banner on English
  parameter pages that have a live version in the preferred language; picker on
  `/[lang]/parameters`; Meera preference-aware. The banner's top margin lives at the
  page call site (D4: no `mt-*` in `components/`), gated so it only renders when a
  non-English version exists.
- **Task 3 — appointment guide.** `lib/results/appointment-guide.ts`; deterministic
  4-section guide; free-visible (OUTSIDE the Pro gate), printable, in the doctor PDF,
  Meera-referenced.
- **Task 4 — medication/supplement interference notes.** `medicationNote` on 10
  params (verbatim, cited), merged in `data.ts`; "Factors that can affect this test".
  `content/parameters/medication-notes.ts` is exempted from the verify-content
  drug-NAME scan only (e.g. "metformin" is a banned name); dose/freq scans still run.
- **Task 5 — time & family context.** `timeContext` (7) + `familyContext` (5),
  cited, no prognosis/genetic-diagnosis language; in the doctor PDF; Meera-aware.
- **Task 6 — progress tracker (3+ reports).** `lib/results/progress.ts`; surfaced in
  `/annual-review` ABOVE the compare table, only at 3+ reports; **never red** on
  worsening (amber at most); in the doctor PDF; Meera-aware.
- **Task 7 — Hindi pattern pages (top 10).** `/hi/patterns/[slug]` + index, native
  Hindi, Q1 "क्या मुझे चिंता करनी चाहिए?", `inLanguage: hi`, reciprocal hreflang,
  sitemap. `phase7-seo` entry count updated (+1 index +10 pages).
- **Task 9 — manual tasks** logged above ("MANUAL TASKS REQUIRING FOUNDER
  CREDENTIALS").
- **Task 10 — 80-step Playwright journey.** `e2e/session4.spec.ts`, both viewports,
  PUBLIC + credentialed AUTHENTICATED journeys (3-report Pro + 1-report free). **4
  passed.** Deployed after full gates.

### Session 4 regression matrix (2026-09-10)

| Gate | Result |
|---|---|
| typecheck (`tsc --noEmit`) | clean |
| lint (`eslint`) | 0 errors (14 pre-existing warnings) |
| unit/integration (`vitest`) | 3725 passed · 3 skipped · 4 failed = known live-DB residuals only |
| `verify:pii` | PASS ✅ |
| `verify:content` | PASS ✅ (synthesis T2 hits: 0) |
| `verify:seo` | PASS ✅ (361 pages) |
| `next build` / `cf:build` | success |
| `cf:deploy` | 1007 assets · Version `2bfa25f0-81a3-420d-8407-7a3a72ceeb59` |
| `deploy:edge` | `process-report` deployed |
| Playwright `session4` (80 steps) | 4 passed (public + authed × mobile + desktop) |

Known residuals (pre-existing, environmental — require a live Supabase + seeded
prod data): `batch2-phase1` ×3, `cleanup-invoice-backfill`, `cleanup-deletion`.

**Two spec-only fixes found by the journey (shipped behaviour unchanged):** (1)
`addInitScript` re-runs on every navigation, so the Part-2 `removeItem` was being
overwritten — fixed with a later clearing init script; (2) `summary-triage` is
Pro-gated interpretation, so the Part-8 free-user step now asserts the Pro unlock
panel + gated-text-absent, with the free-visible appointment guide as the proof.

## BUGFIX SESSION (2026-09-11 — deployed)

13 bugs fixed (root cause diagnosed + stated in a code comment before any code),
then a comprehensive E2E regression suite (`e2e/full-regression.spec.ts`) driven
green. Each fix its own commit; full detail + commit table in
`BUGFIX_REPORT_2026-09-11.md`. Deployed (Worker Version
`acd3ff66-d319-4d12-a06f-40ebaa889acd`; edge `process-report` redeployed). T2 held
on every new string (`tests/bugfix-batch.test.ts` + `verify:content`); FROZEN
files untouched.

- **fix-1 named bands** — `bandIndexForValue()` + `components/BandedScale.tsx` mark
  the reader's value on the correct band (HbA1c/cholesterol/vitamin D); doctor PDF
  (both renderers) gains a named-band table.
- **fix-2 age/sex** — a DISPLAY fix, not extraction: age (banded, privacy) + sex are
  already extracted/stored (migration 0023) and in Meera's context; only the PDF
  header omitted them. No new migration; exact age is never stored.
- **fix-3 combination rules** — added `ldl-high-hdl-low`, `non-hdl-high-hdl-low`
  (NCEP, real canonicals); enhanced the existing `alt-ggt` liver rule with a
  pattern + nextTests so it feeds the appointment guide. Rule count 22 → 24.
- **fix-4 cannot-tell teaser** — ReportSummary `<details>` gains a chevron + an
  80-char first-sentence teaser (collapsed) and opens by default on a critical flag.
- **fix-5 duplicate range label** — ValueLine sr-only no longer re-labels the range
  ("Your lab's range is Your lab's range:…"); the visible chip is the one source.
- **fix-6 one-sided range** — `rangeLabelMax`/`rangeLabelMin` + ValueLine/PDF render
  "<55" / ">40" instead of "—–55".
- **fix-7 PDF cap / anchor** — `buildReportSummary(params,{partACap:Infinity})` lists
  every flagged param in the PDF; the screen shows a clickable overflow anchor
  (`partAOverflow`) to `#attention-section`.
- **fix-8 duplicate opener** — dropped the component `summary-opener` render; the
  page-level `summary-headline` is the single opener (it was never inside Part A).
- **fix-9 PDF med notes** — `factorNotes` gated to flagged / read-together
  (`readTogetherNames()`); the parameter page still shows all notes.
- **fix-10 sign out** — AuthNav clears the browser client's localStorage session
  (client `auth.signOut()`) before the server route + hard nav; fixes the
  works-only-in-incognito bug.
- **fix-11 language link** — the "Available in N languages" link is now the first
  element below the H1 (kept the world-glyph SVG, never an emoji).
- **fix-12 Meera context** — family/time/medication cited notes for flagged params
  flow into a CARE CONTEXT block in `buildContextBlock`.
- **fix-13 Meera capitalisation** — prompt instruction + deterministic
  `capitalizeReply()` so replies never start lowercase.
- **fix-14 E2E** — `e2e/full-regression.spec.ts` (20 parts, public + gated authed,
  both viewports; MedPlus/TATA seeded fixtures). **6 passed.** Five spec-selector
  mismatches found + fixed during the run (product unchanged): English /parameters
  uses links not param-card; mobile search collapses; param-oneliner is a card
  testid; agent chat mounts behind a tab; sign-out hard-nav raced the next goto.

### BUGFIX regression matrix (2026-09-11)

| Gate | Result |
|---|---|
| eslint | 0 errors (14 pre-existing warnings) |
| tsc --noEmit | clean |
| vitest | 3757 passed · 3 skipped · 4 failed = known live-DB residuals only |
| verify:pii / content / seo | PASS / PASS (T2 hits 0) / PASS |
| verify:rls | 7/7 |
| next build / cf:build | success |
| cf:deploy | Version `acd3ff66-d319-4d12-a06f-40ebaa889acd` |
| deploy:edge | `process-report` deployed |
| playwright full-regression | 6 passed |

Known residuals (pre-existing, environmental): `batch2-phase1` ×3,
`cleanup-invoice-backfill`, `cleanup-deletion`.

## PRODUCTION MERGE (2026-09-11 — develop → main, auto-deploy verified)

- **develop merged into main** on 2026-09-11 via PR #1
  (https://github.com/Himanshu1305/ai-healthlens/pull/1), merge commit `b76d7a5`
  (`--merge`, develop kept). main had 0 unique commits; 66 develop commits landed.
  PR CI (`verify`) green before merge. Resolves FINAL SPRINT Task 5 (deferred merge).
- **Cloudflare API token rotated** by the founder — fixes deploy error 10000 (the
  old `CF_API_TOKEN` lacked the correct Account Resources scope). Resolves manual
  task 9.1.
- **Deploy to Cloudflare workflow succeeded** on the push to main: run
  https://github.com/Himanshu1305/ai-healthlens/actions/runs/34572093070 (4m05s),
  Worker `aihealthlens` Version `2105981f-4a43-4378-83d8-24319bc84612`. First green
  auto-deploy with the rotated token.
- Annotation (non-blocking): `actions/checkout@v4` + `actions/setup-node@v4` target
  the deprecated Node 20 runtime and are force-run on Node 24.
- `gh` CLI is now installed + authenticated locally (Himanshu1305), so future
  merges/deploy watches can run from the agent.

## GITHUB ACTIONS NODE 24 BUMP (2026-09-11 — on develop, PR #2 open, not merged)

- **Why:** GitHub is deprecating the Node 20 *action runtime*. `actions/checkout@v4`
  and `actions/setup-node@v4` declare `using: node20`, so every run carried the
  "Node.js 20 is deprecated" annotation (first noted on deploy run 34572093070).
- **Change (commit `59ecb20`):** `actions/checkout@v4 → @v5` and
  `actions/setup-node@v4 → @v5` in all four workflows — `ci.yml`, `deploy.yml`,
  `content-cron.yml`, `content-generate.yml`. Both v5 tags declare
  `using: node24` (verified from their `action.yml`).
- **App runtime unchanged:** `node-version: 22` is untouched in every workflow —
  this bumps the runtime the *actions themselves* execute on, not the Node the app
  builds/tests with.
- **CI:** PR #2 (https://github.com/Himanshu1305/ai-healthlens/pull/2) `verify`
  green on both checks; no Node 20 annotation on either job. Left for the founder
  to review + merge (the merge triggers Deploy to Cloudflare, the first deploy on
  checkout@v5/setup-node@v5).
- **`peter-evans/create-pull-request@v6 → @v8`** in `content-cron.yml` (commit
  `70d0383`): v6 declared `using: node20`, v8 declares `using: node24`. Checked the
  v6→v8.1.1 changelog first — the breaking changes (`git-token` → `branch-token`,
  `pull-request-operation` output returning `none`, `PULL_REQUEST_NUMBER` env var
  removed, self-hosted runner ≥ v2.327.1) touch nothing we use; our inputs
  (`title`, `body-path`, `branch`, `base`, `add-paths`, `commit-message`,
  `delete-branch`) are unchanged in name and default. PR #2 `verify` green after the
  bump. Caveat: CI does not execute `content-cron.yml` (schedule/dispatch only), so
  v8's first real exercise is the next scheduled run or a manual dispatch.
- Newer majors also exist for the bumped actions (`checkout` v7.0.1, `setup-node`
  v7.0.0); v5 was chosen as the minimal Node 24 bump.
## CODE BACKLOG

Documented-but-not-built engineering work, captured for a later session. Each must
hold the T2 line (no diagnosis, no prediction, no prescription) if built.

### Cancer/oncology report feedback (from user testing, Sep 2026)

1. **Missing-parameter frequency logging** — log every case where the extraction
   pipeline finds a parameter with no matching content page (anonymized: parameter
   name and frequency only, no PII, no values). Goal: build a ranked list of
   real-world content gaps instead of guessing. Reuse the existing extraction
   pipeline; add a logging insert on the "no content match" path.
2. **Parameter name canonicalization** — before treating an extracted parameter as
   "unknown," normalize aliases (e.g. "S. Creatinine," "Serum Creatinine," "Creat."
   → the existing Creatinine page) via a lookup table or a cheap LLM classification
   call. Likely resolves a chunk of "cannot tell us" cases without new content.
3. **Oncology/tumor-marker content batch** — add parameter pages for the
   likely-missing cancer-monitoring cluster: tumor markers (CEA, CA-125, CA 19-9,
   CA 15-3, PSA, AFP, Beta-hCG, CA 72-4, CYFRA 21-1, NSE, Chromogranin A), LDH,
   Beta-2 microglobulin, Immunoglobulins (IgG/IgA/IgM), coagulation panel (PT, INR,
   aPTT, Fibrinogen, D-dimer), and full WBC differential with absolute counts.
   HIGHER STAKES than routine content — tumor markers are non-specific (elevated ≠
   cancer, normal ≠ no cancer), so T2-line review (`diagnosticInferenceViolations`,
   `predictionViolations`) needs extra scrutiny on this batch specifically, not just
   the standard pass.
4. **"Cannot tell us" UX review** — check whether the current "cannot tell us"
   section gives actionable next-step guidance (e.g. "bring this up with your
   doctor") versus just silently naming the parameter. Real user feedback (Sep
   2026): the tool "did not see anything wrong" even when it missed explaining some
   parameters — preserve that safe behavior while making the gap feel less like a
   dead end.

## NIGHT 1 — FOUNDATION + ARCHITECTURE (2026-09-12 — PARTIAL, on branch night1-foundation)

Branch `night1-foundation` off `develop`; PR to `main` (not merged). This is an
HONEST partial of the 13-task NIGHT1 prompt. The prompt is explicitly "Night 1 of
3" and each task carries a 7-step protocol (Playwright journeys + screenshots at
two viewports + 9-language regression + cross-surface per task). I completed the
self-contained FOUNDATION tasks to that unit-test/evidence bar with zero
regressions, and did NOT fake verification on the large interdependent tasks.

**Baseline (`BASELINE_NIGHT1.md`):** vitest 3757 pass / 4 known live-DB residuals;
pii/content/seo PASS; 361 indexed pages.
**After these tasks:** vitest **3783 pass** / same 4 residuals (no regression);
pii/content/seo PASS; 361 pages unchanged.

### Completed + verified (own commit each, before/after evidence in the message)

- **Task 1 — parameter alias canonicalization.** `lib/parameters/aliases.ts`
  (alias→canonical + `resolveAlias`/`normalizeAlias`), applied in
  `lib/pipeline/canonicalize.ts` between exact and synonym matching (new `alias`
  matchMethod). CRITICAL: BUN is deliberately NOT an alias of Urea (distinct
  analytes) — it falls through to logging; BUN↔Urea and the three Bilirubin
  subtypes are kept distinct via `CROSS_REFERENCES`. 8 tests (POS/NEG/EDGE).
- **Task 2 — no printed reference range.** Verify-and-lock-in: the current code is
  already correct (`flagFromBounds` returns `unparsed` on both-null bounds, never
  coercing null→0; summary buckets it `uncomparable`; synthesis excludes it from
  Part A and the opener). No production change; 6 tests lock it in, incl. the
  distinction from the one-sided fix-6 case.
- **Task 4 — missing-parameter logging.** `lib/parameters/missing-log.ts`
  (anonymized `{ name }`-only payload; fire-and-forget RPC, never throws if the
  table is absent) + `NOTES_MISSING_PARAMETERS.sql` (DDL for manual Studio
  execution; name+count+timestamps only, RLS service-role-only). 7 tests; the key
  NEGATIVE asserts the payload has exactly one key. Dormant until the DDL is run.
- **Task 5 — noindex per-page mechanism.** `reviewPending?: boolean` on
  `ParameterPageContent`; `lib/parameters/review-pending.ts` (`robotsFor` /
  `isReviewPending`) drives `generateMetadata` robots (English + Hindi keyed off
  the English source → all 9 variants in lockstep), sitemap exclusion, and a
  verify-seo skip. **Ships ZERO flagged** → today a no-op (361 pages, verify:seo
  PASS), proving the switch without changing current indexing. `build-llms` keeps
  reviewPending pages (unchanged). 13 tests incl. phase7-seo count unchanged.

### Carried forward (NOT done — for the remainder of Night 1 / Nights 2–3)

Honest status so the next session starts clean, not from a false "done":

- **Task 3 (Method column)** — not started. Needs a `method` field captured in
  extraction + shown on the card and PDF table; never invented.
- **Task 6 (12 derived/calculated pages)** + **Task 7 (Insulin/HOMA IR)** — not
  started. Large content authoring at the existing 151-page quality bar. NOTE:
  facts JSON already exist for several (eGFR, BUN/Creatinine Ratio, AST/ALT Ratio,
  Fasting Insulin, the three Bilirubins) — check what is already published before
  authoring.
- **Task 8 (4 combination rules)** — not started; DEPENDS on Tasks 6/7 canonicals
  (Cholesterol:HDL / LDL:HDL ratios, HOMA IR, Fasting Insulin). Current rule count
  is **24** (the prompt's "28" is stale). Target +4 = 28.
- **Task 9 (13-system taxonomy data)** + **Task 10 (hub pages ×9 langs)** +
  **Task 11 (results grouped by system)** — not started. The prompt's own
  highest-risk batch (touches `ReportSummary.tsx`/`ParameterCard.tsx`). Deferred
  rather than rushed on the most-tested surface.
- **Task 12 (longitudinal layer: 2-report gate, previous value+range in PDF,
  two-part PDF, time-range selector)** — not started.
- **Task 13 (named bands: eGFR KDIGO, fasting glucose ADA)** — partially in place
  ALREADY: `VALUE_BANDS` in `content/parameters/value-bands.ts` already contains
  eGFR (KDIGO) and Fasting Glucose, rendered on parameter pages via `ValueBands`.
  The remaining work is rendering them via `BandedScale` on the results CARD + PDF
  with the value marked, plus the explicit T2 label audit (highest T2 risk in
  Night 1 — every band label must read "your value falls in the range KDIGO/ADA
  labels X", never "you have X"). Not done; needs the careful label pass the
  prompt flags.

### Design decisions recorded

- `matchMethod` union gains `"alias"`, ordered exact → alias → synonym → fuzzy →
  unmatched (curated map is higher-confidence than fuzzy, lower than exact).
- noindex lives on the English source page and governs every language variant, so
  a flag can never apply to only some languages. Flip it by setting
  `reviewPending: true` on the page's content object.
- DDL (missing_parameters table + RPC) is in `NOTES_MISSING_PARAMETERS.sql` for
  manual execution, per the standing "never run migrations from code" rule.

## NIGHT 1B — ARCHITECTURE + CONTENT (2026-09-12 — branch night1-foundation)

The 9 carried-forward tasks, all completed. Baseline→final: vitest **3783 → 3853
pass** (same 4 known live-DB residuals — zero regressions); verify:pii / content /
seo / rls all PASS; build OK; E2E 10 passed (night1b + full-regression, both
viewports, free + Pro). Each task its own commit + POS/NEG/EDGE tests.

- **Task 3 — Method column.** `method` threaded extractor→model→card→doctor PDF
  (both renderers); never invented; DDL for the column in `NOTES_METHOD_COLUMN.sql`
  (display is live once the column + data exist; extraction never breaks meanwhile).
- **Task 6 — derived pages.** 9 of the 12 already existed; added the 3 genuinely
  missing: **LDL : HDL Ratio, Beta Cell Function (%B), Insulin Sensitivity (%S)**
  (161 → 164 param pages), full template + "calculated, moves with its inputs"
  framing + citations (LAI, Oxford HOMA2).
- **Task 7 — insulin cluster.** Fasting Insulin + HOMA-IR (existing) + %B + %S link
  4-way (related-params, both directions); HOMA2 validity range (2.9–57.6 µU/mL /
  54.1–450.5 mg/dL) + exogenous-insulin caveat on every HOMA2-derived page.
- **Task 8 — ratio combination rules.** 24 → **28** (the documented 28 was wrong;
  real was 24). Added tc-hdl-ldl-hdl-ratio (dormant until Task-6 LDL:HDL landed —
  now live), hdl-nonhdl-ratio-atherogenic (LAI), insulin-homair-glucose-resistance
  (ADA), bun-creatinine-ratio-context (KDIGO). T2-audited.
- **Task 9 — 13-system taxonomy.** `content/systems/taxonomy.ts` — MANY-TO-MANY:
  `primarySystem` (exactly one; breadcrumb + canonical grouping) + `secondarySystems`
  (cross-listing, never contains the primary). Panel default + PRIMARY_OVERRIDE +
  SECONDARY maps cover all 164 params; a build-guard test fails CI if any param is
  unmapped; overrides guarantee bone-calcium/pancreas/infection each have a primary.
  Patterns (20) + conditions (8) tagged too.
- **Task 10 — system hub pages.** `/systems` index + `/systems/[slug]` × 13
  (English), breadcrumb on parameter pages, sitemap + llms.txt. A test fails if any
  existing `/parameters/[slug]` URL changes. DEFERRED: the 9 language variants
  (`/[lang]/systems`) need a native-translation pass (not machine-translated here).
- **Task 11 — results grouped by system.** `groupResultsBySystem` (pure): buckets
  (out-of-range / within / uncomparable), per-system fraction, header triplet,
  positive chip, completeness-only "not tested" block (no commercial language).
  Added as a section after the attention list — the existing attention + panel
  layout (most-tested surface) left intact to avoid destabilising it.
- **Task 12 — longitudinal.** Progress gate **3+ → 2+**; doctor PDF shows up to 3
  prior values each with the range AS PRINTED THEN ('prev 6.7 (4–5.6)'); two-part
  PDF framing note (Part 1 significant summary / Part 2 all results); 3M/6M/1Y/All
  time-range selector (`ProgressWithRange` + pure `filterReadingsByRange`).
- **Task 13 — BandedScale wiring + T2 audit.** eGFR (KDIGO) + fasting glucose (ADA)
  VALUE_BANDS now render via `BandedScale` on the results card + doctor PDF (was
  parameter-page only). `valueBandScale` places the value with [low,high) bounds.
  **T2 LABEL AUDIT (highest risk): all 20+ band labels across HbA1c, glucose, eGFR,
  LDL, Vitamin D, Triglycerides PASS** — every label names the published
  range/category ('Diabetes range', 'Normal or high (G1)'), none says 'you have X';
  all pass diagnosticInferenceViolations + predictionViolations.

### Design decisions

- `matchMethod` union gained `"alias"` (Night 1); taxonomy is many-to-many with a
  single primary; noindex (`reviewPending`) lives on the English source page and
  governs all language variants.
- Combination rule count is **28** (corrected from the stale 28→actually-24→now-28).
- Two DDL files await manual Supabase Studio execution:
  `NOTES_MISSING_PARAMETERS.sql` (Night 1) and `NOTES_METHOD_COLUMN.sql` (Task 3).

### Regressions found at final verification (all fixed, none logged-and-skipped)

The +3 parameter pages broke 8 tests (hardcoded counts + a bare-domain citation
URL + two unrecognised citation bodies + the lipid clinical order + the answer-lede
keyword rule). All fixed: approved-bodies list extended (LAI, Oxford HOMA2), LAI
url dropped, answer-ledes reworded to carry the canonical, LDL:HDL repositioned in
lipid-iron.json to its clinical slot, count baselines bumped 161 → 164. Back to the
4 known live-DB residuals.

### Deferred / not done (honest)

- Task 10 language variants (`/[lang]/systems` × 9) — need native translation.
- The 4 live-DB residual tests (batch2-phase1 ×3, cleanup-deletion,
  cleanup-invoice-backfill) remain — they require a seeded production DB, unchanged
  from baseline.

---

## 2026-09-13 — NIGHT23_COMBINED (Groups A–G, 35 tasks) — PR to develop (DO NOT MERGE)

A 7-group session. Branch off develop; PR opened, not merged. Full suite green
except the 4 known pre-existing live-DB residuals.

### Group A — schema retrofit + CBC audit (Tasks 1–4)
- `lib/seo/jsonld.ts`: `medicalWebPage.about` is now an ARRAY ([MedicalTest,
  ...MedicalCondition]); added `speakable` (SpeakableSpecification) + a `medicalTest()`
  builder (normalRange defers to the lab's printed range; relevantSpecialty Oncology).
- `content/parameters/condition-links.ts` (new) maps parameters → MedicalConditions.
- CBC audit: promoted **AMC / AEC / ABC** (absolute monocyte/eosinophil/basophil
  counts) from DB-only page-less params to full parameter pages; added ANC chemo +
  ESR non-specificity `cannotTellYou`. Param count 164 → 167.

### Group B — Tier-2 Gemini fallback (Tasks 5–7)
- New coagulation panel: **PT (Prothrombin Time), INR, aPTT, D-dimer**
  (`content/parameters/facts/coagulation.json`, new `coagulation` PanelKey + panel).
  INR page states NO therapeutic target for any condition; D-dimer leads with the
  non-specificity of a raised result. Cited to StatPearls (added to approved bodies).
- Dormant-safe fallback one-liner machinery: `lib/parameters/generate-fallback.ts`
  (Gemini Flash, 3s timeout, T2 + banned-verb gate), `fallback-cache.ts`,
  `fallback-tier.ts`, `components/FallbackOneLiner.tsx`, `/api/parameters/fallback`.
  DDL → `NOTES_FALLBACK_CACHE.sql` (manual Studio run; never auto-migrated).

### Group C — oncology-supportive markers INDEXED (Tasks 8–13)
- Most already existed; content deepened. LDH → liver (PRIMARY_OVERRIDE), ESR →
  inflammation-immunity, cross-listings for absolute counts / iron / folate.

### Group D — tumour markers NOINDEX (Tasks 14–21)
- `reviewPending: true` on CEA, CA-125, CA 19-9, CA 15-3, PSA, AFP; **CA 72-4** added
  (new). **Beta-hCG** promoted to a dual-use hormone/tumour marker (stays under the
  hormones panel, pregnancy-first framing, reviewPending). reviewPending drives
  robots=noindex + sitemap exclusion in every env. Tumour panel now 13 markers.

### Group E — combination rules 28 → 60 (Tasks 22–27)
- +32 rules (anaemia ×10, PCOS ×5, thyroid ×5, metabolic ×5, cross-system ×5,
  oncology ×2). Oncology/tumour rules name NO condition and are `reviewPending`
  (T2-checked directly, skipped in the Part-B fire probe). `MAX_PART_B_STATEMENTS`=4.

### Group F — language deepening (Tasks 28–30)
- DEFERRED honestly (`LANGUAGE_DEFERRAL_NIGHT23.md`) — native medical translation
  cannot be machine-generated or verified here; consistent with the Night-1B Task-10
  precedent.

### Group G — trust infrastructure + homepage (Tasks 31–35)
- `/about/editorial-policy` + `/about/grievance-redressal` (new): MedicalWebPage
  schema, breadcrumb, usdvisionai@gmail.com, 5-business-day response. Footer +
  sitemap wired (about-pages 2 → 4).
- Homepage: compact privacy trust strip (`privacy-trust-strip`) using lucide icons
  (Lock/Ban/ShieldCheck), NOT emoji/flags; a **4-step** How-it-works (was 3); five
  **persona tiles** (`lib/context/persona.ts` + `components/PersonaTiles.tsx`) that
  write a SESSION-ONLY, non-identifying context hint (sessionStorage `rmr_context`,
  fixed enum → no PII) and route to /upload; `ContextFramingNote` consumes it to set
  the opening tone of the summary (T2-clean). Lab-agnostic + no-test-selling
  positioning on the homepage (`positioning-strip`) and `/why-readmyreport`.
- `/security` carries explicit DPDP Act 2023 + GDPR compliance sections.

### Regressions found at final verification (all fixed, none logged-and-skipped)
- `dictionary-seed`: AMC/AEC/ABC still listed in `PAGELESS_EXTRA_PARAMS` after being
  promoted to pages → duplicate `canonical_name` rows. Emptied the list.
- Coagulation cited **StatPearls** (not whitelisted) → added to
  `APPROVED_CITATION_BODIES` + `BODY_DOMAINS[coagulation]` (peer-reviewed NCBI
  reference, consistent with existing journal acceptance).
- CA 72-4 lacked the "cancer marker" contract → added to body copy + an
  "Is CA 72-4 a cancer marker?" extraFaq.
- CA 19-9 Lewis-antigen note carried "5–10%" (fixes5 bans invented percentages) →
  reworded without the figure.
- `PersonaTiles` used `mt-6` → moved the top margin to the call site (D4 rule).
- Test updates reflecting intended new behaviour (NOT silent count-bumps): per-task
  combination counts now assert `>=` their snapshot (final 60 pinned by task27 +
  session1-combinations); tumour-marker sitemap tests now assert reviewPending pages
  are EXCLUDED; `fixes5-tumour-panel` documents Beta-hCG as the dual-use exception;
  `day6-gating` Beta-hCG absent from the sitemap in both envs; `fixes3` reflects the
  AMC/AEC/ABC promotion. Count baselines bumped 164 → 167 → 171 → 172.

### Verification
- `verify:pii` / `verify:content` / `verify:seo` / `typecheck` all PASS.
- vitest: **3989 passed, 3 skipped**; the only 4 failures are the pre-existing
  live-DB residuals (batch2-phase1 ×3 + cleanup-deletion — founder accounts / plan
  constraint / invoice backfill); NIGHT23 touched no DB/auth/pricing code.
- `e2e/night23-regression.spec.ts` — 6 public Playwright tests, all pass (8.8s).

### Deferred / not done (honest)
- Group F native-language parameter content (Tasks 28–30) — needs a native-translation
  pass; see `LANGUAGE_DEFERRAL_NIGHT23.md`.
- Gemini fallback + its cache ship DORMANT (no live Gemini call here; the
  `NOTES_FALLBACK_CACHE.sql` DDL is not applied — manual Supabase Studio step).
- The 4 live-DB residual tests remain (unchanged from baseline).

---

## 2026-09-14 — NIGHT4_HINDI (Hindi pages + Meera in Hindi + results i18n) — PR to develop (DO NOT MERGE)

Branch `night4-hindi` off `develop`. 8 tasks in strict sequence (Discovery → Group
A → Group B → Group C → final). Baseline→final: vitest **3998 → 4015 pass**
(+17 new tests; the SAME 4 pre-existing live-DB residuals — zero regressions);
verify:pii / content / seo all PASS; typecheck clean; lint 0 errors; production
build OK (1097 static pages); public E2E green both viewports.

### Discovery (determines exact scope)
- **i18n:** next-intl v4, `useTranslations`/`getTranslations("ns")`, nested keys,
  single default locale (no URL routing), messages in `locales/<locale>.json`.
- **Meera langPref already plumbed** (Path 1): useLanguagePreference → AssistantSection
  → /api/assistant → assistant.ts `withLangNote`. The agent ("Ask Meera" tab) did
  NOT receive langPref (Path 2).
- **Results page + ParameterCard already used getTranslations**; SystemResults +
  CompareSummary + a handful of stragglers were still hardcoded English.
- **Hindi pages** are a data-driven `/hi/parameters/[slug]` route over
  `HINDI_PARAMETERS` (was 44). Gap vs English = 121; the prompt's expected set = 35.

### Group A — 35 native Hindi parameter pages (44 → 79), 4 cluster commits
- Derived/calculated (10): tc-hdl-ratio, ldl-hdl-ratio, apob-apoa1-ratio, a-g-ratio,
  ast-alt-ratio, bun-creatinine-ratio, transferrin-saturation, estimated-average-glucose,
  anion-gap, albumin-creatinine-ratio-acr. Each states in plain Hindi that the value
  is CALCULATED from other results and moves with its inputs.
- HOMA/insulin (4): homa-ir, fasting-insulin, beta-cell-function-b (%B),
  insulin-sensitivity-s (%S).
- CBC (10): rdw, mpv, pdw, absolute neutrophil/lymphocyte/monocyte/eosinophil/basophil
  counts, reticulocyte-count, nucleated-rbc — benign-before-serious in low/high means.
- Oncology-supportive + iron + coagulation (11): ldh, serum-iron, ferritin, tibc, uibc,
  transferrin, folate, pt-prothrombin-time, inr, aptt, d-dimer. Benign-before-serious
  in EVERY language (D-dimer leads with its non-specificity; LDH with sample/exercise/
  muscle-liver); INR carries NO therapeutic-target number (target set by the doctor).
- **Content authoring:** delegated to subagents from exact English source facts, then
  gate-validated by me: schema, meta 120–155, ≥4 Devanagari FAQs, cited range +
  citation VERBATIM from the English source (0 mismatches), enSlug resolves, no dup
  slugs. **T2 gate** on all 35: `diagnosticInferenceViolations` + `predictionViolations`
  (English regex — clean) PLUS a manual Devanagari/English diagnostic-phrase scan
  (banned "इसका मतलब है कि आपको …" etc.) — **0 violations across 35 pages**.
- **Route additive schema:** `medicalWebPage` (inLanguage hi + lastReviewed) +
  Speakable (points at the Hindi answer block) + an optional `cannotTellYou` section
  (new type field, rendered when present) — benefits all Hindi pages, existing 44 kept.
- Romanised search FAQ is auto-generated per page by `content/hi/romanized.ts`, so new
  pages get one automatically (no per-page edit needed).
- **Count baselines** made DYNAMIC (were frozen at 44): final-hindi-count, lang-index,
  content-night-lang now follow `HINDI_PARAMETERS.length`; e2e panel-pages + session4
  derive the Hindi card count from `HINDI_PARAMETERS.length`. Other 8 langs stay 44.

### Group B — Meera responds in Hindi (both surfaces)
- **Assistant (Path 1):** `withLangNote` now, for `hi`, appends `HINDI_MEERA_NOTE` —
  "respond entirely in Hindi" + Hindi safety guardrail ("never state a diagnosis in any
  language / never इसका मतलब है कि आपको [condition] है", with a Hindi safe-fallback
  line). Non-hi langs keep the prior availability note; en/unset leave the prompt
  unchanged. The note is itself T2-clean.
- **Agent / "Ask Meera" tab (Path 2, additive):** langPref threaded AgentChat
  (useLanguagePreference) → /api/agent (server-validated) → `runAgentTurn(...,langPref)`
  appends the SAME `HINDI_MEERA_NOTE` to the VERBATIM `AGENT_SYSTEM_PROMPT` (LIMITS
  unchanged); the Latin-only capitalisation guard is skipped for Hindi replies.
- Tests: `tests/night4-meera-hindi.test.ts` POS/NEG/EDGE for BOTH surfaces; existing
  agent + session4-language-pref suites unchanged and green.

### Group C — results page i18n wiring + Hindi switch
- **Mechanism (scoped; English byte-identical):** `i18n/request.ts` now honours an
  explicitly-requested locale and DEEP-MERGES the translated file over English (any
  untranslated key falls back to English — no missing-key breakage). An ordinary
  render resolves to `en` and returns the untouched English messages. Reading a cookie
  in the GLOBAL config was deliberately AVOIDED (it would force every static page
  dynamic); instead the results page (already dynamic via Supabase auth) reads the
  `rmr_lang_pref` cookie itself, computes the locale, and calls
  `getTranslations({ locale, namespace })` + passes `locale` to ParameterCard.
  `LangCookieSync` mirrors the localStorage pref → cookie and `router.refresh()`es on
  change so SSR picks it up. `lib/i18n.ts` gained `MESSAGE_LOCALES = {hi}`.
- **Strings:** extracted the remaining hardcoded English into `locales/en.json`
  (triage sentences anchored to `TRIAGE_TEXT`, borderline anchored to
  `BORDERLINE_CONTEXT`, system group labels + fraction, Part-A overflow, Learn more,
  compare link, sr-only h1, Method) and translated the full results/compare/gating/
  parameters/common/nav set into `locales/hi.json` (250 keys, native Hindi, ICU +
  placeholders preserved, Western digits, T2-clean).
- CompareSummary made i18n-ready (optional change-class labels + read-together
  heading, English defaults → zero regression); the compare page passes Hindi when
  the cookie is set.
- **No data-flow change:** lib/results, lib/questions, lib/compare, flagging untouched.
  Two source-string tests (night1-task11 "not tested" no-commercial, session3-partb
  neutral link) updated to assert the new i18n source of truth (en.json) — same intent.
- **Doctor PDF stays English** (documented follow-up; `BORDERLINE_CONTEXT` shared
  constant unchanged so the PDF wording never drifts).

### Verification
- `verify:pii` (22/22 + canary) / `verify:content` (0 hits) / `verify:seo`
  (365 pages) all PASS; typecheck clean; lint 0 errors.
- vitest **4015 passed, 3 skipped**; only 4 failures = the pre-existing live-DB
  residuals (batch2-phase1 ×3 + cleanup-deletion). NIGHT4 touched no DB/auth/pricing.
  `tests/sessionA-refunds.test.ts` intermittently times out in its `afterAll`
  (`sql.end()` on a live Postgres pool) — an environmental live-DB teardown, all 9 of
  its tests PASS; not a code regression.
- Production build OK (1097 static pages incl. 79 `/hi/parameters/[slug]`).
- `e2e/night4-regression.spec.ts` — public parts pass both viewports; Devanagari at
  390×844 screenshotted (`screenshots/night4-hi-*`), checked, clean. Authenticated
  Hindi results + Meera parts gated on Supabase creds + E2E_LIVE (mirror session4).
- `e2e/full-regression.spec.ts` + `e2e/panel-pages.spec.ts` public journeys green
  both viewports.

### Deferred / not done (honest)
- Authenticated Hindi results-page + live Meera-Hindi E2E require E2E_LIVE + a seeded
  report (structurally verified via build + unit + public E2E; live assertions gated).
- Doctor PDF localisation intentionally NOT attempted — English PDF is correct here.
- Other 8 languages' Meera responses + results i18n not attempted (Hindi-first, the
  pattern is now established).
- The 4 live-DB residual tests remain (unchanged from baseline).

---

## 2026-09-14 — NIGHT5 Task 27: content-cron.yml run + pre-session infra status

**content-cron.yml (`Autonomous Content Pipeline`, cron `0 2 */3 * *`).** Checked via
`gh run list --workflow=content-cron.yml`. The two most recent scheduled runs BOTH
FAILED, before reaching the `create-pull-request@v8` step, so **no PR was opened**:
- run 34744792112 — 2026-09-13, failure (21s)
- run 34448289726 — 2026-09-11, failure (23s)

**Exact error** (`gh run view 34744792112 --log-failed`): the `npm ci` step fails with
`npm error code EUSAGE — 'npm ci' can only install packages when your package.json and
package-lock.json are in sync … Missing: @swc/helpers@0.5.23, esbuild@0.28.2,
@esbuild/*@0.28.2 from lock file`. This is a **pre-existing package-lock drift on
develop** (unrelated to Night 5 code — it predates this branch; both failing runs are
before it). Fix: run `npm install` on develop and commit the refreshed
`package-lock.json`, or change the workflow's `npm ci` to `npm install`. Left for the
founder to action on develop (not fixed here — out of scope for a report task, and the
lockfile lives on develop, not this feature branch).

**Pre-session infra checks (manual — dashboard credentials required; NOT doable from
Claude Code):**
- Sentry DSN (`NEXT_PUBLIC_SENTRY_DSN` in Cloudflare vars) — NOT completed here.
- Google Search Console service account (`GOOGLE_SERVICE_ACCOUNT_KEY` in GitHub
  Secrets + Indexing API) — NOT completed here.
Both require the founder's Sentry/Cloudflare/Google Cloud logins; flagged for manual
completion.

---

## 2026-09-14 — NIGHT5_COMPLETE (8 groups, 28 tasks) — PR to develop (DO NOT MERGE)

Branch `night5-complete` off develop **after the Night 4 merge** (PR #6), so Tasks
4/23/24 could extend Night 4's hi.json / Meera-Hindi / results-i18n. Baseline→final:
vitest **4015 → 4111 pass** (+96 tests; same 4 pre-existing live-DB residuals — zero
regressions); verify:pii / content / seo all PASS; typecheck clean; production build
OK (1097 → 1161 static pages); public E2E green both viewports.

### Group A — bug fixes (Tasks 1-3)
- **Task 1** results Part A no longer capped at 4 — the page passes
  `buildReportSummary(synthParams, { partACap: Infinity })`; partAOverflow 0 → no
  "Another N …" anchor (both open PROJECT_CONTEXT items resolved).
- **Task 2** HbA1c named bands verified via `valueBandScale` at every boundary
  (5.6/5.7/6.4/6.5) + T2 gate on band labels — durable test, item closed.
- **Task 3** user-facing LanguageSelector (10 langs, native names) in the desktop
  nav, mobile panel, and /languages hub. Pure `languageEquivalentPath` helper;
  records rmr_lang_pref + jumps to the equivalent page (parameter detail/index) or
  stays put. RTL-safe.

### Group B — doctor PDF in Hindi (Task 4)
- The served PDF is pdf-lib (in-runtime). Embedded **Noto Sans Devanagari** (subset,
  base64, bundled like dejavu-font) + `@pdf-lib/fontkit` + a **regenerator-runtime**
  shim (its Indic shaper needs `regeneratorRuntime`) → conjuncts/matras shape
  correctly (verified by rasterising). New `pdf` i18n namespace (en+hi, 55 keys):
  section headings, columns, flag/status words, change labels, framing, triage.
  Parameter names/values/units/ranges + footer stay English. English path
  byte-identical (69 existing PDF tests pass). **RISK: the regenerator shim +
  fontkit Indic shaper run on Cloudflare Workers at deploy — verify the Hindi PDF
  renders in production (worked locally; the codebase warns about local≠prod).**

### Group C — oncology batch 2 (Tasks 5-11), all reviewPending/noindex
- IgG/IgA/IgM, SPEP, Free Light Chains (inflammation-immunity); CYFRA 21-1, NSE,
  Chromogranin A (cancer-markers, isTumourMarker); Beta-2 Microglobulin re-homed
  kidney→inflammation-immunity. NSE leads with haemolysis, Chromogranin A with PPI,
  FLC/B2M with kidney clearance, SPEP with MGUS-before-myeloma. 172 → 180 params.

### Group D — combination rules 60 → 80 (Tasks 12-15)
- +20 rules (61-80), cited to approved bodies, T2-safe, 9 with patternName. The
  4-param cholestatic rule renamed alp-ggt-alt-ast-cholestatic (2-param existed).

### Group E — pattern pages (Tasks 16-18)
- English 20 → 30 (+10, wired to Group-D rules via RULE_ID_TO_PATTERN_SLUG). Native
  Spanish + Portuguese (10 each) — new LangPatternPage type + LangPatternView +
  /es/patterns + /pt/patterns routes (detail + index), sitemap wired.

### Group F — condition pages 8 → 20 (Task 19)
- +12 ('Blood tests commonly used when evaluating X'); PCOS already existed so
  insulin-resistance took the 12th slot (noted). CONDITION_SYSTEMS-tagged, T2-clean.

### Group G — product features (Tasks 20-22)
- **Task 20** 72h read-only doctor share link. `/api/share` mints a UUID token
  (shared_links, DDL in **NOTES_SHARED_LINKS.sql — MANUAL, dormant-safe**);
  /share/[token] renders a read-only summary exposing NO patient name/owner/plan/
  upload/account nav (verify:pii PASS). Copy + WhatsApp share.
- **Task 21** WhatsApp share (wa.me link) on every parameter page — English + the 8
  shared-lang pages + a Devanagari message on /hi.
- **Task 22** @media print: hides chrome + data-print-hide (Tabs/save/back), prints
  the deterministic results; Print button beside the Doctor PDF.

### Group H — language + infra (Tasks 23-28)
- **Task 23** Meera responds in te/ta/kn (+hi) via meeraResponseNote, both surfaces.
- **Task 24** results i18n te/ta/kn — te.json/ta.json/kn.json (250 keys each, native,
  ICU preserved, T2-clean); MESSAGE_LOCALES={hi,te,ta,kn}; results/compare/
  LangCookieSync switch on any.
- **Task 25** workflow_dispatch added to deploy.yml.
- **Task 26** Languages link in nav (desktop + mobile), all-locale label.
- **Task 27** content-cron.yml — both recent scheduled runs FAILED at `npm ci`
  (package-lock out of sync on develop: Missing esbuild@0.28.2/@swc/helpers/@esbuild/*),
  before the PR step, so no PR opened. Pre-existing develop lockfile drift; fix =
  `npm install` + commit lock on develop (left for founder). Sentry DSN + GSC
  service-account infra checks require dashboard creds — not done here.
- **Task 28** 3 bridge patterns (pcos-markers, thyroid-antibody, anaemia-subtypes),
  English patterns 30 → 33.

### Counts (final)
- Parameters 180 (8 + Group C reviewPending); combination rules 80; English patterns
  33; es/pt patterns 10 each; condition pages 20; locale files en/hi/te/ta/kn (+ es/pt
  pattern content). Content pages (verify:seo) 365 → 389.

### Regressions found at final verification (all fixed, none logged-and-skipped)
- LangPatternView/ShareWithDoctorButton used `mt-*` (D4) → space-y; share 'badge'
  testid → 'share-readonly' (anti-gamification grep); worry-Q1 FAQ prepended to the
  13 new patterns (session3-pattern-faqs); fixes4-annual-review 'unrelated' pair
  switched Vitamin D+TSH → Vitamin D+Sodium (vitd-tsh is now a cited rule by design).

### Deferred / not done (honest)
- Doctor PDF Hindi shaping on Cloudflare Workers unverified in prod (see RISK above).
- Authenticated results E2E (Part A cap, Telugu results, share-view, print) gated on
  E2E_LIVE + a seeded report — verified via build + unit + public E2E.
- Native-speaker review still needed for es/pt patterns before main (per prompt).
- The 4 live-DB residual tests + develop lockfile drift (Task 27) remain.

## 2026-09-18 — NIGHT6_FINAL (11 tasks) — PR to develop (DO NOT MERGE)

Branch `night6-final` off `develop` @ 4247710. Baseline in `BASELINE_NIGHT6.md`.
All 11 tasks done; nothing logged-and-skipped.

### Tasks
1. **Ubuntu 26** — all 4 workflows `runs-on: ubuntu-26.04` (only those 4 lines).
2. **/[lang]/parameters accordion** — the 9 language index pages render the SAME
   `ParametersBrowser` as English (new optional `locale` prop; every override
   defaults to the old English literal, so /parameters is unchanged). Native panel
   names + Expand/Collapse/count labels (`content/i18n/panel-names.ts`). Arabic:
   dir=rtl, right-aligned filter/cards, accent border on the leading edge, vertical
   chevron on the trailing edge. Banner stays above the accordion.
3. **Doctor PDF in te/ta/kn** — `pdf` namespace (55 keys) in te/ta/kn.json;
   PDF_LOCALES = hi/te/ta/kn. Embedded Noto Sans Telugu/Tamil/Kannada (base64,
   dynamic import). These fonts have NO Latin → mixed rendering: script runs in
   Noto, Latin runs (parameter names/values) in Helvetica. fontkit 1.1.1 crashes on
   OpenType NULL anchors (every Noto Telugu build) → a spec-correct guard in a
   fontkit wrapper (te/ta/kn path only). Rasterised page 1 of each: no tofu.
4. **Meera in ml/bn/ar/es/pt** — same MEERA_RESPONSE_LANGS pattern; native fallback,
   native "never say 'this means you have X'", explicit no-prediction line; Arabic
   RTL instruction. Live-verified with Gemini (all 5 in-language, 0 T2 hits).
5. **Results i18n ml/bn/ar/es/pt** — full 256-key locale files (natively written,
   ICU-valid, Western digits); MESSAGE_LOCALES = all 9; RTL_LOCALES = {ar};
   results wrapper gets `dir`, plus per-paragraph `unicode-bidi: plaintext` on the
   RTL page so English data sentences keep punctuation. T2: 1280/1280 strings clean.
6. **Patterns 33 → 50** — `content/patterns/night6.ts`; speakable added to the
   pattern route. Markers with no parameter page (urine sodium, IgE, anti-dsDNA,
   complement, BP, cycle) are named as next tests/context, never linked. #4 became
   the 4-marker ALP+VitD+Ca+PTH page (3-marker page already existed).
7. **Conditions 20 → 30** — 5 of the spec's 10 already existed (B12 deficiency,
   NAFLD/MASLD, hypo/hyperthyroidism, gout) → they gained the new "This condition is
   characterised by …" line; 10 new pages = the other 5 spec conditions + 5 that
   pair with the new patterns (hypercalcaemia, hyponatraemia, hyperkalaemia,
   eosinophilia, low testosterone). Speakable added to the condition route.
8. **Combination rules 80 → 100** — `lib/questions/combinations-night6.ts`, each
   linked to a pattern page. Spec rule 81 duplicated existing rule 80 → slot 81 is
   prolactin + LH. Rule 82 cites AHA + Wald et al. BMJ 2002 (PMC135491, verified).
   Rule 92 (ANA + ESR) is context-only (no patternName; "clinical and serological
   criteria"). **Combination rule count: 100.**
9. **Print CSS for parameter pages** — `[data-param-page]` scoped @media print:
   share/lang/CTA/related hidden, disclosures forced open, breaks between blocks.
10. **Educational email** — signup checkbox (default ON), Settings → Notifications
    toggle, `lib/email/educational-digest.ts` (opt-out → silent; NULL → opted in;
    column missing → dormant; T2-gated content; no-PII log line), admin/secret-only
    `POST /api/send-educational-digest` (content-cron only makes briefs today).
    **MANUAL: run `NOTES_NOTIFICATION_PREFERENCES.sql` in Supabase Studio** — the
    column did NOT exist on the connected project at session end; the feature is
    dormant (and the toggle's write E2E skips) until it does.
11. **content-cron** — no Sep 14 run exists (`*/3` fires on days 1,4,7,10,13,16…).
    Runs on Sep 11/13/16 all FAILED at `npm ci` (EUSAGE: esbuild@0.28.2,
    @swc/helpers@0.5.23 missing) — the Night 5 drift. Root cause: lock written by
    npm 11, CI uses npm 10. Fixed by regenerating the lock with npm 10.9.2
    (additive: +33 entries, 0 changed/removed); `npm ci --dry-run` passes on npm 10
    and 11. No cron PR was opened. Next scheduled run: Sep 19 02:00 UTC.

### Also fixed
- verify:content false FAIL on Windows (path-separator in the medication-notes T7
  exemption). Local stale install missing regenerator-runtime (Hindi PDF baseline
  failure) — `npm install --no-save` locally; lock already had it.
- Local authenticated E2E now works: a hand-started `next dev` lacked `.dev.vars`
  in process.env (Supabase client threw on login). Start the server with the vars
  loaded (Playwright's own webServer already did) — the E2E_LIVE journeys run.
- full-regression mobile sign-out step went through the pre-sidebar menu (stale).

### Counts
- Content pages (verify:seo): **389 → 416**. English patterns **50**; condition
  pages **30**; combination rules **100**; locale files en + 9.
- verify:pii PASS · verify:content PASS · verify:seo PASS (416).

### Baseline vs final (npm test)
- Baseline: 15 failed · 4183 passed · 13 skipped (4211).
- Final:    14 failed · 4332 passed · 13 skipped (4359). All 14 are baseline
  residuals (live-DB ×5, Windows path/`/tmp` ×9 incl. growth suites, homepage
  table, multipage source invariant). Zero regressions; night5-doctor-pdf-hindi
  now passes.
- E2E (fresh production build, zero retries): full-regression (incl. E2E_LIVE
  authenticated) + all Night-6 specs + touched older specs: 66 passed, 2 skipped.

### Risks for review before merge
- te/ta/kn PDF fonts + fontkit shaping on Cloudflare Workers — post-deploy smoke
  test (as for Hindi). Worker bundle +~0.66 MB base64.
- Arabic results RTL — screenshots in screenshots/night6/task5-*.
- Rule 92 / pattern high-ana-high-esr — read every sentence before merging.
- Notification default ON; verify:pii PASS; preference server-side only.
- Signup copy "insights from medical experts" is the spec's verbatim text — check
  against the T6 "no medical reviewer" guardrail before launch.
- Native-speaker review recommended for ml/bn/ar/es/pt results strings and the
  new te/ta/kn PDF strings.
