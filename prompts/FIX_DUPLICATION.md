# ReadMyReport — Fix: Page Template Duplication + Stored Duplicate Rows + HbA1c Range Context

## HOW TO USE
Read this file completely. Execute phases 0–5 sequentially. Commit
after every milestone. Do not ask for approval.

---

## THE BUGS — CONFIRMED WITH EVIDENCE

### BUG 1 — Every parameter page renders the same text twice (TEMPLATE bug)

`app/parameters/[slug]/page.tsx`:
```
line 170-171:  <p data-testid="answer-lede">{p.whatItIs} {p.whyTested}</p>
line 209:      <p>{p.whatItIs}</p>          ← same field, rendered again
line 216:      <p>{p.whyTested}</p>          ← same field, rendered again
```

The lede concatenates `whatItIs` and `whyTested`. Then the
"What is X?" and "Why is X tested?" sections render those exact same
two fields below. Every one of the 151 parameter pages shows the same
sentences twice, a few hundred pixels apart.

**This is a template bug, not a content bug.** The Batch 2 repetition
fix compared `inPlainWords` against the first FAQ answer — a different
pairing — and rewrote 79 parameters' content that was never the
problem. That work is not wasted (the content is better) but it did
not fix what the user is seeing.

Live example — `/parameters/hba1c`:
- Lede: "HbA1c looks at haemoglobin, the part of red blood cells that
  carries oxygen. It measures how much blood sugar (glucose) has stuck
  to it. Because red cells live a while, this reflects your average
  sugar over about two to three months. This test shows your blood
  sugar pattern over months, helping your doctor see how well it is
  managed."
- "What is HbA1c?": first three sentences repeated verbatim
- "Why is HbA1c tested?": last sentence repeated verbatim

### BUG 2 — Duplicate rows still stored for reports processed before the dedup fix

Report `0700951d-5654-420f-a35c-b37a1404f74a` still has 6 rows for
3 parameters:

| id | raw_name | value | unit | flag |
|---|---|---|---|---|
| de7fd874… | Hemoglobin A1c | 6.9 | **null** | high |
| b1209282… | Hemoglobin A1c | 6.9 | % | high |
| 461ae4ae… | Cholesterol - Total | 162 | **null** | normal |
| 228ab79b… | Cholesterol - Total | 162 | mg/dL | normal |
| ad8f92b6… | Hemoglobin | 15.1 | **null** | normal |
| 89b8d942… | Hemoglobin | 15.1 | gm/dL | normal |

Deduplication was added to the pipeline for NEW reports, but the
backfill only recomputed flags — it did not remove rows already
stored. Every report processed before the dedup fix still shows
duplicates.

### BUG 3 — HbA1c reference range lacks context for people with diabetes

The results page shows "Your lab's range: 0 – 5.7 %" for HbA1c. That
is the non-diabetic reference interval. For a person already
diagnosed with diabetes, the clinically relevant target is different
— ADA guidance for most non-pregnant adults with diabetes is
below 7% [ADA, 2024], individualised by the doctor.

Presenting only 0–5.7% without that context is misleading for a
diabetic user reading their own report. **We must not diagnose, and
must not tell anyone what their target is — that is their doctor's
decision.** But we can and should state, factually and calmly, that
reference intervals for HbA1c differ depending on whether someone
has a diagnosis, and that their doctor sets the target.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`app/parameters/[slug]/page.tsx` fully,
`content/parameters/data.ts` (structure and the `whatItIs`/`whyTested`/
`inPlainWords` fields), `scripts/verify-content.ts`,
`scripts/backfill-flags.ts` (the pattern to follow for Phase 2),
`lib/pipeline/dedupe.ts`, `locales/en.json` (parameters + results
sections), `lib/results/build.ts`.

