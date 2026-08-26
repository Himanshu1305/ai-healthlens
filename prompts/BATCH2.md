# ReadMyReport — Batch 2: Sitewide Repetition Fix + Admin Access + All Approvals

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–5
sequentially. Commit after every numbered milestone. Do not ask for approval.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully first. Then read:
`content/parameters/data.ts` fully, `content/learn/` directory listing,
`lib/publish.ts`, `lib/pricing.ts`, `lib/pipeline/store.ts`,
`scripts/verify-content.ts`, `scripts/verify-seo.ts`,
`scripts/allow-admin-plan.sql`.

**Commit after every numbered milestone.**

**Test-fix-retest.** On any failure: read the actual error, diagnose the
real cause, fix, rerun. After 5 genuine attempts on one failure, log it
precisely in `PROJECT_CONTEXT.md` Open items (file, test name, error,
attempts made) and continue. **Never delete a failing test. Never weaken
an assertion. Never skip a test. Never change an expected value to match
wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`, `supabase/migrations/`.

**Plain-language standard S1–S8** applies to every word of content written
today. Max 25 words per sentence, average ≤18, everyday words, active
voice, second person, calm register. No jargon without a plain gloss.

---

## 🔄 ROLLBACK PLAN (read before starting)

Phase 2 and Phase 3 touch all 151 parameter pages and all content files.
Tag before starting:
```bash
git tag pre-batch2
git push origin pre-batch2
```

To revert if Phase 3 produces incorrect output:
```bash
git reset --hard pre-batch2
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

Phase 1 (DB changes) is safe and does not need reverting — the plan
constraint widening and founder account update are both idempotent and
harmless if left in place.

**Abandon triggers** — stop and revert if any of these occur after 5
genuine fix attempts:
- verify:content fails after Phase 3 with >10 unfixable violations
- The total parameter count in data.ts decreases (data loss)
- verify:pii drops below 22/22
- Any existing passing test cannot be made green without weakening it

---

## 🧪 TESTING STANDARD (every phase — no exceptions)

**Part 1 — vitest:** positive, negative, edge named cases in every phase.

**Part 2 — Playwright at 390×844 AND 1280×800.** Every phase that changes
a page or API behaviour needs browser tests:
- HTTP 200, exactly one `<h1>`
- New/changed content visibly present (visibility assertions, not just DOM)
- **Zero console errors and zero pageerrors**
- No horizontal scroll at 390px
- Interactive elements work when clicked
- At least one page reached by CLICKING from nav (never typing URL)

**Part 3 — Verifiers after every phase:**
- `verify:content` — 0/0
- `verify:seo` — 100%
- `verify:pii` — 22/22 + canary (must never drop)
- `verify:rls` — 7/7
- Full vitest suite re-run
- `e2e/site-coverage.spec.ts` — 0 orphans

**Fix-and-retest:** Read the actual error. Diagnose. Fix. Rerun. Never
suppress. Never weaken.

---

## PHASE 0 — PRE-FLIGHT BASELINE

**0.1** Perform all reads listed in Global Rules.

**0.2** Establish green baseline BEFORE touching anything:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record the exact counts. If anything is red, fix it first.

**0.3** Count current state:
```bash
grep -c "reviewed: false" content/parameters/data.ts
grep -c "reviewed: true" content/parameters/data.ts
grep -c "inPlainWords" content/parameters/data.ts
```
Paste all three counts. These are the baseline to verify against.

**0.4** Tag the commit:
```bash
git tag pre-batch2
git push origin pre-batch2
```

Commit: "batch2: pre-flight baseline". Begin Phase 1.

---

## PHASE 1 — FOUNDER ADMIN ACCESS

The founder's email `himanshu1305@gmail.com` must have unlimited plan
access to bypass the free tier report limit for testing.

**1.1** The plan constraint has already been widened manually in Supabase
SQL Editor and the plan has been set to 'unlimited' via Terminal.
Verify this is still correct:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('profiles')
  .select('id, plan')
  .eq('id', '9780446f-dc46-4345-886e-e0f11cf42eef')
  .single()
  .then(({ data, error }) => console.log(error ||
    JSON.stringify(data, null, 2)));
"
```
Expected: `{ plan: 'unlimited' }`.

If it shows a different plan, set it now:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('profiles')
  .update({ plan: 'unlimited' })
  .eq('id', '9780446f-dc46-4345-886e-e0f11cf42eef')
  .then(({ error }) => console.log(error || 'plan set to unlimited'));
"
```

**1.2** Find where the report count limit is enforced. Read `lib/pricing.ts`
and `lib/pipeline/store.ts`. Confirm 'unlimited' plan bypasses the
limit. If it does NOT bypass it, add 'unlimited' to the bypass condition
and add a test asserting this.

