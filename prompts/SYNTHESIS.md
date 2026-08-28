# ReadMyReport — Synthesis Session: Report Summary, Glossary, Compare Page, Pregnancy Parity

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–9
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder's assessment of the current results page:

> "Currently we are just reading the report with the range — that is
> already provided in the report. Then what's different? Why should
> anyone use our product? We need to make the user understand the
> report. Also, we must provide a summary of the report, even for a
> single report."

That is correct. The results page today lists 32 parameters, each
flagged against its printed range, each with one templated sentence.
For unmatched parameters the sentence is identical every time:
"Above your lab's range — one to raise with your doctor."

**A reader could produce that themselves with their eyes.** The
parameter pages now explain purpose, consequences, food and context —
but the results page, where the user actually is, does not.

This session closes that gap and finishes the surrounding pages.

---

## SCOPE — EIGHT ITEMS

| # | Item | Kind |
|---|---|---|
| 37 | Report-level summary + cross-parameter synthesis | The core change |
| 39 | Gemini analysis prompt — tone parity with parameter pages | Same surface |
| 9 | Glossary page with inline links | New page |
| 10 | Privacy declaration on the homepage | Homepage section |
| 11 | Free vs paid comparison page in the nav | New page |
| 38 | Pregnancy cluster — Content V2 parity | Content |
| 26 | Password reset end to end | Verification |
| 27 | Account deletion end to end | Verification |

Items 37 and 39 are done together deliberately: both change what the
results page says, and doing them separately would mean updating the
golden-set fixtures twice.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — the
plain-language standard S1–S8, all truth rules, the Content V2 writing
stance, the citation standard, the repetition and page-duplication
rules, and every numbered lesson. Then read:
`prompts/analysis-v2.ts`, `lib/ai/index.ts`, `lib/ai/validate.ts`,
`lib/ai/assistant.ts`, `lib/questions/generate.ts`,
`lib/questions/combinations.ts`, `lib/results/build.ts`,
`lib/results/summary.ts`, `app/(app)/results/[id]/page.tsx`,
`content/parameters/types.ts` and `data.ts` (the Content V2 shape),
`content/pregnancy/data.ts`, `app/(marketing)/page.tsx`,
`app/(marketing)/pricing/page.tsx`, `app/privacy-first/page.tsx`,
`components/SiteHeader.tsx`, `lib/entitlements.ts`,
`scripts/verify-content.ts`, `scripts/verify-seo.ts`,
`locales/en.json`, and any golden-set fixtures for the analysis.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause (not the symptom), fix the cause,
rerun that gate. Repeat until green. After five genuine attempts on one
failure, log it precisely in `PROJECT_CONTEXT.md` Open items (file,
test name, exact error, what was tried, why it could not be fixed) and
continue. **Never delete a failing test. Never weaken an assertion.
Never skip a test. Never change an expected value to match wrong
output. Never comment out a check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies,
`supabase/migrations/` (add new only). `verify:pii` must stay 22/22 +
canary.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + text label, **red ONLY for critical medical values**,
mobile-first, 44px touch targets, no horizontal scroll at 390px.

---

## ⛔ SAFETY AND TRUTH RULES (absolute)

**T1. THE AI NEVER DECIDES A FLAG.** Flags are computed in code by the
frozen `flagging.ts` against the lab's printed range. The synthesis
built here may only *explain* patterns among flags that code has
already determined. It may never assert that a value is high or low.

**T2. SYNTHESIS IS NOT DIAGNOSIS.** This is the central risk of this
session. Connecting parameters is exactly where a health product
starts sounding like a doctor.

Permitted: "Your LDL is slightly above the printed range and your HDL
is below it. Doctors usually read lipid results together rather than
one at a time [NCEP/ATP III]."

**Banned:** "This pattern suggests metabolic syndrome." / "These
results together indicate insulin resistance." / any named condition
inferred from a combination of values.

**The rule: describe what the doctor will look at together, and why
they are read together. Never say what the pattern means clinically.**

**T3. NO PREDICTION.** Nothing about what will happen to the reader.

**T4.** No medication names, no doses, no treatment protocols.

**T5.** Never "diagnose / detect disease / screen for / medically
reviewed / AI doctor / cure / treat".

