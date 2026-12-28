# Writing native guide pages (Part C)

Also read HOW TO WRITE in `$HOME/rmr-native-PROMPT.md`. No AI APIs, no git.

## Only touch your own language (`<lang>` = hi bn te ta kn ml es pt ar)
- `content/i18n/<lang>/part-NN.ts`  new pages, 10 per file
- `content/i18n/<lang>/index.ts`    import each part, spread it into NEW_PAGES
- `content/i18n/<lang>/rewritten.json`  `["slug", …]` old pages you have rewritten
- `content/i18n/_checks/<lang>/<slug>.json`  safety sidecar, one per new or rewritten page
- Old pages, rewrite in place: `content/i18n/<lang>.ts` (Hindi: `content/hi/parameters.ts`, BASE_PAGES only)

## Commands
    npx tsx scripts/native-progress.ts <lang> 10    # next missing slugs + pages to rewrite
    npx tsx scripts/native-source.ts tsh ferritin   # the English facts (don't open the big data files)
    npx tsx scripts/check-native.ts <lang> [slug…]  # must end with 0 problems (no slugs = all yours)
Never run native-progress without a language: that writes the shared file (main session only).
`tsc` errors in another language's files are that writer's, not yours.

## Example: `content/i18n/es/part-01.ts` (shape only, write fuller text)
```ts
import type { LangParameterPage } from "@/content/i18n/types";

export const PART_01: LangParameterPage[] = [
  {
    lang: "es", slug: "tsh", enSlug: "tsh", testName: "TSH",
    h1: "TSH: qué es este test",
    metaDescription: "Qué mide el test de TSH y qué puedes preguntar a tu doctor.",
    intro: "…", whatItMeasures: "…",
    rangeFact: "0.4–4.0 mIU/L (adults) [ATA, 2014]", citation: "[ATA, 2014]",
    lowMeans: "…", highMeans: "…", cannotTellYou: "…",
    faqs: [{ q: "…", a: "…" } /* at least 5 */],
    lastReviewed: "2026-12-29", publishEnv: "production",
  },
];
```
`index.ts`: `import { PART_01 } from "./part-01";` then `NEW_PAGES: LangParameterPage[] = [...PART_01];`
Hindi: type `HindiParameterPage` from `@/content/hi/types`, no `lang`, no `publishEnv`.
Optional: `foodsNote` + `foodHubSlug`, only when native-source prints a food note or foodHubSlug.

## Sidecar: `content/i18n/_checks/es/tsh.json`
Plain English saying what YOUR native text says. `faqAnswers` in the same order and number as `faqs`.
```json
{ "lowMeans": "…", "highMeans": "…", "cannotTellYou": "…", "faqAnswers": ["…", "…", "…", "…", "…"] }
```

## Rules
- A new page's `slug` = `enSlug` = the English slug. Never rename or remove an existing URL.
- Skip slugs already covered (older pages may use another slug, e.g. vitamin-d covers vitamin-d-25-oh).
- Every new or rewritten page has `cannotTellYou`: what this test alone cannot tell you.
  Non-Hindi: also add a heading once, `cannotTellYou: "…"`, to `<LANG>_LABELS` in `content/i18n/<lang>.ts`.
- `rangeFact` and `citation`: copy exactly what native-source prints, also when rewriting. `""` stays `""`
  (the range box is hidden). Never invent a range. No need to repeat the range inside prose.
- No number that is not on the English page. Use 0-9 only.
- Add no claims. No diagnosis, prediction, medicine names or doses.
- Sentences: aim under 15 words, never over 25. At least 5 FAQs.
- metaDescription: Hindi 120–154 characters, others 50–154, each one different.
- Avoid words: `content/i18n/plain-words.ts`. Also banned: cure/treat/medicine/diagnose words
  (Hindi इलाज, दवाई; es/pt "trata", "cura", "medicamento" even inside longer words like tratamiento).
- Rewriting: improve the page, keep slug and enSlug, then add the slug to `rewritten.json`.
- `thyroid-profile` (old page) covers TSH, T3 and T4: check-native gives its exact rangeFact.
