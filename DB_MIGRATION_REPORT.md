# DB Migration Report — Free Staging → Paid Production Supabase

**Date:** 2026-08-28
**Source (free, current prod):** `cpgopirrlqivkbtyupkl` — `https://cpgopirrlqivkbtyupkl.supabase.co`
**Target (paid, new prod):** `ayoqespnnkoqkxdahihv` — `https://ayoqespnnkoqkxdahihv.supabase.co`
**Type:** SCHEMA-ONLY. No user data, reports, or auth users are copied (founder decision — fresh start; auth IDs and encrypted values don't transfer cleanly).

---

## ⛳ STATUS: Phase 0 COMPLETE — halted at the Phase 1 founder-credential gate

The migration is **not complete** and cannot be, autonomously, past Phase 1.
The single hard blocker is that the **new project's `service_role` key and pooler
`SUPABASE_DB_URL` are not available to this session** — they are, by the prompt's
own design (Phase 1.1), *pending founder action*. Every destructive/forward step
(apply schema, seed, deploy) needs them.

What this session **did** do (all safe, all verified):
- ✅ Confirmed Session A (payments, migrations 0014–0016) is complete and committed.
- ✅ Read all required files; produced the grep inventory with per-file disposition.
- ✅ Ran the full green baseline on the current setup (Phase 0.2).
- ✅ Inventoried the live source schema — **the checklist the target must match** (Phase 0.3).
- ✅ Created + pushed the rollback tag `pre-dbmigrate`.

What remains is a **founder runbook** (Phases 1–6 below): exact commands, exact
config, every pending action. Nothing here has touched the live app, the DNS,
the free project, or `wrangler.toml`. The free project is untouched and remains
the rollback.

> ⚠️ **Rollback credentials live only in the local `.dev.vars` (gitignored).**
> `.dev.vars` was **deliberately left pointing at the free project** so the
> rollback path (re-point env at `cpgopirrlqivkbtyupkl` + redeploy) still works.
> It is updated to the new project **at the moment the founder supplies the two
> pending secrets** (Phase 1.2), not before — updating it earlier would destroy
> the only local copy of the rollback creds and buy no forward progress, since
> connectivity still can't be established without the service key.

---

## Sequencing — Session A confirmed complete (prompt §🛑)

```
HEAD 26496eb docs: SESSION_A_REPORT + PROJECT_CONTEXT for the payments layer
     8db7944 feat: GST credit notes for refunds        (0016)
     6200c60 feat: cancellation with access until period end
     717fee4 feat: payment and subscription emails
     80f7bd0 feat: GST-compliant invoice PDF ...        (0014/0015 lineage)
```

- Migrations **0014_invoicing / 0015_payment_grant / 0016_credit_notes** all exist.
- `git status` clean (only `prompts/DB_MIGRATION.md` was untracked at start).
- Session A is finished and committed. **Safe to migrate.**

Migrations present (16), applied in order by `scripts/apply-migrations.ts`:
`0005_reports · 0006_vault · 0007_chat · 0008_billing · 0009_compliance ·
0010_day9_report_meta · 0011_process_report_webhook · 0012_lifetime_seats ·
0013_usage_doctor_pdf · 0014_invoicing · 0015_payment_grant · 0016_credit_notes`
(0001–0004 folded into the earliest files present).

---

## Phase 0.1 — Grep inventory disposition

Command run (results sorted):
`grep -rn "cpgopirrlqivkbtyupkl" . --include=*.ts --include=*.tsx --include=*.toml --include=*.json --include=*.md ...`

| Location | Disposition |
|---|---|
| `wrangler.toml:35` `NEXT_PUBLIC_SUPABASE_URL` | **CHANGE → new** — the production switch (Phase 5.1) |
| `package.json:24` `deploy:edge` `--project-ref cpgopirrlqivkbtyupkl` | **CHANGE → new** — edge deploy target (Phase 4/5) |
| `supabase/.temp/linked-project.json` | **RE-LINK → new** — Supabase CLI state (gitignored); `supabase link --project-ref ayoqespnnkoqkxdahihv` (Phase 4.3) |
| `PROJECT_CONTEXT.md:1001–1013` | **UPDATE text** in Phase 6.4 (runbook prose, not a live pointer) |
| `FLAGFIX_REPORT.md:84` | Historical doc — **leave** |
| `prompts/DAY2.md`, `DAY9.md`, `FIX_DUPLICATION.md`, `FIX_FLAGGING.md`, `DB_MIGRATION.md` | Historical prompt docs — **leave** |

Live code/config that must move: **3** (`wrangler.toml`, `package.json` deploy:edge,
CLI linked-project). Everything else is historical documentation.

## Phase 0.2 — Baseline on current setup (all green)

| Check | Result |
|---|---|
| `npm run lint` | ✅ pass (0 errors) |
| `npm run typecheck` | ✅ pass (`tsc --noEmit`, 0 errors) |
| `npm test` | ✅ **1614 passed, 2 skipped** (92 files) |
| `npm run verify:pii` | ✅ **22/22 fixtures clean + canary detected** |
| `npm run verify:content` | ✅ **0/0** (S1–S8, T3, T7, T8, repetition, page-dup all 0) |
| `npm run verify:seo` | ✅ **198 content pages**, PASS |
| `npm run verify:rls` (OLD project) | ✅ **7/7** — recorded for comparison; must be re-run 7/7 against the NEW project in Phase 2.4 |

## Phase 0.3 — Source schema inventory (live `cpgopirrlqivkbtyupkl`)

**This is the structural checklist the target must match.** All 19 tables exist
on the source; counts are source data that is intentionally NOT copied.

| table | source count | target expectation |
|---|---|---|
| profiles | 1 | table exists, 0 rows (created by registration) |
| reports | 7 | table exists, 0 rows |
| report_parameters | 51 | table exists, 0 rows |
| analyses | 3 | table exists, 0 rows |
| ocr_snapshots | 1 | table exists, 0 rows |
| **parameters** | **154** | **seeded → ~154** (Phase 3.2) |
| **parameter_synonyms** | **647** | **seeded → ~647** (Phase 3.2) |
| reference_ranges | 0 | intentionally empty (printed-range fallback) |
| unit_conversions | 0 | intentionally empty (display-layer conversion) |
| user_consents | 0 | table exists, 0 rows |
| family_members | 0 | table exists, 0 rows |
| usage_events | 0 | table exists, 0 rows |
| audit_log | 22 | table exists, 0 rows |
| **lifetime_seats** | **1** | **seeded → 1** (`founding`, cap 100, claimed 0) |
| invoices | 0 | table exists, 0 rows |
| **invoice_counters** | **3** | **seeded → 3** (`RMR/26-27`, `RMR/EXP/26-27`, `RMR/CN/26-27`) |
| credit_notes | 0 | table exists, 0 rows |
| payments | 0 | table exists, 0 rows |
| webhook_events | 0 | table exists, 0 rows |

No table returned `MISSING` on the source — the numbered migrations are the
complete structural definition.

## Phase 0.4 — Rollback tag

```
git tag pre-dbmigrate && git push origin pre-dbmigrate   # ✅ done, pushed to origin
```

---

# FOUNDER RUNBOOK (Phases 1–6)

> Everything below is **pending founder action** or requires the two pending
> secrets + `supabase`/`wrangler` auth. Run in order; each phase has a gate.

## Phase 1 — Point local env at the paid project

**1.1 — Founder must provide (do not guess these):**
- New project `service_role` key — Supabase → `ayoqespnnkoqkxdahihv` → Settings → API
- New pooler DB URL — Settings → Database → **Connection pooling** (the pooler URL, *not* direct)

**1.2 — Set `.dev.vars` to the new project.** The anon key below is the verified
public `anon` JWT for `ayoqespnnkoqkxdahihv` (decoded: `ref=ayoqespnnkoqkxdahihv`,
`role=anon`). `.dev.vars` is gitignored — **nothing here is committed**; keep the
old free-project values somewhere safe first (they are the rollback creds):

```
SUPABASE_URL=https://ayoqespnnkoqkxdahihv.supabase.co
NEXT_PUBLIC_SUPABASE_URL=https://ayoqespnnkoqkxdahihv.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5b3Flc3BubmtvcWt4ZGFoaWh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0NTQ5NTQsImV4cCI6MjA5OTAzMDk1NH0.y1Pu5fvPW15_lie_HBnUL1eGrbnFKmfe30doKCfWNx8
SUPABASE_ANON_KEY=<same anon key as above — verify-rls reads this name>
SUPABASE_SERVICE_ROLE_KEY=<PENDING FOUNDER — new project service_role>
SUPABASE_DB_URL=<PENDING FOUNDER — new project pooler URL>
```

> ⚠️ Note both `NEXT_PUBLIC_SUPABASE_ANON_KEY` **and** `SUPABASE_ANON_KEY` must be
> the new anon key — `scripts/verify-rls.ts` reads `SUPABASE_ANON_KEY`.
> (The prompt's 1.2 block omits `SUPABASE_ANON_KEY`; it is required.)

**1.3 — Verify connectivity (gate — do not proceed to Phase 2 until this connects):**
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('profiles').select('id', { count:'exact', head:true })
  .then(({ error, count }) => console.log(error ? 'expected on empty project: '+error.message : 'connected, profiles count: '+count));
"
```
`relation \"public.profiles\" does not exist` is the **correct** result pre-schema.

**Phase 1 commit:** `.dev.vars` is gitignored, so there is nothing to commit for
this phase — the env change is local-only and blocked on the two pending secrets.

## Phase 2 — Apply the schema

**2.1 — Apply all migrations in order:**
```bash
npx tsx scripts/apply-migrations.ts
```
(Uses `SUPABASE_DB_URL`; simple query protocol so dollar-quoted function bodies
run intact. Do NOT skip a failing migration — diagnose the real error.)

**2.2 — Apply post-migration DDL.** All 5 `scripts/*.sql` are idempotent and
**all must be applied** (each adds app-required structure not in the frozen
numbered migrations):

| SQL file | What it does | Apply? |
|---|---|---|
| `allow-admin-plan.sql` | Widens `profiles.plan` CHECK to include `admin` (and keeps `unlimited`) — Phase 6.3 promote depends on this | ✅ yes |
| `create-profiles-trigger.sql` | `handle_new_user` → auto-create `profiles` row on signup (Phase 6.2) | ✅ yes |
| `create-consent-constraint.sql` | Unique `(user_id, consent_version_id)` index for idempotent consent upsert | ✅ yes |
| `add-reminder-pref.sql` | `profiles.retest_reminders` column (settings toggle) | ✅ yes |
| `day2-tables.sql` | `family_members.deleted_at` soft-delete + `waitlist` table + RLS | ✅ yes |

```bash
npx tsx scripts/apply-sql.ts scripts/allow-admin-plan.sql
npx tsx scripts/apply-sql.ts scripts/create-profiles-trigger.sql
npx tsx scripts/apply-sql.ts scripts/create-consent-constraint.sql
npx tsx scripts/apply-sql.ts scripts/add-reminder-pref.sql
npx tsx scripts/apply-sql.ts scripts/day2-tables.sql
```

**2.3 — Verify schema matches source.** Re-run the Phase 0.3 inventory node
snippet against the new project. Every one of the 19 tables must exist (counts
0 except seeds, which come in Phase 3).

**2.4 — Verify RLS (security gate — must be 7/7 against the NEW project):**
```bash
npm run verify:rls
```
Studio bypasses RLS; this script is the honest check. If <7/7, policies didn't
apply — fix before any data exists.

**Gate:** all tables present + `verify:rls` 7/7. Commit: `dbmigrate: apply full schema to the paid project`.

## Phase 3 — Seed data and storage

**3.1 — Storage buckets:**
```bash
npx tsx scripts/create-buckets.ts
```
Creates private `intake` bucket (15MB; pdf/jpeg/png) + insert-own / insert-anon
RLS policies. Uploads fail silently without it.

**3.2 — Parameter dictionary (expect ~154 params / ~647 synonyms):**
```bash
npx tsx scripts/seed-dictionary.ts
```
Verify:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
Promise.all([
  sb.from('parameters').select('id',{count:'exact',head:true}),
  sb.from('parameter_synonyms').select('id',{count:'exact',head:true}),
]).then(([p,s]) => console.log('parameters:', p.count, 'synonyms:', s.count));
"
```
A materially lower number than 154/647 means the seed didn't fully run — investigate.

**3.3 — reference_ranges / unit_conversions:** intentionally **empty** on the
source (0/0) and there is no seed script for them. The product falls back to the
lab's printed range + a display-layer unit converter, so empty is correct here.

**3.4 — `lifetime_seats`:** seeded by migration `0012` — verify the `founding`
row exists with `cap = 100, claimed = 0`.

**3.5 — `invoice_counters`:** verify all three series exist (created by 0014/0016):
`RMR/26-27` (domestic), `RMR/EXP/26-27` (export), `RMR/CN/26-27` (credit notes).
Invoicing throws if missing — the exact BornClock failure.

**Gate:** buckets created, dictionary counts verified, seed rows present. Commit:
`dbmigrate: seed reference data and storage`.

## Phase 4 — Auth, Edge Function, webhook

**4.1 — Auth URL configuration** (Supabase → `ayoqespnnkoqkxdahihv` → Authentication → URL Configuration):
- **Site URL:** `https://readmyreport.com` — the current `localhost` Site URL is a **live bug** (reset links resolve to localhost).
- **Redirect URLs:** `https://readmyreport.com/**`, `https://www.readmyreport.com/**`, `https://aihealthlens.usdvisionai.workers.dev/**`, `http://localhost:3000/**`

**4.2 — Custom SMTP** (Project Settings → Authentication → SMTP Settings → enable Custom SMTP):
```
Host: smtp.resend.com   Port: 465   Username: resend
Password: <Resend API key>   Sender: hello@readmyreport.com   Name: ReadMyReport
```
Honest note: this changes the **sender**, not the **template** — Supabase's own
email templates still supply the content. Branding them is a separate task under
Authentication → Email Templates.

**4.3 — Deploy the Edge Function** (needs `supabase login`; rebuild the bundle first):
```bash
supabase link --project-ref ayoqespnnkoqkxdahihv        # re-link CLI off the old ref
npm run build:edge                                       # regenerate pipeline.bundle.js
npx supabase functions deploy process-report --project-ref ayoqespnnkoqkxdahihv --no-verify-jwt
```
Also update the committed `package.json` `deploy:edge` script's `--project-ref`
from `cpgopirrlqivkbtyupkl` → `ayoqespnnkoqkxdahihv`.

**4.4 — Edge Function secrets.** ⚠️ **Correction to the prompt's command:**
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` **cannot be set manually** — the
`SUPABASE_` prefix is reserved and the platform **auto-injects** both into the
function. Attempting to set them errors. Set only:
```bash
npx supabase secrets set --project-ref ayoqespnnkoqkxdahihv \
  GEMINI_API_KEY=... INTERNAL_API_SECRET=... FIELD_ENCRYPTION_KEY=... \
  RESEND_API_KEY=... NEXT_PUBLIC_APP_URL=https://readmyreport.com
```
- **`FIELD_ENCRYPTION_KEY` MUST equal the old value** — it is what makes encrypted
  fields readable; a different key silently produces unreadable data.
- `GEMINI_API_KEY_FALLBACK` is not present in `.dev.vars` and is optional — include
  only if you actually have a fallback key.

**4.5 — DB webhook trigger.** The `pg_net` AFTER-INSERT trigger on `reports`
(`0011_process_report_webhook.sql`) reads the Edge Function URL + secret from the
locked-down `private.pipeline_config` table (id=1). It is **not** hardcoded and
**not** copied — set it out-of-band for the new project:
```sql
insert into private.pipeline_config (id, edge_function_url, internal_secret)
values (1,
  'https://ayoqespnnkoqkxdahihv.supabase.co/functions/v1/process-report',
  '<INTERNAL_API_SECRET>')
on conflict (id) do update set
  edge_function_url = excluded.edge_function_url,
  internal_secret   = excluded.internal_secret;
```
(Apply via `scripts/apply-sql.ts` on a temp file, or Studio SQL editor.) Then
**prove it fires** — insert a queued `reports` row and confirm it advances past
`queued` (do not assume).

**4.6 — `pg_net`:** enabled automatically — `0011` runs `create extension if not
exists pg_net`. Confirm `select * from pg_extension where extname='pg_net';`
returns a row after Phase 2. Without it, reports sit at `queued` forever.

**4.7 — Realtime:** the processing screen subscribes to the `reports` row (RLS-
bound) with a polling GET backstop. Confirm Realtime is enabled for the `reports`
table on the new project; if not, the 5-min-capped polling fallback still updates
status.

**4.8 — Scheduled jobs — FINDING:** there is currently **no cron infrastructure**.
`wrangler.toml` has no `[triggers] crons`, and there is no Supabase cron. The
downgrade sweep (`scripts/downgrade-sweep.ts`) and retest reminders
(`lib/engagement/*`) are **manual/`tsx`-invoked scripts** that read `SUPABASE_DB_URL`
from `.dev.vars` — they follow whatever env points at, and reference **no project
ref**. So nothing "silently stops" on migration, but nothing is actually
*scheduled* either. If these are meant to run automatically, that wiring is a
separate open item (Cloudflare cron trigger or Supabase scheduled function).

**4.9 — Point-in-time recovery (PITR):** paid-tier feature, off by default. Enable
on `ayoqespnnkoqkxdahihv` (Database → Backups) — health data with no recovery
window is a real risk once users exist. **Founder action.**

**Gate:** Edge Function deployed, `private.pipeline_config` set + proven firing,
`pg_net` confirmed. Commit: `dbmigrate: edge function, webhook trigger, auth config`.

## Phase 5 — Switch the app over

**5.1 — `wrangler.toml [vars]`** → change:
```toml
NEXT_PUBLIC_SUPABASE_URL = "https://ayoqespnnkoqkxdahihv.supabase.co"
```

**5.2 — Worker secrets** (pending founder; new-project values):
```bash
npx wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_DB_URL
```

**5.3 — Confirm no live-code reference to the old ref remains:**
```bash
grep -rn "cpgopirrlqivkbtyupkl" app/ lib/ components/ scripts/ supabase/ wrangler.toml \
  --include="*.ts" --include="*.tsx" --include="*.toml" 2>/dev/null
```
Expect zero (after 5.1 + the `package.json`/`deploy:edge` edit + CLI re-link).
Historical `PROJECT_CONTEXT.md`/day-report mentions are fine.

**5.4 — Full local verification before deploy:**
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && npm run verify:seo && \
npm run verify:rls && npm run test:e2e && npm run build
```

**5.5 — Downtime expectations & in-flight check:**
- Users signed in against the old project are signed out (token issued by a
  different Supabase project — expected, unavoidable).
- Any report mid-pipeline on the old project never completes on the new one.
- The old project keeps running — nothing is lost, just no longer reachable.

Count in-flight reports on the OLD project before switching (needs old creds via
`OLD_SERVICE_ROLE_KEY`; optional if old creds are gone — say so):
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient('https://cpgopirrlqivkbtyupkl.supabase.co', process.env.OLD_SERVICE_ROLE_KEY ?? '');
sb.from('reports').select('id,status').not('status','in','(complete,failed)')
  .then(({ data, error }) => console.log(error ? 'could not check (acceptable)' : 'in-flight reports: '+(data?.length ?? 0)));
"
```

**5.6 — Deploy:**
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Gate:** all green, deployed. Commit: `dbmigrate: switch app to the paid Supabase project`.

## Phase 6 — End-to-end proof on the new project

**6.1 — Automated checks** (all 200, under 1s):
```bash
for p in / /pricing /parameters/hba1c /learn /legal/refunds; do
  printf "%-22s " "$p"
  curl -o /dev/null -sw "%{http_code} %{time_total}s\n" "https://readmyreport.com$p"
done
```

**6.1b — Playwright regression against the new DB:** `npm run test:e2e` — every
spec passes, `site-coverage` 0 orphans, zero console errors/pageerrors on home, a
parameter page, `/pricing`, `/dashboard` (a page that renders but throws in the
console is a broken Supabase client, not a pass).

**6.2 — Founder verification checklist:**
1. Register at `https://readmyreport.com/signup` with a real email → confirmation
   email arrives **from `hello@readmyreport.com`** (not Supabase).
2. Confirmation link opens **`readmyreport.com`**, not localhost.
3. A `profiles` row is created with `plan = 'free'`.
4. Upload report 1 → reaches `complete`; results show real values + correct flags.
5. Upload report 2 → completes; comparison view shows both reports, real numbers.
6. Attempt report 3 → gated state; API returns **402** (free-tier limit working).
7. Locked sections (trend summary, comparison questions, doctor PDF, assistant)
   show unlock prompts; **all report values stay fully visible**.
8. Password reset → email from the brand sender; link resolves to `readmyreport.com`.
9. Promote to unlimited (6.3) → report 3 now uploads successfully.

**6.3 — Promote the founder account** (only AFTER observing the limit at step 6 —
observing it is the point). Find the user id, then set `plan='unlimited'`
(permitted by `allow-admin-plan.sql` from Phase 2.2), and verify it took effect:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.auth.admin.listUsers().then(({ data, error }) =>
  error ? console.log(error) : data.users.forEach(u => console.log(u.id, u.email)));
"
```

**6.4 — Update `PROJECT_CONTEXT.md`** — new prod project, free project retained as
rollback (do not delete for some days), the full Supabase-reference inventory,
auth URL + SMTP config, new lessons.

**6.5 — This report** — completed with real end-to-end results, then push to develop.

---

## Consolidated pending founder actions

1. **Provide** the new project `service_role` key + pooler `SUPABASE_DB_URL` (Phase 1.1). **← unblocks everything.**
2. Set `.dev.vars` to the new project (Phase 1.2) and confirm connectivity (1.3).
3. Apply migrations + 5 post-migration SQL files; verify 19 tables + `verify:rls` 7/7 (Phase 2).
4. Create buckets + seed dictionary (~154/~647); verify seed rows (Phase 3).
5. Auth URL config (fixes the localhost reset-link bug) + Custom SMTP via Resend (Phase 4.1/4.2).
6. `supabase login`, re-link CLI, deploy Edge Function, set its secrets (**not** `SUPABASE_*` — auto-injected), keep `FIELD_ENCRYPTION_KEY` identical (Phase 4.3/4.4).
7. Set `private.pipeline_config` to the new Edge Function URL + secret; prove the trigger fires; confirm `pg_net` + Realtime (Phase 4.5–4.7).
8. Enable **PITR** on the paid project (Phase 4.9).
9. `wrangler.toml` var + 4 Worker secrets → new project; edit `package.json deploy:edge` ref; full green sweep; deploy (Phase 5).
10. Run the founder verification checklist end-to-end incl. a real report to `complete` (Phase 6.2); promote to `unlimited` after seeing the 402 (6.3).
11. Razorpay dashboard webhook (inventory #17) points at `readmyreport.com`, **not** Supabase — **no change needed; confirm only.**

## Key findings & corrections surfaced this session

- **Prompt 4.4 correction:** `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` cannot be
  set as Edge Function secrets (reserved prefix, auto-injected) — setting them errors.
- **Prompt 1.2 gap:** `SUPABASE_ANON_KEY` (in addition to `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  must be set — `verify-rls` reads it.
- **`pg_net` is auto-enabled** by migration 0011 (`create extension if not exists`) —
  no separate manual step, just confirm.
- **Scheduled jobs are not actually scheduled** — downgrade sweep + retest reminders
  are manual `tsx` scripts with no cron; they reference no project ref. Nothing
  breaks on migration, but automation is a separate open item.
- **`deploy:edge`** (package.json) and the **CLI linked project** (`supabase/.temp/`)
  both still hardcode the old ref — must move alongside `wrangler.toml`.
- **Anon key verified** by JWT decode: `ref=ayoqespnnkoqkxdahihv`, `role=anon`.
- The migration **must not be called complete** until a real report reaches
  `complete` on the new project (prompt §⛔). It has not — this is a handoff.