**Commit after every milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error,
diagnose the real root cause, fix the cause, rerun that gate. Repeat
until green. After five genuine attempts on one failure, log it in
`PROJECT_CONTEXT.md` Open items (file, test, exact error, what was
tried, why it could not be fixed) and continue to the next phase.
Do not abandon a phase before five attempts, and do not spend more
than five on one failure. **Never delete a failing test. Never weaken an
assertion. Never skip a test. Never change an expected value to match
wrong output. Never comment out a check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` (and its `supabase/functions/_shared/` copy),
`supabase/migrations/`. `verify:pii` must stay 22/22 + canary.

**Plain-language standard S1–S8** applies to any copy written today.

---

## 🔄 ROLLBACK

```bash
git tag pre-dupfix && git push origin pre-dupfix
```
Revert:
```bash
git reset --hard pre-dupfix
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```
Phase 2 (DB row deletion) is NOT revertible by git — see Phase 2 for
its own safety requirements.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Must verify |
|---|---|---|---|
| 1 | Parameter pages (151) | Lede no longer duplicates sections | Content still complete, SEO intact |
| 2 | `verify-seo` | Keyword-in-first-150-words rule reads the lede | Rule still passes after the change |
| 3 | `verify-content` | New anti-duplication rule added | 0/0 after fix |
| 4 | Results page | Duplicate cards disappear after Phase 2 | Counts change |
| 5 | Results summary | Total parameter count drops per affected report | Arithmetic still sums |
| 6 | Dashboard flag count | Per-report count changes | Matches stored rows |
| 7 | Comparison view | Fewer rows for affected reports | Renders correctly |
| 8 | JSON-LD FAQPage | Built from the same fields | Still valid schema |
| 9 | Search index | Built from parameter content | Regenerate after change |
| 10 | Stored reports | Rows deleted from DB | No orphaned analyses |

Before Phase 1, run and paste:
```bash
grep -rln "whatItIs\|whyTested" app/ lib/ scripts/ components/ \
  --include="*.ts" --include="*.tsx" 2>/dev/null | sort
```
State for each file: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase)

**Part 1 — vitest:** positive, negative, edge named cases.
**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, exactly one
h1, changed content visibly rendered, **zero console errors and
pageerrors**, no horizontal scroll at 390px, interactions work on click,
at least one page reached by CLICKING from nav.
**Part 3 — Verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Perform every read in Global Rules. Paste the downstream
inventory grep output with a one-line disposition per file.

**0.2** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.3** Count the DB damage:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters')
  .select('report_id, raw_name, canonical_value')
  .then(({ data, error }) => {
    if (error) return console.log(error);
    const seen = new Map();
    let dupes = 0;
    for (const r of data) {
      const k = r.report_id + '|' +
        r.raw_name.toLowerCase().replace(/[^a-z0-9]/g,'') + '|' +
        r.canonical_value;
      if (seen.has(k)) dupes++; else seen.set(k, r);
    }
    console.log('total rows:', data.length,
      'duplicate rows to remove:', dupes);
  });
"
```
Paste the numbers.

**0.4** Tag: `git tag pre-dupfix && git push origin pre-dupfix`

Commit: "fix: pre-flight baseline for duplication bugs".

---

## PHASE 1 — FIX THE PAGE TEMPLATE DUPLICATION

**1.1** Read `app/parameters/[slug]/page.tsx` fully. Understand why the
lede exists (it is the answer-first opening that `verify-seo` checks
for the primary keyword in the first 150 words) before changing it.

**1.2 The fix.** The lede and the sections must not render the same
text. Choose ONE of these approaches and apply it consistently to all
151 parameters. **Read the data structure first, then decide which is
achievable without inventing content:**

**Option A (preferred) — a dedicated lede field.**
Add `answerLede: string` to the parameter type: a 2–3 sentence
answer-first opening that is distinct from both `whatItIs` and
`whyTested`. It must contain the primary keyword (for `verify-seo`)
and answer the page's title question directly. Then:
- line 171 renders `{p.answerLede}`
- line 209 still renders `{p.whatItIs}`
- line 216 still renders `{p.whyTested}`
Write `answerLede` for all 151 parameters. It must share ≤3
consecutive words with `whatItIs`, `whyTested` AND `inPlainWords`.