**T6.** No medical reviewer exists. Never imply one.

**T7. EVERY CLAIM CITED.** A cross-parameter statement asserting that
two markers are read together needs a citation like any other claim.
If no citable basis exists for a pairing, **do not make the pairing.**

**T8. SAFETY IS NEVER PAYWALLED.** A critical value and its urgent-care
message must be fully visible to a free user, above any upgrade
prompt. Assert this.

**T9.** Never claim data does not go to the internet.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Results page | New summary section | Safety must stay unblurred |
| 2 | Gemini analysis prompt | New output fields + tone | Token growth, schema break |
| 3 | Analysis validator | Must validate new fields | Invented content slipping through |
| 4 | Golden set | Expectations change | Must update with the prompt, not after |
| 5 | Question engine | Overlaps with synthesis | Duplicate content |
| 6 | Doctor-visit PDF | Should carry the summary | Overflow, print safety |
| 7 | LockedSection | Summary is a gated feature | Blur line correctness |
| 8 | Comparison view | Trend summary already gated | Consistency |
| 9 | Nav | Two new pages | site-coverage 0 orphans |
| 10 | Sitemap + llms.txt | New pages | Regenerate, restore staging artefact |
| 11 | Homepage | Currently unfrozen for edits | Do not restructure |
| 12 | Pregnancy pages | Content V2 parity | Stricter safety framing applies |
| 13 | `verify-content` | New rules needed | Extend before writing |
| 14 | Mobile height budgets | Longer results page | Collapse, never trim |

Before Phase 1, run and paste:
```bash
grep -rln "analysis-v2\|AnalysisOutput\|questionGroups\|urgentCare" \
  app/ lib/ prompts/ supabase/ tests/ \
  --include="*.ts" --include="*.tsx" 2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.

**Test fixtures.** Session B established `tests/fixtures/plans.ts`
seeding free and pro users. **Reuse it — do not create a second
fixture helper.** This session additionally needs:
- a completed report containing a `critical_high` flag (for the
  safety assertion in Phase 1)
- a completed report whose analysis carries `prompt_version: 'v2'`
  (for Phase 1B)
- a report with two or more parameters that trigger a combination rule

Seed via the service-role client against the current database and
clean up after. **Never use the founder account in a test.**

**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, exactly one
`<h1>`, new content *visibly* rendered, **zero console errors and
pageerrors**, no horizontal scroll at 390px, interactions work on
click, at least one page reached by CLICKING from nav. **Test both a
free and a pro fixture** wherever gating applies.

**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans, `e2e/mobile-density.spec.ts`
within budget.

---

## 🔄 ROLLBACK

```bash
git tag pre-synthesis && git push origin pre-synthesis
```
Revert:
```bash
git reset --hard pre-synthesis
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** — stop and revert after five genuine attempts if:
- The analysis validator cannot reliably reject a diagnostic synthesis
- `verify:pii` drops below 22/22
- Golden-set cases cannot be made to pass without weakening them
- The results page cannot meet its mobile height budget with accordions

---

## PHASE 0 — PRE-FLIGHT AND VERIFIER EXTENSION

**0.1** Confirm the previous session is committed:
```bash
git log --oneline -3 && git status
```
Working tree must be clean. **If a session is still running, STOP.**

**0.2** Perform every read in Global Rules. Paste the downstream
inventory grep with a disposition per file.

**0.3** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. Note that 3 live-DB failures in
`tests/batch2-phase1.test.ts` are pre-existing and documented — they
require the founder to re-register on the new database.

**0.4 Extend `verify-content.ts` BEFORE writing anything.** Add rules
for the synthesis layer:
- No text in a summary or synthesis field names a disease as an
  inference from values — extend the banned list with "suggests",
  "indicates", "consistent with", "points to", "signs of" when they
  appear within N words of a condition noun
- Every cross-parameter statement has a citation
- No synthesis text contains a prediction phrase
- Glossary entries carry a citation where they make a factual claim

Run it. Record the failure count as the work list.

**0.5** Tag: `git tag pre-synthesis && git push origin pre-synthesis`

Commit: "synthesis: pre-flight and verifier extension".

---

## PHASE 1 — REPORT-LEVEL SUMMARY AND SYNTHESIS (item 37)

