# ReadMyReport — Navigation Restructure, Mega Menu, and /meera Polish

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## THE DECISIONS — FINAL, NOT OPEN FOR DEBATE

**N1. "Health Library" → "Explore".** Label only — nothing else about
that section changes. Same pages, same structure, just the nav label.

**N2. Remove from nav, add to footer if not already there:**
- How it works
- Security

**N3. Parameters gets a two-level mega menu on desktop, accordion on
mobile.** Level 1: hover Parameters → see panels (CBC, Lipid Profile,
Liver Function, Kidney Function, etc.). Level 2: hover a panel →
see its individual parameters. Clicking a panel → opens the panel
page. Clicking a parameter → opens the parameter page.

On mobile (hamburger): tap Parameters → accordion of panels → tap a
panel → list of its parameters. No hover on mobile.

**N4. Pricing becomes a dropdown with two items:**
- Plans → `/pricing`
- Compare free vs Pro → `/compare`

**N5. `/compare` and `/pricing` clearly separated:**
- `/pricing` → price cards and FAQ only, one link: "Compare all
  features →" to `/compare`
- `/compare` → feature comparison table only, one link: "See pricing
  →" to `/pricing`
- Remove any feature comparison from `/pricing` that isn't already
  removed

**N6. `/meera` page changes:**
- Tighten all padding and spacing — no wasted vertical space
- Pro callout moves to the hero — users must know it's Pro-only
  before scrolling
- Hero image: a small, clean SVG illustration of an AI agent —
  not a robot, not a chatbot bubble, something warm and abstract
  suggesting intelligence and conversation
- Bottom image: a more detailed SVG illustration showing a human
  looking at their lab report and having a conversation — real,
  warm, not clinical
- Fix the confusing free-tier copy (N8)

**N7. The mega menu is desktop-only. Mobile gets an accordion.** The
research is clear: wide panels crowd small screens. Mobile-first
means the accordion is not a fallback — it is the primary mobile
pattern.

**N8. Fix the confusing /meera copy.** Current:
> *"Meera is a Pro feature. Your first two reports are free — upgrade
> to ask Meera about them."*

This implies Meera is available on the free tier since free includes
two reports. Replace with:

> **Meera is available on the Pro plan.**
>
> Your first two reports are free to upload and read. To ask Meera
> about your results, upgrade to Pro.
>
> [See Pro plans →]

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — the design
system, S1–S8, frozen-file rules, and all lessons. Then read
`OVERNIGHT_REPORT.md`, `RANGES_REPORT.md`. Then read:
`components/SiteHeader.tsx` and every nav component,
`app/(marketing)/meera/page.tsx`,
`app/(marketing)/pricing/page.tsx`,
`app/compare/page.tsx`,
`content/parameters/panels.ts` — the panel definitions,
`content/parameters/data.ts` — the individual parameters and their
panel assignments,
`app/globals.css` — the `@theme` block,
`locales/en.json`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the
real root cause, fix the cause, rerun that gate. After five genuine
attempts on one failure, log it in `PROJECT_CONTEXT.md` and continue.
Never delete a failing test. Never weaken an assertion. Never skip a
test.

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`. `verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css`. Never create
`tailwind.config.ts`. **Inter banned.**

**Design system:** botanical-green `#0F6E56`, paper background
`#FAF9F5`, ink text `#2C2C2A`, Fraunces headings, Source Sans 3
body. **Red only for critical medical values — never in navigation.**
Mobile-first, 44px touch targets minimum, no horizontal scroll at
390px.

---

## ⛔ ABSOLUTE RULES

**A1. The nav must not break at 390px.** This is the most common
failure mode. The mega menu is desktop-only. On mobile, every nav
item fits within the viewport when the hamburger is open.

**A2. 44px minimum touch targets on every nav item.** A parameter
name in the mega menu that is only 20px tall is not accessible and
will be mis-tapped constantly.

**A3. The mega menu must close on outside click and on Escape.**
A menu that traps focus or requires a precise hit on a close button
is a usability failure.

**A4. The accordion on mobile must persist its open state through
a re-render.** If a user opens the CBC panel and the component
re-renders, the panel stays open.

**A5. SVG illustrations must be original.** No copy of any existing
illustration style that could raise copyright issues. Simple, clean,
abstract. State the design approach before drawing.

