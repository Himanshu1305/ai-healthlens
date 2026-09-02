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

_(Phases 1–4 appended as they complete.)_
