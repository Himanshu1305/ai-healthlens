# DB Migration Report — Free Staging → Paid Production Supabase

**Date:** 2026-08-28
**Source (free, old prod):** `cpgopirrlqivkbtyupkl` — retained as rollback
**Target (paid, NEW prod):** `ayoqespnnkoqkxdahihv` — `https://ayoqespnnkoqkxdahihv.supabase.co` (ap-south-1)
**Type:** SCHEMA-ONLY, fresh start. No user data, reports, or auth users copied.

---

## ✅ STATUS: MIGRATION EXECUTED & PROVEN END-TO-END

The app is **live on the paid project.** `readmyreport.com` was deployed pointing
at `ayoqespnnkoqkxdahihv`, and a **real report completed end-to-end on the new
database** (the §⛔ gate). Remaining items are **founder-dashboard actions only**
(auth URL config, custom SMTP, PITR) plus the founder's own manual QA pass.

**Proof the switch is real:**
- Worker deploy binding: `env.NEXT_PUBLIC_SUPABASE_URL = "https://ayoqespnnkoqkxdahihv.supabase…"`.
- Live `GET /api/pricing-context` → `{cap:100, claimed:0, remaining:100}` = the new project's seeded `lifetime_seats`.
- Live `POST /api/reports` (sample PDF) → `status=complete`, **11 params + 1 analysis**, correct frozen flags (Hemoglobin 14.2 normal, LDL 148 **high**). Test row deleted afterward → **0 reports** (clean start).

---

## Phase-by-phase results

### Phase 0 — Pre-flight ✅ (prior session)
- Session A (0014–0016) confirmed committed; tree clean.
- Baseline green: lint · typecheck · vitest 1614 pass · verify:pii 22/22+canary · verify:content 0/0 · verify:seo 198 · verify:rls 7/7 (old project).
- Source inventory captured (19 tables). Rollback tag `pre-dbmigrate` pushed.

### Phase 1 — Local env → paid project ✅ (founder-provided creds)
- `.dev.vars` points at `ayoqespnnkoqkxdahihv`; service role connects; `profiles` absent pre-schema (correct).
- Correction applied: `SUPABASE_ANON_KEY` (unprefixed) set too — `verify-rls` reads it.

### Phase 2 — Schema ✅
- **16 migrations applied** in order (0001–0016), all `ok`.
- **5 post-migration SQL files applied** (all idempotent, all required):
  `allow-admin-plan` · `create-profiles-trigger` · `create-consent-constraint` ·
  `add-reminder-pref` · `day2-tables`.
- **All 19 source tables present** on target (verified; `MISSING: none`).
- **`verify:rls` 7/7 against the new project** (security gate passed).

### Phase 3 — Seed data & storage ✅
- Storage `intake` bucket created — private, 15 MB, `pdf/jpeg/png`, insert-own/insert-anon RLS.
- Dictionary seeded: **154 parameters / 630 synonyms.** *(630 = the complete current
  `DICTIONARY_SEED`; the source's 647 is a stale earlier-code figure — verified by
  counting the seed source directly, not a partial run.)*
- `lifetime_seats` founding: `cap=100, claimed=0` ✓. `invoice_counters`: all 3
  series (`RMR/26-27`, `RMR/EXP/26-27`, `RMR/CN/26-27`) ✓.
- `reference_ranges` / `unit_conversions`: intentionally **empty** (printed-range + display-layer fallback).

### Phase 4 — Auth, Edge Function, webhook ✅ (code/infra) + founder items
- **4.3 Edge Function deployed** to `ayoqespnnkoqkxdahihv`; CLI re-linked; `package.json deploy:edge` ref updated.
- **4.4 Secrets set** (5 non-reserved): `GEMINI_API_KEY`, `INTERNAL_API_SECRET`,
  `FIELD_ENCRYPTION_KEY` *(same value — encrypted-field readability)*, `RESEND_API_KEY`,
  `NEXT_PUBLIC_APP_URL=https://readmyreport.com`. `SUPABASE_*` are **auto-injected**
  (prompt 4.4 correction confirmed live).
