# AI HealthLens — Day 3 Pages & SEO Prompt

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–10
sequentially. Do not skip ahead. Do not ask for approval at any point.

---

## GLOBAL RULES (apply to every single action)

**Read before write — always.** Before editing any existing file, read it
fully. Before adding copy, read `locales/en.json` fully. Before touching
styles, read `app/globals.css` fully for the token system.

**Commit after every numbered milestone** with a descriptive message.

**Test-fix-retest protocol.** Run tests after every phase. On failure:
diagnose from the actual error, fix, rerun. After 5 genuine attempts, log
precisely in `PROJECT_CONTEXT.md` Open items and continue. Never delete a
failing test. Never weaken an assertion. Never skip to force green.

**Workers filesystem rule (Lesson #7).** Never use `readFileSync` or any
Node filesystem API in a page/component/route — it crashes on Cloudflare
Workers at runtime. Bundle all file content as TypeScript modules.

**Tailwind v4.** All tokens are CSS variables in `app/globals.css` under
`@theme`. Read that file to discover exact variable names before using any
color/spacing token. Never create `tailwind.config.ts`.

**Design system — non-negotiable:**
- Paper background, ink text, botanical-green accent — from globals.css tokens
- Fraunces serif for headings, Source Sans 3 for body. Inter is banned.
- Status = color + icon + text label — never color alone
- Red only for `critical_low/critical_high` medical flags — never UI errors
- Mobile-first on every screen

**i18n.** All user-facing copy goes in `locales/en.json`. Read the existing
file first. Add new keys; never remove or rename existing keys. Brand name
always from `lib/brand.ts` — never hardcoded.

**Never touch these files:**
- `app/(marketing)/page.tsx` — frozen
- `app/(marketing)/pricing/page.tsx`, `security/page.tsx` — frozen
- `app/legal/*` — frozen
- `app/layout.tsx` — frozen
- `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts` — frozen
- `supabase/migrations/` — frozen

**Marketing language boundary (regulatory):**
Say: understand / track / prepare / explain / check / learn
Never: diagnose / detect disease / screen for / know what's wrong /
medically reviewed / AI doctor / cure / treat

**Content quality rules (applies to every article and parameter page):**
- Every factual/medical claim must have an inline citation (PubMed/WHO/ICMR)
  in the format `[Source, Year]` — no uncited assertions
- Answer-first structure: the direct answer in the first 2 sentences, then depth
- Question-form H2 headings matching real search queries
- FAQ block on every article (minimum 3 Q&As)
- `reviewed: false` frontmatter flag on all articles — founder reviews and
  sets to `true` before any article is considered production-ready
- The `reviewed: false` articles still render but carry a visible "Draft —
  pending review" banner (amber, non-intrusive) so the site can be tested
- results → article links must carry ZERO user or report identifiers

**Remove `.gitkeep`** from any directory where you create real files.

---

## PHASE 0 — PRE-SETUP

**0.1** Read `PROJECT_CONTEXT.md` fully. Read `lib/types.ts`. Read
`app/globals.css` to map every CSS token. Read `locales/en.json`. Read
`lib/brand.ts`. These five reads orient every decision in this session.

**0.2** Check if `gray-matter` is installed (for MDX frontmatter parsing):
```bash
node -e "require('gray-matter')" 2>/dev/null && echo "installed" || echo "missing"
```
If missing: `npm install gray-matter`. Also check `next-mdx-remote` —
if missing: `npm install next-mdx-remote`.

**0.3** Add `FIELD_ENCRYPTION_KEY` to `.dev.vars`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Add as `FIELD_ENCRYPTION_KEY=<generated>`. Also add to `.dev.vars.example`
(key name only, no value). Also add to `wrangler secret put FIELD_ENCRYPTION_KEY`.

**0.4** Create `content/learn/` directory structure:
```
content/learn/
  _articles/          ← MDX article source files live here
  categories.ts       ← category definitions (not a .md file — Workers rule)
```

Commit setup. Begin Phase 1.

---

## PHASE 1 — FIELD ENCRYPTION (lib/crypto)

This is the architectural security layer. Sensitive health values are
encrypted before being written to the database. The server decrypts on read.
This underpins the "encrypted inside our database" trust claim.

**1.1 `lib/crypto/fields.ts`**:

```ts
// AES-256-GCM field encryption for sensitive database columns.
// Key is a 32-byte hex string from FIELD_ENCRYPTION_KEY env var.
// Each encrypted value is stored as: `v1:<iv_hex>:<tag_hex>:<ciphertext_hex>`
// key_version is stored alongside ciphertext so keys can be rotated
// without re-encrypting everything at once.
```

Export these functions:
- `encrypt(plaintext: string): string` — generates a random 12-byte IV,
  encrypts with AES-256-GCM, returns the composite string above
- `decrypt(ciphertext: string): string` — parses the composite string,
  decrypts and returns plaintext; throws on tampered/invalid ciphertext
- `encryptNumber(value: number): string` — `encrypt(value.toString())`
- `decryptNumber(ciphertext: string): number` — decrypt then parseFloat
- `isEncrypted(value: string): boolean` — returns true if starts with `v1:`

Reads `FIELD_ENCRYPTION_KEY` from `process.env`. If missing, throws a
clear error on startup: `"FIELD_ENCRYPTION_KEY is required — see .dev.vars.example"`.

Pure functions — no I/O, no database calls. Never log the key or any
plaintext value. Never log the decrypted content (may contain health data).

**1.2** The columns that get encrypted when the pipeline writes them (Day 3):
- `report_parameters.raw_value` (the value as printed on the report)
- `family_members.known_conditions` (array → JSON → encrypt)
These are documented here so Day 3 knows exactly what to encrypt. Do NOT
change the DB schema — this is pipeline write-time behavior.

**PHASE 1 TESTS** (`tests/phase1-crypto.test.ts`):

Positive:
- `encrypt` then `decrypt` round-trips correctly for: a short string, a
  long string (>1000 chars), a number as string, an empty string, a string
  with special characters including `<>'"&`
- `encryptNumber` then `decryptNumber` round-trips: 0, 1.5, -3.7, 123456.789,
  very large number (1e12), very small (0.0001)
- `isEncrypted("v1:abc:def:ghi")` returns true
- `isEncrypted("plain text")` returns false
- `isEncrypted("")` returns false
- Two calls to `encrypt` with the same plaintext produce DIFFERENT ciphertexts
  (random IV — not deterministic)

Negative:
- `decrypt` on a tampered ciphertext (flip one character in the tag) throws
- `decrypt` on a plain string (not `v1:` prefix) throws
- `decrypt` on an empty string throws
- `encrypt` with missing `FIELD_ENCRYPTION_KEY` throws the expected error

Edge:
- `encrypt` on a string containing the `v1:` prefix itself (pathological input)
  round-trips correctly
- Unicode input (Hindi text, emoji) encrypts and decrypts correctly
- Very large input (10KB string) works without truncation

Gate: all tests green. `npm run verify:pii` still 22/22. Commit.

---

## PHASE 2 — AUTH COMPLETENESS

**2.1 `app/signup/page.tsx`**:
Currently new users are created implicitly when they first sign in (Supabase
creates the user on `signInWithPassword` if the email doesn't exist — actually
this is wrong, Supabase requires explicit signup). Create an explicit signup page.

Layout mirrors the login page (same warm-paper design, same structure).
Form: email, password, confirm password.
On submit (Server Action `signUp` in `app/signup/actions.ts`):
- Validate: email format; password ≥ 8 chars; passwords match
- Call `supabase.auth.signUp({ email, password })`
- Supabase sends a confirmation email — show "Check your email" state:
  "We've sent a confirmation link to {email}. Click it to activate your account."
- On error (email already exists, weak password): show inline amber error

Link on login page → "Don't have an account? Sign up" → `/signup`
Link on signup page → "Already have an account? Sign in" → `/login`
Update `locales/en.json` with all copy.

**2.2 Password reset flow**:

`app/reset-password/page.tsx` — Step 1: email form.
Heading: "Reset your password". Email input + "Send reset link" button.
Server Action `sendResetLink` calls `supabase.auth.resetPasswordForEmail(email,
{ redirectTo: NEXT_PUBLIC_APP_URL + '/reset-password/confirm' })`.
After submit: "Check your email for a reset link." state.

`app/reset-password/confirm/page.tsx` — Step 2: new password form.
Only accessible when the URL contains a valid recovery token (Supabase
sets this via the auth callback). If no token: redirect to `/reset-password`.
Form: new password + confirm password (≥8 chars, must match).
Server Action: call `supabase.auth.updateUser({ password: newPassword })`.
On success: redirect to `/login?message=password_reset_success`.
Login page shows "Password updated — please sign in" when this param is present.

Add "Forgot your password?" link on the login page → `/reset-password`.

**2.3 `app/reset-password/confirm/route.ts`** — handles the auth callback for
password reset (same pattern as `/auth/callback` but for recovery tokens):
exchanges the token, sets the session, redirects to `/reset-password/confirm`.

**2.4 New email template** `lib/email/templates/password-reset.ts`:
data: `{ name, resetUrl }`
Subject: "Reset your {brand} password"
Body: "You requested a password reset." + "Reset password" CTA button.
"This link expires in 1 hour." + "If you didn't request this, you can ignore
this email." No medical disclaimer needed (this is a security email) — but
keep the standard footer.
Add the template to the internal email route dispatch.

**PHASE 2 TESTS** (`tests/phase2-auth.test.ts`):

Positive:
- Signup with valid email + matching passwords ≥ 8 chars → Supabase signUp called
- Reset password form with valid email → resetPasswordForEmail called
- Reset confirm with valid new password → updateUser called

Negative:
- Signup with mismatched passwords → inline error, no Supabase call
- Signup with password < 8 chars → inline error
- Signup with invalid email format → inline error
- Reset confirm without a recovery token → redirects to /reset-password
- password-reset template: grep for medical disclaimer → must NOT be present
  (security emails don't need it)

Edge:
- Signup with an email that already exists → shows error, does not crash
- Reset link with expired token → shows calm error, link to try again

Playwright (mobile 390×844):
- Signup page: both password fields present, submit disabled until form valid
- Login page: "Forgot your password?" link present; "Sign up" link present
- Reset page: email form renders; check-email state renders

Gate: all green. Commit.

---

## PHASE 3 — APP ROUTE GROUP LAYOUT

Currently `app/(app)/` has only a `.gitkeep`. Every app page (dashboard,
family, settings, upload, results) is rendered by the root layout which
includes the marketing header and footer. This is correct for now since the
marketing header/footer serve both contexts. However, the app needs its own
layout shell for future auth-specific chrome (breadcrumbs, app nav).

**3.1 `app/(app)/layout.tsx`**:
A minimal pass-through layout for now. It does NOT replace the root layout —
it wraps children only. Reads the session server-side and passes a prop
indicating auth state (for future use). Keep it lightweight — no additional
header/footer. Remove the `.gitkeep`.

```tsx
// app/(app)/layout.tsx
// Auth shell layout — minimal for now. The root layout provides
// SiteHeader + SiteFooter. This adds app-specific context later.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
```

This is intentionally thin — its purpose is to exist as the hook point
for auth-specific chrome in the future, not to add anything visible today.

**3.2 Move these pages into `app/(app)/`**:
- `app/dashboard/` → `app/(app)/dashboard/`
- `app/family/` → `app/(app)/family/`
- `app/settings/` → `app/(app)/settings/`
- `app/upload/` → `app/(app)/upload/`
- `app/results/` → `app/(app)/results/`
- `app/consent/` → `app/(app)/consent/`

Update `lib/auth/routes.ts` if it hardcodes any paths. Update the middleware
protected routes list in `middleware.ts` — the paths don't change (Next.js
route groups don't affect URLs), so middleware requires no changes.
Update any cross-page links in the moved components.

**3.3** Remove `.gitkeep` from `app/(app)/`.

Verify: `npm run build` clean. All moved pages still 200.

**PHASE 3 TESTS**: `npm run build` clean + Playwright smoke on:
- `/upload` → 200
- `/dashboard` (with mock session) → renders
- `/results/mock-id` → renders (error state is fine — no real report)

Gate: build clean. Commit.

---

## PHASE 4 — SEO FOUNDATION

**4.1 `app/sitemap.ts`** (Next.js sitemap route):
Exports a `sitemap()` function returning all static routes + dynamic parameter
pages. Static routes: `/`, `/pricing`, `/security`, `/legal/*`, `/upload`,
`/login`, `/signup`, `/how-it-works`. Dynamic: `/parameters/[slug]` for every
entry in the parameter dictionary (read from `lib/pipeline/pii-strip.ts`
`PARAM_ALLOWLIST` — it's already there; derive slugs from canonical names).
`/learn/[category]/[slug]` for all published articles.
Priority: `/` = 1.0, marketing = 0.9, learn/parameters = 0.8, legal = 0.3.
`changeFrequency`: 'weekly' for content, 'monthly' for legal.

**4.2 `app/robots.ts`** (Next.js robots route):
Allow all crawlers on public routes. Disallow: `/api/*`, `/admin/*`,
`/dashboard`, `/family`, `/settings/*`, `/consent`. Allow Googlebot and
well-known AI crawlers (GPTBot, ClaudeBot, PerplexityBot) on all public content.

**4.3 `llms.txt`** at the public root (via `public/llms.txt`):
A simple text file that AI crawlers read:
```
# AI HealthLens
AI HealthLens helps people understand their lab reports in plain language.
This site is informational only — not medical advice.
## Allowed
All public pages: /, /learn/*, /parameters/*, /pricing, /security, /legal/*
## Disallowed
/api/*, /admin/*, /dashboard, /family, /settings/*, /consent
```

**4.4 Default OG image** (`public/og-default.png`):
Create a simple SVG-based OG image and save it as a static file. Design:
warm paper background `#FAF7F2`, product name in Fraunces serif style,
tagline "Understand your lab results in plain language." in Source Sans 3.
Size: 1200×630. Export as PNG. Keep it simple and on-brand — no stock photos.
If SVG→PNG conversion is complex in this environment, create the SVG and
reference it directly (many platforms accept SVG for OG). 

**4.5 Per-page metadata** — add `generateMetadata` to every page that
lacks it. For each page, the metadata should include:
- `title`: page-specific title + ` | {brand}`
- `description`: unique per page, 120–155 chars, answer-first
- `openGraph.images`: the default OG image
- `canonical`: absolute URL of the page

Pages needing metadata (read each file first, add only if missing):
- `app/(marketing)/page.tsx` — FROZEN, skip (metadata already in layout)
- `app/(marketing)/pricing/page.tsx` — FROZEN, skip
- `app/login/page.tsx` — add (noindex)
- `app/signup/page.tsx` — add (noindex)
- `app/upload/page.tsx` — add (noindex)

For the learn and parameters pages, metadata is generated dynamically
from the content frontmatter (Phase 5 and 6).

**4.6 Update `app/layout.tsx`** — CANNOT be touched directly (frozen).
Instead, verify it already sets the root metadata (it does from Night 1).
Add any missing defaults via the metadata export — read the file first.
If the root metadata is complete, skip this step.

**PHASE 4 TESTS** (`tests/phase4-seo.test.ts`):

Positive:
- `GET /sitemap.xml` returns 200 with XML content-type
- Sitemap contains `/` entry with priority 1.0
- Sitemap contains at least one `/parameters/` entry
- `GET /robots.txt` returns 200
- robots.txt disallows `/api/`
- robots.txt disallows `/dashboard`
- robots.txt allows `/learn/`
- `GET /llms.txt` returns 200
- Login page metadata has `robots: noindex`

Negative:
- Sitemap does not contain `/dashboard` (private page)
- Sitemap does not contain `/api/` routes
- robots.txt does not block AI crawlers on public content

Edge:
- Sitemap with zero parameter entries still valid XML
- Sitemap handles special characters in URLs correctly

Gate: all green. Build clean. Commit.

---

## PHASE 5 — LEARN CONTENT SYSTEM + FIRST 5 ARTICLES

**5.1 `content/learn/categories.ts`** (TypeScript, not a .md file — Workers rule):
```ts
export const CATEGORIES = {
  'understanding-results': {
    slug: 'understanding-results',
    title: 'Understanding Your Results',
    description: 'What your lab values mean and why they matter.',
  },
  'indian-health': {
    slug: 'indian-health',
    title: 'Health in the Indian Context',
    description: 'Reference ranges, diet, and lifestyle for India.',
  },
  'prepare-for-doctor': {
    slug: 'prepare-for-doctor',
    title: 'Preparing for Your Doctor',
    description: 'Get more from every health consultation.',
  },
} as const;
```

**5.2 Article data as TypeScript** (Workers rule — no MDX filesystem reads):
Create `content/learn/articles.ts` exporting a typed array of articles.
Each article is a TypeScript object with:
```ts
interface Article {
  slug: string;
  category: keyof typeof CATEGORIES;
  title: string;
  description: string;       // 120-155 chars for meta
  keywords: string[];        // primary KW first
  reviewed: boolean;         // false until founder reviews
  publishedAt: string;       // ISO date
  relatedParameters: string[]; // canonical parameter names from PARAM_ALLOWLIST
  content: string;           // the full article as an HTML string
}
```
Content is authored as HTML strings (not MDX/filesystem) so it bundles
into the Workers deployment. This is the same pattern as decision #21
(legal content). Not ideal for authors — but correct for Workers.

**5.3 Article rendering** (`app/learn/[category]/[slug]/page.tsx`):
Server component. Reads from `content/learn/articles.ts`. Static params
generated from the article list. generateMetadata from article frontmatter.

Layout: breadcrumb (Home → Learn → Category → Article title), article
heading (Fraunces h1), metadata line (published date), article body HTML
rendered via `dangerouslySetInnerHTML` (content is trusted, authored in-repo),
"Draft — pending review" amber banner if `reviewed: false`, related parameter
links at the bottom, CTA: "Upload your own report to check these values" →
`/upload`, MedicalDisclaimer at the bottom.

JSON-LD: `Article` schema with author="AI HealthLens Team", publisher,
datePublished, description.

`app/learn/page.tsx` — hub page listing all articles grouped by category.
`app/learn/[category]/page.tsx` — category page listing articles in that category.

**5.4 Write the first 5 articles** in `content/learn/articles.ts`.
Each article must meet the content quality rules: answer-first, question-form
H2s, FAQ block, inline citations `[Source, Year]`, human insight element,
no generic AI content. Set `reviewed: false` on all five.

Article 1: "What does LDL cholesterol mean in your blood test?"
- category: understanding-results
- keywords: ["LDL cholesterol blood test", "what is LDL", "LDL normal range India"]
- relatedParameters: ["LDL Cholesterol"]
- Content covers: what LDL is, why it's measured, Indian vs Western context,
  what high LDL means (informational — not "you have heart disease"),
  questions to ask your doctor. Citations: WHO, AHA, ICMR where available.

Article 2: "Why is Vitamin D low in so many Indians?"
- category: indian-health
- keywords: ["vitamin d deficiency India", "low vitamin D blood test", "vitamin d normal range"]
- relatedParameters: ["Vitamin D (25-OH)"]
- Cover: prevalence in India, why (sun exposure, diet, skin tone), what
  the ranges mean, what to discuss with your doctor.

Article 3: "Understanding your thyroid test (TSH)"
- category: understanding-results
- keywords: ["TSH blood test what does it mean", "thyroid test normal range", "high TSH low TSH"]
- relatedParameters: ["TSH"]
- Cover: what TSH measures, what high/low means (informational), common
  questions, when to retest.

Article 4: "How to read your blood test report"
- category: understanding-results
- keywords: ["how to read blood test report", "understand lab report India", "blood test results explained"]
- relatedParameters: [] (general article)
- Cover: the structure of a lab report, what reference ranges are, why they
  vary by lab, the key terms (H/L flags, units), what to do next.

Article 5: "5 questions to ask your doctor about your blood test"
- category: prepare-for-doctor
- keywords: ["questions to ask doctor blood test", "prepare for doctor appointment", "blood test results doctor"]
- relatedParameters: [] (general article)
- Cover: 5 specific, actionable questions with explanations of why each
  matters. Answer-first structure. Practical and specific.

**PHASE 5 TESTS** (`tests/phase5-learn.test.ts`):

Positive:
- `GET /learn` returns 200
- `GET /learn/understanding-results` returns 200
- `GET /learn/understanding-results/what-does-ldl-cholesterol-mean` returns 200
- All 5 articles render without throwing
- Each article contains the MedicalDisclaimer
- Each article with `reviewed: false` shows the draft banner
- Each article contains a CTA linking to `/upload`
- Article JSON-LD is valid (has required fields)
- Each article has a unique meta description

Negative:
- `GET /learn/invalid-category/invalid-slug` returns 404 (not-found.tsx)
- Article content does not contain hardcoded brand name (must come from brand.ts)
- `npm run verify:content` still 0/0 (no banned marketing terms in articles)

Edge:
- Article with empty `relatedParameters` renders without errors
- Article with `reviewed: true` does not show the draft banner
- Sitemap includes all 5 article URLs (check sitemap after this phase)

Gate: all green. Build clean. Commit.

---

## PHASE 6 — /parameters PROGRAMMATIC PAGES

These are SEO-driven pages for every parameter in the allowlist. They serve
double duty: SEO traffic magnet AND the link target from result cards.

**6.1 `content/parameters/data.ts`** — parameter page content as TypeScript
(Workers rule). For each of the 21 parameters in `PARAM_ALLOWLIST`
(read `lib/pipeline/pii-strip.ts` for the full list), create a structured
content object:

```ts
interface ParameterPageContent {
  canonical: string;     // must match PARAM_ALLOWLIST canonical exactly
  slug: string;          // URL-safe version of canonical name
  title: string;         // e.g. "LDL Cholesterol — What It Means in Your Blood Test"
  metaDescription: string; // 120-155 chars
  keywords: string[];
  whatItIs: string;      // 2-3 sentences: what this parameter measures
  whyItMatters: string;  // 2-3 sentences: clinical significance
  normalRange: {
    india: string;       // e.g. "Less than 130 mg/dL (ICMR guidance)"
    global: string;      // e.g. "Less than 130 mg/dL (AHA/ACC)"
    note: string;        // e.g. "Ranges may vary by lab equipment and method"
  };
  highMeans: string;     // informational, not diagnostic
  lowMeans: string;      // informational, not diagnostic
  questionsForDoctor: string[];  // 3 specific questions
  relatedArticleSlugs: string[]; // slugs of related articles from Phase 5
  citation: string;      // primary citation for the ranges
}
```

Write content for all 21 parameters. Must meet content quality rules:
factual, cited, informational, not diagnostic.

**6.2 `app/parameters/[slug]/page.tsx`**:
Server component. Static params from `content/parameters/data.ts`.
generateMetadata from the parameter data.

Layout:
- Breadcrumb: Home → Parameters → Parameter name
- H1: parameter title (Fraunces)
- "What it is" section
- "Why it matters" section
- Reference ranges box: India range (labeled ICMR) + Global range (labeled AHA/WHO)
  with the "ranges vary by lab" note prominently displayed
- "What high/low values may suggest" — informational, ends with "discuss
  with your doctor"
- "Questions to ask your doctor" — the 3 specific questions as a list
- Related articles section (if any)
- CTA: "Upload your report to check your {parameter name}" → `/upload`
- MedicalDisclaimer at the bottom
- JSON-LD: `MedicalWebPage` schema

`app/parameters/page.tsx` — index page listing all 21 parameters
grouped by category (CBC, lipid, thyroid, etc.).

**PHASE 6 TESTS** (`tests/phase6-parameters.test.ts`):

Positive:
- `GET /parameters` returns 200
- `GET /parameters/hemoglobin` returns 200
- `GET /parameters/ldl-cholesterol` returns 200
- All 21 parameter pages render without throwing (test a sample of 5)
- Each page contains MedicalDisclaimer
- Each page contains a CTA linking to `/upload`
- Each page has JSON-LD with `@type: "MedicalWebPage"`
- Each page has a unique meta description
- Sitemap includes all 21 parameter URLs

Negative:
- `GET /parameters/invalid-parameter` returns 404
- Parameter pages do not contain diagnostic language (verify:content runs
  across /parameters — grep for banned terms)
- No parameter page hardcodes the brand name

Edge:
- Parameter with no related articles renders without errors
- Parameter with special characters in canonical name (e.g. "ALT (SGPT)")
  generates a clean URL slug ("alt-sgpt")

Gate: all green. Build clean. Commit.

---

## PHASE 7 — INTERLINKING SYSTEM

The interlinking connects results → articles → upload, forming the content
flywheel described in our architecture decisions.

**7.1 `lib/results/article-links.ts`**:
```ts
interface ArticleLink {
  slug: string;
  category: string;
  title: string;
  relatedParameters: string[];
}

// Returns articles relevant to the given parameter name + flag direction
// "direction" is "high" | "low" | "general"
// Returns at most 2 articles, ordered by relevance
export function getArticlesForParameter(
  canonicalName: string,
  flag: Flag
): ArticleLink[]
```

Logic: match on `relatedParameters` containing `canonicalName`. Then
filter by `direction` if the article has directional content (e.g. an
article about "low Vitamin D" is more relevant when flag is `low`).
Return at most 2. Never returns articles for `normal` flags — no links
when everything is fine (keeps the page calm).

Links carry ZERO user or report identifiers — just the article URL.

**7.2 Update results page** to use the interlinking:
Read `app/(app)/results/[id]/page.tsx`. For each non-normal parameter card,
show a link at the bottom of the card: "Learn about {parameter name} →"
linking to `/parameters/{slug}`. Additionally, after the parameter cards,
show a "Related reading" section with up to 3 article links from
`getArticlesForParameter`. Surgical edit only — preserve all existing content.

**7.3 Update parameter pages** to link back to the upload tool:
Already has a CTA (built in Phase 6). Also add: "Related: check your
{parameter name} by uploading a report" as a contextual link within the
content, not just in the CTA section.

**7.4 `lib/results/parameter-page-links.ts`**:
Maps a canonical parameter name to its `/parameters/[slug]` URL.
```ts
export function getParameterPageUrl(canonicalName: string): string | null
```
Returns null if no parameter page exists for this name (future parameters
not yet in the data). The results page uses this to build card-level links.

**PHASE 7 TESTS** (`tests/phase7-linking.test.ts`):

Positive:
- `getArticlesForParameter("LDL Cholesterol", "borderline_high")` returns
  the LDL article
- `getArticlesForParameter("Vitamin D (25-OH)", "low")` returns the
  Vitamin D article
- `getParameterPageUrl("Hemoglobin")` returns `/parameters/hemoglobin`
- `getParameterPageUrl("LDL Cholesterol")` returns `/parameters/ldl-cholesterol`
- Results page: non-normal parameter cards contain a "Learn about..." link
- Results page: "Related reading" section present when there are non-normal flags
- Article links contain no query parameters (no user identifiers)

Negative:
- `getArticlesForParameter("Hemoglobin", "normal")` returns empty array
  (no links for normal values)
- `getParameterPageUrl("Unknown Parameter")` returns null
- `getArticlesForParameter("Unknown", "high")` returns empty array (no crash)

Edge:
- `getArticlesForParameter` with a critical flag returns articles (critical
  values still benefit from educational context, in addition to the urgent callout)
- A parameter with no related articles → parameter card still links to the
  /parameters page but no article links shown

Gate: all green. Build clean. Commit.

---

## PHASE 8 — ADMIN DICTIONARY UI (basic)

A simple internal tool for verifying parameter ranges and reviewing
unmatched parameter names from uploaded reports.

**8.1 `app/admin/layout.tsx`**:
Admin-only layout. Checks if the current user is an admin (for now: checks
if `profiles.plan = 'admin'` — a simple flag we can set manually in Studio).
If not admin: 403 page. Renders a simple sidebar nav:
- Dictionary (`/admin/dictionary`)
- Ranges (`/admin/ranges`)
- Review Queue (`/admin/queue`)

**8.2 `app/admin/dictionary/page.tsx`**:
Lists all entries in the `parameters` table (from Supabase).
Shows: canonical name, category, unit, verified status, synonym count.
Filter by: verified / unverified / category.
Each row has a "Verify" toggle (sets `verified = true`) and an "Edit" link.
Unverified parameters highlighted in amber (they fall back to lab-printed range).

**8.3 `app/admin/ranges/page.tsx`**:
Lists `reference_ranges` joined with `parameters`.
Shows: parameter name, source (ICMR/WHO/AHA), sex, age range, low, high,
critical bounds, citation, verified status.
Filter by: parameter, source, verified.
"Verify" toggle per row. Citation shown as a link (opens in new tab).

**8.4 `app/admin/queue/page.tsx`**:
Placeholder for the "unmatched parameter names from real reports" queue.
Shows: "No unmatched parameters yet — this queue populates once real reports
are processed." with a note that it activates in Day 3.
This is intentionally minimal — the real queue logic arrives with the pipeline.

**PHASE 8 TESTS** (`tests/phase8-admin.test.ts`):

Positive:
- `GET /admin/dictionary` with admin session → 200
- Admin dictionary page renders the parameter list
- Admin ranges page renders the ranges list

Negative:
- `GET /admin/dictionary` without session → redirected to login
- `GET /admin/dictionary` with non-admin session → 403 page

Edge:
- Admin pages with empty parameter table → render "No parameters yet" state
- Middleware correctly catches /admin/* routes for auth (check middleware.ts)

Gate: all green. Commit.

---

## PHASE 9 — /how-it-works STANDALONE PAGE

The nav "How it works" anchor (`/#how-it-works`) works on the homepage.
But for users who arrive directly or share the link, a standalone page is better.

**9.1 `app/how-it-works/page.tsx`**:
Full standalone explanation page. More detailed than the homepage section.

Sections:
1. "What AI HealthLens does" — 3 paragraphs: reads the report, checks
   against your lab's own ranges, explains in plain language
2. "What we don't do" — explicitly informational: not a diagnosis, not a
   replacement for a doctor, not a screening tool
3. "How your data is protected" — the 3 trust pillars: deleted-in-seconds
   (with vault opt-in), name never reaches AI, never sold. Links to /security.
4. "The process, step by step" — expanded from the 3-step homepage section
   with more detail (7–8 steps from upload to results)
5. "Who it's for" — people who receive lab reports and want to understand
   them; anyone tracking their health over time; people who want better
   questions for their doctor
6. "Who it's NOT for" — not a diagnostic service, not for emergencies
   (clear: "If you think you may be having a medical emergency, call emergency
   services immediately")
7. FAQ (5 questions, answer-first)
8. CTA: "Analyze your first report (free)" → /upload
9. MedicalDisclaimer (full variant)

JSON-LD: FAQPage schema from the FAQ section.
Metadata: noindex=false (this page should be indexed).

**Update `SiteHeader`** — the "How it works" link should go to
`/how-it-works` as the primary destination (not just `/#how-it-works`).
Surgical edit to `components/SiteHeader.tsx`. Read it first.

**PHASE 9 TESTS** (Playwright `e2e/how-it-works.spec.ts`):
- `/how-it-works` returns 200 on mobile and desktop viewports
- Page contains MedicalDisclaimer
- Page contains "not a diagnostic" or equivalent negative positioning
- Page contains the emergency services notice
- Page contains a CTA linking to `/upload`
- Nav "How it works" link goes to `/how-it-works`
- JSON-LD contains FAQPage type

Gate: all green. Commit.

---

## PHASE 10 — FULL SWEEP, UPDATE DOCS, DEPLOY

**10.1** Run the complete test sequence. Fix any regression. Rerun until
simultaneously green:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii
npm run verify:content
npm run verify:rls
npm run test:e2e
npm run build
```

`verify:pii` must still show 22/22 + canary. `verify:content` must show
0/0 banned terms across ALL pages including all new content.

**10.2** Cross-linking audit — manually verify these flows work:
- Homepage "How it works" CTA anchor → check #how-it-works section exists
- Nav "How it works" → `/how-it-works`
- Results non-normal card → parameter page link present
- Results "Related reading" → article links present
- Article → `/upload` CTA present
- Parameter page → `/upload` CTA present
- `/learn` hub → article links present
- `/parameters` index → parameter page links present
- Sitemap → includes /learn, /parameters, /how-it-works

**10.3** Update `PROJECT_CONTEXT.md`:
- Day 3 pages architectural decisions: field encryption, auth completeness,
  /app route group, SEO foundation, content system (TypeScript bundles —
  no filesystem reads), interlinking system, admin dictionary UI
- New numbered lessons from any real failures today
- Updated runbook (new pages, new env var `FIELD_ENCRYPTION_KEY`)
- Updated open items (mark completed ones done, add any new ones)

**10.4** Update `.dev.vars.example` — add `FIELD_ENCRYPTION_KEY=` (empty).

**10.5** Deploy:
```bash
npm run cf:build && npm run cf:deploy
```
Verify on the deployed URL:
- `/` → 200 ✓
- `/learn` → 200
- `/learn/understanding-results/what-does-ldl-cholesterol-mean` → 200
- `/parameters` → 200
- `/parameters/hemoglobin` → 200
- `/how-it-works` → 200
- `/sitemap.xml` → 200 (valid XML)
- `/robots.txt` → 200
- `/legal/terms` → 200 (confirm still working)

**10.6** Write `DAY3_PAGES_REPORT.md` at repo root:

```
# AI HealthLens — Day 3 Pages Report

Deployed: https://aihealthlens.usdvisionai.workers.dev

## Phases
| Phase | Built | Tests | Result |
...

## Test summary
- Vitest: n/n
- verify:pii: 22/22 + canary (unchanged)
- verify:content: 0/0
- verify:rls: 7/7 (unchanged)
- Playwright: n/n
- Build: clean (n routes)

## Content published
- 5 articles (all reviewed: false — awaiting founder review)
- 21 parameter pages
- 1 /how-it-works page

## Founder review queue
Articles that need review before being marked reviewed: true:
1. /learn/understanding-results/what-does-ldl-cholesterol-mean
2. /learn/indian-health/why-is-vitamin-d-low-in-indians
3. /learn/understanding-results/understanding-your-thyroid-test-tsh
4. /learn/understanding-results/how-to-read-your-blood-test-report
5. /learn/prepare-for-doctor/5-questions-to-ask-your-doctor

## Open items for Day 4 (core pipeline)
- Document AI OCR + extraction (needs service account JSON key)
- Real Gemini analysis prompt (replaces mock)
- Replace mock completion in processing screen
- Replace fixtures/mock-report on results page with analyses table
- Wire analysis-ready + report-saved emails
- Field encryption wire-up in pipeline write path
```

**10.7** Final commit and push. Print the report as last output.

---

## LAUNCH COMMAND

```bash
cd ~/Development/ai-healthlens
caffeinate -is claude --dangerously-skip-permissions
```

Then paste:
```
Read prompts/DAY3_PAGES.md carefully and execute it completely,
starting from PHASE 0 through PHASE 10. Do not ask for approval.
```