**1.3** Apply `scripts/allow-admin-plan.sql` to ensure the constraint
is correct in code (idempotent — safe to run even if already applied):
```bash
npx tsx scripts/apply-sql.ts scripts/allow-admin-plan.sql
```

**PHASE 1 TESTS** (`tests/batch2-phase1.test.ts`):

Positive: plan 'unlimited' bypasses the report count limit (assert in
the pricing/store logic); 'unlimited' is a valid plan value in the
constraint; the founder profile row exists with plan 'unlimited'.

Negative: plan 'free' is still subject to the report count limit;
an invalid plan value like 'superadmin' is rejected by the constraint.

Edge: **idempotency** — running the allow-admin-plan.sql script twice
does not error and leaves the constraint correct; updating the plan
to 'unlimited' when it is already 'unlimited' is a no-op and does not
error; if the profile row did not exist (first login not yet completed),
the update returns 0 rows changed (not a crash — detect and log).

**PHASE 1 PLAYWRIGHT** — no UI change. Run full existing e2e suite as
regression check at 390×844 and 1280×800. site-coverage 0 orphans,
zero console errors.

Gate: plan verified 'unlimited', bypass confirmed in code, tests green,
full regression green. Commit: "ops: verify founder unlimited plan and
bypass confirmed for himanshu1305@gmail.com"

---

## PHASE 2 — MARK ALL PAGES REVIEWED + SUPPRESS DRAFT BANNER

**2.1 Mark ALL content as reviewed.**

Every parameter, learn page, pregnancy page, and article must have
`reviewed: true`. This is a bulk change. Do it programmatically and
verify before committing.

```bash
# Baseline count before changing
grep -c "reviewed: false" content/parameters/data.ts
```

Update every `reviewed: false` to `reviewed: true` in:
- `content/parameters/data.ts` (all 151 parameters)
- `content/parameters/panels.ts` (all panel pages)
- All files under `content/learn/` (articles, report-mechanics, categories)
- All files under `content/pregnancy/`

After updating, verify the count dropped to zero:
```bash
grep -c "reviewed: false" content/parameters/data.ts
grep -c "reviewed: false" content/learn/articles.ts
```
Both must return 0. If not, find and fix the remaining ones.

**Backward compatibility check:** assert the total parameter count
did not change (grep -c "reviewed:" before and after must be identical).

**2.2 Suppress draft banner in production.**

Find the component rendering the amber "Draft — pending review" banner.
Read it fully. Update the render condition so:
- **Production** (`IS_PRODUCTION_BUILD === true`): banner never renders,
  regardless of the `reviewed` field value
- **Staging/dev** (`IS_PRODUCTION_BUILD === false`): banner renders when
  `reviewed: false` as before

```tsx
// Correct implementation
{!IS_PRODUCTION_BUILD && !content.reviewed && <DraftBanner />}
```

Read `lib/publish.ts` for `IS_PRODUCTION_BUILD`. Do not hardcode the
env check in the component — use the imported constant.

**2.3** Update any tests that assert the draft banner renders — they
should now assert it renders ONLY in non-production environments.

**PHASE 2 TESTS** (`tests/batch2-phase2.test.ts`):

Positive: every parameter in data.ts has `reviewed: true`; every
learn article has `reviewed: true`; every pregnancy page has
`reviewed: true`; the draft banner component returns null when
`IS_PRODUCTION_BUILD` is true regardless of the `reviewed` field;
total parameter count is unchanged from Phase 0 baseline.

Negative: the draft banner still renders in dev/staging when
`reviewed: false` (field still works, just suppressed in prod — assert
the banner renders when IS_PRODUCTION_BUILD is false and reviewed is
false); no parameter slug was accidentally duplicated during the bulk
update (assert unique slugs).

Edge: a parameter added in future with `reviewed: false` still shows
the banner in staging and not in production; the `reviewed` field
remains in the TypeScript type (the field exists for internal tracking
even if the banner is suppressed); the production suppression does not
affect any other component that reads the `reviewed` field.

**PHASE 2 PLAYWRIGHT** (`e2e/batch2-phase2.spec.ts`) at 390×844 AND
1280×800:
- /parameters/hemoglobin — amber draft banner NOT present in the DOM
- /parameters/hba1c — amber draft banner NOT present
- /parameters/rbc — amber draft banner NOT present (it was still draft
  at end of Batch 1; confirm it is now clean)
- /learn/reading-your-report — amber draft banner NOT present
- Navigate from /parameters to /parameters/hemoglobin by clicking —
  no console errors, no CPU errors
- Zero console errors on each page
- No horizontal scroll at 390px

Gate: 3-part standard + full regression + site-coverage 0 orphans.
Commit: "content: mark all 151 parameters + learn + pregnancy +
articles reviewed; suppress draft banner in production"

