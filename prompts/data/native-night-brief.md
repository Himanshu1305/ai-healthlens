# Brief for one language writer (29–30 Dec 2026)

Your folder is `C:\Users\usdvi\rmr-native2` (Git Bash: `/c/Users/usdvi/rmr-native2`). Work nowhere else.

Read first, in this order:
1. `C:\Users\usdvi\rmr-native2-PROMPT.md`: GROUND RULES, HOW TO WRITE, Part A and Part B.
2. `prompts/data/native-writer-guide.md`: file layout, commands, sidecar shape, rules.
3. Three existing pages of your language, as the style model. Include `troponin-i` and
   `procalcitonin` to see how "get help now" signs are written.

You write every word yourself. No translation or AI APIs. **No git commands at all.**
Edit only your own language's files. Other writers are working in the same folder right now.

## Part A: the 50 new guides (do this first)

Order (most uploaded first):
1. bun-blood-urea-nitrogen blood-glucose amylase lipase dengue-ns1-antigen dengue-igm dengue-igg typhoid-igm widal-s-typhi-o widal-s-typhi-h
2. hbsag anti-hcv blood-group-abo urine-creatinine urine-protein-creatinine-ratio urine-bilirubin stool-occult-blood faecal-immunochemical-test-fit anti-hbs vdrl
3. to 5. everything else `npx tsx scripts/native-progress.ts <lang> 60` lists as missing.

- New part files, 10 pages each, numbered after your newest one. Write one complete part at a time:
  part file, its 10 sidecars, register it in `index.ts`, then `npx tsx scripts/check-native.ts <lang>`
  until it says 0 problems. Only then start the next part. The main session commits finished parts
  while you work, so never leave a registered part half-written.
- Run `npx tsx scripts/native-source.ts <slug…>` 5 slugs at a time. It prints the English facts.
- Format each page object over several lines, closing with `\n  },` (two spaces), as existing parts do.
- `high-sensitivity-troponin-i` and `lactate` have an `urgentHelp` line in the English source.
  Put the same signs, in short simple sentences, at the END of `highMeans`, ending with
  "go to the nearest emergency". The emergency word must be the one the existing `troponin-i`
  page uses (`tests/urgent-help.test.ts` looks for it).
- Medical safety: never diagnose, predict or say "you have". No medicine names or doses (a test such as
  lithium or valproic acid keeps its test name only). Add no claim the English does not make.
  Do not say a result "means" or "shows" a condition. No number that is not in the English source.
- Blood group, stool, urine and antibody tests: follow the English wording closely on what a
  positive or negative result can and cannot say.

## Part B: five app sections (after Part A)

`locales/<lang>.json` namespaces `shareCard`, `voice`, `manual`, `documents`, `readingSidebar`
(128 strings). Rewrite every value freshly from the meaning in `locales/en.json`, per HOW TO WRITE.
Keep every key, every `{placeholder}` exactly, brand names and test names. Privacy and safety
sentences keep their full meaning. Avoid every word in `content/i18n/plain-words.ts`.
Apply with a patch file, never by hand-editing:
`node .tmp-night/merge-locale.mjs <lang> .tmp-night/<lang>-locale.json`
(write the patch JSON to `.tmp-night/<lang>-locale.json`; same nesting as the locale file).
Then run `npx vitest run tests/locale-plain-words.test.ts -t "<lang> uses none"`.

## Report back (short)
Pages written, Part B values replaced, final check-native line, anything you skipped or doubt,
and up to 10 tough words you think `plain-words.ts` should also ban for your language.

## Mistakes the first review found (do not repeat)
- "Alone" ("this test alone") translated as the word for a lonely person. Say "only this test".
- Bookish word for medical "history". Say "past health problems" the way people talk.
- "Look closely" and other English idioms carried over word for word.
- Words for tissue, significant, management, gallbladder that nobody says aloud. Use the everyday or
  English word.
- In app strings, a phrase like "PDF or?" that reads wrong in your word order.
- "Points to", "indicates", "means", "a sign of" about a high or low result, even where the English
  uses "means". Say it "can be linked with". Be as cautious as the English or more.
