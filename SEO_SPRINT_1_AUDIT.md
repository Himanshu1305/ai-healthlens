# SEO Sprint 1 — Audit

Audited: 2026-11-16 · Branch `develop` @ `a531e49` (in sync with `origin/develop`, working tree clean).
Method: read `SEO_SPRINT_1_CODE.md`, cross-checked every task against the code, `git log`, and `SEO_SPRINT_1_REPORT.md`. Audit only — no code changed. I did not re-run verify/typecheck/lint/test/build; those results are taken from the report.

**Bottom line: all code tasks in Phases A–F are done.** The only gaps are deliberate deviations, items needing human review, and one partial (E.3 chain linking).

---

## DONE

### Phase A — commit `43137bc`
| Task | Evidence |
|---|---|
| A.1 Pricing FAQ (6 Qs + FAQPage JSON-LD) | `app/(marketing)/pricing/page.tsx`, `locales/en.json` (`pricing.faq4…faq9`, e.g. line 792 "What happens after I use my 2 free reports?"), `faqPage()` in `lib/seo/jsonld.ts` |
| A.2 Meera CTAs, sample conversation, Free-vs-Pro | `app/(marketing)/meera/page.tsx` (+101 lines); copy in `locales/en.json` ("Try ReadMyReport free — 2 reports included", `bottomCta` "Upgrade to Pro to unlock Meera AI", line 164) |
| A.3 Annual review marketing page | `app/(marketing)/annual-blood-test-review/page.tsx` (new, 224 lines), sitemap line 57 — but **at a different URL** (see Deviations) |

### Phase B — commit `0f08c60`
| Task | Evidence |
|---|---|
| B.1 eGFR calculator (CKD-EPI 2021) | `app/calculators/egfr/page.tsx`; math in `lib/calculators/egfr.ts`; MedicalDevice referenced (2 hits); registered in `app/calculators/page.tsx:18` |
| B.2 Cholesterol ratio calculator | `app/calculators/cholesterol-ratio/page.tsx`; `lib/calculators/cholesterol.ts`; MedicalDevice (2 hits); registered `app/calculators/page.tsx:24` |

### Phase C — commit `c3b8c77`
| Task | Evidence |
|---|---|
| C.1 Ferritin article | `content/learn/articles-sprint.ts:16` (`ferritin-blood-test-low-ferritin-meaning`); file spread into `ARTICLES` |
| C.2 D-dimer article | `content/learn/articles-sprint.ts:96` (`d-dimer-blood-test-elevated-meaning`) |
| C.3 ALT vs AST comparison | `content/understand/comparisons.ts:131` (`slug: "alt-vs-ast"`) |

### Phase D — commit `21e7e11`
| Task | Evidence |
|---|---|
| D.1 MPV parameter | `content/parameters/facts/cbc.json` (MPV entry present and edited in this commit) |
| D.2 MCV parameter | `content/parameters/facts/cbc.json` (same commit) |
| D.3 MCV blog expansion | `content/blog/mcv.ts` (6 H2 / 6 FAQs / ~910 words per report) |
| D.4 TSH blog | `content/blog/tsh.ts`, `app/blog/tsh-blood-test/page.tsx`, registered in `app/blog/page.tsx:6,13`, sitemap line 53 |

### Phase E — commit `85e141f`
| Task | Evidence |
|---|---|
| E.1 Schema audit | `lib/seo/jsonld.ts` has `breadcrumbList`, `faqPage`, `medicalTest` (l.140), `webPage` (l.184), `medicalDevice` (l.211); `medicalTest()` now called on all parameter pages (`app/parameters/[slug]/page.tsx:196`) |
| E.2 Sitemap | `app/sitemap.ts` lines 53, 57–59 (TSH, annual review, eGFR, cholesterol); ALT vs AST picked up via the comparisons data |
| E.4 LLM.txt | `scripts/build-llms.ts` updated; `public/llms.txt` contains the new pages (8 matches for egfr / tsh / alt-vs-ast; annual review at line 25). `gen:llms` script exists in `package.json:8` |

