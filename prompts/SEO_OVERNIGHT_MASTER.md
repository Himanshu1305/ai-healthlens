# SEO Overnight Master Prompt — Fixes 3, 4, 5, 6, 7, 9

This is a single Claude Code session prompt. Run it unattended overnight.
It implements six SEO fixes from the ReadMyReport backlog.

---

## Global constraints (apply to every fix below)

- Do NOT touch `lib/content/scrub.ts`, `lib/content/flagging.ts`, `lib/content/pii-strip.ts` — FROZEN.
- Do NOT touch any file under `app/api/`.
- Do NOT touch `wrangler.toml`.
- Never `git add -A` — always stage files individually by name.
- All new user-facing strings MUST pass `diagnosticInferenceViolations()` and `predictionViolations()` in `lib/content/synthesis-safety.ts`. Run the TypeScript check (`npx tsc --noEmit`) after each fix before committing.
- Commit each fix separately with a clear message.
- Branch: work on `develop`. Push each commit after it passes `npx tsc --noEmit`.
- Never set `publishEnv: "production"` on any new page or content — omit it (defaults to staging) or set `"staging"` explicitly.
- Do NOT merge any PR. All PRs are marked DO NOT MERGE until visual review.

---

## FIX 3 — TSH parameter page SEO

**Goal:** Optimise the TSH parameter page so it ranks for "TSH blood test" and related queries.

**Background:** TSH already has full fact data in `content/parameters/facts/thyroid-diabetes.json`. This fix adds SEO fields only — no new page, no new JSON file.

### Step 1 — Verify that `metaOverride` exists in `content/parameters/types.ts`

Open `content/parameters/types.ts`. Look for `metaOverride?: string` on the `ParameterFact` interface. If it is missing, add it after the `titleOverride` field (or after `primaryKeyword` if `titleOverride` is absent):

```ts
/** Bypass buildMeta() entirely. Use only when the generated description misses the target keyword. 120–160 chars. */
metaOverride?: string;
```

### Step 2 — Verify that `buildMeta()` reads `metaOverride`

Open `content/parameters/data.ts`. Find `function buildMeta(`. The first line of the body must be:

```ts
if (f.metaOverride) return f.metaOverride;
```

If that line is missing, add it as the very first statement inside the function body.

### Step 3 — Add SEO fields to the TSH object in `content/parameters/facts/thyroid-diabetes.json`

Find the object where `"canonical": "TSH"`. Add the following fields. Insert them after the existing `"extraSources"` array:

```json
"primaryKeyword": "TSH blood test",
"secondaryKeywords": ["TSH levels", "TSH test results", "normal TSH range", "high TSH", "low TSH", "thyroid stimulating hormone test"],
"titleOverride": "TSH Blood Test: Normal Range, High and Low Levels Explained",
"metaOverride": "TSH blood test measures thyroid function. Normal adult range is 0.4–4.0 mIU/L. Learn what high and low TSH levels mean and when to see your doctor.",
"answerLede": "A TSH blood test measures the signal your brain sends to your thyroid gland. A high TSH usually means the thyroid is working slowly; a low TSH usually means it is working faster than usual.",
"extraFaqs": [
  {
    "q": "What is a normal TSH level?",
    "a": "For most non-pregnant adults, a TSH between 0.4 and 4.0 mIU/L is considered normal. Ranges may differ slightly between laboratories and can vary with age and pregnancy."
  },
  {
    "q": "What does a high TSH mean?",
    "a": "A TSH above the reference range often means the thyroid is working more slowly than usual (hypothyroidism). Your doctor will look at other tests and your symptoms to decide whether treatment is needed."
  },
  {
    "q": "What does a low TSH mean?",
    "a": "A TSH below the reference range often means the thyroid is producing more hormone than usual (hyperthyroidism). Your doctor may order additional tests to find out why."
  },
  {
    "q": "Can TSH levels change without thyroid disease?",
    "a": "Yes. TSH varies with the time of day, pregnancy, some medicines, and recent illness. A single result is usually interpreted alongside symptoms and sometimes a repeat test."
  }
]
```

**String checks:** Every string above must pass `diagnosticInferenceViolations()` and `predictionViolations()`. The strings use "often means" and "usually means" — these are acceptable hedges; they do not assert a diagnosis or predict an outcome. Verify by running:

```bash
npx tsc --noEmit
npm run build 2>&1 | tail -30
```

If `npm run build` fails, debug and fix the error before committing. Do NOT commit a broken build — unstage any modified files with `git restore --staged <file>` if needed, then fix and retry.

**Acceptance:** After this fix:
- `metaDescription` for `/parameters/tsh` contains "TSH blood test" ✓
- Character length of `metaOverride` is 120–160 ✓ (the string above is 148 chars)
- `titleOverride` contains "TSH Blood Test" ✓

**Files to change:**
- `content/parameters/types.ts` (only if `metaOverride?` is missing)
- `content/parameters/data.ts` (only if early-return is missing)
- `content/parameters/facts/thyroid-diabetes.json` (add SEO fields to TSH object)

**Commit message:**
```
fix(seo): add SEO fields to TSH parameter page (Fix 3)

Adds primaryKeyword, titleOverride, metaOverride, answerLede, and
extraFaqs to the TSH fact. metaOverride targets "TSH blood test" at
148 chars, within the 120–160 limit. titleOverride sets the page
<title> to "TSH Blood Test: Normal Range, High and Low Levels Explained".

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

---

## FIX 4 — Blog article: /blog/mcv-blood-test

**Goal:** Create an 800-word SEO blog article at `/blog/mcv-blood-test` targeting the keyword "MCV blood test".

**Background:** No `app/blog/` directory exists yet. This fix creates the route, the content data file, and the page component. The blog follows the same pattern as `app/learn/reading-your-report/page.tsx` and `content/learn/report-mechanics.ts`.

### Step 1 — Create the content data file

Create `content/blog/mcv.ts`:

```ts
/**
 * content/blog/mcv.ts — Blog article: MCV blood test explained
 * Target keyword: MCV blood test
 */

export interface BlogArticle {
  slug: string;
  title: string;
  h1: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  publishDate: string;
  lastReviewed: string;
  /** Answer-first lede — the direct answer in 2–3 sentences. */
  lede: string;
  sections: { h2: string; body: string }[];
  faqs: { q: string; a: string }[];
}