**The core of this session.** Today the results page is 32 isolated
rows. It should open with a short, calm reading of the whole report.

**1.1 The summary has three parts, in this order:**

**Part A — What stands out.** Two to four sentences naming the values
that are outside the range and what a doctor would look at first.
Deterministic ordering: critical first, then furthest outside the
range as a proportion of the range.

**Part B — What is read together.** Where two or more flagged
parameters are clinically read as a group, say so. This is the
cross-parameter synthesis.

Use the existing `lib/questions/combinations.ts` rules table as the
source of truth for which parameters pair — **it already carries a
citation per pairing.** Extend it where a new pairing is genuinely
citable; never invent one.

Worked example of the correct register:
> "Your LDL is a little above the printed range and your HDL is below
> it. Doctors usually read the lipid markers together rather than one
> at a time, because the balance between them matters more than either
> number alone [NCEP/ATP III]."

**That describes what a doctor does. It does not say what the pattern
means.** That distinction is T2 and it is the line this whole phase
turns on.

**Part C — What is steady.** One sentence acknowledging what is within
range. A report where 22 of 32 values are normal should say so — it is
true, it is reassuring, and omitting it makes the page feel more
alarming than the data warrants.

**1.2 Deterministic first, AI second.** Which parameters are flagged,
which pairings fire, and what order they appear in are all computed in
code. The AI phrases the result. **The AI must not select which
parameters to mention** — that is a clinical judgement and it belongs
in code with citations behind it.

**1.3 Single-report and multi-report.** The founder was explicit: a
summary is needed **even for a single report.** Do not gate the
summary's existence on having a trend.

**1.4 Gating.** The report-level summary is a Pro feature per the
established line: data always visible, interpretation gated. Wrap it
in `LockedSection`.

**But the critical exception holds: if the report contains a
`critical_low` or `critical_high` flag, the urgent-care message is
fully visible to a free user, unblurred, above the locked summary.**
Assert this.

**PHASE 1 TESTS** (`tests/synthesis-summary.test.ts`):

Positive: a report with flagged values produces a summary naming them;
the ordering is deterministic (critical first, then proportional
distance); a combination rule that fires appears in Part B with its
citation; a report with 22 of 32 normal produces Part C; a
single-report user gets a summary.

Negative — the critical ones:
- The summary text contains **no** named condition inferred from
  values (assert against the extended banned list)
- The summary contains no prediction phrasing
- The summary names **only** parameters present in the report (assert
  every parameter named exists in the fixture data)
- A combination rule does **not** fire when only one of its two
  parameters is flagged
- The AI cannot change which parameters are named (assert the
  deterministic selection is passed as input and the output set
  matches it exactly)
- A free user with a critical value sees the urgent message unblurred
  above the locked summary

Edge: an all-normal report produces a calm summary with no Part A; a
report with a single parameter produces a valid summary; a report
where every value is uncomparable produces a sensible summary; a
report with 40 parameters does not produce an unreadably long summary
(assert a practical length cap).

**PHASE 1 PLAYWRIGHT** at 390×844 AND 1280×800, with free and pro
fixtures: pro sees the summary; free sees the lock; a free user with a
critical value sees the urgent message unblurred; zero console errors;
no horizontal scroll; the results page stays within its height budget.

Gate: 3-part standard + full regression. Commit: "feat: report-level
summary with cited cross-parameter synthesis".

---

## PHASE 1B — EXISTING COMPLETED REPORTS

Reports already in the database were analysed with prompt v2 and have
no summary. After this session ships, a user opening an older report
sees the new page layout with a missing or empty summary section.

