# ReadMyReport — Database Migration: Free Staging → Paid Production Supabase

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–6
sequentially. Commit after every milestone. Do not ask for approval.

---

## WHAT THIS SESSION DOES

Moves ReadMyReport from the free Supabase project to the paid one.

**Source (free, current production):**
`https://cpgopirrlqivkbtyupkl.supabase.co` — ref `cpgopirrlqivkbtyupkl`

**Target (paid, new production):**
`https://ayoqespnnkoqkxdahihv.supabase.co` — ref `ayoqespnnkoqkxdahihv`

**This is a SCHEMA-ONLY migration. No data is copied.** The founder
has decided on a fresh start: all existing rows are test data and will
be recreated by re-registering. Do not attempt to copy users, reports,
report_parameters, analyses, consents or any other rows.

**Why fresh start is correct here:** auth user IDs do not transfer
cleanly between projects, and encrypted field values are only readable
with the matching `FIELD_ENCRYPTION_KEY`. Copying would introduce a
class of subtle bugs for no benefit, since the data is disposable.

---

## 🛑 SEQUENCING — READ THIS FIRST

**Session A (payments) may still be running or may have just finished.**
It creates migrations 0014–0016: `invoices`, `invoice_counters`,
`credit_notes`, `payments`, `webhook_events`, plus the `issue_invoice`,
`grant_payment` and `issue_credit_note` RPCs.

**Before doing anything, confirm Session A is complete and committed:**
```bash
cd ~/Development/ai-healthlens
git log --oneline -5
git status
ls supabase/migrations/ | tail -8
```

Requirements before proceeding:
- The working tree is clean
- Migrations 0014, 0015 and 0016 (or whatever Session A produced) exist
- `git status` shows nothing uncommitted

**If Session A is still running, STOP.** Do not start this migration.
Two sessions writing migrations and applying schema to different
databases at the same time will produce a split schema that is painful
to reconcile. Wait for it to finish and commit.

State explicitly in the report which migrations exist and that Session
A was confirmed complete before Phase 2 applied anything.

---

## ⚠️ WHY THIS MATTERS

`readmyreport.com` is live and pointing at the **free** project right
now. The free tier pauses after 7 days of inactivity — which has
already broken the product once — and has no point-in-time recovery.

Every hour the site stays on the free project is an hour in which a
real signup could land in a database that is about to be abandoned.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`supabase/migrations/` (every file, in order — you need to know what
the schema actually is), `scripts/apply-migrations.ts`,
`scripts/apply-sql.ts`, `scripts/seed-dictionary.ts`,
`scripts/create-buckets.ts`, `scripts/verify-rls.ts`,
`lib/supabase/server.ts`, `wrangler.toml`, `.dev.vars` (names only —
never print secret values), `supabase/functions/process-report/`.

**Commit after every milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error,
diagnose the real root cause, fix it, rerun that gate. Repeat until
green. After five genuine attempts on one failure, log it in
`PROJECT_CONTEXT.md` Open items (file, exact error, what was tried)
and continue. **Never delete a failing test. Never weaken an
assertion. Never skip a verification step.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
Existing migrations are frozen — apply them, never edit them.
`verify:pii` must remain 22/22 + canary throughout.

**Never print a secret value.** Reference secrets by name only.

---

## 🔄 ROLLBACK

```bash
git tag pre-dbmigrate && git push origin pre-dbmigrate
```

**The free project is the rollback.** Do not delete it, do not
modify it, do not pause it during this session. If anything goes
wrong, reverting means pointing the env vars back at
`cpgopirrlqivkbtyupkl` and redeploying — which only works if that
project is still intact.