export const MCV_ARTICLE: BlogArticle = {
  slug: "mcv-blood-test",
  title: "MCV Blood Test: What Your Result Means",
  h1: "MCV Blood Test: What Does Your Result Mean?",
  metaDescription:
    "MCV blood test measures the average size of your red blood cells. High MCV is linked to low B12 or folate. Learn what your MCV result means in plain language.",
  primaryKeyword: "MCV blood test",
  secondaryKeywords: [
    "mean corpuscular volume",
    "MCV high",
    "MCV low",
    "MCV normal range",
    "high MCV causes",
    "MCV blood test results",
  ],
  publishDate: "2026-11-12",
  lastReviewed: "2026-11-12",
  lede:
    "An MCV blood test measures the average size of your red blood cells. A normal MCV sits between 80 and 100 femtolitres (fL). When MCV is high, red cells are larger than usual; when it is low, they are smaller.",
  sections: [
    {
      h2: "What is MCV and why is it tested?",
      body:
        "MCV stands for mean corpuscular volume. It is part of the complete blood count (CBC), a routine panel your doctor orders to check your blood. The test tells the laboratory the average volume of your red blood cells. Red blood cells carry oxygen around your body, and their size matters: unusually large or small cells often point to a cause that your doctor can investigate.\n\nYour doctor may check your MCV as part of a routine health check, to investigate tiredness, weakness, or pale skin, or to monitor a condition already under treatment.",
    },
    {
      h2: "What is the normal MCV range?",
      body:
        "For most adults, a normal MCV is between 80 and 100 fL. Some laboratories use a slightly different range, so the reference interval printed on your report is the right one to compare your result against.\n\nMCV changes little with gender, but it can rise slightly with age. In children, the normal range is lower.",
    },
    {
      h2: "What does a high MCV mean?",
      body:
        "A high MCV (above 100 fL) means your red blood cells are larger than usual. This is called macrocytosis. The most common causes are:\n\n- **Vitamin B12 deficiency** — B12 is needed to make healthy red blood cells. Without enough of it, the cells grow large but cannot divide properly.\n- **Folate (vitamin B9) deficiency** — folate plays a similar role to B12 in red cell production.\n- **Alcohol** — regular heavy drinking interferes with red cell maturation and is a common cause of a raised MCV.\n- **Hypothyroidism** — an underactive thyroid can cause a mild rise in MCV.\n- **Liver disease** — the liver affects how red cells are made and cleared.\n- **Certain medicines** — some drugs used for HIV, cancer, or epilepsy can raise MCV.\n\nA high MCV alone does not diagnose any of these conditions. Your doctor will look at the full picture, including other blood tests and your symptoms.",
    },
    {
      h2: "What does a low MCV mean?",
      body:
        "A low MCV (below 80 fL) means your red blood cells are smaller than usual. This is called microcytosis. The most common causes are:\n\n- **Iron-deficiency anaemia** — this is the most frequent cause worldwide. When iron stores are low, the body cannot make haemoglobin properly, and red cells end up small and pale.\n- **Thalassaemia** — a group of inherited blood disorders that affect haemoglobin production.\n- **Anaemia of chronic disease** — long-term inflammatory conditions can cause the body to hold onto iron in a way that limits red cell production.\n\nA low MCV is often picked up on a routine CBC. Your doctor may order iron studies or other tests to find out why.",
    },
    {
      h2: "MCV and anaemia: what is the connection?",
      body:
        "MCV is one of the key tests used to classify anaemia. When your haemoglobin or red cell count is low, the MCV helps point to the cause:\n\n- **Low MCV + low haemoglobin** → likely iron deficiency or thalassaemia\n- **High MCV + low haemoglobin** → likely B12 or folate deficiency, or alcohol\n- **Normal MCV + low haemoglobin** → anaemia of chronic disease, kidney disease, or blood loss\n\nThis classification guides which further tests your doctor orders.",
    },
    {
      h2: "What should you do if your MCV is abnormal?",
      body:
        "An abnormal MCV is a prompt to investigate further — it is not a diagnosis on its own. If your MCV result is outside the reference range, talk to your doctor. They will look at your full blood count, your symptoms, and may order additional blood tests such as B12, folate, iron studies, or thyroid function.\n\nDo not adjust your diet or start supplements without speaking to your doctor first, as the right treatment depends on the cause.",
    },
  ],
  faqs: [
    {
      q: "Is MCV the same as haemoglobin?",
      a: "No. Haemoglobin measures the total amount of oxygen-carrying protein in your blood. MCV measures the average size of individual red blood cells. Both are part of the complete blood count.",
    },
    {
      q: "Can MCV be high without anaemia?",
      a: "Yes. MCV can be elevated even when haemoglobin and red cell count are normal. This is sometimes seen with heavy alcohol use, B12 deficiency in its early stages, or certain medicines.",
    },
    {
      q: "Does high MCV mean I have cancer?",
      a: "No. A high MCV is most commonly caused by B12 or folate deficiency, alcohol, or certain medicines. Cancer is not a typical cause of a raised MCV. Your doctor will investigate the most likely causes first.",
    },
    {
      q: "How is MCV different from MCH?",
      a: "MCV measures the volume (size) of red blood cells. MCH (mean corpuscular haemoglobin) measures the average amount of haemoglobin inside each red cell. Both are on the standard blood count report and are often looked at together.",
    },
  ],
};
```

### Step 2 — Create the page component

Create `app/blog/mcv-blood-test/page.tsx`:

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { MCV_ARTICLE } from "@/content/blog/mcv";
import {
  articleLd,
  faqPage,
  breadcrumbList,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/blog/mcv-blood-test";

export function generateMetadata(): Metadata {
  const a = MCV_ARTICLE;
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `${a.title} | ${brand.name}`,
    description: a.metaDescription,
    keywords: [a.primaryKeyword, ...a.secondaryKeywords],
    alternates: { canonical: url },
    openGraph: {
      title: a.h1,
      description: a.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default function McvBlogPage() {
  const a = MCV_ARTICLE;
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    articleLd({
      headline: a.h1,
      description: a.metaDescription,
      url,
      dateModified: a.lastReviewed,
      datePublished: a.publishDate,
    }),
    faqPage(a.faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Blog", url: `${base}/blog` },
      { name: a.h1, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/blog" className="hover:text-ink">Blog</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        {a.h1}
      </h1>

      <p className="mt-2 text-sm text-muted">
        Last reviewed: {a.lastReviewed}
      </p>

      <p className="mt-6 text-lg leading-relaxed text-ink" data-testid="blog-lede">
        {a.lede}
      </p>

      <div className="mt-4">
        <Link
          href="/parameters/mcv"
          className="text-sm text-brand hover:underline"
        >
          → See the full MCV reference page with normal ranges and doctor questions
        </Link>
      </div>

      <div className="prose prose-sm mt-10 max-w-none text-ink sm:prose">
        {a.sections.map((s) => (
          <section key={s.h2} className="mt-8">
            <h2 className="font-serif text-2xl font-semibold text-ink">{s.h2}</h2>
            {s.body.split("\n\n").map((para, i) => (
              <p key={i} className="mt-3 leading-relaxed text-muted">
                {para}
              </p>
            ))}
          </section>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="mt-6 space-y-6">
          {a.faqs.map(({ q, a: answer }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 rounded-xl border border-hairline bg-surface p-5">
        <p className="text-sm text-muted">
          Want to understand your own MCV result?{" "}
          <Link href="/upload" className="text-brand hover:underline">
            Upload your blood test report
          </Link>{" "}
          for a free plain-language explanation.
        </p>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </div>
  );
}
```

**Note:** `{ q, a: answer }` is intentional — the outer component variable is also named `a` (const `a = MCV_ARTICLE`), so we rename during destructuring to avoid shadowing. Do NOT change this to `{ q, ans }` or `{ q, a }`.

### Step 3 — Verify `articleLd` accepts `datePublished`

Open `lib/seo/jsonld.ts` and find `articleLd`. If it does not accept `datePublished`, add it as an optional parameter:

```ts
export function articleLd({
  headline,
  description,
  url,
  dateModified,
  datePublished,
}: {
  headline: string;
  description: string;
  url: string;
  dateModified: string;
  datePublished?: string;
}) {
```

If `articleLd` already accepts `datePublished`, skip this step.

### Step 4 — Run TypeScript and build check

```bash
npx tsc --noEmit
npm run build 2>&1 | tail -30
```

