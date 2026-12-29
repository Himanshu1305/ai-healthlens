# ReadMyReport — Night build 29–30 Dec 2026: the 50 new guides + new sections, in 9 languages

## HOW TO USE
Read this whole file before touching anything. Then do Parts 0, A, B, C in order,
end to end, without asking for approval. The founder is asleep. If something is
blocked, write why in the report, skip it, move on. Never stop early.

**You may be one of several runs tonight.** A loop restarts you after a usage limit.
First look at what earlier runs already did (pushed branch, its PR,
`prompts/data/native-progress.json` on `origin/night/dec29-native`) and continue.
Only when Parts 0–C are all finished — or nothing more can be done tonight — write the
MORNING REPORT, then create the empty DONE marker file named in the run command.
Never create it earlier. Every run pushes its work before it ends.

**This file lives outside git** (copied to `$HOME/rmr-native2-PROMPT.md`), so switching
branches never hides it. Give that path to every sub-agent.

---

## GROUND RULES (override everything else)

1. **Work ONLY inside this folder** (a git worktree, `~/rmr-native2`). NEVER touch
   `~/ai-healthlens`, `~/rmr-native` or anything outside this folder. NEVER run
   `git stash`, `git clean`, `git reset --hard`, `git checkout -- .`, `git worktree remove`
   or `rm -rf` outside `node_modules`/`.next`/`.open-next`/`.wrangler-dry` here.
2. **Never merge to `main`, never deploy.** No `npm run cf:deploy`, `deploy:edge`,
   `wrangler deploy` (only `--dry-run`), `supabase functions deploy`, no push to `main`.
3. **Never touch the production database.** No migrations are needed tonight.
   Run tests with a plain `npm test` — it stays offline by design; NEVER set
   `RMR_TESTS_LIVE_DB=1` and never copy `.dev.vars` into this folder.
4. **No AI APIs for writing.** YOU (Claude) write every word yourself. Do not call
   Gemini, OpenAI or any other API to write or translate.
5. **One branch, one PR:** `night/dec29-native`, from the base in Part 0. Commit after
   every 10 pages / every finished section. Push often. Open the PR to `main` with
   `gh pr create`; if `gh` is not signed in, just push and say so in the report.
6. **Checks before every commit:** `npx tsc --noEmit -p .`, `npm test`,
   `npm run verify:content`, `npm run verify:seo`, `npx eslint <changed files>`. All
   must pass. Never delete or weaken a test; change one only when behaviour
   intentionally changed, and say so in the commit message.
7. **Medical safety in every language:** never diagnose, predict, say "you have",
   name a medicine or dose, or say a value "indicates/means" something about the
   reader. **Add no medical claim** the English page does not make. Ranges are fixed:
   `rangeFact` and `citation` are copied verbatim from the English page.
8. **Only the main session runs git.** Up to 3 sub-agents at once, each writing ONLY
   its own language's files; they report back, the main session reviews, re-runs the
   checks and commits.
9. **Fresh-eyes review:** after each language, a NEW sub-agent that did not write it
   reads 15 random pages/strings as an ordinary native reader and flags tough words,
   translated-sounding sentences, anything that sounds like a diagnosis, and any number
   not in the English source. Fix every flag; record "reviewed: N flagged, N fixed".

---

## HOW TO WRITE (applies to every word in every language)

The founder's rule: **"Do not use tough words. Use the words people use when
they talk."** Write like a kind, sensible relative who works in a hospital,
explaining a report at the dinner table. Not like a textbook, a government
notice or a dictionary.

- Short sentences: one idea each, ideally under 15 words, never over 20.
- Talk to the reader: Hindi "आप", Bengali "আপনি", Telugu "మీరు", Tamil
  "நீங்கள்", Kannada "ನೀವು", Malayalam "നിങ്ങൾ", Spanish "tú", Portuguese
  "você", Arabic — neutral, polite, easy Modern Standard Arabic (no rare words).
- **Use the English medical words people actually say** (written in the native
  script where that is how people write them): test, report, sugar, BP,
  cholesterol, thyroid, kidney, liver, doctor, normal, range. Test names stay as
  printed on Indian/US lab reports (HbA1c, TSH, SGPT, LDL) — explain them in
  simple words, do not replace them.