**A6. Pricing prices still come from `amountFor()`.** Do not
hardcode any amount on the pricing dropdown.

**A7. The "How it works" and "Security" pages still exist and are
reachable from the footer.** They are removed from the nav, not
from the site.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence applies in full.** `toBeVisible()` on every
meaningful assertion. DOM presence is not sufficient.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

### Journey specs — mandatory

**`e2e/nav-desktop-journey.spec.ts`** at **1280×800 only** —
pageerror listener from step 1:
1. Open homepage — assert "Explore" is `toBeVisible()` in nav
2. Assert "Health Library" does **not** appear anywhere in the nav
3. Hover "Parameters" — assert the panel list appears
4. **Iterate all panels with `.all()`** — assert each is
   `toBeVisible()`
5. Hover "Lipid Profile" panel — assert individual parameters
   appear including "LDL Cholesterol"
6. Click "LDL Cholesterol" — assert `/parameters/ldl-cholesterol`
   loads
7. Navigate back — assert the nav still renders correctly
8. Hover "Pricing" — assert "Plans" and "Compare free vs Pro" are
   both `toBeVisible()`
9. Click "Compare free vs Pro" — assert `/compare` loads with the
   feature table visible
10. Assert `/compare` has **no pricing cards** (N5)
11. Assert "How it works" is **not** in the nav
12. Assert "Security" is **not** in the nav
13. **Sign out** — assert the mega menu still opens for
    signed-out users (Parameters is a public content nav)
14. `page.reload()` — assert nav renders correctly
15. **Assert the parameter list within the mega menu scrolls
    within its container** — if a panel has many parameters,
    they must not overflow the viewport or require page scroll
16. Zero console errors and pageerrors

**`e2e/nav-mobile-journey.spec.ts`** at **390×844 only** —
pageerror listener from step 1:
1. Open homepage — assert hamburger is `toBeVisible()`
2. **Assert no horizontal scroll on the homepage**
3. Open the hamburger — assert the mobile nav opens
4. Tap "Parameters" — assert the panel accordion expands
5. **Iterate all panels with `.all()`** — assert each is
   `toBeVisible()`
6. Tap "Lipid Profile" — assert its parameters appear
7. Tap "LDL Cholesterol" — assert `/parameters/ldl-cholesterol`
   loads
8. Assert the accordion does not use hover — tap is the interaction
9. Open `/meera` — assert the Pro callout is `toBeVisible()` **in
   the hero**, before any scroll
10. Assert "Meera is a Pro feature" copy does **not** imply free
    availability
11. Assert **no horizontal scroll at 390px** on any page visited
12. Zero console errors and pageerrors

**`e2e/nav-meera-journey.spec.ts`** at both viewports —
pageerror listener from step 1:
1. Navigate to `/meera` **by clicking** from the nav
2. Assert the hero SVG illustration is `toBeVisible()`
3. Assert the Pro callout is in the hero — `toBeVisible()` without
   scrolling at both viewports
4. Assert the corrected copy is visible — "Meera is available on
   the Pro plan" (N8)
5. Assert the old confusing copy does **not** appear
6. Assert the bottom SVG illustration is `toBeVisible()`
7. Sign in as a free fixture — assert the upsell renders correctly
8. Sign in as a Pro fixture — assert the agent interface renders
9. `page.reload()` — assert correct state persists
10. Zero console errors and pageerrors

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7,
full vitest, `site-coverage` 0 orphans, `mobile-density` within
budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, FOODS commits present. **If a session is running, STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-nav && git push origin pre-nav
```
Revert:
```bash
git reset --hard pre-nav
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: horizontal scroll
at 390px; the mega menu breaking a parameter page; the accordion
failing to close; `verify:seo` below 100%.

---

## PHASE 0 — PRE-FLIGHT AND INVENTORY

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```

**0.4 Inventory — paste the output of each:**

```bash
# Current nav items
grep -n "nav\|Nav\|href" components/SiteHeader.tsx | head -40

# All panels and their parameter counts
node -e "
const panels = require('./content/parameters/panels.ts');
Object.entries(panels).forEach(([k,v]) =>
  console.log(k, v.parameters?.length || 0, 'parameters'));
" 2>/dev/null || grep -c "panel" content/parameters/panels.ts