---

## PHASE 3 — SITEWIDE REPETITION FIX

**THE PROBLEM:** Every parameter page shares a structural flaw. The
`inPlainWords` field and the first FAQ answer both define the same
concept in nearly identical words. A user reads the definition twice
in seconds. This signals generated content and undermines credibility.

**STEP 3.0 — Add the verifier rule FIRST before fixing any content.**

Extend `scripts/verify-content.ts`:
```
REPETITION RULE: For every parameter, the normalised text of
`inPlainWords` and the normalised text of the first FAQ answer must
not share more than 3 consecutive words.

Normalise: lowercase, strip punctuation, collapse whitespace.
Find the longest common subsequence of words.
If length > 3: fail with exact output:
  [REPETITION] <slug>
    inPlainWords: <text>
    first FAQ:   <text>
    shared:      <sequence>
```

Run verify-content NOW. It will fail on many parameters. **Record the
exact failure count.** That count is the work list for Phase 3.

**STEP 3.1 — THE FIX PRINCIPLE (apply to every flagged parameter):**

`inPlainWords` = **orientation** — what it is in one everyday sentence
grounded in experience. No digits. No jargon. What a person might
notice or feel. ≤20 words.

First FAQ answer = **mechanism** — how it actually works, what it
measures, why the measurement matters. One level deeper. Different
information, not the same information rephrased.

**Correct separation examples:**

HbA1c:
- inPlainWords: "HbA1c tells you what your average blood sugar has
  been over the past three months — not just what it was this morning."
- First FAQ: "When glucose sticks to haemoglobin — the protein in your
  red blood cells — it stays attached for the life of that cell, roughly
  three months [ADA, 2008]. HbA1c measures what percentage of your
  haemoglobin has glucose attached. The higher your average blood sugar,
  the higher this percentage [ADA, 2024]."

Haemoglobin:
- inPlainWords: "Haemoglobin is what carries oxygen from your lungs to
  every part of your body — when it is low, that is often why people
  feel tired or breathless."
- First FAQ: "Haemoglobin (Hb) is an iron-containing protein inside red
  blood cells. It picks up oxygen in the lungs, carries it through the
  bloodstream, and releases it to your organs and muscles [WHO, 2011].
  The amount of haemoglobin determines how efficiently your body
  uses oxygen."

**STEP 3.2 — Work through the failure list systematically.**

For each flagged parameter: rewrite the first FAQ answer to carry
mechanism-level information not present in inPlainWords. Keep
inPlainWords as-is unless it contains a digit or exceeds 20 words
(in which case fix it too). Run verify-content after every 20
parameters to track progress.

**NEVER:**
- Remove a citation during the rewrite
- Change a numeric value or reference range
- Add a diagnosis claim or medication reference
- Change the inPlainWords if it is already correct

**STEP 3.3 — DIABETES C REWRITES (7 pages — full treatment).**

Beyond the repetition fix, these seven pages need the full expert
rewrite treatment established in Batch 1 for rbc/wbc:
`hba1c, homa-ir, c-peptide, ogtt, estimated-average-glucose,
fructosamine, glucose-challenge-test`

Each must have:
- inPlainWords ≤20 words, no digit, grounded in lived experience
- First FAQ answer at mechanism level (different from inPlainWords)
- At least 6 doctor questions, grouped: "About my result" /
  "What to do next" / "About retesting"
- Questions specific to the parameter with real clinical detail
- India context where citable (RSSDI, ICMR, FOGSI where relevant)
- All existing citations preserved — never remove a source

**PHASE 3 TESTS** (`tests/batch2-phase3.test.ts`):

Positive: after the fix, verify-content passes the repetition rule
on ALL parameters (assert 0 failures after the full run); the 7
diabetes pages each have ≥6 doctor questions; diabetes pages have
at least one India-specific citation; the inPlainWords and first FAQ
answer for ALL 151 parameters share ≤3 consecutive words; total
citation count across the file is ≥ the Phase 0 baseline (no citation
was lost).

Negative: a deliberately planted repetitive entry (identical
inPlainWords and FAQ answer) fails the new verifier rule; removing
a citation during the fix fails verify-content's citation-adjacency
rule; a parameter with a diagnosis phrase in the new FAQ answer fails
verify-content's T5 rule.

Edge: a parameter whose inPlainWords is exactly 3 words does not
false-positive the repetition check; a parameter with no FAQ entries
(if any) is handled gracefully without crashing the verifier; the
fix for one parameter does not accidentally overwrite adjacent
parameters in the data file (assert slug boundaries are intact).