**1B.1** Count the affected rows and paste the result:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
Promise.all([
  sb.from('reports').select('id',{count:'exact',head:true})
    .eq('status','complete'),
  sb.from('analyses').select('prompt_version'),
]).then(([r,a]) => {
  const by = {};
  for (const x of (a.data ?? [])) by[x.prompt_version ?? 'null'] =
    (by[x.prompt_version ?? 'null'] ?? 0) + 1;
  console.log('complete reports:', r.count, 'by prompt_version:', by);
});
"
```

**1B.2 Decide and document the behaviour.** Three options — state
which was chosen and why:
- Render the summary section only when the analysis carries one, and
  show nothing otherwise (simplest, no empty state)
- Show a short line offering to re-analyse the report
- Backfill by re-running analysis on existing reports (costs tokens,
  and the source PDF is already deleted so only the stored parameters
  are available — which is actually sufficient, since the summary is
  built from parameters not from the PDF)

**Recommended: the first.** An older report is not broken; it simply
predates the feature. An empty section heading would look like a bug.

**1B.3** Whatever is chosen, an older report must not render an empty
heading, a loading state that never resolves, or an error.

**PHASE 1B TESTS:**

Positive: a report with a v2 analysis renders without a summary
section and without error; a report with a v3 analysis renders the
summary.

Negative: an older report does not render an empty summary heading
(assert the heading is absent, not present-and-empty); an older report
does not show a locked section promising content that will never load.

Edge: a report whose analysis row is missing entirely renders the
parameters without crashing; a report mid-migration between versions
is handled.

Gate: 3-part standard. Commit: "fix: older reports render cleanly
without a summary".

---

## PHASE 2 — GEMINI ANALYSIS PROMPT PARITY (item 39)

The parameter pages now open with purpose and warmth. The results
page — where the user actually is — still reads flat. A user who lands
on `/parameters/serum-iron` from search and then uploads a report
currently gets two different voices.

**2.1** Create `prompts/analysis-v3.ts` (version it; store
`prompt_version` as before). Carry forward everything in v2 and add:

- The Content V2 writing stance: write as if answering a specific
  person who has just read their own result and is confused. Warmth is
  not softness — no "don't worry", no false reassurance.
- The S1–S8 sentence discipline, restated explicitly
- The summary output fields from Phase 1
- An explicit instruction that the deterministic selections — which
  parameters, which pairings, which order — are **provided as input**
  and may only be rephrased, never altered or added to

**2.2** Extend the validator (`lib/ai/validate.ts`):
- The new summary fields are present and non-empty
- No parameter is named that is not in the input set
- No numeric value appears that is not in the input data
- No named condition is inferred (T2)
- Sentence-length rule enforced on model output — reject and retry
  once on violation
- `urgentCare` true if and only if a critical flag exists — existing
  rule, must not regress

**2.3 Update the golden set with the prompt, in the same commit.**
The existing expectations encode the old flat tone. Changing them is
**not** weakening a test — it is updating an expectation that has
become wrong. Document each changed case and why. Any golden case
whose expected output should not change must still pass untouched.

**2.4** Record before/after `tokens_in` and `tokens_out` for a
representative report. The summary adds input; state the cost delta
honestly.

**PHASE 2 TESTS** (`tests/synthesis-analysis-prompt.test.ts`):

Positive: v3 output includes the summary fields; the tone instructions
are present in the prompt; the golden set passes with documented
updated expectations; a 32-parameter report produces valid output.

Negative: output naming a parameter not in the input fails validation;
output containing a value not in the input fails; output inferring a
condition fails; output with a sentence over 25 words triggers the
retry path; `urgentCare: false` with a critical flag still fails.

Edge: an all-normal report produces a short calm summary; a
single-parameter report produces valid output; a report with unmatched
parameters is handled without inventing an explanation.

Gate: 3-part standard + golden set green + token delta reported.
Commit: "feat: analysis prompt v3 — tone parity and report summary".

---

## PHASE 3 — GLOSSARY PAGE (item 9)

Parameter pages use terms a reader will not know — inflammation,
adrenal glands, pituitary, thyroid, enzyme, antibody, plasma, serum,
metabolism, and others found during the pass.

**3.1** `content/glossary/data.ts` and `app/glossary/page.tsx`.

Each entry: the term, a plain-language definition following S1–S8, and
a citation where it makes a factual claim. An anchor per term so
`/glossary#inflammation` links directly.

**3.2** Inline links from parameter pages. When a term first appears
on a page, link it to its glossary anchor.

**Not tooltips.** They fail on mobile — where most of your traffic
will be — and their content is invisible to search engines. A page
with anchors is mobile-friendly, indexable, and each term becomes its
own long-tail target. "What are adrenal glands" is a real query.

**3.3 Full SEO treatment.** `/glossary` and `/compare` are indexed
content pages. All 26 rules from PROJECT_CONTEXT apply and
`verify-seo` must pass on both. Restated for enforcement:

- Exactly one `<h1>` containing the primary keyword in layman's
  phrasing
- ≥3 `<h2>`, of which ≥2 are question-form
- Unique `<title>` ≤60 chars; unique meta description 120–155 chars,
  answer-first
- Canonical absolute from `lib/brand.ts`; OpenGraph tags present
- `primaryKeyword` in title, h1, meta and the first 150 words, under
  2.5% density
- `Article` (or `MedicalWebPage` where appropriate) + `FAQPage` +
  `BreadcrumbList` JSON-LD, all parseable, with the publisher and date
  fields added in the previous session
- Answer-first opening; ≥4 FAQ pairs
- Real `<table>` markup with `<th>` where tabular
- Body server-rendered — the opening sentence present in initial HTML
- ≥3 contextual internal links
- Meaningful `alt` or `aria-label` on any image or SVG
- Visible `Last reviewed:` date
- In `sitemap.ts` and `public/llms.txt`
- Reachable from the nav within two clicks — site-coverage 0 orphans

Each glossary term is its own long-tail target: "what are adrenal
glands", "what is inflammation in the body". Write the H2s as real
search phrasing, not as labels.

**PHASE 3 TESTS** (`tests/synthesis-glossary.test.ts`):

Positive: every glossary entry has a definition and an anchor; factual
claims carry citations; `/glossary#inflammation` resolves; parameter
pages link to the glossary; the page passes all SEO rules.

Negative: no glossary definition contains a diagnosis phrase or a drug
name; no anchor is duplicated; no inline link points at a
non-existent anchor (assert every link resolves).

Edge: a term appearing on 40 pages is linked on each without breaking
the repetition rule; a term with a very long definition renders at
390px; the page with 50+ entries stays within the mobile height budget.

**PHASE 3 PLAYWRIGHT** at both viewports: the glossary renders;
clicking a term link from a parameter page lands on the right anchor;
reachable from the nav; zero console errors; no horizontal scroll.

Gate: 3-part standard + site-coverage 0 orphans. Commit: "feat:
glossary page with inline links from parameter pages".

---

## PHASE 4 — PRIVACY DECLARATION ON THE HOMEPAGE (item 10)

Privacy is the differentiator. It currently lives on `/privacy-first`
and is barely visible from the homepage.

**4.1** `app/(marketing)/page.tsx` is unfrozen for this. **Read it
fully first. Add a section — do not restructure the page or alter
existing copy.**

**4.2** The section states the honest claims, briefly, with a link to
the full page:
- Your name and identifying details never reach the AI — only an age
  band, sex and the numeric values are sent
- Your original file is deleted within seconds unless you choose to
  keep it
- The AI providers operate under business terms that prohibit training
  on your data
- Never sold, never shared with advertisers
- **"Safety information is never behind a paywall"** — this is true
  and no competitor says it

**4.3 The banned absolutes still apply.** No "never leaves your
device", no "zero-knowledge", no "fully offline". The honest version
is stronger and the verifier enforces it.

**PHASE 4 TESTS:**

Positive: the section renders on the homepage; it links to
`/privacy-first`; the safety-never-paywalled line is present.

Negative: no banned absolute appears (assert); the existing homepage
h1 is unchanged (assert the exact string — this proves no
restructuring); `verify:seo` still passes on the homepage.

Edge: the section renders at 390px without horizontal scroll; the
homepage stays within its height budget.

**PHASE 4 PLAYWRIGHT** at both viewports: the section is visible; the
link navigates; zero console errors.

Gate: 3-part standard + `verify:seo` 100%. Commit: "feat: privacy
declaration on the homepage".

---

## PHASE 5 — FREE VS PAID COMPARISON PAGE (item 11)

The pricing page has a "What does each plan include?" section. The
founder wants a dedicated page — clearer, and sendable in emails later.

**5.1** `app/compare/page.tsx`, linked in the nav.

A real `<table>` with `<th>` — AI engines extract tables; CSS-grid
fakes are invisible to them. Rows follow the established gating line:

| | Free | Pro |
|---|---|---|
| Reports | 2 ever | Unlimited |
| Every value, unit, range and flag | Yes | Yes |
| Comparison table with real numbers | Yes | Yes |
| Critical value alerts | **Always** | Always |
| All content pages | Yes | Yes |
| Report summary and what it means | — | Yes |
| Cross-report doctor questions | — | Yes |
| Doctor-visit PDF | — | Yes |
| Results assistant | — | Yes |
| Family profiles | — | Up to 4 |
| Retest reminders | — | Yes |

**5.2** State the principle plainly: your data is always yours and
always visible; the interpretation and the tools are the product.
Safety information is never gated.

**5.3** Indexed marketing page — all 26 SEO rules apply. Currency
handling must match the pricing page: both currencies in the DOM for
cacheability, only the visitor's shown.

**5.4** Link from `/pricing` and from the nav.

**PHASE 5 TESTS:**

Positive: the page renders with a real `<table>`; every gating row
matches `lib/entitlements.ts` (assert against the source of truth, not
a hardcoded list); the currency shown matches the detected country.

Negative: the table does not claim a feature the entitlements model
does not grant (assert row-by-row); no banned marketing term; a
non-India visitor sees no INR.

Edge: the table scrolls within its container at 390px without the page
scrolling horizontally; an admin sees the currency toggle.

**PHASE 5 PLAYWRIGHT** at both viewports: the page renders; reachable
by clicking from the nav; the table is readable at 390px; zero console
errors.

Gate: 3-part standard + `verify:seo` 100% + site-coverage 0 orphans.
Commit: "feat: free vs paid comparison page".

---

## PHASE 6 — PREGNANCY CLUSTER PARITY (item 38)

Content V2 improved the 151 parameter pages and explicitly left the 16
pregnancy pages behind. They now lag on purpose, consequences, food
and citations.

**6.1** Bring them to the same standard: purpose, analogy where
honest, consequences as mechanism where citable, food sources with
both regions where meaningful, citations with document titles and
verified URLs.

**6.2 Pregnancy content is stricter, not equal.** The existing rules
hold and are not relaxed by this session:
- The obstetrician-first line stays prominent on every page
- Reassurance phrasing remains banned — no "probably fine", no
  "nothing to worry about"
- Trimester-specific ranges only where genuinely published, with the
  source named and the population noted
- ATA guidance that population- and laboratory-specific trimester
  ranges are preferred must remain stated

**6.3** Food sources in pregnancy need particular care. Foods only, no
supplement doses — folic acid dosing in pregnancy is a treatment
protocol and stays banned under T4.

**PHASE 6 TESTS:**

Positive: all 16 pregnancy pages have purpose; citations carry
document titles; the obstetrician line is present on every page.

Negative: no banned reassurance phrase (assert); no supplement dose
appears (assert); no trimester range lacks a citation; the stricter
pregnancy rules were not relaxed to match the parameter pages.

Edge: a pregnancy test with no published trimester-specific range says
so honestly rather than borrowing the non-pregnant range; a page
whose food section would require a dose omits the section instead.

Gate: 3-part standard + `verify:content` 0/0. Commit: "content:
pregnancy cluster brought to Content V2 parity".

---

## PHASE 7 — PASSWORD RESET AND ACCOUNT DELETION VERIFICATION (26, 27)

These flows exist but have never been verified end to end. **This
phase verifies and fixes what is broken — it does not rebuild working
flows.**

**7.1 Password reset.** Trace the flow in code and state:
- Which sender does the email use — Supabase's own SMTP or Resend via
  the custom SMTP configuration?
- Does the reset link resolve to `readmyreport.com`?
- Does the reset actually change the password?
- Does the user land signed in, or at the sign-in page?

Fix anything broken. Note that Supabase auth emails use Supabase's
templates even when routed through Resend — if they are unbranded,
record it as an open item rather than rewriting templates here.

**7.2 Account deletion.** Trace the cascade and state exactly what is
deleted:
- The auth user
- The profile
- Reports, report_parameters, analyses, ocr_snapshots
- Consents, family members, usage_events
- Stored files in the intake bucket
- What is **retained** and why — invoices and payments must be
  retained for tax compliance, which is lawful and correct, but the
  privacy page must say so if it does not already

**Verify against the live database**, not by reading code. Create a
test user, delete it, and query for orphans.

**7.3** Confirm the deletion confirmation email sends.

**PHASE 7 TESTS:**

