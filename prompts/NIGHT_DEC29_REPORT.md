# Morning report: 29–30 December night build

Pull request #67, branch `night/dec29-native`, from `main` (PR #66 was already merged). Nothing was merged or
deployed, and the database was not touched.

## What got done

| Part | State |
|---|---|
| A. The 50 new guides in 9 languages | Done: 450 of 450 pages. Each language went from 180 to 230 of 230. |
| B. Five app sections rewritten in simple words | Done: 127 lines per language (English has 127, not 128). |
| C. Size check | Done, measured with a real build. |

## Per language

Every language: 50 new pages, nothing left. A second reader, who had not written the text,
then checked it and fixed what they flagged.

| Language | Flagged | Fixed |
|---|---|---|
| Hindi | 52 | 52 |
| Bengali | 78 | 78 |
| Telugu | 83 | 83 |
| Tamil | 182 | 182 |
| Kannada | 113 | 113 |
| Malayalam | 69 | 69 |
| Spanish | 70 | 70 |
| Portuguese | 114 | 114 |
| Arabic | 62 | 62 |

These reviewers are AI too. A human reader of each language has not seen the pages.

## Other changes

- **Fixed a bug on Hindi guides.** The extra "Roman Hindi" question called every test a blood
  test, left a gap when there was no range, and called the Widal study cut-off the "normal range".
- **Spanish voice summary:** one line rewritten so it no longer starts with "Tienes" (a test forbids it).
- **Stricter word list:** added tough words the reviewers suggested, only ones no page uses today.
- **Urgent-help test** now covers High-Sensitivity Troponin I and Lactate in all 9 languages.

## Bundle size

7,149 KiB gzip (about 7.0 MB), measured. Your stop line was 9 MB and the limit is 10 MB.

## Checks

- `tsc`: clean. `verify:content`: PASS. `verify:seo`: PASS. `eslint` on changed files: clean.
- `npm test`: 4,908 passed, 9 failed, 108 skipped.
- Before any change, the same checkout had 10 failures. Tonight's 9 are all in the same files:
  email "one caller" tests (7), the upload rate-limit source check (1), and a PDF test timing out (1).
- The check on pull request #67, which runs on Linux and includes `npm test`, **passed**.
  So these failures belong to this Windows copy, not to the change.

## For you to decide

Merging #67 to `main` deploys it to the live site automatically.

1. **Dengue wording.** The English pages say a positive result "is a sign of infection". Some native
   pages now say "can be linked with", which is more careful. Do you want all languages (and
   English) to say the same thing? The same applies to "means" on the English troponin and lead pages.
2. **"Normal range" box.** On a few pages (Widal, for one) the English range line is really a study
   cut-off. The native pages copy it, as instructed, under the "normal range" heading.
3. **Older pages.** Reviewers noticed wording in older pages, outside tonight's work:
   - Arabic says a value "indicates" something (for example in `ar/part-01.ts` and `part-08.ts`).
     This is the one I would fix first.
   - Kannada uses the word for "problems" where it means "symptoms" (14 places).
   - Malayalam uses an awkward word for "sex" in `ml/part-09.ts`.
4. **Typing results by hand.** The form rejects "5,6" and needs "5.6". Spanish and Portuguese
   readers usually type a comma. Should the form accept it?