- **4.5 Webhook config set** (`private.pipeline_config` → new function URL + secret) and
  **PROVEN firing**: queued insert → `net._http_response` HTTP 200 → function ran → report advanced.
- **4.6 `pg_net` enabled** (migration 0011) ✓.
- **4.7 Realtime enabled** on `public.reports` (added to `supabase_realtime` publication + `replica identity full`).
- **4.8 Scheduled jobs — FINDING:** no cron infrastructure exists. Downgrade sweep +
  retest reminders are manual `tsx` scripts (no project ref) — nothing breaks on
  migration; automation is a separate open item.
- **⏳ 4.1 Auth URL config — FOUNDER:** Site URL `https://readmyreport.com` (fixes the
  live localhost reset-link bug); redirect allow-list per §Founder actions.
- **⏳ 4.2 Custom SMTP — FOUNDER:** Resend (`smtp.resend.com:465`, user `resend`,
  sender `hello@readmyreport.com`). Changes sender only, not templates.
- **⏳ 4.9 PITR — FOUNDER:** enable on the paid project (Database → Backups).

### Phase 5 — Switch the app over ✅
- `wrangler.toml` `NEXT_PUBLIC_SUPABASE_URL` → new project.
- 4 Worker secrets set (anon, service role, url, db url) → new project.
- 5.3 grep: **zero live-code old-ref references** (docs left as historical).
- 5.4 verification: lint ✓ · typecheck ✓ · **vitest 1611 pass / 3 live-DB founder
  failures (see below)** · verify:pii 22/22+canary ✓ · verify:content 0/0 ✓ ·
  verify:seo 198 ✓ · **verify:rls 7/7 (new project)** ✓ · Playwright **325 pass, 0 orphans** ✓ · build ✓.
- 5.5 in-flight check: `OLD_SERVICE_ROLE_KEY` absent → not performed (acceptable; free-project rows are disposable test data).
- **5.6 DEPLOYED** — `cf:build` (production) + `cf:deploy`. Live on `readmyreport.com`.

### Phase 6 — End-to-end proof ✅ (automated) + founder QA
- **6.1** All pages 200, all < 1 s: `/` 0.84 s, `/pricing` 0.29 s, `/parameters/hba1c` 0.30 s, `/learn` 0.30 s, `/legal/refunds` 0.28 s.
- **6.1b** Playwright 325 pass, site-coverage 0 orphans (run against a new-project build).
- **End-to-end pipeline PROVEN** (see top). Frozen flagging correct on the new DB.
- **⏳ 6.2 / 6.3 Founder QA:** register via UI → branded confirmation email → 2 reports
  complete → report 3 gated (402) → password reset → promote to `unlimited`. Requires a
  real inbox + the founder's decision; **not pre-run** (pre-creating the account would
  break the email-flow verification). Commands in §Founder actions.

---

## ⚠️ Known non-blocking failure — logged

`tests/batch2-phase1.test.ts` — 3 assertions in the `describe.runIf(hasDb)` "founder
plan + constraint (live DB)" block FAIL because they hardcode the **old** founder id
`9780446f-…` and assert `plan='unlimited'`. The paid project has **0 profiles**
(fresh start), so that row doesn't exist by design. The pure-logic tests in the same
file (constraint SQL, bypass logic) all pass; `allow-admin-plan.sql` is applied;
`verify:rls` is 7/7. **Not a code/schema defect — a data-ordering artifact.**
**Resolution:** after Phase 6.2/6.3 the founder re-registers (new id) + is promoted;
update `FOUNDER_ID` to that new id → green. Logged in PROJECT_CONTEXT.md Open items
per the fix-and-retest protocol (not weakened/deleted).

---

## 📋 Pending FOUNDER actions

1. **Auth → URL Configuration** (fixes the live localhost reset bug):
   - Site URL: `https://readmyreport.com`
   - Redirect URLs: `https://readmyreport.com/**`, `https://www.readmyreport.com/**`,
     `https://aihealthlens.usdvisionai.workers.dev/**`, `http://localhost:3000/**`