**Option B (fallback if A is too large) — remove the duplicate sections.**
Keep the lede as the concatenation, and delete the "What is X?" and
"Why is X tested?" sections entirely, since the lede already says both.
This is simpler but loses two question-form H2s, which `verify-seo`
requires (≥2 question-form H2s per page) — so the FAQ block must
compensate. **Only choose B if A cannot be completed; state the reason.**

**1.3 Add the anti-duplication rule to `verify-content.ts` BEFORE
writing any content:**
```
PAGE DUPLICATION RULE: For every parameter, no two of these four
fields may share more than 3 consecutive words (normalised: lowercase,
punctuation stripped, whitespace collapsed):
  inPlainWords, answerLede, whatItIs, whyTested
Fail with: [PAGE-DUP] <slug> <fieldA> ↔ <fieldB> shared: <sequence>
```
Run it — it will fail on many parameters. That is the work list.

**1.4** Fix every flagged parameter. Never remove a citation. Never
change a numeric value or reference range. Run `verify-content` after
every 20 parameters.

**PHASE 1 TESTS** (`tests/fix-pagedup.test.ts`):

Positive: for all 151 parameters, no two of the four fields share >3
consecutive words; `answerLede` (if Option A) exists and is non-empty
for every parameter; the primary keyword appears in the lede for every
parameter (so `verify-seo` still passes); `verify-content` returns 0/0.

Negative: a deliberately planted parameter whose `answerLede` equals
`whatItIs` fails the new rule; a parameter that lost a citation during
the rewrite fails the citation-adjacency rule; no parameter was
deleted (assert total count unchanged from Phase 0 baseline).

Edge: a parameter whose `whatItIs` is only 4 words does not
false-positive; a parameter with an empty `whyTested` (if any) is
handled without crashing the verifier; a field containing a citation
marker `[WHO, 2011]` normalises correctly for comparison.

**PHASE 1 PLAYWRIGHT** (`e2e/fix-pagedup.spec.ts`) at 390×844 AND
1280×800 — spot-check 10 parameters across panels (hba1c, hemoglobin,
rbc, wbc, ldl-cholesterol, tsh, creatinine, vitamin-d-25-oh, ferritin,
alt-sgpt):
- Each returns 200 with exactly one h1
- **The lede text and the "What is X?" section text are NOT identical**
  (extract both from the DOM and assert they differ)
- The "Why is X tested?" text is not contained in the lede
- Zero console errors or pageerrors
- No horizontal scroll at 390px
- Reached by clicking from `/parameters` (not by typing the URL)

Gate: 3-part standard + full regression + site-coverage 0 orphans.
Commit: "fix: parameter page lede no longer duplicates the What is /
Why tested sections"

---

## PHASE 2 — REMOVE DUPLICATE ROWS FROM STORED REPORTS

Reports processed before the dedup fix still contain duplicate rows.
The Phase-1 backfill in the previous session recomputed flags on both
copies instead of removing one.

**2.1** Write `scripts/dedupe-stored-reports.ts` — a one-off,
idempotent repair script.

**Safety requirements (this deletes data — get them right):**
- **Defaults to `--dry-run`.** A destructive run requires an explicit
  `--apply` flag. Without it, only report what would change.
- Identifies duplicates using the SAME logic as `lib/pipeline/dedupe.ts`
  — **import it, do not reimplement it.** If the shapes differ, adapt
  at the boundary, never fork the rule.
- Identity = same `report_id` + same normalised `raw_name` + same
  `canonical_value`.
- **Keeps the more complete row:** has a unit > missing unit; has a
  range > missing range; higher `extraction_confidence`; then earliest
  `created_at` as the tiebreak. **Merges fields where the loser has a
  value the winner lacks** (e.g. loser has the unit, winner has the
  range → keep both) before deleting the loser.