To revert:
```bash
git reset --hard pre-dbmigrate
# restore NEXT_PUBLIC_SUPABASE_URL in wrangler.toml to the free ref
# re-set the three Supabase secrets to the free project's values
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** — stop and revert after five genuine attempts if:
- Any migration fails to apply and cannot be made to apply
- `verify:rls` cannot reach 7/7 on the new project
- Storage buckets cannot be created with the correct policies
- The pipeline cannot complete a report end to end on the new project

---

## 🔗 EVERYTHING THAT POINTS AT SUPABASE (all must move)

| # | Location | What | Risk if missed |
|---|---|---|---|
| 1 | `wrangler.toml [vars]` | `NEXT_PUBLIC_SUPABASE_URL` | App reads old DB |
| 2 | Worker secret | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth fails |
| 3 | Worker secret | `SUPABASE_SERVICE_ROLE_KEY` | Pipeline writes fail |
| 4 | Worker secret | `SUPABASE_URL` | Server client wrong |
| 5 | Worker secret | `SUPABASE_DB_URL` | Migration scripts wrong |
| 6 | `.dev.vars` | all of the above | Local dev split-brain |
| 7 | Edge Function secrets | `SUPABASE_URL`, service key | Pipeline writes to old DB |
| 8 | DB webhook trigger | Edge Function URL + secret | Pipeline never fires |
| 9 | Storage buckets | intake bucket + policies | Uploads fail |
| 10 | Auth URL config | Site URL + redirect allow-list | Reset links break |
| 11 | Auth SMTP | Custom SMTP via Resend | Emails from Supabase, not brand |
| 12 | Parameter dictionary | 154 params, 647 synonyms | Canonicalisation fails |
| 13 | `lifetime_seats` | seed row | Lifetime checkout errors |
| 14 | `invoice_counters` | both series seeded | Invoicing throws |
| 15 | Supabase Realtime | RLS-bound; processing screen polls | Status never updates |
| 16 | Any scheduled job / cron | retest reminders, downgrade sweep | Silently stops running |
| 17 | Razorpay dashboard webhook | points at readmyreport.com, not Supabase | No change needed — confirm |
| 18 | Point-in-time recovery | paid tier feature, not on by default | No recovery if enabled late |

Before Phase 1, run and paste:
```bash
grep -rn "cpgopirrlqivkbtyupkl" . \
  --include="*.ts" --include="*.tsx" --include="*.toml" \
  --include="*.json" --include="*.md" \
  --exclude-dir=node_modules --exclude-dir=.next \
  --exclude-dir=.open-next --exclude-dir=.git 2>/dev/null | sort
```
For each hit state: change-to-new-project / historical-doc-leave-alone.

---

## 🧪 TESTING STANDARD

**Part 1 — vitest:** positive, negative, edge named cases.
**Part 2 — Playwright at 390×844 AND 1280×800:** 200, one h1, content
visible, zero console errors and pageerrors, no horizontal scroll at
390px.
**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7 **against the new
project**, full vitest suite, `e2e/site-coverage.spec.ts` 0 orphans.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Perform every read in Global Rules. Paste the grep inventory
with a disposition per file.

**0.2** Baseline on the current setup — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && npm run verify:seo
```
Record exact counts. (`verify:rls` will be re-run against the new
project later; record its current state too.)

**0.3 Inventory the source schema.** You cannot verify the target is
complete without knowing what the source contains. List every
migration file in order and paste the list. Then query the live source
for its table list:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
const tables = ['profiles','reports','report_parameters','analyses',
  'ocr_snapshots','parameters','parameter_synonyms','reference_ranges',
  'unit_conversions','user_consents','family_members','usage_events',
  'audit_log','lifetime_seats','invoices','invoice_counters',
  'credit_notes','payments','webhook_events'];
Promise.all(tables.map(t =>
  sb.from(t).select('*', { count: 'exact', head: true })
    .then(r => [t, r.error ? 'MISSING' : r.count])))
  .then(rows => rows.forEach(([t,c]) => console.log(t.padEnd(22), c)));
"
```
Paste the output. **This is the checklist the target must match** for
structure (counts will differ — target starts empty except for seeds).

**0.4** Tag: `git tag pre-dbmigrate && git push origin pre-dbmigrate`

Commit: "dbmigrate: pre-flight inventory".

---

## PHASE 1 — CREDENTIALS FOR THE NEW PROJECT

**1.1** The founder must provide, from Supabase → new project →
Settings → API and Settings → Database:
- `service_role` key
- database connection string (the **pooler** URL, not direct)

Output the exact commands and **state clearly that they are pending
founder action**. Do not invent or guess values.

**1.2** Update `.dev.vars` first — the migration scripts read from it,
so local must point at the new project before anything is applied:
```
SUPABASE_URL=https://ayoqespnnkoqkxdahihv.supabase.co
NEXT_PUBLIC_SUPABASE_URL=https://ayoqespnnkoqkxdahihv.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key — provided below>
SUPABASE_SERVICE_ROLE_KEY=<pending founder>
SUPABASE_DB_URL=<pending founder — pooler URL>
```

The anon key for the new project (public, safe to commit to `.dev.vars`
which is gitignored):
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5b3Flc3BubmtvcWt4ZGFoaWh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0NTQ5NTQsImV4cCI6MjA5OTAzMDk1NH0.y1Pu5fvPW15_lie_HBnUL1eGrbnFKmfe30doKCfWNx8
```