# Footer links — confirm How it works and Security are present
grep -n "how-it-works\|security" components/Footer.tsx 2>/dev/null | head -10
```

**This tells you what's in the nav now, how many parameters per
panel, and whether footer links need adding.**

**0.5** Tag: `git tag pre-nav && git push origin pre-nav`

Commit: "nav: pre-flight inventory".

---

## PHASE 1 — NAV LABEL AND ITEM CHANGES (N1, N2, N4)

**1.1** Rename "Health Library" to "Explore" — label only, no
structural change.

**1.2** Remove "How it works" and "Security" from the nav. **Confirm
they are already in the footer** (from Phase 0.4). If not, add them
before removing from nav.

**1.3** Add the Pricing dropdown (N4):
- Plans → `/pricing`
- Compare free vs Pro → `/compare`

The dropdown trigger is "Pricing". The two items are clearly labelled.
**The founding window close date appears as a badge or note on the
Plans item**, not hardcoded text — derive it from the same constant
checkout uses.

**PHASE 1 TESTS** (`tests/nav-structure.test.ts`):

Positive: "Explore" appears in the nav; "Pricing" has a dropdown
with two items; the footer contains "How it works" and "Security".

Negative — critical: "Health Library" does not appear (assert by
grep on the rendered HTML and on `locales/en.json`); "How it works"
is not a top-level nav item; "Security" is not a top-level nav item.

Edge: a signed-out user sees the same Pricing dropdown; a signed-in
user sees the same Pricing dropdown; the founding badge uses the
correct date from constants.

Gate: 3-part standard. Commit: "feat: Explore label, Pricing
dropdown, How it works and Security moved to footer".

---

## PHASE 2 — THE PARAMETERS MEGA MENU (N3, N7)

**2.1** Read `content/parameters/panels.ts` and `data.ts` in full.
**List every panel and its parameters** in the report — this is the
data that drives the menu and it must be complete.

**2.2 Desktop mega menu** — triggered by hover on "Parameters":

```
Parameters (hover)
├── CBC / Haematology
│   ├── Haemoglobin        → /parameters/hemoglobin
│   ├── WBC Count          → /parameters/wbc
│   └── ...
├── Lipid Profile
│   ├── Total Cholesterol  → /parameters/total-cholesterol
│   ├── LDL Cholesterol    → /parameters/ldl-cholesterol
│   └── ...
├── Liver Function (LFT)
│   └── ...
└── [all other panels]
```

**Visual design:**
- Two columns minimum — panels on the left, parameters on the right
- Panel names in Fraunces, botanical green on hover
- Parameter names in Source Sans 3, ink colour
- The currently-hovered panel is visually highlighted
- A "View all parameters →" link at the bottom right

**Accessibility:**
- `role="navigation"` and `aria-label="Parameters menu"`
- Arrow key navigation between panels
- Escape closes the menu
- Focus returns to the trigger on close (A3)

**2.3 Mobile accordion** — the hamburger opens a full-screen nav.
"Parameters" is a tappable accordion item:

```
Parameters ▾
  CBC / Haematology ▾
    Haemoglobin
    WBC Count
    ...
  Lipid Profile ▾
    Total Cholesterol
    LDL Cholesterol
    ...