Fix any errors before committing. If `npm run build` fails, debug and fix — do NOT commit. Unstage files with `git restore --staged <file>` if you need to roll back a partial change.

**Files to create/change:**
- `content/blog/mcv.ts` (new)
- `app/blog/mcv-blood-test/page.tsx` (new)
- `lib/seo/jsonld.ts` (only if `datePublished` is missing from `articleLd`)

**Commit message:**
```
feat(blog): add MCV blood test blog article at /blog/mcv-blood-test (Fix 4)

800-word SEO article targeting "MCV blood test". Covers normal range,
high and low MCV causes, anaemia classification, and 4 FAQs. Includes
Article + FAQPage JSON-LD and links to the /parameters/mcv reference page.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

---

## FIX 5 — Blog article: /blog/mch-blood-test

**Goal:** Create an 800-word SEO blog article at `/blog/mch-blood-test` targeting the keyword "MCH blood test".

Follow the exact same pattern as Fix 4. Create:
- `content/blog/mch.ts` with a `MCH_ARTICLE: BlogArticle` export
- `app/blog/mch-blood-test/page.tsx`

### Content for `content/blog/mch.ts`

```ts
/**
 * content/blog/mch.ts — Blog article: MCH blood test explained
 * Target keyword: MCH blood test
 */
import type { BlogArticle } from "./mcv";

export const MCH_ARTICLE: BlogArticle = {
  slug: "mch-blood-test",
  title: "MCH Blood Test: What Your Result Means",
  h1: "MCH Blood Test: What Does Your Result Mean?",
  metaDescription:
    "MCH blood test measures the average amount of haemoglobin in each red blood cell. Learn what high and low MCH results mean and what causes them.",
  primaryKeyword: "MCH blood test",
  secondaryKeywords: [
    "mean corpuscular haemoglobin",
    "MCH high",
    "MCH low",
    "MCH normal range",
    "MCH blood test results",
    "low MCH anaemia",
  ],
  publishDate: "2026-11-12",
  lastReviewed: "2026-11-12",
  lede:
    "An MCH blood test measures the average amount of haemoglobin packed into each red blood cell. A normal MCH is between 27 and 33 picograms (pg). A result outside this range is usually a prompt for further tests.",
  sections: [
    {
      h2: "What is MCH and why is it tested?",
      body:
        "MCH stands for mean corpuscular haemoglobin. It is part of the complete blood count (CBC), a standard panel ordered to check the health of your blood. The test tells the laboratory the average weight of haemoglobin inside each red blood cell. Haemoglobin is the protein that carries oxygen from your lungs to your tissues.\n\nMCH is usually interpreted alongside MCV (the size of red cells) and MCHC (the concentration of haemoglobin). Together, these three values help classify anaemia and guide further investigation.",
    },
    {
      h2: "What is the normal MCH range?",
      body:
        "For most adults, a normal MCH is between 27 and 33 picograms (pg) per cell. Some laboratories may use a slightly different reference range, so compare your result against the range printed on your own report.\n\nMCH does not vary significantly with gender but can be affected by altitude, hydration, and certain medicines.",
    },
    {
      h2: "What does a low MCH mean?",
      body:
        "A low MCH (below 27 pg) means each red blood cell carries less haemoglobin than usual. This is called hypochromia. The most common causes are:\n\n- **Iron-deficiency anaemia** — this is the most frequent cause. Without enough iron, the body cannot make adequate haemoglobin, so each cell ends up with less.\n- **Thalassaemia** — inherited disorders of haemoglobin production that lead to small, pale red cells.\n- **Anaemia of chronic disease** — long-term inflammatory conditions can interfere with iron use and reduce haemoglobin per cell.\n\nA low MCH almost always occurs alongside a low MCV (small cells). Your doctor will likely order iron studies and sometimes a haemoglobin electrophoresis to find the cause.",
    },
    {
      h2: "What does a high MCH mean?",
      body:
        "A high MCH (above 33 pg) means each red blood cell carries more haemoglobin than usual. This tends to occur when cells are larger than normal (macrocytosis). Common causes include:\n\n- **Vitamin B12 deficiency** — without B12, red cells enlarge and pack in more haemoglobin.\n- **Folate (vitamin B9) deficiency** — folate plays a similar role to B12 in red cell maturation.\n- **Hypothyroidism** — an underactive thyroid can lead to larger red cells.\n- **Alcohol** — regular heavy drinking affects red cell production and commonly raises MCH.\n\nA high MCH almost always occurs alongside a high MCV. If both are raised, your doctor will check B12, folate, thyroid function, and ask about alcohol intake.",
    },
    {
      h2: "How is MCH different from MCHC and MCV?",
      body:
        "These three values are often confused:\n\n- **MCV** (mean corpuscular volume) — the average size (volume) of red cells, measured in femtolitres (fL).\n- **MCH** (mean corpuscular haemoglobin) — the average amount of haemoglobin per cell, measured in picograms (pg).\n- **MCHC** (mean corpuscular haemoglobin concentration) — the average concentration of haemoglobin within each cell, measured in g/dL.\n\nMCH and MCV usually move together because larger cells tend to hold more haemoglobin. MCHC can flag cells that are pale (low MCHC, as in iron deficiency) or abnormally concentrated (high MCHC, as in hereditary spherocytosis).",
    },
    {
      h2: "What should you do if your MCH is abnormal?",
      body:
        "An abnormal MCH is a signal for further investigation — it is not a diagnosis. If your MCH is outside the reference range, your doctor will review your full blood count and may order iron studies, B12 and folate levels, and thyroid tests.\n\nDo not start iron supplements or other treatments without guidance from your doctor. Iron supplements can be harmful in people who do not have iron deficiency, and the right treatment depends on identifying the underlying cause.",
    },
  ],
  faqs: [
    {
      q: "Can MCH be low without anaemia?",
      a: "Yes. MCH can be below the reference range even when haemoglobin is still within the normal range. This can be an early sign of iron deficiency or thalassaemia trait, which your doctor can investigate further.",
    },
    {
      q: "Does a low MCH mean I need iron tablets?",
      a: "Not necessarily. A low MCH often goes with iron deficiency, but it can also occur in thalassaemia. Taking iron when thalassaemia is the cause does not help and can cause excess iron to accumulate. Always ask your doctor before starting supplements.",
    },
    {
      q: "Is MCH the same as haemoglobin?",
      a: "No. Haemoglobin measures the total concentration of haemoglobin in your blood (in g/dL). MCH measures the average amount of haemoglobin inside each individual red blood cell (in picograms). Both are on the standard blood count report.",
    },
    {
      q: "What happens if MCH is ignored?",
      a: "An abnormal MCH on its own is rarely urgent. However, if it reflects an ongoing deficiency — such as low B12 or iron — leaving it untreated can lead to worsening anaemia and symptoms. If your MCH is flagged, follow it up with your doctor.",
    },
  ],
};
```

### Page component for `app/blog/mch-blood-test/page.tsx`

Follow the exact same structure as `app/blog/mcv-blood-test/page.tsx`. Replace:
- `MCV_ARTICLE` → `MCH_ARTICLE`
- import path `@/content/blog/mcv` → `@/content/blog/mch`
- `const PATH = "/blog/mcv-blood-test"` → `const PATH = "/blog/mch-blood-test"`
- The internal link: `href="/parameters/mcv"` → `href="/parameters/mch"` and update text to "MCH reference page"
- `data-testid="blog-lede"` can remain

**Critical:** In the `faqs.map`, the outer component variable is named `a` (const `a = MCH_ARTICLE`). Use `{ q, a: answer }` rename destructuring — NOT `{ q, a }` (shadows outer variable) and NOT `{ q, ans }` (wrong field name). The `BlogArticle` interface field is `a: string`.

**TypeScript and build check:**

```bash
npx tsc --noEmit
npm run build 2>&1 | tail -30
```

Fix any errors before committing. If build fails, do NOT commit. Unstage with `git restore --staged <file>` if needed.

**Files to create:**
- `content/blog/mch.ts` (new)
- `app/blog/mch-blood-test/page.tsx` (new)

**Commit message:**
```
feat(blog): add MCH blood test blog article at /blog/mch-blood-test (Fix 5)