**1.3 Verify connectivity before doing anything destructive:**
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('profiles').select('id', { count: 'exact', head: true })
  .then(({ error, count }) => console.log(
    error ? 'expected on empty project: ' + error.message
          : 'connected, profiles count: ' + count));
"
```
An error saying the table does not exist is the **correct** result at
this point — it confirms you are talking to an empty project.

**Do not proceed to Phase 2 until this connects.**

Gate: connectivity confirmed. Commit: "dbmigrate: point local env at
the paid project".

---

## PHASE 2 — APPLY THE SCHEMA

**2.1** Apply every migration in order to the new project:
```bash
npx tsx scripts/apply-migrations.ts
```
Paste the full output. If any migration fails, read the actual error
and diagnose — do not skip a migration to get past it.

**2.2** Apply any post-migration DDL that lives outside the numbered
migrations. Read the `scripts/` directory and `PROJECT_CONTEXT.md` for
these. At minimum:
```bash
npx tsx scripts/apply-sql.ts scripts/allow-admin-plan.sql
```
Check for others — `create-profiles-trigger.sql`,
`create-consent-constraint.sql`, `day2-tables.sql`,
`add-reminder-pref.sql` and anything similar. **List every `.sql` file
in `scripts/` and state whether each was applied and why.**

**2.3 Verify the schema matches the source.** Re-run the table
inventory from Phase 0.3 against the new project. Every table that
existed on the source must exist here. Paste the comparison.

**2.4 Verify RLS.** This is the security gate:
```bash
npm run verify:rls
```
Must be 7/7 against the new project. **Studio bypasses RLS** — this
script is the honest check, per the established lesson. If it fails,
the policies did not apply and must be fixed before any data exists.

Gate: all tables present, `verify:rls` 7/7. Commit: "dbmigrate: apply
full schema to the paid project".

---

## PHASE 3 — SEED DATA AND STORAGE

The target starts empty, but some rows are not user data — they are
reference data the product cannot function without.

**3.1 Storage buckets:**
```bash
npx tsx scripts/create-buckets.ts
```
Verify the intake bucket exists with the correct policies and TTL.
Paste the verification. **Uploads fail silently without this.**

**3.2 Parameter dictionary** — 154 parameters and 647 synonyms as of
the flagging fix. Without it, canonicalisation matches nothing and
every report comes back unmatched:
```bash
npx tsx scripts/seed-dictionary.ts
```
Then verify the counts:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
Promise.all([
  sb.from('parameters').select('id', { count:'exact', head:true }),
  sb.from('parameter_synonyms').select('id', { count:'exact', head:true }),
]).then(([p,s]) => console.log('parameters:', p.count,
  'synonyms:', s.count));
"
```
**Expect roughly 154 parameters and 647 synonyms.** A materially lower
number means the seed did not fully run — investigate rather than
accept it.

**3.3 Reference ranges and unit conversions** — seed if a script
exists for them. State clearly whether these tables are populated or
intentionally empty (the product falls back to the lab's printed range,
so empty is survivable but worth knowing).

**3.4 `lifetime_seats`** — the migration seeds the `founding` row.
Verify it exists with `cap = 100, claimed = 0`.

**3.5 `invoice_counters`** — verify both series exist:
`RMR/26-27` and `RMR/EXP/26-27`, plus `RMR/CN/26-27` if the credit-note
migration created it. **Invoicing throws if these are missing** — this
was the exact BornClock failure.

Gate: buckets created, dictionary seeded with verified counts, all
seed rows present. Commit: "dbmigrate: seed reference data and storage".

---

## PHASE 4 — AUTH, EDGE FUNCTION, AND WEBHOOK

**4.1 Auth URL configuration.** The founder must set these in
Supabase → new project → Authentication → URL Configuration. Output
as a founder checklist:

- **Site URL:** `https://readmyreport.com`
- **Redirect URLs:**
  - `https://readmyreport.com/**`
  - `https://www.readmyreport.com/**`
  - `https://aihealthlens.usdvisionai.workers.dev/**`
  - `http://localhost:3000/**`

**The current localhost Site URL is a live bug** — password reset
links resolve to `localhost` and fail for every user.

**4.2 Custom SMTP.** Supabase currently sends auth emails through its
own SMTP with its own branding. Route them through Resend, whose
domain is now verified:

Supabase → Project Settings → Authentication → SMTP Settings →
enable Custom SMTP:
```
Host:          smtp.resend.com
Port:          465
Username:      resend
Password:      <the Resend API key>
Sender email:  hello@readmyreport.com
Sender name:   ReadMyReport
```
Output as a founder checklist. **Note honestly that this changes the
sender but not the template** — Supabase's own email templates still
supply the content, and branding them is a separate task under
Authentication → Email Templates.

**4.3 Deploy the Edge Function to the new project:**
```bash
npx supabase functions deploy process-report \
  --project-ref ayoqespnnkoqkxdahihv
```

**4.4 Set the Edge Function secrets on the new project.** Output the
commands; values are pending founder action:
```bash
npx supabase secrets set --project-ref ayoqespnnkoqkxdahihv \
  GEMINI_API_KEY=... GEMINI_API_KEY_FALLBACK=... \
  INTERNAL_API_SECRET=... FIELD_ENCRYPTION_KEY=... \
  SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... RESEND_API_KEY=...
```

**`FIELD_ENCRYPTION_KEY` must be the same value as before.** It is
what makes encrypted fields readable. A different key silently
produces unreadable data.

**4.5 The database webhook trigger.** The `pg_net` AFTER-INSERT
trigger on `reports` fires the Edge Function. It was created by a
migration, but the **Edge Function URL it calls is project-specific** —
the old one points at `cpgopirrlqivkbtyupkl`.

Read how the trigger stores the URL and secret (a Postgres setting, a
Vault entry, or inline). Update it to the new project's Edge Function
URL. **Then prove it fires** — do not assume.

**4.6 Confirm `pg_net` is enabled** on the new project. Without it the
trigger silently does nothing and every report sits at `queued`
forever — the exact failure that took a full session to diagnose
before.

**4.7 Supabase Realtime.** The processing screen subscribes to the
`reports` row for status updates, with a polling GET as the backstop.
Realtime obeys RLS — an established lesson from this project. Confirm
Realtime is enabled on the new project for the `reports` table, and
that the polling fallback still works if it is not.

**4.8 Scheduled jobs.** Identify anything that runs on a schedule —
retest reminders, the subscription downgrade sweep, any cron from
Session A. State for each: where it is scheduled (Supabase cron,
Cloudflare cron trigger, or manual), whether it references the project
by ref, and whether it now points at the new project. **A cron that
silently stops running is invisible until someone notices the emails
stopped.**

**4.9 Point-in-time recovery.** This is a paid-tier feature and a
significant reason for moving. Confirm whether PITR is enabled on the
new project, and if not, output it as a founder action. Health data
with no recovery window is a real risk once users exist.

Gate: Edge Function deployed, trigger updated, `pg_net` confirmed.
Commit: "dbmigrate: edge function, webhook trigger, auth config".

---

## PHASE 5 — SWITCH THE APP OVER

**5.1** `wrangler.toml [vars]`:
```toml
NEXT_PUBLIC_SUPABASE_URL = "https://ayoqespnnkoqkxdahihv.supabase.co"
```

**5.2** Worker secrets — output the commands, pending founder action:
```bash
npx wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_DB_URL
```

**5.3** Confirm no source file still references the old project ref:
```bash
grep -rn "cpgopirrlqivkbtyupkl" \
  app/ lib/ components/ scripts/ supabase/ wrangler.toml \
  --include="*.ts" --include="*.tsx" --include="*.toml" 2>/dev/null
```
Expected: zero hits in live code. Historical mentions in
`PROJECT_CONTEXT.md` or day reports are fine and should be left.

**5.4** Full local verification before deploying:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**5.5 Downtime expectations.** The switch is a single deploy, so the
window is roughly the deploy duration. But be explicit about what
happens to anyone mid-session:

- Any user signed in against the old project is signed out — their
  session token is issued by a different Supabase project and will not
  validate. This is expected and unavoidable.