```

- 44px minimum height per item (A2)
- Smooth open/close animation
- Only one panel open at a time (closing the previous when a new
  one opens) — reduces cognitive load
- State persists through re-renders (A4)

**2.4 Performance.** The menu renders from `content/parameters/` at
build time — no runtime fetch. A parameters menu that adds a network
request to every page load is a performance regression.

**PHASE 2 TESTS** (`tests/nav-mega-menu.test.ts`):

Positive: every panel from `panels.ts` appears in the menu; every
parameter appears under its correct panel; clicking a parameter
navigates to the correct URL; the "View all" link works.

Negative — critical: **no parameter appears under the wrong panel**
(assert each parameter against its panel assignment in `data.ts`);
the menu does not appear on mobile (assert at 390px that the
accordion pattern is used instead, never the desktop menu); the menu
closes on Escape (A3); the menu closes on outside click.

Edge: a panel with only one parameter renders correctly; a parameter
with a very long name wraps rather than overflowing; the menu renders
when the user has 151 parameters available — it must not be slow to
open; a keyboard user can navigate to any parameter without a mouse.

**PHASE 2 PLAYWRIGHT:**

Desktop journey spec steps 3-6 — hover, see panels, hover panel,
see parameters, click, navigate.

Mobile journey spec steps 4-8 — tap, accordion, tap panel, see
parameters, tap parameter, navigate.

Gate: 3-part standard + mobile-density + **no horizontal scroll at
390px** asserted explicitly. Commit: "feat: Parameters mega menu on
desktop, accordion on mobile".

---

## PHASE 3 — /compare AND /pricing SEPARATION (N5)

**3.1** `/pricing` owns: price cards, the founding window countdown,
FAQ, and one link to `/compare`. **Nothing else.** Remove any feature
comparison table if still present.

**3.2** `/compare` owns: the feature comparison table and one link to
`/pricing`. **No pricing cards on this page.** If a user lands on
`/compare` and wants to pay, they click through.

**3.3** Check for duplication: run a diff of the two pages' content
and list what appears on both. **Remove from `/pricing`; keep on
`/compare`.**

**PHASE 3 TESTS:**

Positive: `/pricing` shows price cards and FAQ; `/compare` shows the
feature table; each links to the other.

Negative — critical: **no feature comparison table on `/pricing`**
(assert by checking for the comparison table component in the
rendered HTML); **no pricing cards on `/compare`**; prices on
`/pricing` still come from `amountFor()`, not hardcoded.

Edge: `/pricing` renders at 390px without horizontal scroll; the
founding window date is correct; a non-India visitor sees no INR on
`/pricing`.

Gate: 3-part standard + `verify:seo` 100%. Commit: "fix: /pricing
owns price, /compare owns features — clearly separated".

---

## PHASE 4 — /meera SPACING AND COPY (N6, N8)

**4.1 Tighten the page.** Audit every section for excessive padding.
The goal: a user on a phone sees the Pro callout and the report
selector without scrolling. Specifically:
- Reduce the hero section padding
- Remove any decorative spacer divs
- Tighten the gap between sections
- The CTA should be visible above the fold at 390px

**4.2 Pro callout moves to the hero.** Currently it is lower on the
page. Move it immediately below the tagline — before any feature
list. It should be the second thing a user reads after "Meet Meera."

**4.3 Fix the confusing copy** (N8). Replace the current wording
with the version in the Decisions section above. Assert the old
wording is absent.

**4.4 Add a "Start here" flow** for free users: the page should
clearly direct them: upload a report (free) → upgrade to Pro →
ask Meera. Three steps, visible at a glance.

**PHASE 4 TESTS** (`tests/nav-meera-page.test.ts`):

Positive: the Pro callout is in the hero section; the corrected copy
renders; the three-step flow is visible.

Negative — critical: the old confusing copy does **not** appear
(assert by grep on the rendered HTML and on `locales/en.json`);
the Pro callout does not appear below the fold at 390px (assert by
checking its position relative to the viewport).

Edge: a signed-in free user sees the upsell correctly; a signed-in
Pro user sees the agent interface without the upsell; the copy makes
sense to a first-time visitor with no account.

**PHASE 4 PLAYWRIGHT:** the Meera journey spec — Pro callout visible
without scroll at both viewports.

Gate: 3-part standard + mobile-density. Commit: "fix: /meera Pro
callout in hero, confusing copy fixed, spacing tightened".

---

## PHASE 5 — SVG ILLUSTRATIONS FOR /meera (N6)

**5.1 Hero illustration** — a small, clean SVG of an AI agent.

Design brief:
- Abstract, warm, not a robot
- Suggest intelligence and conversation — perhaps a stylised face or
  a thought bubble with data points
- Botanical green `#0F6E56` as the primary colour, paper `#FAF9F5`
  as background
- Simple enough to read at 80–120px wide
- **No copyright issues** — original, not traced from any existing
  illustration

**State the design approach** before drawing, and explain what it
represents.

**5.2 Bottom illustration** — a more detailed SVG showing a human
interacting with their results.

Design brief:
- A person looking at a phone or tablet showing lab results
- Warm, not clinical — the person should look thoughtful, not anxious
- Same colour palette
- Wider aspect ratio — suitable for a full-width section
- Suggest the idea of understanding and conversation

**5.3 Both illustrations must have meaningful `alt` text.**

**5.4 Both must render correctly at 390px** — the bottom illustration
especially, which may need a different layout at narrow widths.

**PHASE 5 TESTS:**

Positive: both SVGs are `toBeVisible()`; both have non-empty `alt`
text; the hero SVG is visible without scrolling at both viewports.