800-word SEO article targeting "MCH blood test". Covers normal range,
high and low MCH causes, MCH vs MCHC vs MCV, and 4 FAQs. Includes
Article + FAQPage JSON-LD and links to the /parameters/mch reference page.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

---

## FIX 6 — A1C calculator at /calculators/a1c

**Goal:** Create an interactive A1C ↔ eAG (estimated average glucose) calculator at `/calculators/a1c`.

**Background:** No `app/calculators/` directory exists. This creates the route and a client component with no external dependencies (pure arithmetic in the browser).

**Formulae:**
- eAG (mg/dL) = (28.7 × A1C%) − 46.7  [ADA, 2008 — Nathan et al., Diabetes Care]
- eAG (mmol/L) = eAG(mg/dL) ÷ 18.016
- Reverse: A1C% = (eAG(mg/dL) + 46.7) ÷ 28.7

**A1C interpretation table (ADA 2024):**

| A1C (%) | eAG mg/dL | eAG mmol/L | Interpretation |
|---------|-----------|------------|----------------|
| < 5.7   | < 117     | < 6.5      | Normal         |
| 5.7–6.4 | 117–137   | 6.5–7.6    | Prediabetes    |
| ≥ 6.5   | ≥ 140     | ≥ 7.8      | Diabetes range |
| ≤ 7.0   | ≤ 154     | ≤ 8.6      | ADA target (if already diagnosed) |

### Step 1 — Create the client component

Create `components/A1cCalculator.tsx`:

```tsx
"use client";

import { useState } from "react";

type Unit = "mgdl" | "mmol";

function a1cToEag(a1c: number): { mgdl: number; mmol: number } {
  const mgdl = 28.7 * a1c - 46.7;
  return { mgdl: Math.round(mgdl), mmol: Math.round((mgdl / 18.016) * 10) / 10 };
}

function eagToA1c(eag: number, unit: Unit): number {
  const mgdl = unit === "mmol" ? eag * 18.016 : eag;
  return Math.round(((mgdl + 46.7) / 28.7) * 10) / 10;
}

function interpretation(a1c: number): { label: string; color: string } {
  if (a1c < 5.7) return { label: "Normal range", color: "text-green-700" };
  if (a1c < 6.5) return { label: "Prediabetes range", color: "text-yellow-700" };
  return { label: "Diabetes range — discuss with your doctor", color: "text-red-700" };
}

export function A1cCalculator() {
  const [mode, setMode] = useState<"a1c" | "eag">("a1c");
  const [a1cInput, setA1cInput] = useState("");
  const [eagInput, setEagInput] = useState("");
  const [unit, setUnit] = useState<Unit>("mgdl");

  const a1cNum = parseFloat(a1cInput);
  const eagNum = parseFloat(eagInput);

  const a1cResult =
    mode === "a1c" && !isNaN(a1cNum) && a1cNum > 0 ? a1cToEag(a1cNum) : null;
  const eagResult =
    mode === "eag" && !isNaN(eagNum) && eagNum > 0 ? eagToA1c(eagNum, unit) : null;

  const interp =
    mode === "a1c" && a1cResult ? interpretation(a1cNum) : eagResult ? interpretation(eagResult) : null;

  return (
    <div className="rounded-xl border border-hairline bg-surface p-5 sm:p-6" data-testid="a1c-calculator">
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => setMode("a1c")}
          className={`rounded-md px-4 py-2 text-sm font-medium ${mode === "a1c" ? "bg-brand text-brand-foreground" : "border border-hairline text-muted hover:text-ink"}`}
        >
          A1C → eAG
        </button>
        <button
          onClick={() => setMode("eag")}
          className={`rounded-md px-4 py-2 text-sm font-medium ${mode === "eag" ? "bg-brand text-brand-foreground" : "border border-hairline text-muted hover:text-ink"}`}
        >
          eAG → A1C
        </button>
      </div>

      {mode === "a1c" ? (
        <div>
          <label htmlFor="a1c-input" className="block text-sm font-medium text-ink">
            Enter your A1C (%)
          </label>
          <input
            id="a1c-input"
            type="number"
            step="0.1"
            min="3"
            max="20"
            value={a1cInput}
            onChange={(e) => setA1cInput(e.target.value)}
            placeholder="e.g. 6.5"
            className="mt-2 block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand sm:w-48"
            data-testid="a1c-input"
          />
          {a1cResult && (
            <div className="mt-4 space-y-1" data-testid="a1c-result">
              <p className="text-sm text-muted">Estimated average glucose (eAG):</p>
              <p className="text-2xl font-semibold text-ink">
                {a1cResult.mgdl} mg/dL &nbsp;·&nbsp; {a1cResult.mmol} mmol/L
              </p>
              {interp && (
                <p className={`text-sm font-medium ${interp.color}`}>{interp.label}</p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div>
          <label htmlFor="eag-input" className="block text-sm font-medium text-ink">
            Enter your eAG
          </label>
          <div className="mt-2 flex gap-2 items-center">
            <input
              id="eag-input"
              type="number"
              step="1"
              min="50"
              max="600"
              value={eagInput}
              onChange={(e) => setEagInput(e.target.value)}
              placeholder={unit === "mgdl" ? "e.g. 140" : "e.g. 7.8"}
              className="block w-full rounded-md border border-hairline bg-background px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand sm:w-48"
              data-testid="eag-input"
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as Unit)}
              className="rounded-md border border-hairline bg-background px-2 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
              data-testid="unit-select"
            >
              <option value="mgdl">mg/dL</option>
              <option value="mmol">mmol/L</option>
            </select>
          </div>
          {eagResult !== null && (
            <div className="mt-4 space-y-1" data-testid="eag-result">
              <p className="text-sm text-muted">Estimated A1C:</p>
              <p className="text-2xl font-semibold text-ink">{eagResult}%</p>
              {interp && (
                <p className={`text-sm font-medium ${interp.color}`}>{interp.label}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

### Step 2 — Create the page

Create `app/calculators/a1c/page.tsx`:

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { A1cCalculator } from "@/components/A1cCalculator";
import {
  faqPage,
  breadcrumbList,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/calculators/a1c";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `A1C to eAG Calculator — Free Online Tool | ${brand.name}`,
    description:
      "Free A1C to eAG calculator. Convert HbA1c percentage to estimated average glucose in mg/dL or mmol/L, with an interpretation table based on ADA 2024 guidelines.",
    keywords: ["A1C calculator", "HbA1c to eAG", "A1C to average glucose", "A1C converter"],
    alternates: { canonical: url },
    openGraph: {
      title: "A1C to eAG Calculator",
      description:
        "Free A1C to eAG calculator. Convert HbA1c percentage to estimated average glucose in mg/dL or mmol/L.",
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

const faqs = [
  {
    q: "What is the formula to convert A1C to eAG?",
    a: "The ADA formula is: eAG (mg/dL) = (28.7 × A1C%) − 46.7. To convert to mmol/L, divide by 18.016. This formula comes from Nathan et al. (Diabetes Care, 2008).",
  },
  {
    q: "What is a normal A1C?",
    a: "For adults without diabetes, a normal A1C is below 5.7%. A result of 5.7–6.4% is considered prediabetes. A result of 6.5% or higher on two separate tests is in the diabetes range. These are ADA 2024 thresholds.",
  },
  {
    q: "What is eAG?",
    a: "eAG stands for estimated average glucose. It is a way of expressing your A1C in the same units (mg/dL or mmol/L) as a blood glucose meter, so it is easier to compare with day-to-day readings.",
  },
  {
    q: "Is eAG the same as fasting blood sugar?",
    a: "No. eAG reflects your average blood glucose over the past 2–3 months (the lifespan of a red blood cell). Fasting blood sugar is a snapshot of your glucose at one point in time after you have not eaten.",
  },
];

export default function A1cCalculatorPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: "A1C to eAG Calculator",
      description:
        "Free A1C to eAG calculator based on ADA 2024 guidelines.",
      url,
      aboutName: "HbA1c",
      aboutType: "MedicalWebPage",
      lastReviewed: "2026-11-12",
    }),
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Calculators", url: `${base}/calculators` },
      { name: "A1C Calculator", url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <span>Calculators</span>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        A1C to eAG Calculator
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Convert your HbA1c percentage to an estimated average glucose (eAG) value in mg/dL or
        mmol/L, or convert the other way. Based on the ADA formula (Nathan et al., 2008).
      </p>

      <div className="mt-8">
        <A1cCalculator />
      </div>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">A1C interpretation table</h2>
        <p className="mt-2 text-sm text-muted">Based on ADA 2024 Standards of Care in Diabetes.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-hairline text-left text-muted">
                <th className="py-2 pr-4 font-medium">A1C (%)</th>
                <th className="py-2 pr-4 font-medium">eAG (mg/dL)</th>
                <th className="py-2 pr-4 font-medium">eAG (mmol/L)</th>
                <th className="py-2 font-medium">Interpretation</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["< 5.7", "< 117", "< 6.5", "Normal"],
                ["5.7–6.4", "117–137", "6.5–7.6", "Prediabetes"],
                ["≥ 6.5", "≥ 140", "≥ 7.8", "Diabetes range"],
                ["≤ 7.0 (if diagnosed)", "≤ 154", "≤ 8.6", "ADA treatment target"],
              ].map(([a1c, mgdl, mmol, interp]) => (
                <tr key={a1c} className="border-b border-hairline">
                  <td className="py-2 pr-4 text-ink">{a1c}</td>
                  <td className="py-2 pr-4 text-muted">{mgdl}</td>
                  <td className="py-2 pr-4 text-muted">{mmol}</td>
                  <td className="py-2 text-muted">{interp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="mt-6 space-y-6">
          {faqs.map(({ q, a }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10">
        <p className="text-sm text-muted">
          Source: Nathan DM et al.{" "}
          <em>Translating the A1C assay into estimated average glucose values.</em>{" "}
          Diabetes Care. 2008;31(8):1473–8.
        </p>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </div>
  );
}
```

