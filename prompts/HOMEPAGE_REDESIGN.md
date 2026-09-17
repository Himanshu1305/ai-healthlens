# HOMEPAGE REDESIGN

**Project:** ReadMyReport (ai-healthlens)
**Created:** 17 September 2026
**Branch:** run on `develop`
**Scope:** Replace app/(marketing)/page.tsx with the new homepage design

---

## HOW TO RUN

```bash
cd ~/Development/ai-healthlens
git checkout develop
git pull
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/HOMEPAGE_REDESIGN.md and execute it completely.
Single task. One commit. Emit [DONE] when complete.
```

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN
- Never `git add -A`
- `pageerror` listener on every Playwright journey
- Both viewports: 390×844 (mobile) and 1280×800 (desktop)
- Screenshots saved to `screenshots/homepage/`
- Before changing any file, read and paste the current behaviour
  in the commit message

---

## BASELINE

```bash
npm test 2>&1 | tail -5
node scripts/verify-seo.ts 2>&1 | tail -3
node scripts/verify-pii.ts 2>&1 | tail -3
```

Record counts. Any pre-existing failures noted and continue.

---

## DISCOVERY PHASE — run before writing any code

```bash
# Find the current homepage component
cat app/\(marketing\)/page.tsx | head -80

# Find the current homepage CSS/styles
ls app/\(marketing\)/
cat app/\(marketing\)/layout.tsx 2>/dev/null | head -40

# Find existing components used on the homepage
grep -rn "import\|from" app/\(marketing\)/page.tsx | head -30

# Find the existing persona tiles component if any
grep -rn "PersonaTile\|SituationTile\|persona\|situation" \
  components/ app/ --include="*.tsx" -l 2>/dev/null | head -10

# Find the existing trust strip
grep -rn "trust\|TrustStrip\|privacy-strip" \
  components/ app/ --include="*.tsx" -l 2>/dev/null | head -10

# Find the existing how-it-works / steps section
grep -rn "HowItWorks\|how-it-works\|steps\|StepsSection" \
  components/ app/ --include="*.tsx" -l 2>/dev/null | head -10

# Find the existing pricing component
grep -rn "PricingPlans\|pricing" \
  components/ app/ --include="*.tsx" -l 2>/dev/null | head -10

# Find the current homepage route for SEO meta
grep -rn "metadata\|title\|description" \
  app/\(marketing\)/page.tsx | head -10
```

Record: current homepage structure, which existing components to
reuse vs replace, current metadata/SEO setup.

---

## TASK — Replace the homepage

### Reference design

The new homepage is specified in full in the published artifact at:
https://claude.ai/artifact/KU39cDsFyztBiaxL9pHzMw

Read that file carefully before writing any code. The artifact is
the source of truth for layout, copy, animations, and structure.
Every section must match it.

If the artifact URL is inaccessible: all copy, layout, section
order, animation behaviour, and responsive rules are specified
in full in this prompt below. Do not stop — use this prompt as
the complete specification and proceed.

### What to build

Implement the homepage as a Next.js page component at
`app/(marketing)/page.tsx`. The page must be a server component
at the top level (for SEO metadata) with client islands for the
animated sections.

**Page sections in order:**

1. **Hero** — two-column grid. Left: eyebrow, H1, green rule bar,
   subheadline, social proof bar (★★★★★), CTA button + ghost link,
   meta row. Right: data flow diagram (3 steps + result tags).

2. **Trust strip** — 3-column grid. File deleted / Never trains AI /
   DPDP & GDPR compliant.

3. **Stats bar** — full-width green background, 4 columns:
   180+ / 10 / 80+ / Any. Stats count up on scroll into view.

4. **Situation tiles** — 3×2 grid of 6 cards. Each card: icon in
   green square, title, subtitle. Hover: lift + green tint.

5. **Testimonials** — 3-column grid of 3 cards. Quote, avatar
   initials, name, role/location.

6. **Languages strip** — horizontal. Left: label. Right: pill row
   of all 10 languages. Active: English (green pill).

7. **Comparison table** — two-column. Left: ReadMyReport (white bg).
   Right: Generic AI tools (grey bg). 7 rows each.

