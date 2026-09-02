# UPLOADFIX — the false upload error, reproduced at last

Three sessions "fixed" this (RESULTSFIX, FIXES4, REGRESSIONS) and it kept coming
back, because **all three fixed the wrong cause** — the processing-phase race —
while the real error is a **client-side throw on the production bundle**, which
no unit test and no dev-mode run could ever surface.

## PHASE 0 — the reproduction (this is what the previous three skipped)

I reproduced the founder's exact error against **production** by seeding a copy
of a real completed report, signing in as a fresh user, and walking the
post-upload path (processing screen → status flips to complete → the poller
soft-navigates). A `page.on('pageerror')` + console listener was bound from the
first line.

**The result — the founder's verbatim error, with the real cause:**

```
BODY: "We couldn't load this report. Try again  Go to dashboard"

CONSOLE ERROR:
Error: @supabase/ssr: Your project's URL and API key are required to create a Supabase client!
    at tz (…/_next/static/chunks/8465-….js)                    ← createBrowserClient
    at r (…/_next/static/chunks/app/(app)/results/[id]/page-….js:1:18208)
    at o1 (…4bd1b696….js)  (React render)
```

### Root cause

`lib/supabase/client.ts` builds the **browser** Supabase client from
`process.env.NEXT_PUBLIC_SUPABASE_URL!` + `NEXT_PUBLIC_SUPABASE_ANON_KEY!`. Those
`NEXT_PUBLIC_*` values are inlined into the **client bundle at `next build`
time** — but on this project they exist only as **runtime** Cloudflare Worker
vars (`wrangler.toml` + a `wrangler secret`), which `next build` never sees. So
`cf:build` inlined **`undefined`**, and on production `createBrowserClient(undefined,
undefined)` **throws**.

The one and only client-side caller of that browser client is
`app/(app)/results/[id]/processing.tsx` — the **ProcessingScreen**, which opens a
Supabase Realtime channel to watch the report status. So the throw fires on
**exactly one screen: the post-upload processing screen**, and nowhere else —
which is precisely why:

- the error appears **only after an upload**, never when opening the same report
  from the dashboard (that path never mounts the ProcessingScreen);
- every server-side flow works (server code gets the runtime Worker vars);
- **every unit test passed** (node has the env via vitest/.dev.vars) and **dev
  mode worked** (its client bundle is built with the shell env) — the bug lives
  only in the production client bundle, which is the one surface none of the
  three previous sessions ever exercised.

The founder's "after analysis completes" timing fits too: the ProcessingScreen
mounts, its effect calls `createBrowserClient` → throws → the results route's
error boundary renders "We couldn't load this report", while the pipeline still
finishes server-side (so the report is fine from the dashboard).

### Why the SectionErrorBoundary work (RESULTSFIX) never helped

The boundaries wrap the **completed results** sections. The throw is on the
**ProcessingScreen**, which is a different component rendered *before* completion
— outside all of those boundaries. Fixing the completed-page render could never
catch it.

## PHASE 1 — the fix (both, per 1.2)

- **ROOT** (`next.config.ts`): inline the PUBLIC `NEXT_PUBLIC_SUPABASE_URL` +
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` at build (preferring the build env, falling back
  to the known public production values — the anon key is a client-side key by
  design). **Verified**: building with those vars REMOVED from the environment
  (reproducing the broken `cf:build`) now bakes the real URL into the client
  chunks; before, it baked `undefined`.
- **DEFENSIVE** (`processing.tsx`): the realtime channel is built inside a
  try/catch and, on any failure, falls back to the polling backstop
  (`fetch /api/reports/<id>`) with a loud `[processing] realtime unavailable` log.
  Realtime is never load-bearing — it can never crash the page again, even if the
  env regressed.

R1 held: a failed report still shows failure; a missing one still 404s; only the
processing screen's optional realtime changed. `tests/uploadfix-render.test.ts`
(8) locks both fixes + the safe server render.

## PHASE 2 — the permanent gate

`e2e/results-no-pageerror.spec.ts` — a pageerror + console listener from line 1,
across the fresh upload, a cold reload, and a navigate-back, both viewports,
asserting the exact regression signature by name. **Verified**: green against the
env-less production build where the unfixed build threw. This is the test that
would have caught all three previous regressions (they were only ever guarded by
node unit tests, which have the env).

## PHASE 3 — downstream sweep

- **The bug was isolated to ONE surface.** `app/(app)/results/[id]/processing.tsx`
  is the *only* client-side caller of the browser Supabase client — confirmed by
  grep across `app/` + `components/`. So the doctor PDF, the comparison page and
  the annual review never used it and were never affected (and the env fix now
  covers any future client-side use).
- **3.1 Doctor PDF**: generated server-side (pdf-lib), downloaded via an API +
  a client handler — no browser client. Doctor-PDF tests green.
- **3.2 Comparison / 3.3 Annual review**: no browser client; their render tests
  green — no pageerror path.
- **3.4 Mobile density**: unchanged — the fix touches only `processing.tsx` logic
  and `next.config.ts`; no layout/markup change.
- Full regression: **2787 passed**, only the 5 documented live-DB baseline
  failures.

## PHASE 4 — verification and deploy

- Gates green: lint · typecheck · verify:pii 22/22 + canary · content · seo ·
  rls 7/7 · vitest **2787 passed** (5 documented live-DB baseline failures only).
- Deployed app **version `260a1b9e`** to readmyreport.com. The production
  `cf:build` (which does NOT pass the env) now inlines the real Supabase URL into
  the client chunks (2 chunks confirmed) — before the fix it baked `undefined`.
- **LIVE confirmation (the check that matters):** seeded a copy of a real
  completed report, signed in, and walked the exact post-upload path against
  **production** with a pageerror + console listener from line 1 — the same walk
  that printed the `createBrowserClient` throw in Phase 0. Post-deploy:
  **0 pageerrors, 0 supabase console errors**, the results render, no "We couldn't
  load this report". The error is gone on the live site.

### Founder checklist (4.3)
With `wrangler tail` running, upload a report and wait for analysis to complete —
**the error should not appear.** If it somehow does, the tail will show
`[processing] realtime unavailable …` (the defensive fallback) rather than a
crash, and the results will still render via the polling backstop.

### Why the three previous fixes missed it
RESULTSFIX / FIXES4 / REGRESSIONS all targeted the processing-phase RACE (a report
not yet readable showing an error). The real cause is a **client-bundle env**
throw on the processing screen's realtime — a different mechanism entirely,
invisible to unit tests (node has the env) and to dev mode (its client build has
the env). Only a reproduction against the production client bundle could reveal
it. The permanent gate `e2e/results-no-pageerror.spec.ts` closes that hole.