### Step 3 — Verify `medicalWebPage` accepts this call signature

Open `lib/seo/jsonld.ts` and verify `medicalWebPage` accepts `aboutName`, `aboutType`, and `lastReviewed`. If any parameter is missing, add it. Do not change existing parameter shapes.

### Step 4 — TypeScript and build check

```bash
npx tsc --noEmit
npm run build 2>&1 | tail -30
```

Fix any errors before committing. If `npm run build` fails, debug and fix — do NOT commit. Unstage files with `git restore --staged <file>` if needed.

**Files to create:**
- `components/A1cCalculator.tsx` (new)
- `app/calculators/a1c/page.tsx` (new)
- `lib/seo/jsonld.ts` (only if signature changes needed)

**Commit message:**
```
feat(calculators): add A1C to eAG calculator at /calculators/a1c (Fix 6)

Bidirectional A1C ↔ eAG converter with mg/dL and mmol/L support.
Uses ADA formula (Nathan 2008). Includes interpretation table with
ADA 2024 thresholds and FAQPage JSON-LD. Pure client component with
no external dependencies.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

---

## FIX 7 — Enter-results landing page at /enter-results

**Goal:** Create a landing page at `/enter-results` with an upload CTA above the fold targeting keywords like "enter blood test results" and "upload lab report".

**Background:** The `/analyze` page already serves as the main landing page for report analysis. The `/enter-results` route is a second SEO entry point targeting people who search for ways to enter or upload results rather than "analyse". It follows the same pattern as `app/analyze/page.tsx`.

### Create `app/enter-results/page.tsx`

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { Upload, FileText, CheckCircle } from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/enter-results";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `Enter Your Blood Test Results Online, Free | ${brand.name}`,
    description:
      "Enter or upload your blood test results online for free. Get a plain-language explanation of every value and questions to ask your doctor. No sign-up needed.",
    keywords: [
      "enter blood test results",
      "upload lab report",
      "blood test results online",
      "enter lab results",
      "read blood test results",
    ],
    alternates: { canonical: url },
    openGraph: {
      title: "Enter Your Blood Test Results Online",
      description:
        "Enter or upload your blood test results for a free plain-language explanation.",
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

const faqs = [
  {
    q: "How do I enter my blood test results?",
    a: "Upload a photo or PDF of your lab report, or type your results directly. ReadMyReport reads the values and explains each one in plain language.",
  },
  {
    q: "Is it safe to upload my lab report?",
    a: "Yes. Reports are processed securely and never stored permanently. You can read more about how privacy is protected on our privacy page.",
  },
  {
    q: "What blood tests can ReadMyReport explain?",
    a: "ReadMyReport covers common panels including CBC (complete blood count), liver function, kidney function, thyroid (TSH), lipids, blood sugar (HbA1c), and more.",
  },
  {
    q: "Do I need to create an account?",
    a: "No. You can upload and read your results without signing up. Creating a free account lets you save results and track changes over time.",
  },
];

const steps = [
  {
    icon: Upload,
    title: "Upload or enter your report",
    body: "Upload a PDF or photo of your lab report, or type individual values directly.",
  },
  {
    icon: FileText,
    title: "Get a plain-language explanation",
    body: "Every value is explained in simple terms: what it measures, your result, and what the range means.",
  },
  {
    icon: CheckCircle,
    title: "Know what to ask your doctor",
    body: "ReadMyReport highlights values outside the normal range and suggests questions to bring to your next appointment.",
  },
];

export default function EnterResultsPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    faqPage(faqs),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Enter results", url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        Enter your blood test results online — free
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted" data-testid="enter-results-lede">
        Upload your lab report or type your values and get a clear, plain-language explanation
        of every result. No sign-up required.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/upload"
          data-testid="enter-results-cta-upload"
          className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          Upload your report
        </Link>
        <Link
          href="/analyze"
          data-testid="enter-results-cta-analyze"
          className="inline-flex items-center justify-center rounded-md border border-hairline bg-surface px-6 py-3 text-base font-medium text-ink hover:bg-hairline"
        >
          Learn how it works
        </Link>
      </div>

      <section className="mt-14">
        <h2 className="font-serif text-2xl font-semibold text-ink">How to enter your results</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="rounded-lg border border-hairline bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-medium text-muted">Step {i + 1}</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">What tests can I enter?</h2>
        <p className="mt-3 leading-relaxed text-muted">
          ReadMyReport covers the most common blood panels ordered in India and internationally,
          including:
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm text-muted sm:grid-cols-3">
          {[
            "Complete blood count (CBC)",
            "Liver function tests",
            "Kidney function tests",
            "Thyroid (TSH, T3, T4)",
            "Blood sugar (HbA1c, FBS)",
            "Lipid panel (cholesterol)",
            "Iron studies",
            "Vitamin B12 and D",
            "Electrolytes",
          ].map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <span className="text-brand" aria-hidden>✓</span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="mt-6 space-y-6">
          {faqs.map(({ q, a }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10">
        <Link
          href="/upload"
          className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          Upload your report now
        </Link>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </div>
  );
}
```