- Any report mid-pipeline on the old project will never complete on
  the new one. Check whether any report is currently in a non-terminal
  status before switching, and state the count.
- The old project keeps running, so nothing is lost — it is simply no
  longer reachable from the app.

State the count of in-flight reports before deploying:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
// NOTE: this must query the OLD project — use the free project's
// credentials explicitly, not the new ones now in .dev.vars
const sb = createClient('https://cpgopirrlqivkbtyupkl.supabase.co',
  process.env.OLD_SERVICE_ROLE_KEY ?? '');
sb.from('reports').select('id,status')
  .not('status','in','(complete,failed)')
  .then(({ data, error }) => console.log(error
    ? 'could not check (acceptable — old creds not set)'
    : 'in-flight reports: ' + (data?.length ?? 0)));
"
```
If the old credentials are no longer available this check is optional
— say so rather than skipping silently.

**5.6** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

Gate: all green, deployed. Commit: "dbmigrate: switch app to the paid
Supabase project".

---

## PHASE 6 — END-TO-END PROOF ON THE NEW PROJECT

Nothing is proven until a real report completes on the new database.

**6.1 Automated checks** — paste each result:
```bash
for p in / /pricing /parameters/hba1c /learn /legal/refunds; do
  printf "%-22s " "$p"
  curl -o /dev/null -sw "%{http_code} %{time_total}s\n" \
    "https://readmyreport.com$p"
done
```
All 200, all under one second.

**6.1b Playwright regression against the new database.** Run the full
e2e suite at 390×844 and 1280×800:
```bash
npm run test:e2e
```
Every spec must pass, `site-coverage` must show 0 orphans, and there
must be zero console errors or pageerrors on the homepage, a parameter
page, `/pricing` and `/dashboard`. A page that renders but throws in
the console is a broken Supabase client, not a passing test.

**6.2 Founder verification checklist.** Output a numbered list with
the exact steps and what a pass looks like. It must cover:

1. **Register a new account** at `https://readmyreport.com/signup`
   with a real email. Confirm the confirmation email arrives **from
   `hello@readmyreport.com`**, not from Supabase.
2. Click the confirmation link — confirm it opens
   `readmyreport.com`, **not localhost**.
3. Confirm a `profiles` row was created with `plan = 'free'`.
4. **Upload report 1.** Confirm it reaches `complete` and the results
   page shows real values with correct flags.
5. **Upload report 2.** Confirm it completes and the comparison view
   shows both reports with real numbers.
6. **Attempt report 3.** Confirm the upload page shows the gated
   state and the API returns 402 — **this is the free-tier limit
   working as designed.**
7. Confirm the locked sections (trend summary, comparison questions,
   doctor PDF, assistant) show unlock prompts, while all report values
   remain fully visible.
8. **Password reset** — confirm the email arrives from the brand
   sender and the link resolves to `readmyreport.com`.
9. Then promote the account to unlimited (Phase 6.3) and confirm
   report 3 uploads successfully.

**6.3 Promote the founder account.** After step 6 above confirms the
limit works, output the exact commands to promote — do not run them
before the limit has been observed, because observing it is the point:
```bash
# find the new user id
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.auth.admin.listUsers().then(({ data, error }) => {
  if (error) return console.log(error);
  data.users.forEach(u => console.log(u.id, u.email));
});
"
```
Then set the plan to `unlimited` for that id, and verify it took
effect. Note that `allow-admin-plan.sql` (applied in Phase 2.2) is
what permits values beyond `free`/`pro`.

**6.4** Update `PROJECT_CONTEXT.md`:
- The production Supabase project is now `ayoqespnnkoqkxdahihv`
- The free project `cpgopirrlqivkbtyupkl` is retained as a rollback
  and must not be deleted until the new one has run cleanly for some
  days
- The full list of places that reference Supabase (the inventory
  table above) so a future migration is not archaeology
- Auth URL and SMTP configuration
- New lessons

**6.5** Write `DB_MIGRATION_REPORT.md` with the table inventory
comparison, the seed counts, every pending founder action, and the
verification checklist. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not copy any user data, reports, or auth users
- Must not delete, pause or modify the free project — it is the rollback
- Must not print any secret value
- Must not change `FIELD_ENCRYPTION_KEY` — it must match the old value
- Must not skip a migration to get past an error
- Must not claim the migration is complete before a report has
  completed end to end on the new project