- Never use a word an average 10th-pass reader would have to look up. If a
  medical idea needs a hard word, use the simple word and, at most once, put the
  term in brackets.
- Same meaning, same safety line as the English — but written fresh, the way a
  native speaker would say it. **Never translate sentence by sentence.**

Tough → simple (examples; build a fuller list per language in
`content/i18n/plain-words.ts` and enforce it with a test):

| Lang | Avoid (tough) | Use (everyday) |
|---|---|---|
| hi | हृदय, रक्त, मूत्र, शर्करा, यकृत, वृक्क, परीक्षण, चिकित्सक, अत्यधिक, उपचार, रक्त वाहिकाएं, तथाकथित, उपरोक्त, घनत्व | दिल, खून, पेशाब, शुगर, लिवर, किडनी, टेस्ट/जांच, डॉक्टर, बहुत ज़्यादा, इलाज, नसें, (drop), (drop), (explain simply) |
| bn | হৃদযন্ত্র, শর্করা, যকৃৎ, বৃক্ক, চিকিৎসক, পরীক্ষণ | হার্ট, সুগার, লিভার, কিডনি, ডাক্তার, টেস্ট |
| te | హృదయం, మూత్రపిండాలు, కాలేయం, చక్కెర స్థాయి, వైద్యుడు, విచ్ఛిన్నం | గుండె, కిడ్నీలు, లివర్, షుగర్, డాక్టర్, (say it simply) |
| ta | இரத்தம், சிறுநீரகம், கல்லீரல், மருத்துவர், பரிசோதனை | ரத்தம், கிட்னி, லிவர், டாக்டர், டெஸ்ட் |
| kn | ಹೃದಯ, ಮೂತ್ರಪಿಂಡ, ಯಕೃತ್, ವೈದ್ಯರು, ಪರೀಕ್ಷೆ | ಹಾರ್ಟ್, ಕಿಡ್ನಿ, ಲಿವರ್, ಡಾಕ್ಟರ್, ಟೆಸ್ಟ್ |
| ml | ഹൃദയം, വൃക്ക, പഞ്ചസാരയുടെ അളവ് | ഹാർട്ട്, കിഡ്നി, ഷുഗർ |
| es | glucemia, hepático, renal, eritrocitos | azúcar en la sangre, del hígado, de los riñones, glóbulos rojos |
| pt | taxa glicêmica, hepático, renal, hemácias | açúcar no sangue, do fígado, dos rins, glóbulos vermelhos |
| ar | rare classical words, long chained clauses | common words used on popular Arabic health sites, short sentences |

Bad (hi): "यह आपके हृदय और रक्त वाहिकाओं की कार्यप्रणाली का मूल्यांकन करता है।"
Good (hi): "यह टेस्ट बताता है कि आपके खून में कितना कोलेस्ट्रॉल है। डॉक्टर इसे दिल की सेहत समझने के लिए देखते हैं।"

Before committing any batch of writing, re-read it once *as a reader* and
rewrite every sentence that sounds like a textbook.

---


## PART 0 — Setup (10 min)

1. `git fetch origin`. Base branch:
   - if PR #66 is merged (the 50 `content/parameters/facts/dec27-batch.json` guides are on
     `origin/main`), branch from `origin/main`;
   - otherwise branch from `origin/feat/dec27-features` and say so in the PR body
     ("merge after #66").
   If `origin/night/dec29-native` exists, check it out and continue instead.
2. Read: `content/i18n/types.ts`, `content/i18n/<lang>/index.ts` + `part-*.ts` (the split
   page files), `content/hi/` (Hindi uses the same split files under `content/i18n/hi`),
   `content/i18n/_checks/` (safety sidecars), `content/i18n/plain-words.ts`,
   `tests/native-guides.test.ts`, `tests/locale-plain-words.test.ts`,
   `tests/urgent-help.test.ts`, `prompts/data/native-progress.json`,
   `content/parameters/facts/dec27-batch.json`, and three existing native pages per
   language as the style model.