**TypeScript and build check:**

```bash
npx tsc --noEmit
npm run build 2>&1 | tail -30
```

Fix any errors before committing. If build fails, do NOT commit. Unstage with `git restore --staged <file>` if needed.

**Files to create:**
- `app/enter-results/page.tsx` (new)

**Commit message:**
```
feat(seo): add /enter-results landing page with upload CTA above fold (Fix 7)

New SEO entry point targeting "enter blood test results" and
"upload lab report" keywords. Upload CTA is above the fold.
Includes FAQPage JSON-LD, 3-step how-to, and covered test list.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

---

## FIX 9 — Telugu and Malayalam glossary pages

**Goal:** Create `/te/glossary` and `/ml/glossary` pages — blood test term glossaries in Telugu and Malayalam. Web-search for accurate medical translations.

**Background:**
- English glossary exists at `app/glossary/page.tsx` using `GLOSSARY`, `GLOSSARY_PAGE`, and `glossaryFaqs()` from `content/glossary/data.ts`.
- Telugu parameter pages exist at `app/te/parameters/[slug]/page.tsx` using `LangParameterPage[]` from `content/i18n/te.ts`.
- No `app/te/glossary/` or `app/ml/glossary/` directories exist yet.

### Step 1 — Research translations using web search

Before writing any content, search the web for authoritative Telugu and Malayalam medical terminology. Use queries such as:
- "complete blood count Telugu medical terms"
- "haemoglobin Telugu meaning"
- "white blood cell count Telugu"
- "platelets Telugu medical term"
- "blood test report glossary Telugu"
- Same queries replacing Telugu with Malayalam

Use the results to populate accurate translations. If a web search result is unclear or contradictory, prefer the more commonly used clinical term.

### Step 2 — Create the Telugu glossary content file

Create `content/i18n/te-glossary.ts`:

```ts
/**
 * content/i18n/te-glossary.ts — Telugu glossary of common blood test terms.
 * Terms translated from English using authoritative medical sources.
 * publishEnv: "staging" — awaiting native speaker review before production.
 */

export interface TeGlossaryEntry {
  anchor: string;         // kebab-case English slug for anchor links
  termTe: string;         // Telugu term (Unicode)
  termEn: string;         // English term for reference
  aka?: string;           // common abbreviation
  definitionTe: string;   // definition in Telugu
  definitionEn: string;   // English definition (for reviewer verification)
}

export interface TeGlossaryPage {
  title: string;
  h1: string;
  metaDescription: string;
  intro: string;
  lastReviewed: string;
  publishEnv: "staging" | "production";
}

export const TE_GLOSSARY_PAGE: TeGlossaryPage = {
  title: "రక్త పరీక్ష పదకోశం | ReadMyReport",
  h1: "రక్త పరీక్ష పదకోశం",
  metaDescription:
    "సాధారణ రక్త పరీక్ష పదాలు తెలుగులో వివరించబడ్డాయి. CBC, హిమోగ్లోబిన్, WBC మరియు మరెన్నో పదాలు.",
  intro:
    "మీ రక్త పరీక్ష నివేదికలో కనిపించే సాధారణ పదాలు ఇక్కడ తెలుగులో వివరించబడ్డాయి.",
  lastReviewed: "2026-11-12",
  publishEnv: "staging",
};