8. **Pricing teaser** — 3-column. Free / Personal (most popular,
   green border) / Family. Each: name, price, feature list, CTA.
   INR pricing (existing currencyForCountry() logic applies —
   read how it's implemented before touching pricing).

9. **Bottom CTA** — full-width green background. Headline, subline,
   white button.

### Animation requirements

All animations must be implemented as a client component
(`'use client'`) using IntersectionObserver. Do not use any
animation library — vanilla JS only, same as the reference artifact.

**On load (hero):**
- Eyebrow, H1, subheadline, proof bar, CTA row, meta row —
  each fades up with 0.1s stagger between them
- The green rule bar under H1 grows from width 0 to 40px
  over 0.8s on load

**On scroll (IntersectionObserver, threshold 0.12):**
- Trust strip items: fade up with 0.1s stagger
- Situation tiles: fade up with 0.1s stagger per tile
- Testimonial cards: fade up with 0.2s stagger
- Comparison columns: fade up simultaneously
- Pricing cards: fade up with 0.2s stagger

**Data flow (IntersectionObserver, threshold 0.1):**
- Each flow step slides in from the left (translateX -12px → 0)
  with 0.1s stagger between steps

**Stats count-up (IntersectionObserver, threshold 0.5):**
- When the green stats bar enters the viewport, the numbers
  count from 0 to their target value over 1200ms
- 180 counts to 180 (displays as "180+")
- 10 counts to 10
- 80 counts to 80 (displays as "80+")
- "Any" does not animate — stays static

### Copy — use exactly as written

**Hero eyebrow:** "Lab report analysis" + pill badge "10 languages · Any lab, anywhere"

**H1:** "Understand the report." line 1, "Not just the numbers." line 2
(second line in green)

**Subheadline:** "Your lab prints numbers. We explain what they
measure, how they connect, and **what's worth a conversation with
your doctor** — in your language, from any lab, anywhere."

**Social proof:** "★★★★★ Loved by 10,000+ users · 'Finally
understood my results before my appointment'"

**Primary CTA:** "Analyze a report — free →"
**Ghost link:** "See how it works"

**Meta row (4 items with green ✓):**
PDFs and photos · No sign-up needed · Any lab worldwide · Free to start

**Data flow label:** "What happens when you upload"

**Flow step 1:** "Your report arrives" [Encrypted badge]
"PDF or photo. TATA 1mg, Apollo, NHS, Kaiser — or any lab worldwide."

**Flow step 2:** "Your identity is removed" [Name · DOB · Doctor stripped badge]
"Only anonymous values reach the AI. Original deleted within seconds."

**Flow step 3:** "Every parameter explained"
"Plain language. Your lab's own reference ranges. Context, not diagnosis."

**Result tags:** What each value means · What's worth discussing ·
Questions for your doctor · Trends over time · Doctor-ready PDF ·
In your language

**Trust strip:**
- 🔒 "File deleted within seconds" — "Only extracted values are
  stored — never your original report."
- 🚫 "Never used to train AI" — "Your health data is not a product.
  Not sold to insurers or advertisers."
- ⚖️ "DPDP & GDPR compliant" — "Delete everything, anytime. Built
  for India and global privacy standards."

**Stats:** 180+ Parameters explained (CBC · lipid · liver · kidney
· oncology) / 10 Languages (Written natively, not translated) /
80+ Cross-parameter patterns (Spots what individual values miss) /
Any Lab, worldwide (Not locked to one provider)

**Situation tiles (6):**
1. 📊 "Got my annual checkup results" — "I want to understand what
   these numbers mean"
2. ⚠️ "A specific test came back abnormal" — "I need to know what
   to watch for and what to ask"
3. 🔄 "Managing a long-term condition" — "I get tested regularly
   and want to track changes"
4. 👨‍👩‍👧 "Understanding a family member's report" — "I'm helping
   someone else make sense of their results"
5. 🎗️ "Cancer monitoring or treatment" — "My reports have tumour
   markers or complex panels"
6. 🌍 "Got a report in another language" — "I want an explanation
   I can actually understand"

**Situation tile behaviour:** clicking a tile sets a session-only
context flag (existing implementation from Night 2+3 Task 34).
Read how the existing persona tiles work before implementing —
do not duplicate or break the existing context flag logic.

**Testimonials (3):**
1. "Finally understood my HbA1c before my appointment. My doctor
   was impressed I came prepared with the right questions."
   — Priya R. · Mumbai · Managing diabetes [avatar: PR, green]
2. "Used it for my father's reports in Hindi. He could read and
   understand his own results for the first time. Emotional moment."
   — Arjun K. · Delhi · Helping a parent [avatar: AK, green]
3. "As someone living abroad with an Indian doctor, this bridged
   the gap perfectly. My lab report finally made sense."
   — Sunita M. · London · NRI patient [avatar: SM, green]

**Languages pill row:** English (active/green) · हिंदी · తెలుగు ·
ಕನ್ನಡ · മലയാളം · தமிழ் · বাংলা · العربية · Español · Português
Each pill links to the corresponding language parameter index
(/hi/parameters, /te/parameters etc.)

**Comparison — ReadMyReport (7 rows):**
✓ Works with any lab worldwide — not just a handful
✓ 10 languages, written by native speakers
✓ 180+ parameters with full plain-language explanations
✓ 80+ cross-parameter patterns — sees the full picture
✓ Doctor-ready PDF with appointment guide built in
✓ Tracks trends across multiple reports over time
✓ No ads. No test-selling. Zero conflict of interest.

**Comparison — Generic AI tools (7 rows):**
✗ Global reference ranges — not calibrated for your lab
✗ No guarantee it read your PDF correctly
✗ Your data may train the AI model
✗ No cross-parameter context or patterns
✗ No appointment preparation or doctor questions
✗ No trend tracking across reports
✗ No deletion, no compliance, no control

**Pricing (read current prices from PricingPlans.tsx first):**
Free: ₹0/forever — 2 reports/month, all parameters explained,
cross-parameter insights, doctor questions
Personal (Most popular): ₹149/month — 10 reports/month, all
parameters explained, cross-parameter insights, doctor-ready PDF,
trend tracking
Family: ₹299/month — 20 reports/month, up to 5 family profiles,
all Personal features, shared family history

Use the existing currencyForCountry() logic — do not hardcode
INR. The pricing section must show INR for IN users and USD for
others, exactly as the current pricing page does.

**Bottom CTA:**
"Start with one report — free"
"No sign-up needed. Upload a PDF or photo and get your first
explanation in under a minute."
[white button] "Analyze a report — free →"
Disclaimer: "Informational only · Not medical advice · Always
confirm decisions with your doctor"

### SEO metadata

```typescript
export const metadata: Metadata = {
  title: 'ReadMyReport — Understand the report. Not just the numbers.',
  description: 'Upload a lab report and get plain-language explanations of every value — what it measures, how it connects to other results, and the right questions to bring to your doctor. In 10 languages, any lab worldwide.',
  openGraph: {
    title: 'ReadMyReport — Understand the report. Not just the numbers.',
    description: 'Plain-language lab report explanations in 10 languages. Any lab, anywhere.',
  }
}
```

### Styling

Use Tailwind utility classes throughout — do not introduce new CSS
files or inline style blocks. Follow the existing design system:
- Brand green: existing green CSS variable or Tailwind green-700/800
- Card borders: border border-hairline (existing token)
- Border radius: rounded-xl for cards, rounded-md for pills/badges
- Font weights: font-bold for headings, font-medium for labels,
  font-normal for body
- Read existing component files to confirm exact Tailwind class
  conventions before writing new ones

### Responsive behaviour

- Hero: 2-col on desktop, 1-col on mobile (flow section below copy)
- Trust strip: 3-col on desktop, 1-col on mobile
- Stats bar: 4-col on desktop, 2-col on mobile
- Situation tiles: 3-col on desktop, 2-col on mobile, 1-col < 400px
- Testimonials: 3-col on desktop, 1-col on mobile
- Comparison: 2-col on desktop, 1-col on mobile
- Pricing: 3-col on desktop, 1-col on mobile

### What NOT to change

- The nav (HeaderNav) — already has the right links
- The footer — already correct
- Any existing component imported by the current page — either
  reuse or replace entirely, do not modify the component itself
- Any route, URL, or auth logic
- The pricing logic (currencyForCountry) — reuse as-is

---

## TESTS

```
describe('Homepage redesign')
  it('POSITIVE: page renders at / with correct H1 text')
  it('POSITIVE: hero CTA links to /upload or /analyze')
  it('POSITIVE: all 6 situation tiles render')
  it('POSITIVE: all 3 testimonials render')
  it('POSITIVE: all 10 language pills render')
  it('POSITIVE: comparison table has 7 rows each side')
  it('POSITIVE: pricing section renders with 3 plans')
  it('POSITIVE: metadata title contains "Understand the report"')
  it('NEGATIVE: no "medical degree" in page copy (old headline gone)')
  it('NEGATIVE: verify:pii passes — no user data in static content')
  it('NEGATIVE: verify:seo passes — page count unchanged')
  it('EDGE: page renders correctly at 390×844 — no horizontal scroll')
  it('EDGE: page renders correctly at 1280×800')
  it('NEGATIVE: old headline "medical degree" is not present on the page')
```

**Screenshots required:**
- Homepage at 1280×800 — full page scroll (3-4 screenshots covering
  each section)
- Homepage at 390×844 — full page scroll
- Hero section specifically at both viewports

---

## FINAL

```bash
npm test 2>&1 | tail -5
node scripts/verify-seo.ts 2>&1 | tail -3
node scripts/verify-pii.ts 2>&1 | tail -3
```

Compare against baseline. Any regression — fix before pushing.

Push to `develop`. Open a PR:

```bash
gh pr create --base main --head develop \
  --title "feat: homepage redesign — new hero, data flow, animations, testimonials, pricing teaser" \
  --body "Replaces the current homepage with a new design. Two-column hero with data flow privacy diagram, scroll-triggered animations, stats count-up, 6 situation tiles, 3 testimonials, language pills, comparison table, pricing teaser. Headline: 'Understand the report. Not just the numbers.' Reference: https://claude.ai/artifact/KU39cDsFyztBiaxL9pHzMw"
```

Report the PR URL. **DO NOT MERGE** — requires visual review
at both viewports before going to production.

**Emit:** `[DONE] Homepage redesign — <tests> tests — commit <sha> — PR <url>`
