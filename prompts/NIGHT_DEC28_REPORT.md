# Night of 28–29 Dec: morning report

All four parts are built and pushed. Nothing is merged to `main`, nothing is deployed, and the live database was not touched.

## What was done

| Part | Branch | PR | State |
|---|---|---|---|
| 0: ignore the marketing folder | `night/0-ignore-marketing` | #60 | Done |
| A: homepage in 10 languages | `night/A-native-homepage` | #61 | Done |
| B: your report in your language | `night/B-report-language` | #62 | Built, **never tried with the real Gemini or database** |
| C: every test guide, natively | `night/C-native-guides` | #63 | Done: 180 of 180 tests in all 9 languages |
| Everything together | `night/dec28-native-all` | no PR yet | Built, with conflicts already sorted out |

`night/dec28-native-all` is the one to test. If you merge the separate PRs one by one instead, B will conflict with A, and one small test fix exists only on the combined branch. Merging the combined branch is simpler.

## Test guides (Part C)

| Language | Before | After (pages) | Old pages rewritten | Fresh-reader review (flagged, fixed) |
|---|---|---|---|---|
| Hindi | 79 | 181 | 79 | 37 in the sample, plus about 350 similar lines |
| Bengali | 44 | 181 | 44 | 221 |
| Telugu | 44 | 181 | 44 | 269 |
| Tamil | 44 | 181 | 44 | about 45 |
| Kannada | 44 | 181 | 44 | 44 |
| Malayalam | 44 | 181 | 44 | 20 |
| Spanish | 44 | 181 | 44 | about 280 lines |
| Portuguese | 44 | 181 | 44 | about 45 |
| Arabic | 44 | 181 | 44 | 21 |

181 pages cover 180 tests. Nothing is left for a later night.

The "fresh reader" is another AI agent, **not a native speaker**. It read 15 pages per language in full. Please have a real person read a few pages in the languages that matter most.

## Database change for you to apply

`supabase/migrations/0036_analysis_localizations.sql`. Without it, reports stay in English.

## Size limit

Measured with a real Cloudflare build and a dry run: **5.87 MB gzip**, under the 10 MB limit (live today: 5.38 MB).

## Gemini cost per non-English report (rough estimate, not measured)

For a report with about 20 values: two calls, about **15,000 tokens in and 14,000 tokens out** in total. It grows with the number of values. A failed first try is retried once, which can double it. The result is saved, so each report is paid for once per language (at most 3 languages).

## How to test

Run these in `C:\Users\usdvi\rmr-native` on branch `night/dec28-native-all`.

1. `npx next build`, then `npx next start`. (`npm run dev` needs an extra step on this PC because Windows blocks Next's compiler.)
2. http://localhost:3000/hi, /ta and /ar: the whole homepage should be in that language, and Arabic should read right to left. Try the sample report on each.
3. On http://localhost:3000 pick a language, then open `/` again. You should land on that language. Pick English to stop that.
4. http://localhost:3000/hi/parameters, then a guide such as /hi/parameters/hba1c, /ta/parameters/tsh and /ar/parameters/hba1c.
5. Report in your language: this needs migration 0036, a real Gemini key and a signed-in account, so it cannot be tried with the local setup in this folder.

Screenshots are in `screenshots/night-dec28/`.

## Decisions for you

1. **Urgent-help advice is missing on some English pages:** troponin I and T, CK-MB, BNP, NT-proBNP, myoglobin, procalcitonin and low beta-hCG. Please have these checked. The native pages copy the English.
2. **Some native pages go further than English** and tell the reader to see a doctor soon: Malayalam (high-sensitivity troponin T, beta-hCG, neutrophil count, direct bilirubin) and Kannada (beta-hCG). I left them because removing the advice could be unsafe. The best fix is to add it to the English pages. Other languages were not searched for this.
3. **English CA 27-29 page talks about CA 15-3** in several places.
4. **English ranges disagree with themselves** on uric acid and hematocrit (main range and group ranges differ).
5. **The range box is in English on every native page**, because ranges are copied exactly. The CRP one is a long sentence that reads like an interpretation.
6. **Old native pages had some different ranges and sources** from English (for example Kannada neutrophils and GGT). They now match English.
7. **Do not re-run the old page generator scripts** (`scripts/gen-lang-pages.ts`, `scripts/generate-lang-pages.ts`). They would overwrite the rewritten pages.
8. The old lipid and thyroid profile pages lost their food notes in several languages, because the English pages have none.

## Still not perfect

- On native guide pages the top menu is still in English. This night covered the menu on the homepages only.
- Not checked: the "processing" and "check your numbers" screens with a real report, and the header at about 1024px wide.

## Checks on the combined branch

- `tsc`: passes.
- `npm test`: 4593 passed, 9 failed, 108 skipped. Eight are Windows-only failures (file path style) that also happen on `main`. The ninth is a Telugu PDF test that timed out under load and passes when run alone.
- `verify:content`: passes.
- `verify:seo`: fails with 7 issues on English pages, the same as `main`.
- All 1,529 native-language addresses in the sitemap load on a local production build (checked before the last small change to the share bar).