export const TE_GLOSSARY: TeGlossaryEntry[] = [
  {
    anchor: "haemoglobin",
    termTe: "హిమోగ్లోబిన్",
    termEn: "Haemoglobin",
    aka: "Hb",
    definitionTe:
      "హిమోగ్లోబిన్ అనేది మీ ఎర్ర రక్త కణాలలో ఉండే ప్రోటీన్, ఇది ఊపిరితిత్తుల నుండి శరీరమంతటా ఆక్సిజన్‌ను తీసుకువెళ్తుంది.",
    definitionEn:
      "Haemoglobin is the protein in red blood cells that carries oxygen from the lungs to the rest of the body.",
  },
  {
    anchor: "rbc",
    termTe: "ఎర్ర రక్త కణాలు",
    termEn: "Red Blood Cells",
    aka: "RBC",
    definitionTe:
      "ఎర్ర రక్త కణాలు శరీరమంతటా ఆక్సిజన్‌ను తీసుకువెళ్తాయి మరియు కార్బన్ డయాక్సైడ్‌ను తిరిగి తీసుకువస్తాయి.",
    definitionEn:
      "Red blood cells carry oxygen throughout the body and return carbon dioxide to the lungs.",
  },
  {
    anchor: "wbc",
    termTe: "తెల్ల రక్త కణాలు",
    termEn: "White Blood Cells",
    aka: "WBC",
    definitionTe:
      "తెల్ల రక్త కణాలు మీ రోగనిరోధక వ్యవస్థలో భాగం, అవి అంటువ్యాధులు మరియు వ్యాధులతో పోరాడతాయి.",
    definitionEn:
      "White blood cells are part of the immune system and help fight infections and disease.",
  },
  {
    anchor: "platelets",
    termTe: "ప్లేట్‌లెట్స్",
    termEn: "Platelets",
    aka: "PLT",
    definitionTe:
      "ప్లేట్‌లెట్స్ చిన్న రక్త కణాలు, ఇవి గాయాలప్పుడు రక్తస్రావాన్ని ఆపడంలో సహాయం చేస్తాయి.",
    definitionEn:
      "Platelets are small blood cells that help the blood clot when you have a cut or injury.",
  },
  {
    anchor: "cbc",
    termTe: "పూర్తి రక్త గణన",
    termEn: "Complete Blood Count",
    aka: "CBC",
    definitionTe:
      "పూర్తి రక్త గణన అనేది ఒక సాధారణ రక్త పరీక్ష, ఇది మీ రక్తంలోని వివిధ కణాలను కొలుస్తుంది.",
    definitionEn:
      "A complete blood count is a common blood test that measures the different cells in your blood.",
  },
  {
    anchor: "haematocrit",
    termTe: "హెమటోక్రిట్",
    termEn: "Haematocrit",
    aka: "HCT",
    definitionTe:
      "హెమటోక్రిట్ అనేది మీ రక్తంలో ఎర్ర రక్త కణాల శాతాన్ని కొలుస్తుంది.",
    definitionEn:
      "Haematocrit measures what percentage of your blood is made up of red blood cells.",
  },
  {
    anchor: "mcv",
    termTe: "సగటు కార్పస్కులర్ వాల్యూమ్",
    termEn: "Mean Corpuscular Volume",
    aka: "MCV",
    definitionTe:
      "MCV మీ ఎర్ర రక్త కణాల సగటు పరిమాణాన్ని కొలుస్తుంది.",
    definitionEn:
      "MCV measures the average size of your red blood cells.",
  },
  {
    anchor: "tsh",
    termTe: "థైరాయిడ్ స్టిమ్యులేటింగ్ హార్మోన్",
    termEn: "Thyroid Stimulating Hormone",
    aka: "TSH",
    definitionTe:
      "TSH అనేది మీ పిట్యూటరీ గ్రంథి విడుదల చేసే హార్మోన్, ఇది థైరాయిడ్ గ్రంథి ఎంత హార్మోన్ తయారు చేయాలో నియంత్రిస్తుంది.",
    definitionEn:
      "TSH is a hormone released by the pituitary gland that controls how much hormone the thyroid gland makes.",
  },
  {
    anchor: "glucose",
    termTe: "గ్లూకోజ్",
    termEn: "Glucose",
    definitionTe:
      "గ్లూకోజ్ అనేది మీ రక్తంలోని చక్కెర స్థాయి. ఇది మీ శరీరానికి శక్తిని అందిస్తుంది.",
    definitionEn:
      "Glucose is the sugar level in your blood. It is the main energy source for your body.",
  },
  {
    anchor: "hba1c",
    termTe: "గ్లైకేటెడ్ హిమోగ్లోబిన్",
    termEn: "Glycated Haemoglobin",
    aka: "HbA1c",
    definitionTe:
      "HbA1c గత 2–3 నెలల సగటు రక్త చక్కెర స్థాయిని కొలుస్తుంది. డయాబెటిస్ నిర్వహణకు ఇది ముఖ్యమైనది.",
    definitionEn:
      "HbA1c measures your average blood sugar level over the past 2–3 months. It is used to monitor diabetes.",
  },
];
```

**Note on Telugu script:** The strings above use standard Unicode Telugu. If your research finds more accurate or widely used clinical terms, replace the `termTe` and `definitionTe` strings. The English `definitionEn` is provided to help native speaker reviewers verify accuracy.

### Step 3 — Create the Telugu glossary page

Create `app/te/glossary/page.tsx`:

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { TE_GLOSSARY, TE_GLOSSARY_PAGE } from "@/content/i18n/te-glossary";
import {
  breadcrumbList,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/te/glossary";

export function generateMetadata(): Metadata {
  const p = TE_GLOSSARY_PAGE;
  const url = `${baseUrl()}${PATH}`;
  return {
    title: p.title,
    description: p.metaDescription,
    alternates: {
      canonical: url,
      languages: { te: url, en: `${baseUrl()}/glossary` },
    },
    openGraph: {
      title: p.h1,
      description: p.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default function TeGlossaryPage() {
  const p = TE_GLOSSARY_PAGE;
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: p.h1,
      description: p.metaDescription,
      url,
      aboutName: "Blood test terms in Telugu",
      aboutType: "MedicalWebPage",
      lastReviewed: p.lastReviewed,
    }),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Telugu", url: `${base}/te` },
      { name: p.h1, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14" lang="te">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/te" className="hover:text-ink">తెలుగు</Link>
      </nav>

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        {p.h1}
      </h1>
      <p className="mt-4 leading-relaxed text-muted">{p.intro}</p>

      <p className="mt-2 text-sm text-muted">
        <Link href="/glossary" className="text-brand hover:underline">
          English glossary →
        </Link>
      </p>

      <dl className="mt-10 space-y-8">
        {TE_GLOSSARY.map((entry) => (
          <div key={entry.anchor} id={entry.anchor} className="border-b border-hairline pb-6">
            <dt className="font-serif text-xl font-semibold text-ink">
              {entry.termTe}
              {entry.aka && (
                <span className="ml-2 text-base font-normal text-muted">({entry.aka})</span>
              )}
              <span className="ml-2 text-sm font-normal text-muted">— {entry.termEn}</span>
            </dt>
            <dd className="mt-2 leading-relaxed text-muted">{entry.definitionTe}</dd>
          </div>
        ))}
      </dl>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </div>
  );
}
```

### Step 4 — Create the Malayalam glossary content file

Create `content/i18n/ml-glossary.ts` following the same pattern as `te-glossary.ts`. Use web search for accurate Malayalam medical terminology. Queries to use:
- "complete blood count Malayalam medical terms"
- "haemoglobin Malayalam meaning"
- "white blood cell count Malayalam"
- "blood test report glossary Malayalam"