**PHASE 3 PLAYWRIGHT** (`e2e/batch2-phase3.spec.ts`) at 390×844 AND
1280×800 — spot-check 10 parameters across panels:
hba1c, hemoglobin, ldl-cholesterol, tsh, vitamin-d-25-oh,
creatinine, ferritin, alt-sgpt, fasting-glucose, rbc:
- Each returns 200 with one h1
- The opening plain-words line and first FAQ answer are both visible
  and contain visibly different information (read both on screen —
  if they look repetitive, fix before committing)
- hba1c shows ≥6 doctor questions visibly
- Zero console errors or pageerrors
- No horizontal scroll at 390px
- Navigate between two parameter pages by clicking a related link —
  no CPU errors (regression for asset routing fix)

Gate: verify-content 0/0 including repetition rule, verify-seo 100%,
verify-pii 22/22 + canary, full vitest suite, Playwright spot-check
green, site-coverage 0 orphans. Commit:
"content: sitewide repetition fix — inPlainWords and first FAQ carry
distinct information on all 151 parameters; 7 diabetes pages fully
rewritten to expert standard"

---

## PHASE 4 — LIPID PANEL CLINICAL ORDERING

**4.1** In the lipid panel pillar page and in any parameter listing
that groups lipid parameters, reorder to clinical priority:
1. LDL Cholesterol
2. HDL Cholesterol
3. Triglycerides
4. Total Cholesterol
5. Non-HDL Cholesterol
6. VLDL Cholesterol
7. TC/HDL Ratio
8. Lipoprotein(a)
9. Apolipoprotein B
10. Apolipoprotein A1
11. ApoB/ApoA1 Ratio

**4.2** Also update the comparison view (`/dashboard/compare`) so
within the Lipid group, parameters appear in this clinical order.

**4.3** Mark all Lipid, Liver, Kidney, Thyroid **panel pages** as
`reviewed: true` (the parameter pages were covered in Phase 2;
this ensures the panel pillar pages are also marked).

**PHASE 4 TESTS** (`tests/batch2-phase4.test.ts`):

Positive: the lipid panel data has LDL before Total Cholesterol in
the ordering; the comparison view renders LDL before Total Cholesterol
within the Lipid group.

Negative: Total Cholesterol does not appear before LDL in any lipid
parameter listing (assert by checking the index of each in the array).

Edge: a report containing only Total Cholesterol and HDL (no LDL)
renders the comparison correctly without breaking the ordering logic;
a report with all lipid parameters renders all 11 in the correct order.

**PHASE 4 PLAYWRIGHT** (`e2e/batch2-phase4.spec.ts`) at 390×844 AND
1280×800:
- /parameters/panels/lipid renders with "LDL" appearing before
  "Total Cholesterol" in the visible page text (assert text order)
- No console errors
- No horizontal scroll at 390px
- Navigate from the lipid panel to the LDL parameter page by clicking
  — no CPU errors

Gate: 3-part standard + full regression + site-coverage 0 orphans.
Commit: "content: lipid panel clinical ordering (LDL first) +
panel pages reviewed"

---

## PHASE 5 — FULL SWEEP AND DEPLOY

**5.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary — must not regress
npm run verify:content    # 0/0 including repetition rule
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # all specs, site-coverage 0 orphans
npm run build
```

**5.2** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**5.3** Live verification at the deployed URL:

```bash
# No amber banner on any content page
curl -s https://aihealthlens.usdvisionai.workers.dev/parameters/hba1c | \
  grep -i "draft\|pending review" && echo "FAIL: banner found" || echo "PASS"

curl -s https://aihealthlens.usdvisionai.workers.dev/parameters/rbc | \
  grep -i "draft\|pending review" && echo "FAIL: banner found" || echo "PASS"

# Pages load fast (no CPU errors)
curl -o /dev/null -w "%{http_code} %{time_total}s\n" \
  https://aihealthlens.usdvisionai.workers.dev/parameters/hba1c
curl -o /dev/null -w "%{http_code} %{time_total}s\n" \
  https://aihealthlens.usdvisionai.workers.dev/parameters/rbc
curl -o /dev/null -w "%{http_code} %{time_total}s\n" \
  https://aihealthlens.usdvisionai.workers.dev/parameters/panels/lipid
```
All must return 200 under 1 second with no banner in the HTML.

**5.4** Manual browser check: log in as himanshu1305@gmail.com and
upload a second report. It must succeed without hitting any limit.
Paste the resulting report ID as evidence.

**5.5** Update `PROJECT_CONTEXT.md`:
- The repetition rule is now a permanent verifier constraint
- The draft banner is suppressed in production (reviewed field still
  exists for internal tracking)
- Founder account has unlimited plan — set manually, not via payment
- All content marked reviewed
- Lipid panel clinical ordering rationale

**5.6** Commit: "batch2: complete — sitewide repetition fix,
all content reviewed, draft banner suppressed in production,
lipid clinical ordering, founder unlimited access confirmed"
Push to develop.