- Deletes only from `report_parameters`. **Never touches `reports`,
  `analyses`, `ocr_snapshots`, `usage_events` or `audit_log`.**
- Logs every deletion with report_id, raw_name, kept id, deleted id.
- Idempotent — a second run deletes 0 rows.
- Writes an `audit_log` entry recording the maintenance action.

**2.2** Run `--dry-run` first. Paste the full output including the
count of rows that would be deleted.

**2.3** Run with `--apply`. Paste before/after row counts.

**2.4** Verify the specific report:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters')
  .select('raw_name, canonical_value, unit, flag')
  .eq('report_id', '0700951d-5654-420f-a35c-b37a1404f74a')
  .in('raw_name', ['Hemoglobin A1c','Hemoglobin','Cholesterol - Total'])
  .then(({ data, error }) => console.log(error ||
    JSON.stringify(data, null, 2)));
"
```
**Required: exactly 3 rows, each with a non-null unit.** Paste as
evidence.

**PHASE 2 TESTS** (`tests/fix-stored-dedup.test.ts`):

Positive: two rows with the same report+name+value collapse to one;
the kept row has the unit when one copy had it and the other did not;
fields merge (kept row gains the range from the deleted row if it
lacked one); dry-run reports the count without deleting; a second run
deletes 0 rows (idempotent); an `audit_log` entry is written.

Negative: rows with the same name but DIFFERENT values are NOT deleted
(a genuine repeat test must survive — e.g. fasting and post-prandial
glucose on one report); rows from DIFFERENT reports are never merged;
the script does not modify `reports`, `analyses` or any other table
(assert row counts in those tables are unchanged); running without
`--apply` deletes nothing.

Edge: three copies of the same parameter collapse to one; a report
with no duplicates is untouched (in == out); rows differing only in
`raw_name` whitespace or case are treated as the same identity; a
report whose every row is a duplicate never ends up with zero rows.

**PHASE 2 PLAYWRIGHT** at both viewports, against the cleaned report:
- The results page shows HbA1c exactly ONCE (count occurrences in the
  DOM and assert === 1)
- Hemoglobin exactly once
- Cholesterol - Total exactly once
- The summary total matches the new row count
- Zero console errors, no horizontal scroll at 390px

Gate: 3-part standard + dry-run and apply evidence pasted + full
regression. Commit: "fix: remove duplicate parameter rows from
reports stored before the dedup fix"

---

## PHASE 3 — HbA1c REFERENCE RANGE CONTEXT

**The problem:** the results page shows "Your lab's range: 0 – 5.7 %"
for HbA1c. That is the non-diabetic reference interval. A user with
diagnosed diabetes reading their own report is being shown a range
that does not apply to them, with no indication of that.

**What we must NOT do:** we must not diagnose, must not tell anyone
what their target should be, and must not decide whether the user has
diabetes. Targets are individualised by the treating doctor.

**What we CAN do — state the factual context calmly:**

**3.1** Add an optional `rangeContext` field to the parameter type:
a short, cited note displayed beneath the reference range on both the
results card and the parameter page, for parameters where the range
means different things for different people.

For HbA1c the note should convey, in plain language and within S1–S8:
- The range printed on a report is usually the non-diabetic reference
  interval [ADA, 2024]
- For someone already diagnosed with diabetes, the doctor sets an
  individual target, which is commonly different from that reference
  [ADA, 2024; RSSDI, 2022]
- ADA notes targets are individualised by age, other conditions and
  how long someone has had diabetes [ADA, 2024]
- Escalation: "Your doctor sets the target that is right for you."

**Do not state a specific target number as if it applies to the
reader.** You may state that ADA publishes a general target of below
7% for many non-pregnant adults with diabetes, attributed and framed
as general guidance, never as the reader's target.

**3.2** Apply `rangeContext` to the parameters where this genuinely
matters. Add it ONLY where a real, citable divergence exists:
- HbA1c (diagnosed vs not) [ADA, 2024; RSSDI, 2022]
- Fasting glucose (same reasoning) [ADA, 2024]
- LDL Cholesterol (targets differ by cardiovascular risk category)
  [Lipid Association of India, 2020]
- TSH (age-adjusted upper limit; pregnancy trimester-specific)
  [ATA, 2012]
Leave `rangeContext` undefined everywhere else. **Do not invent a
context note to fill the field.**

**3.3** Render it: on the results card beneath the range line, and on
the parameter page inside the reference-range box. Style as a calm
note — muted text, information icon, never red, never alarming.

**PHASE 3 TESTS** (`tests/fix-range-context.test.ts`):

Positive: HbA1c has a `rangeContext` with at least one citation; the
note renders on the results card and the parameter page; parameters
without `rangeContext` render nothing extra (no empty box).

Negative: `rangeContext` contains no diagnosis phrase, no "you have",
no medication name, and does not tell the reader what their target is
(assert against the banned-phrase list plus the phrases "your target
is", "you should aim for"); the note is not styled with the critical
red token.

Edge: a parameter with `rangeContext` but no printed range on the
report still renders sensibly; the note does not break the card layout
at 390px; a very long note wraps without overflow.

**PHASE 3 PLAYWRIGHT** at both viewports:
- `/parameters/hba1c` shows the range context note visibly
- The results page card for HbA1c shows the note beneath the range
- The note is not red
- Zero console errors, no horizontal scroll at 390px

Gate: 3-part standard + `verify:content` 0/0. Commit:
"content: add cited reference-range context for HbA1c, fasting
glucose, LDL and TSH"

---

## PHASE 4 — DOWNSTREAM SWEEP

Check every row of the Downstream Impact Inventory and state the
outcome of each in the final report.

**4.1** `verify-seo` — the keyword-in-first-150-words rule reads the
lede. After Phase 1 changed the lede, confirm 100% still passes.

**4.1b Meta descriptions.** Check whether any meta description is
derived from `whatItIs`, `whyTested` or the lede. If so, the Phase 1
change may have altered it. Confirm every parameter page still has a
unique meta description of 120–155 characters containing the primary
keyword. If descriptions are generated from the lede, verify none now
exceeds 155 characters or lost its keyword.

**4.2** JSON-LD — the `FAQPage` and `MedicalWebPage` blocks are built
from the same fields. Confirm the schema is still valid and parseable
on 5 spot-checked pages.

**4.3** Search index — regenerate `public/search-index.json` after the
content change and confirm it still resolves synonyms correctly
("Hb" → Hemoglobin, "SGPT" → ALT).

**4.4** Results summary — after Phase 2 removed rows, the totals for
affected reports change. Confirm the summary arithmetic still sums to
the new total.

**4.5** Dashboard — the per-report flag count and headline value change
for affected reports. Confirm both are correct against the cleaned data.

**4.6** Comparison view — fewer rows for affected reports. Confirm it
renders correctly with no missing-value artefacts.

**4.7** `llms.txt` — regenerate if the content change affects it, and
restore the committed staging version per the established lesson so
the production artefact is not accidentally committed.

**PHASE 4 TESTS:**

Positive: `verify-seo` 100% after the lede change; JSON-LD parses on
all spot-checked pages; search index resolves the synonym cases; the
dashboard count matches stored rows for the cleaned report.

Negative: no page lost its FAQ block or Sources section during the
Phase 1 rewrite; no orphaned `analyses` row exists for a report whose
parameters were deduplicated; the search index contains no entry for
a deleted duplicate.

Edge: a report reduced from 32 to 29 rows renders its summary
correctly; the comparison view handles a report that lost rows since
its last render.

Gate: every inventory row accounted for in writing + full regression.
Commit: "fix: downstream sweep after duplication fixes"

---

## PHASE 5 — FULL SWEEP, VERIFY, DEPLOY

**5.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary — must not regress
npm run verify:content    # 0/0 including the new page-dup rule
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # all specs, site-coverage 0 orphans
npm run build
```