```ts
/**
 * content/i18n/ml-glossary.ts — Malayalam glossary of common blood test terms.
 * publishEnv: "staging" — awaiting native speaker review before production.
 */

export interface MlGlossaryEntry {
  anchor: string;
  termMl: string;
  termEn: string;
  aka?: string;
  definitionMl: string;
  definitionEn: string;
}

export interface MlGlossaryPage {
  title: string;
  h1: string;
  metaDescription: string;
  intro: string;
  lastReviewed: string;
  publishEnv: "staging" | "production";
}

export const ML_GLOSSARY_PAGE: MlGlossaryPage = {
  title: "രക്ത പരിശോധന പദസൂചിക | ReadMyReport",
  h1: "രക്ത പരിശോധന പദസൂചിക",
  metaDescription:
    "സാധാരണ രക്ത പരിശോധന പദങ്ങൾ മലയാളത്തിൽ വിശദീകരിക്കുന്നു. CBC, ഹീമോഗ്ലോബിൻ, WBC തുടങ്ങിയ പദങ്ങൾ.",
  intro:
    "നിങ്ങളുടെ രക്ത പരിശോധന റിപ്പോർട്ടിൽ കാണുന്ന സാധാരണ പദങ്ങൾ ഇവിടെ മലയാളത്തിൽ വിശദീകരിക്കുന്നു.",
  lastReviewed: "2026-11-12",
  publishEnv: "staging",
};

export const ML_GLOSSARY: MlGlossaryEntry[] = [
  {
    anchor: "haemoglobin",
    termMl: "ഹീമോഗ്ലോബിൻ",
    termEn: "Haemoglobin",
    aka: "Hb",
    definitionMl:
      "ഹീമോഗ്ലോബിൻ ചുവന്ന രക്താണുക്കളിൽ കാണുന്ന ഒരു പ്രോട്ടീൻ ആണ്. ഇത് ശ്വാസകോശത്തിൽ നിന്ന് ശരീരം മുഴുവൻ ഓക്സിജൻ എത്തിക്കുന്നു.",
    definitionEn:
      "Haemoglobin is the protein in red blood cells that carries oxygen from the lungs to the rest of the body.",
  },
  {
    anchor: "rbc",
    termMl: "ചുവന്ന രക്താണുക്കൾ",
    termEn: "Red Blood Cells",
    aka: "RBC",
    definitionMl:
      "ചുവന്ന രക്താണുക്കൾ ശരീരത്തിലുടനീളം ഓക്സിജൻ എത്തിക്കുകയും കാർബൺ ഡൈഓക്സൈഡ് തിരികെ കൊണ്ടുവരുകയും ചെയ്യുന്നു.",
    definitionEn:
      "Red blood cells carry oxygen throughout the body and return carbon dioxide to the lungs.",
  },
  {
    anchor: "wbc",
    termMl: "വെളുത്ത രക്താണുക്കൾ",
    termEn: "White Blood Cells",
    aka: "WBC",
    definitionMl:
      "വെളുത്ത രക്താണുക്കൾ രോഗ പ്രതിരോധ സംവിധാനത്തിന്റെ ഭാഗമാണ്. ഇവ അണുബാധകൾക്കും രോഗങ്ങൾക്കും എതിരെ പോരാടുന്നു.",
    definitionEn:
      "White blood cells are part of the immune system and help fight infections and disease.",
  },
  {
    anchor: "platelets",
    termMl: "പ്ലേറ്റ്‌ലെറ്റുകൾ",
    termEn: "Platelets",
    aka: "PLT",
    definitionMl:
      "പ്ലേറ്റ്‌ലെറ്റുകൾ ചെറിയ രക്തകോശങ്ങൾ ആണ്. മുറിവ് പറ്റുമ്പോൾ രക്തം കട്ടപിടിക്കാൻ ഇവ സഹായിക്കുന്നു.",
    definitionEn:
      "Platelets are small blood cells that help the blood clot when you have a cut or injury.",
  },
  {
    anchor: "cbc",
    termMl: "പൂർണ്ണ രക്ത ഗണന",
    termEn: "Complete Blood Count",
    aka: "CBC",
    definitionMl:
      "പൂർണ്ണ രക്ത ഗണന ഒരു സാധാരണ രക്ത പരിശോധനയാണ്. ഇത് രക്തത്തിലെ വിവിധ കോശങ്ങൾ അളക്കുന്നു.",
    definitionEn:
      "A complete blood count is a common blood test that measures the different cells in your blood.",
  },
  {
    anchor: "haematocrit",
    termMl: "ഹെമറ്റോക്രിറ്റ്",
    termEn: "Haematocrit",
    aka: "HCT",
    definitionMl:
      "ഹെമറ്റോക്രിറ്റ് നിങ്ങളുടെ രക്തത്തിൽ ചുവന്ന രക്താണുക്കളുടെ ശതമാനം അളക്കുന്നു.",
    definitionEn:
      "Haematocrit measures what percentage of your blood is made up of red blood cells.",
  },
  {
    anchor: "mcv",
    termMl: "ശരാശരി കോർപ്പസ്ക്യൂലർ വോള്യം",
    termEn: "Mean Corpuscular Volume",
    aka: "MCV",
    definitionMl:
      "MCV ചുവന്ന രക്താണുക്കളുടെ ശരാശരി വലുപ്പം അളക്കുന്നു.",
    definitionEn:
      "MCV measures the average size of your red blood cells.",
  },
  {
    anchor: "tsh",
    termMl: "തൈറോയ്ഡ് സ്റ്റിമുലേറ്റിംഗ് ഹോർമോൺ",
    termEn: "Thyroid Stimulating Hormone",
    aka: "TSH",
    definitionMl:
      "TSH പിറ്റ്യൂട്ടറി ഗ്രന്ഥിയിൽ നിന്ന് പുറത്തുവരുന്ന ഒരു ഹോർമോണാണ്. ഇത് തൈറോയ്ഡ് ഗ്രന്ഥി എത്ര ഹോർമോൺ ഉൽപ്പാദിപ്പിക്കണം എന്ന് നിയന്ത്രിക്കുന്നു.",
    definitionEn:
      "TSH is a hormone released by the pituitary gland that controls how much hormone the thyroid gland makes.",
  },
  {
    anchor: "glucose",
    termMl: "ഗ്ലൂക്കോസ്",
    termEn: "Glucose",
    definitionMl:
      "ഗ്ലൂക്കോസ് നിങ്ങളുടെ രക്തത്തിലെ പഞ്ചസാര അളവ് ആണ്. ഇത് ശരീരത്തിന് ഊർജ്ജം നൽകുന്നു.",
    definitionEn:
      "Glucose is the sugar level in your blood. It is the main energy source for your body.",
  },
  {
    anchor: "hba1c",
    termMl: "ഗ്ലൈക്കേറ്റഡ് ഹീമോഗ്ലോബിൻ",
    termEn: "Glycated Haemoglobin",
    aka: "HbA1c",
    definitionMl:
      "HbA1c കഴിഞ്ഞ 2–3 മാസത്തെ ശരാശരി രക്ത പഞ്ചസാര അളവ് അളക്കുന്നു. പ്രമേഹ നിയന്ത്രണത്തിന് ഇത് ഉപയോഗിക്കുന്നു.",
    definitionEn:
      "HbA1c measures your average blood sugar level over the past 2–3 months. It is used to monitor diabetes.",
  },
];
```

### Step 5 — Create the Malayalam glossary page

Create `app/ml/glossary/page.tsx` following the exact same pattern as `app/te/glossary/page.tsx`. Replace:
- `TE_GLOSSARY, TE_GLOSSARY_PAGE` → `ML_GLOSSARY, ML_GLOSSARY_PAGE`
- import path `@/content/i18n/te-glossary` → `@/content/i18n/ml-glossary`
- `const PATH = "/te/glossary"` → `const PATH = "/ml/glossary"`
- `lang="te"` → `lang="ml"`
- Breadcrumb: `"/te"` → `"/ml"` and label `"തെலుగు"` → `"മലയാളം"`

### Step 6 — TypeScript and build check

```bash
npx tsc --noEmit
npm run build 2>&1 | tail -30
```

Fix any errors before committing. If `npm run build` fails, debug and fix — do NOT commit. Unstage files with `git restore --staged <file>` if needed.

**Files to create:**
- `content/i18n/te-glossary.ts` (new)
- `content/i18n/ml-glossary.ts` (new)
- `app/te/glossary/page.tsx` (new)
- `app/ml/glossary/page.tsx` (new)

**Commit message:**
```
feat(i18n): add Telugu and Malayalam blood test glossary pages (Fix 9)

Creates /te/glossary and /ml/glossary with 10 terms each covering CBC,
haemoglobin, WBC, platelets, MCV, TSH, glucose, and HbA1c. Both pages
are publishEnv: staging pending native speaker review. Includes
MedicalWebPage JSON-LD and hreflang pointing to the English glossary.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

---

## Final checklist before finishing

After all fixes are committed and pushed, verify:

1. `npx tsc --noEmit` passes with zero errors.
2. `npm run build` completes successfully (no build errors).
3. Git log shows 6 separate commits (Fix 3, Fix 4, Fix 5, Fix 6, Fix 7, Fix 9).
4. All commits are pushed to `origin develop`.
5. No `git add -A` was used at any point — each commit staged specific files only.
6. No files under `app/api/`, `lib/content/scrub.ts`, `lib/content/flagging.ts`, or `lib/content/pii-strip.ts` were modified.
7. No `publishEnv: "production"` was set on any new page or content.

If TypeScript or build errors cannot be resolved for a particular fix within 3 attempts, skip that fix and do the following before moving on:
- Run `git restore --staged <files>` to unstage any files for that fix
- Do NOT commit broken code
- Add a note in the terminal output: `# SKIPPED Fix N — error: [error message]`
- Continue with the next fix