### Phase F — commit `a531e49`
| Task | Evidence |
|---|---|
| F.1 Verification pass | Reported in `SEO_SPRINT_1_REPORT.md`: verify:content, typecheck, lint, build PASS; vitest 4390 pass / 15 fail (all documented as pre-existing or environmental). *Not re-run in this audit.* |
| F.2 Sprint report | `SEO_SPRINT_1_REPORT.md` exists |
| F.3 Final commit + push | `a531e49` is HEAD and equals `origin/develop`; commit body carries the Co-Authored-By and Claude-Session lines |

---

## PARTIAL

| Task | What's done | What's missing |
|---|---|---|
| **A.3 URL** | Page exists, content complete (H1, trend example, Pro CTA, FAQs, WebPage + BreadcrumbList schema, sitemap) | Built at `/annual-blood-test-review`, not the `app/(marketing)/annual-review/` path the brief named. `/annual-review` is already the signed-in route (noindex), so the two can't share a URL. This is a deliberate, sound deviation. Your call whether to leave it. |
| **E.3 Internal linking** | Parameter pages link to calculators and blog guides (`content/parameters/tool-links.ts`); every blog page links to `/enter-results` (`BlogArticleView.tsx:189`); test asserts links resolve | The brief's chains (TSH blog → TSH param → T3/T4; eGFR → Creatinine → Urea; cholesterol → LDL/HDL/TC) are covered by direct links from the calculators and blog to those parameter pages. Not verified in this audit that each hop exists in both directions. The report also flags the new tools as **not yet linked from the homepage or `/learn` hubs**. |
| **D.1 / D.2 `answerLede`** | One improved `answerLede` per parameter | The brief asked for separate high / low / normal ledes. The schema only allows a single string, so this can't be done without a schema change. |
| **E.1 schema coverage** | New builders added; MedicalTest on every parameter page | `BreadcrumbList` still missing on `/security`, `/why-readmyreport`, `/how-it-works`, legal pages, `/learn` index and category pages, `/understand` and `/parameters` indexes. The brief says "all pages". Report defers this to Sprint 2. |

## NOT DONE

No Phase A–F code task is wholly undone. These are non-code gaps called out in the report:

- **Human review of new copy.** The report says ferritin, D-dimer, TSH, eGFR and cholesterol content were not individually read by the founder or a clinician, even though the articles are marked `reviewed: true`. The guideline citations were written from memory and are unverified.
- **Visual review at 390px** of `/pricing`, `/meera`, `/annual-blood-test-review`, both calculators and all `/blog/*` pages. The shared `BlogArticleView` changed all three blog pages. Rule 7: do not merge before this.
- **`llms.txt` host.** It still carries the staging host `aihealthlens.usdvisionai.workers.dev`. Regenerate with `NEXT_PUBLIC_APP_URL` set once `readmyreport.com` DNS is live.
- **Locales.** Pricing and Meera strings exist only in `locales/en.json`; other locales fall back to English.
- **15 failing tests** (pre-existing or environment-dependent per the report, not re-verified here).

---

## RECOMMENDED NEXT RUN

Nothing from Phases A–F needs to be rebuilt. A follow-up run should be small and cover only the remainder, in phase order:

**Phase A**
- A.3 (decision, not code): keep `/annual-blood-test-review`, or move the signed-in feature so the public page can own `/annual-review`.

**Phase B / C** — none.

**Phase D**
- D.1 / D.2 (optional): split `answerLede` into high / low / normal. Needs a schema and verify-content change, so only do it if it's worth that.

**Phase E**
- E.1: add `BreadcrumbList` to the remaining pages listed under Partial above.
- E.3: add links to the new calculators and TSH guide from the homepage and `/learn` hubs. Confirm the reverse chains (TSH → T3/T4, eGFR → Urea) with a quick test.
- E.4: regenerate `public/llms.txt` with `NEXT_PUBLIC_APP_URL=https://readmyreport.com` once DNS is live.

**Phase F**
- F.1: re-run `verify:content`, `typecheck`, `lint`, `test` and `build` to confirm the reported state, since this audit did not re-run them.
- F.2: after the human review above, update `SEO_SPRINT_1_REPORT.md` with the outcome.

**Outside the brief (needs a person):** clinical and founder review of the new copy, citation verification, and the 390px visual pass. Sprint 2 candidates are already listed in `SEO_SPRINT_1_REPORT.md` (more calculators, HbA1c / vitamin D / CRP guides, locale translations, backlinks in `SEO_SPRINT_2_BACKLINKS.md`).