Positive: a reset request sends an email; the reset link is valid; the
password actually changes; deletion removes the user and cascades.

Negative — the critical ones: after deletion, **no orphaned row
remains** in any table referencing the deleted user (assert per table);
no stored file remains in the bucket; a reset link cannot be reused; a
reset request for an unregistered email does not reveal whether the
account exists.

Edge: deletion of a user with 5 reports and 3 family members cascades
fully; deletion of a user with an active subscription is handled
sensibly — state the chosen behaviour; a reset requested twice
invalidates the first link.

Gate: 3-part standard + the live orphan audit pasted. Commit: "verify:
password reset and account deletion, with orphan audit".

---

## PHASE 8 — DOWNSTREAM SWEEP

Address every row of the inventory and state each outcome in writing.

**8.1** The doctor-visit PDF should carry the report summary — it is
the most useful thing to hand a doctor. Add it, and confirm the PDF
still generates and does not overflow.

**8.2** Confirm the question engine and the new synthesis do not
duplicate each other. If a pairing appears in both the summary and the
questions, that is repetition — decide which owns it and state the
decision.

**8.3** Regenerate the search index and `llms.txt` for the two new
pages, then **restore the committed staging artefact** after
`cf:build` per the established lesson.

**8.4** Confirm mobile height budgets with the longer results page —
collapse into accordions with content in the HTML, never trim.

**8.5** Confirm the results assistant's `explain_simpler` does not
contradict the new summary.

Gate: every row addressed + full regression. Commit: "synthesis:
downstream sweep".

---

## PHASE 9 — FULL VERIFICATION AND DEPLOY

**9.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0 including the new synthesis rules
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # 0 orphans, budgets met
npm run build
```

**9.2 Regression matrix — every row green before deploy:**

| Area | Check | Result |
|---|---|---|
| Synthesis | No condition inferred from values | |
| Synthesis | Only input parameters named | |
| Determinism | AI cannot change the selection | |
| Safety | Critical message unblurred for free users | |
| Gating | Summary locked, data visible | |
| Analysis v3 | Golden set green with documented updates | |
| Tokens | Cost delta reported | |
| Glossary | Every inline link resolves | |
| Homepage | h1 unchanged, no banned absolute | |
| Compare | Rows match entitlements source of truth | |
| Pregnancy | Stricter rules not relaxed | |
| Deletion | Zero orphans in live audit | |
| Reset | Link resolves to production domain | |
| Doctor PDF | Carries summary, no overflow | |
| Mobile | Budgets met via accordions | |
| Older reports | Render cleanly without a summary | |
| New pages SEO | /glossary and /compare pass all 26 rules | |
| pii-strip | 22/22 + canary unchanged | |

**9.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**9.4 Live verification** — paste each:
```bash
for p in / /compare /glossary /pricing /privacy-first; do
  printf "%-18s " "$p"
  curl -o /dev/null -sw "%{http_code} %{time_total}s\n" \
    "https://readmyreport.com$p"
done
```

**9.5 Founder checklist** — output numbered, with what a pass looks
like:
1. Open a completed report as a Pro user — the summary appears and
   reads like a person wrote it
2. Open the same as a free user — the summary is locked, every value
   still visible
3. Confirm a report with a critical value shows the urgent message
   unblurred to a free user
4. Open `/compare` from the nav
5. Open `/glossary` and click through from a parameter page
6. Request a password reset — branded sender, working link
7. Delete a test account and confirm the data is gone

**9.6** Update `PROJECT_CONTEXT.md`: the synthesis architecture and
why selection is deterministic, the T2 line between synthesis and
diagnosis, analysis v3 and the golden-set update, the glossary
pattern, the deletion cascade and what is lawfully retained, new
lessons.

**9.7** Write `SYNTHESIS_REPORT.md` with the regression matrix, the
token delta, the deletion orphan audit, and any open items. Push to
develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not let the AI select which parameters appear in the summary
- Must not infer or name a condition from a combination of values
- Must not gate a critical value or its urgent message
- Must not invent a cross-parameter pairing without a citation
- Must not relax the pregnancy cluster's stricter safety rules
- Must not restructure the homepage — add a section only
- Must not rebuild working auth flows in Phase 7 — verify and fix only
- Must not trim content to meet a height budget
- Must not edit any frozen file