**5.2 Regression matrix — confirm each in writing:**

| Area | Check | Result |
|---|---|---|
| Parameter pages | Lede differs from sections on all 151 | |
| verify:seo | 100% after lede change | |
| Stored reports | No duplicate rows remain | |
| Results page | Each parameter appears once | |
| Results summary | Counts sum to new total | |
| Dashboard | Flag count and headline correct | |
| Comparison | Renders with reduced rows | |
| JSON-LD | Valid on spot-checked pages | |
| Search index | Synonyms still resolve | |
| Range context | Renders, cited, not red, no target claim | |
| Meta descriptions | Unique, 120–155 chars, keyword present | |
| Fresh upload | New report has zero duplicate rows | |
| Edge Function | Dedup deployed and running | |
| pii-strip | 22/22 + canary unchanged | |
| Frozen parity | flagging.ts copies byte-identical | |

Any row not green blocks the deploy.

**5.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**5.4** Live verification — paste each output:
```bash
curl -s https://aihealthlens.usdvisionai.workers.dev/parameters/hba1c \
  | grep -o "HbA1c looks at haemoglobin" | wc -l
```
**Required: 1, not 2.** (The lede must no longer repeat the section.)

```bash
curl -o /dev/null -w "%{http_code} %{time_total}s\n" \
  https://aihealthlens.usdvisionai.workers.dev/parameters/hba1c
curl -o /dev/null -w "%{http_code} %{time_total}s\n" \
  https://aihealthlens.usdvisionai.workers.dev/parameters/rbc
```
Both 200, under 1 second.

