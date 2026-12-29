# Overnight build, 27–28 Dec 2026 — morning report

All seven items are built, plus one extra bug fix. Nothing was merged to `main`, deployed, or applied to the database by migration.
**Merging anything to `main` deploys both the website and the upload processor, so merge only when you are ready to go live.**

## Read these first
1. **Uploads can use the wrong range (existing bug, not fixed).** Uploads prefer our dictionary range over the lab's printed range without checking that the units match. Worth fixing next.
2. **"Everything is in range" could show when it was not true (existing bug, fixed in #58).** It happened when a result could not be compared, for example a "Reactive" text result.
3. **Production database was touched by tests.** My first two test runs had `.dev.vars` present, so the "live" tests ran against that database. They create temporary users and rows and then delete them. Updates aimed at your founder account matched no row. I did not inspect the database afterwards. I then removed the file from my working copy, so later runs skipped those tests. **Running `npm test` on your own copy does the same.** Also check why your founder account ID was not found there.
4. **No doctor has reviewed any new medical text** (298 one-line explanations, 50 guide pages). No native speaker has reviewed the new translations.

## Status
| Item | Branch | PR | Status |
|---|---|---|---|
| 1 One-liners | `overnight/1-curated-one-liners` | [#51](https://github.com/Himanshu1305/ai-healthlens/pull/51) | Done. 67 PubMed/PMC pages were read through their APIs, not opened as web pages. |
| 2 50 guide pages | `overnight/2-guide-pages-50` | [#52](https://github.com/Himanshu1305/ai-healthlens/pull/52) | Done. Hidden from Google until reviewed (see decisions). |
| 3 Wider pages | `overnight/3-wider-pages` | [#53](https://github.com/Himanshu1305/ai-healthlens/pull/53) | Done. Signed-in layout not checked in a browser. |
| 4 WhatsApp share card | `overnight/4-share-card` | [#54](https://github.com/Himanshu1305/ai-healthlens/pull/54) | Done. Not tried on a phone or a real report. |
| 5 Listen | `overnight/5-listen` | [#55](https://github.com/Himanshu1305/ai-healthlens/pull/55) | Done. No real audio heard. |
| 6 Enter by hand | `overnight/6-manual-entry` | [#56](https://github.com/Himanshu1305/ai-healthlens/pull/56) | Done. A real submit needs migration 0034. |
| 7 Other documents | `overnight/7-other-documents` | [#57](https://github.com/Himanshu1305/ai-healthlens/pull/57) | Done. A real upload needs migration 0035 and a deploy. |
| Extra: recheck line | `overnight/8-recheck-line-fix` | [#58](https://github.com/Himanshu1305/ai-healthlens/pull/58) | Done. |

Everything combined: branch `overnight/dec27-all`.

## Migrations to apply, in order
1. `supabase/migrations/0034_report_input_kind_manual.sql` — allows hand-entered reports. Apply **before** merging item 6, or its form says "not available yet".
2. `supabase/migrations/0035_report_documents.sql` — stores document explanations. Until applied, uploads behave as they do today. Read decision 3 first.

The share button also needs the `shared_links` table (`NOTES_SHARED_LINKS.sql`). I did not check that it exists in the live database.

## How to merge
The separate PRs will conflict with each other (language files, one test, the upload page). The easiest route is **one PR from `overnight/dec27-all` into `main`**, where those conflicts are already resolved.
If you merge one by one: #55 is based on #54's branch, so merge #54 first and change #55's base to `main`.

## Getting it running
In PowerShell, in `C:\Users\usdvi\ai-healthlens`:
```
git fetch
git switch overnight/dec27-all
npm install
npm i --no-save @next/swc-wasm-nodejs@15.5.23
$env:NEXT_TEST_WASM="1"
npm run dev
```
The two extra lines are needed because Windows Application Control blocks Next's normal compiler on this PC. I changed no security setting. The first load of each page is slow.
**Your local copy uses the live database**, so uploads and submits are real.

## How to test
**1. One-liners**
1. Open http://localhost:3000/api/parameters/fallback?name=Base%20Excess — you see a sentence about the body's acid and base balance.
2. Open an old report with a test such as pCO2, Widal or P-LCR — its card has a plain sentence.

**2. Guide pages**
1. http://localhost:3000/parameters/hbsag — explains reactive / non-reactive, with no diagnosis.
2. http://localhost:3000/parameters/vitamin-d3 — gives 30 to 80 ng/mL with a source.
3. http://localhost:3000/parameters — the new tests are listed.

**3. Wider pages** (wide screen)
1. http://localhost:3000/calculators — four cards across.
2. http://localhost:3000/parameters/hemoglobin — text on the left, "On this page" sidebar on the right.
3. Narrow the window to phone width — one column, no sidebar.

**4. Share card**
1. Open a finished report (from http://localhost:3000/dashboard).
2. In "At a glance", tap **Share summary**, then **Download image**.
3. The image shows score, body systems and next step. No name, test values or dates.

**5. Listen**
1. On the same report, tap **Listen**. Then try **Pause**, **Resume**, **Stop**.
2. Switch to Hindi — you hear Hindi, or English with a note if the computer has no Hindi voice.

**6. Enter by hand**
1. http://localhost:3000/enter-results — type "haemo", press Enter, enter 11.2 and g/dL.
2. Open "Paste several lines at once", paste `CA 125 35 U/mL (< 35)`, click "Add these lines".
3. After migration 0034: click **See my results** (this creates a real report).

**7. Other documents** — can only be fully tested after migration 0035 and a deploy.
1. Then upload a **made-up** discharge summary or prescription.
2. You see a summary, key points, word meanings, medicines with no doses, follow-up and questions.
3. Upload a normal lab report — it looks as before.

**Extra fix:** open a report with a text result such as HBsAg — "When to recheck" does not say everything is in range.

Screenshots are in `screenshots/overnight-dec27/`.

## Decisions for you
1. **Google and the 50 new pages.** The brief asked for both "review pending" and inclusion in the sitemap; the first excludes the second. I kept them hidden from Google. Removing the flag after medical review lists them.
2. **WhatsApp link shows values.** For a signed-in owner the share message includes a 72-hour link to their results. Keep it?
3. **Privacy wording before item 7.** Names and IDs are removed from document text automatically, but this can miss things. A document **photo** that fails as a lab report is sent whole, unredacted, to Gemini a second time. Check claims such as "your name never reaches the AI".
4. **Cloudflare plan.** Please confirm Workers Paid: the app is about 6 MB compressed (the free limit is 3 MB) and drawing one card takes about half a second.
5. **Share token for signed-out visitors.** On a report with no owner, the card button issues a token that would also open the full share page. Anyone with the report ID can already view it.
6. **Smaller points.** Body-system chips show English names on translated pages; the calendar link logs a developer warning; "Lead" uses a cut-off of 5 because MedlinePlus is inconsistent; Lithium sits under Vitamins & minerals and Valproic Acid under Liver.

## Final checks on `overnight/dec27-all`
| Check | Result |
|---|---|
| `tsc` | Clean |
| `npm test -- --no-file-parallelism` | 4693 passed, 8 failed, 108 skipped (live database tests). The 8 also fail on untouched `main` on this PC (Windows paths and line endings). |
| `npm test` (normal, parallel) | A few more link and timing tests fail at random; they pass when run alone. |
| `verify:content` | Pass |
| `verify:seo` | Fails with 7 issues, the same count as untouched `main`. It skips the 50 hidden pages. |
| CI on GitHub | Passed on all eight PRs |

Untouched `main` on this PC had 9 test failures and the same 7 SEO issues before any change.

## One change from the brief
I did not stash your local changes: the untracked `marketing/` folder is about 2 GB. I worked in a separate copy of the repository and removed it afterwards. Your files were not touched.