2. **Auth → SMTP Settings → Custom SMTP:** host `smtp.resend.com`, port `465`,
   user `resend`, pass `<Resend API key>`, sender `hello@readmyreport.com`, name `ReadMyReport`.
3. **Database → Backups → enable PITR.**
4. **Manual QA (Phase 6.2):** register at `/signup` with a real email →
   1. confirmation email arrives **from `hello@readmyreport.com`**;
   2. link resolves to `readmyreport.com` (not localhost);
   3. `profiles` row created `plan='free'`;
   4. upload report 1 → `complete`, real values/flags;
   5. upload report 2 → comparison shows both;
   6. attempt report 3 → gated + API **402**;
   7. locked sections show unlock prompts, all values stay visible;
   8. password reset email from brand sender, link → `readmyreport.com`;
   9. promote (below) → report 3 uploads.
5. **Promote the founder (Phase 6.3, AFTER observing the 402):**
   ```bash
   node --env-file=.dev.vars -e "
   const { createClient } = require('@supabase/supabase-js');
   const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
   sb.auth.admin.listUsers().then(({data,error}) =>
     error ? console.log(error) : data.users.forEach(u => console.log(u.id, u.email)));
   "
   # then, for the founder's id:
   node --env-file=.dev.vars -e "
   const { createClient } = require('@supabase/supabase-js');
   const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
   sb.from('profiles').update({plan:'unlimited'}).eq('id','<FOUNDER_ID>').select()
     .then(({data,error}) => console.log(error ?? data));
   "
   ```
   Then update `FOUNDER_ID` in `tests/batch2-phase1.test.ts` to that id (clears the 3 failures).
6. **Razorpay dashboard webhook** — confirm it points at `readmyreport.com` (no change needed).
7. **Keep the free project `cpgopirrlqivkbtyupkl`** as rollback for some days; do not delete/pause it.

---

## Rollback (unchanged)

Tag `pre-dbmigrate`. To revert: point `wrangler.toml` `NEXT_PUBLIC_SUPABASE_URL` +
the 3 Supabase Worker secrets back at `cpgopirrlqivkbtyupkl`, re-set
`private.pipeline_config` / edge deploy to the old ref, and
`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy`. The free
project was never modified.

## Table inventory — source vs target

| table | source | target (post-migration) |
|---|---|---|
| profiles | 1 | 0 (registration creates) |
| reports | 7 | 0 |
| report_parameters | 51 | 0 |
| analyses | 3 | 0 |
| ocr_snapshots | 1 | 0 |
| parameters | 154 | **154** (seeded) |
| parameter_synonyms | 647* | **630** (current seed truth) |
| reference_ranges | 0 | 0 (intentional) |
| unit_conversions | 0 | 0 (intentional) |
| user_consents | 0 | 0 |
| family_members | 0 | 0 |
| usage_events | 0 | 0 |
| audit_log | 22 | 0 |
| lifetime_seats | 1 | **1** (founding, cap 100 claimed 0) |
| invoices | 0 | 0 |
| invoice_counters | 3 | **3** (all series) |
| credit_notes | 0 | 0 |
| payments | 0 | 0 |
| webhook_events | 0 | 0 |

\* Source's 647 synonyms is a stale earlier-code figure; the current `DICTIONARY_SEED` defines 630.

## Key corrections / findings

- **`SUPABASE_` is a reserved Edge Function secret prefix** — auto-injected; setting it errors. Set only non-reserved secrets. (Worker secrets are the opposite — you DO set them there.)
- **`SUPABASE_ANON_KEY`** (unprefixed) required in `.dev.vars` for `verify-rls`.
- **`pg_net` auto-enabled** by migration 0011; **Realtime** needs `reports` added to the `supabase_realtime` publication.
- **No cron infrastructure** — scheduled scripts are manual and reference no project ref.
- **Anon key verified** by JWT decode (`ref=ayoqespnnkoqkxdahihv`, `role=anon`).