**5.5** Open the cleaned report in a browser and confirm visually:
HbA1c appears once, Hemoglobin once, Total Cholesterol once, the
range-context note is visible on HbA1c, and the summary adds up.

**5.5b Fresh upload regression test — the pipeline must stay clean.**
Phase 2 cleaned rows already stored. This proves NEW uploads do not
reintroduce duplicates.

Upload the same source PDF again through the deployed site (or reset
and reprocess an existing report if the PDF is still in storage).
Then check the newly created report:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters')
  .select('raw_name, canonical_value, unit, flag')
  .eq('report_id', '<NEW_REPORT_ID>')
  .order('raw_name')
  .then(({ data, error }) => {
    if (error) return console.log(error);
    const names = data.map(r => r.raw_name);
    const dupes = names.filter((n,i) => names.indexOf(n) !== i);
    console.log('rows:', data.length,
      'duplicate names:', dupes.length ? dupes : 'none');
  });
"
```
**Required: 'duplicate names: none'.** If duplicates appear on a fresh
upload, the Edge Function dedup is not running — diagnose and fix
before considering this session complete. Paste the output.

Also confirm the Edge Function copy of the dedup logic is current:
```bash
npx supabase functions deploy process-report \
  --project-ref cpgopirrlqivkbtyupkl
```
The dedup added in the previous session lives in the Edge Function;
if it was deployed before this session's changes, redeploy it.

**5.6** Update `PROJECT_CONTEXT.md`:
- New lesson: the Batch-2 repetition rule compared `inPlainWords` to
  the first FAQ answer, but the visible duplication came from the
  lede concatenating `whatItIs` + `whyTested` which are then rendered
  again as sections. **When adding a content rule, verify it matches
  what the user actually sees on the rendered page, not just what the
  data model suggests.**
- New lesson: a backfill that repairs a field does not repair
  structural problems like duplicate rows — those need their own
  migration script.
- The `rangeContext` field and where it applies.
- The page-duplication verifier rule is now permanent.

**5.7** Write `DUPFIX_REPORT.md` with before/after evidence for all
three bugs, and push to develop.