Negative: neither SVG is a raster image (assert the element is `svg`
or an `img` with a `.svg` src); no image has empty or missing `alt`.

Edge: both render at 390px without overflowing; the bottom
illustration reflows to a narrower shape at mobile widths.

Gate: 3-part standard + mobile-density. Commit: "feat: SVG
illustrations on /meera".

---

## PHASE 6 — DOWNSTREAM SWEEP

**6.1** `site-coverage` — no orphans. The pages removed from the nav
(How it works, Security) are still reachable from the footer.

**Confirm they return 200 after the nav change:**
```bash
for p in /how-it-works /security /compare /pricing /meera; do
  printf "%-20s " "$p"
  curl -o /dev/null -sw "%{http_code}
" "https://readmyreport.com$p"
done
```
All must return 200. A page removed from the nav that also loses
its route is an orphan and a broken link.

**Also verify sign-out state.** The mega menu must render correctly
for signed-out users — Parameters mega menu and Pricing dropdown
must not depend on auth state. Sign in, open the mega menu, sign
out, reload, confirm the mega menu still opens correctly.

**6.2** `verify:seo` — the renamed nav label "Explore" must not have
changed any page's meta or canonical.

**6.3** The mega menu parameters link correctly to existing parameter
pages — spot-check five random parameters from the menu and confirm
their URLs resolve to 200.

**6.4** Mobile density budgets — the mobile accordion adds height to
the nav. Check the budget is still within spec.

**6.5** The Pricing dropdown does not break the conversion flow —
a user clicking "Plans" still reaches `/pricing` and can subscribe.

**6.6** `/meera` still loads correctly for unauthenticated users —
the page is public and indexed.

Gate: full regression. Commit: "nav: downstream sweep".

---

## PHASE 7 — VERIFICATION AND DEPLOY

**7.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**7.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| N1 | "Explore" visible, "Health Library" gone | |
| N2 | "How it works" not in nav, in footer | |
| N2 | "Security" not in nav, in footer | |
| N3 | Mega menu shows all panels on desktop | |
| N3 | Accordion on mobile, no hover | |
| N3 | 44px touch targets on all items | |
| N3 | Escape and outside-click close the menu | |
| N4 | Pricing dropdown has Plans and Compare | |
| N5 | No feature table on /pricing | |
| N5 | No pricing cards on /compare | |
| N6 | Pro callout in hero, above fold at 390px | |
| N6 | Spacing tightened, no wasted space | |
| N7 | No mega menu at 390px | |
| N8 | Old confusing copy absent | |
| N8 | New clear copy present | |
| SVG | Hero illustration visible | |
| SVG | Bottom illustration visible | |
| SVG | Both have alt text | |
| — | /how-it-works returns 200 from footer link | |
| — | /security returns 200 from footer link | |
| — | Mega menu works signed-out | |
| — | Mobile nav works signed-out | |
| — | Compare table scrolls within container at 390px | |
| — | No horizontal scroll at 390px on any page | |
| — | verify:seo 100% | |
| — | verify:pii 22/22 + canary | |

**7.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**7.4 Live checks:**
```bash
for p in / /meera /pricing /compare /parameters; do
  printf "%-16s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```

**7.5 Founder checklist — in this order:**
1. On your phone: open the hamburger, tap Parameters, tap Lipid
   Profile — do you see LDL Cholesterol? Tap it — does it open?
2. On desktop: hover Parameters — does the mega menu open with
   all panels visible?
3. Open `/meera` on your phone — is the Pro callout visible without
   scrolling?
4. Open `/pricing` — is there any feature comparison table? There
   should not be.
5. Hover Pricing in the nav — do you see Plans and Compare?

**7.6** Update `PROJECT_CONTEXT.md`: the mega menu architecture and
its data source, the pricing/compare separation, the /meera copy
decision and the reasoning, and new lessons.

**7.7** Write `NAV_REPORT.md` with the matrix and the panel/parameter
inventory from Phase 0.4. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not use hover interactions on mobile (A1, N7)
- Must not add pricing cards to /compare
- Must not add feature comparison to /pricing
- Must not hardcode prices (A6)
- Must not remove How it works or Security from the footer
- Must not use copyright-restricted illustrations (A5)
- Must not leave horizontal scroll at 390px on any page
- Must not leave the old confusing /meera copy anywhere
- Must not edit any frozen file