3. Baseline: run `npm test` once; note the pass count and any already-failing test.

Languages: `hi bn te ta kn ml es pt ar` (Arabic right to left).

---

## PART A — Native pages for the 50 new guides (the bulk of the night)

Today every language has the 180 older guides. The 50 guides in
`content/parameters/facts/dec27-batch.json` (BUN, amylase, lipase, dengue, HBsAg,
blood group …) exist only in English.

1. Work list: every English slug in `PARAMETER_PAGES` with no native page in that
   language (coverage by `enSlug`, exactly like the 180). Expect 50 per language,
   450 in all. Record progress in `prompts/data/native-progress.json` (add to `done`).
2. Order: `hi` → `bn` → `te` → `ta` → `kn` → `ml` → `es` → `pt` → `ar`. Inside a language,
   the tests people upload most first (BUN, blood glucose, amylase, lipase, dengue,
   typhoid/Widal, HBsAg, anti-HCV, blood group, urine tests), then the rest.
3. Shape: exactly the existing models (`LangParameterPage`, `publishEnv: "production"`),
   appended to the language's newest `part-N.ts` (start a new part file past ~600 KB and
   re-export it from that language's `index.ts`). New pages use the English slug.
   Never rename or remove an existing URL.
4. **Urgent help:** where the English page has an `urgentHelp` box (High-Sensitivity
   Troponin I, Lactate), put the same signs, in simple native words, at the end of that
   page's `highMeans` — copy the pattern already used on the native `troponin-i` and
   `procalcitonin` pages (short sentences, ending with "go to the nearest emergency").
   Extend `NATIVE_DONE` in `tests/urgent-help.test.ts` with the two slugs.
5. Safety sidecar per page: `content/i18n/_checks/<lang>/<slug>.json` with a plain-English
   rendering of `lowMeans`, `highMeans`, `cannotTellYou` and every FAQ answer (same as
   the existing sidecars).
6. Hreflang, sitemap and each `/<lang>/parameters` index must list the new pages (the
   existing mechanism should do it — verify).

## PART B — Rewrite five app sections natively in simple words (9 languages)

The locale namespaces `shareCard`, `voice`, `manual`, `documents`, `readingSidebar`
(128 keys per language in `locales/<lang>.json`) were written before the simple-words
rule; today only their worst words were swapped. Rewrite every value natively, per HOW
TO WRITE, from the English meaning. Keep: every key, every `{placeholder}` exactly,
brand names, test names. Privacy and safety sentences must keep their full meaning
(what is sent to the AI, what is stored, what can be missed). `tests/locale-plain-words.test.ts`
must stay green.

## PART C — Bundle gate

The live Worker is about 5.9 MB gzip (limit 10 MB). After Part A, measure:
`npm run cf:build` then `npx wrangler deploy --dry-run --outdir .wrangler-dry` ("gzip:").
If the build tool fails on Windows, estimate: gzip size of `content/i18n` now vs. on the
base branch, added to 5.9 MB. If the total would pass 9.0 MB, stop adding pages to the
bundle, keep the rest in `content/i18n-pending/` (not imported by app code), and say so.

---

## MORNING REPORT (always, even if unfinished)

Write `prompts/NIGHT_DEC29_REPORT.md` on the branch (push it), short and in plain English
for a non-technical founder:
- Table: part → done / partial / blocked (+ why).
- Per language: new pages before → after, fresh-eyes review counts, what is left.
- Bundle size (measured or estimated) vs 10 MB.
- Final `npm test` / `tsc` / `verify:content` / `verify:seo` results.
- Anything that needs his decision.
Then create the DONE marker and stop.

## RESUMING (a later run tonight, or a later night)
`git fetch origin`; check out `origin/night/dec29-native`; `git merge` its base
(`origin/main`, or `origin/feat/dec27-features` if #66 is still open); continue from
`prompts/data/native-progress.json` and the Part B namespaces not yet rewritten; then
redo the MORNING REPORT (later night → `prompts/NIGHT_<date>_REPORT.md`). A later night's
run command deletes the old DONE marker first.
