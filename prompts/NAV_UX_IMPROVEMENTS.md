# NAV SIDEBAR + PARAMETERS ACCORDION + LANGUAGE CLEANUP

**Project:** ReadMyReport (ai-healthlens)
**Created:** 17 September 2026
**Branch:** run on `develop`
**Scope:** 4 targeted UX improvements — no backend changes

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
Read prompts/NAV_UX_IMPROVEMENTS.md and execute it completely.
All 4 fixes. Each gets its own commit.
Emit [N/4 DONE] after each fix.
```

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN
- Never `git add -A`
- `pageerror` listener on every Playwright journey from step 1
- `toBeVisible()` not DOM presence
- Both viewports: 390×844 (mobile) and 1280×800 (desktop)
- Screenshots saved to `screenshots/nav-ux/`
- Before changing any file, grep and paste the current behaviour
  in the commit message

---

## BASELINE

```bash
npm test 2>&1 | tail -5
node scripts/verify-seo.ts 2>&1 | tail -3
node scripts/verify-pii.ts 2>&1 | tail -3
```

Record counts. Note any pre-existing failures and continue.

---

## DISCOVERY PHASE — run before writing any code

```bash
# Find the main nav component
grep -rn "HeaderNav\|SiteHeader\|MainNav\|AppShell" \
  components/ app/ --include="*.tsx" -l | head -10

# Find what authenticated nav items exist
grep -rn "Admin\|Account\|Ask Meera\|Pro\b" \
  components/HeaderNav.tsx 2>/dev/null | head -20

# Find the app layout for authenticated users
ls app/\(app\)/ 2>/dev/null
cat app/\(app\)/layout.tsx 2>/dev/null | head -60

# Find the current /parameters page component
cat app/parameters/page.tsx | head -80

# Find the panel/category data structure
grep -rn "panel\|category\|CBC\|Lipid" \
  content/parameters/data.ts 2>/dev/null | head -20
```

Record: current nav component path, authenticated layout structure,
panel grouping data. These determine the exact implementation.

---

## FIX 1 — Persistent left sidebar for authenticated users

### What to build

A persistent left sidebar for all logged-in users, moving Admin,
Account, Pro badge, and Ask Meera out of the cluttered top nav
into a structured vertical panel.

### Desktop (1280×800) — persistent sidebar

**Width:** 220px expanded, 56px collapsed (icon-only with tooltips).
Collapse preference stored in localStorage key `rmr_sidebar_collapsed`.
Smooth CSS transition at 200–300ms. Content area shifts right using
CSS margin — not absolute positioning.

**Sidebar sections (top to bottom):**

```
[Logo / ReadMyReport wordmark — links to /]
────────────────────────────────────────────
[Analyze a report (free)]   ← primary CTA button
────────────────────────────────────────────
Navigation:
  📊  My Reports
  📋  Parameters
  🌐  Languages
────────────────────────────────────────────
Account:
  ⭐  Pro [badge showing plan]
  👤  Profile
  ⚙️  Settings
  💳  Billing
────────────────────────────────────────────
Admin (only if user is admin):
  🔧  Admin Panel
────────────────────────────────────────────
[‹ Collapse toggle / › Expand]   ← pinned to bottom
```

**Collapsed state (56px):** icons only, no labels. Native tooltip
on hover shows the label. Logo collapses to icon mark only.

**Active state:** current page link has filled brand-colour background
+ left border — visible immediately on render, not only after a click.

**Collapse persistence:** read `rmr_sidebar_collapsed` from localStorage
on mount. Write it on toggle. Default: expanded.

### Mobile (390×844) — slide-over drawer

Below 768px the persistent sidebar is hidden. A hamburger/menu icon
appears top-left in the header. Tapping it slides the sidebar in from
the left as an overlay (does not push content). A dark semi-transparent
backdrop covers the rest of the page. Tapping the backdrop or pressing
Escape closes the drawer. The drawer shows all sections with labels
(not icon-only). Navigating to a page closes the drawer automatically.
Focus is trapped inside the drawer while it is open — Tab key cycles
through drawer items only. Focus returns to the hamburger button when
the drawer closes.

### Top nav cleanup for logged-in users

Remove from the horizontal top nav: Admin link, Account dropdown,
Pro badge, Ask Meera link. These now live in the sidebar.

Keep in the top nav for all users: Explore/Parameters dropdown,
Languages link, Why us, Pricing, Search icon, "Analyze a report (free)"
CTA button.

### Critical constraints

- Do NOT change any URL routes
- Do NOT change any auth logic
- Sidebar must NOT appear on `/share/[token]` (no auth on that page)
- Sidebar must NOT appear for logged-out users
- `verify:pii` must pass — `rmr_sidebar_collapsed` must contain only
  a boolean string, never a user identifier
- If a mobile hamburger menu already exists: remove the duplicate and
  use the sidebar drawer instead — do not have two hamburger menus

### Tests

```
describe('Fix 1 — Persistent left sidebar')
  it('POSITIVE: sidebar visible at 1280×800 when logged in')
  it('POSITIVE: Admin section visible when user is admin')
  it('POSITIVE: Admin section hidden when user is not admin')
  it('POSITIVE: sidebar hidden at 390×844 — hamburger icon visible')
  it('POSITIVE: tapping hamburger opens slide-over drawer at 390×844')
  it('POSITIVE: collapsed state shows icons only with tooltips')
  it('POSITIVE: collapse preference persists in localStorage')
  it('POSITIVE: active page link visually distinct from others')
  it('NEGATIVE: sidebar absent on /share/[token]')
  it('NEGATIVE: sidebar absent when logged out')
  it('NEGATIVE: no existing route returns 404 after the change')
  it('EDGE: sidebar on /ar/parameters — RTL layout not broken')
```

**Screenshots required:**
- Desktop 1280×800 logged in — sidebar expanded
- Desktop 1280×800 logged in — sidebar collapsed (icon-only)
- Mobile 390×844 — drawer open
- Mobile 390×844 — drawer closed (hamburger visible)

**Emit:** `[1/4 DONE] Fix 1 — persistent sidebar — <tests> tests — commit <sha>`

---

## FIX 2 — /parameters accordion panel navigation

### What to build

Replace the single scrollable list with a two-level layout:

**Level 1 — Panel card grid (always visible at top)**
One card per panel. Each card shows:
- Panel name (bold)
- Parameter count ("22 parameters")
- Expand/collapse chevron

Cards follow the same card style as `/languages` — bordered cards,
hover state, click affordance, consistent border radius and spacing.

**Level 2 — Parameter accordion (multiple open simultaneously)**
Clicking a panel card toggles its parameter list open/closed below
the card grid. Multiple panels open at the same time — do NOT force
single-selection. Clicking an open panel closes it (toggle). Smooth
open/close animation at 200–300ms.

**Additional controls:**
- "Expand all" / "Collapse all" toggle button at top right of the grid
- The existing filter box works across all currently-expanded panels
- If a filter is active and a panel is collapsed but contains a match,
  that panel auto-expands to show the match
- Searching for a term that exists in multiple panels auto-expands all
  matching panels simultaneously

**Initial state:** all panels collapsed on first load.

**Scroll position:** when a panel expands, the page does not jump.
The expanded content pushes down naturally. The panel card that was
clicked stays visible — do not auto-scroll away from it.

**Active/expanded state:** expanded panel card has a visually distinct
background or left border using the brand colour — same treatment as
the sidebar active state in Fix 1 for visual consistency.

**Parameter tiles inside expanded panels:** match exactly the current
tile design (name bold, aliases below in smaller text, same click
behaviour and URL). Do not change any parameter tile link or URL.

**Apply to `/parameters` (English only).** Language variant parameter
index pages (`/hi/parameters` etc.) are not changed in this fix.

**Do NOT remove:**
- The filter box
- The "171 tests across 16 panels" count line
- The language banner from Fix 1 of the previous session

### Tests

```
describe('Fix 2 — /parameters accordion panel navigation')
  it('POSITIVE: panel card grid renders at 1280×800')
  it('POSITIVE: panel card grid renders at 390×844 without overflow')
  it('POSITIVE: clicking a panel card expands its parameters')
  it('POSITIVE: clicking again collapses it')
  it('POSITIVE: two panels can be open simultaneously')
  it('POSITIVE: Expand all opens all panels')
  it('POSITIVE: Collapse all closes all panels')
  it('POSITIVE: filter works across all open panels')
  it('POSITIVE: filter auto-expands a collapsed panel with a match')
  it('POSITIVE: parameter tile links unchanged after the change')
  it('NEGATIVE: all panels collapsed on first load')
  it('NEGATIVE: language banner still visible above the panel grid')
  it('NEGATIVE: count line still present')
  it('EDGE: filter matches parameter in 2 panels — both auto-expand')
  it('EDGE: filter matches nothing — no panels expand, no error')
  it('EDGE: keyboard — Enter key on a panel card toggles it open/closed')
  it('EDGE: keyboard — Tab moves focus between panel cards correctly')
```

**Screenshots required:**
- `/parameters` at 1280×800 — all collapsed (initial state)
- `/parameters` at 1280×800 — CBC and Lipid Profile expanded
- `/parameters` at 390×844 — one panel expanded
- `/parameters` at 1280×800 — filter active with matching panels expanded

**Emit:** `[2/4 DONE] Fix 2 — parameters accordion — <tests> tests — commit <sha>`

---

## FIX 3 — /languages page: remove redundant dropdown

### Context

The `/languages` page has 9 clickable language cards (correct UI) AND
a language selector dropdown (redundant — the cards already let you
select a language, and the dropdown currently does nothing).

### What to fix

Remove the language selector dropdown from `/languages` only.
Language cards remain unchanged.

Do NOT remove the language selector from parameter pages — it works
correctly there.

### Tests

```
describe('Fix 3 — /languages dropdown removal')
  it('POSITIVE: /languages loads without the dropdown')
  it('POSITIVE: language cards still present and clickable')
  it('POSITIVE: language selector still present on /parameters/hemoglobin')
  it('NEGATIVE: no console errors on /languages after removal')
```

**Emit:** `[3/4 DONE] Fix 3 — /languages dropdown removed — <tests> tests — commit <sha>`

---

## FIX 4 — Hide language selector on pages where it does nothing

### Context

The language selector globe icon appears on all pages. On most pages
it has no effect because there is no language variant. It should only
appear on parameter pages where it navigates to the language variant.

### Hide the selector on

- Homepage (`/`)
- `/languages`
- `/conditions` and `/conditions/[slug]`
- `/patterns` and `/patterns/[slug]`
- `/systems` and `/systems/[slug]`
- `/about/*`
- `/pricing`
- `/results/[id]`
- `/share/[token]`

### Keep the selector visible on

- `/parameters` (sets the language preference)
- `/parameters/[slug]` (navigates to the language variant)
- `/[lang]/parameters/[slug]` (shows current language active)
- `/[lang]/parameters` (the language index pages)

### Implementation

Read the current language selector implementation before changing
anything — paste it in the commit message. Use a route-based
conditional (e.g. `usePathname()` matching `/parameters` routes)
not a page-by-page exclusion list.

Do NOT remove the selector from the codebase — hide it conditionally.

### Tests

```
describe('Fix 4 — Language selector hidden on non-parameter pages')
  it('POSITIVE: language selector hidden on /')
  it('POSITIVE: language selector hidden on /languages')
  it('POSITIVE: language selector hidden on /conditions/type-2-diabetes')
  it('POSITIVE: language selector hidden on /patterns/[slug]')
  it('POSITIVE: language selector hidden on /systems/liver')
  it('POSITIVE: language selector visible on /parameters/hemoglobin')
  it('POSITIVE: language selector visible on /hi/parameters/hemoglobin')
  it('POSITIVE: language selector visible on /parameters')
  it('NEGATIVE: no console errors on any tested page')
  it('EDGE: /ar/parameters/hemoglobin — selector visible and RTL correct')
```

**Emit:** `[4/4 DONE] Fix 4 — language selector hidden — <tests> tests — commit <sha>`

---

## FINAL

```bash
npm test 2>&1 | tail -5
node scripts/verify-seo.ts 2>&1 | tail -3
node scripts/verify-pii.ts 2>&1 | tail -3
npx playwright test e2e/ --reporter=list 2>&1 | tail -10
```

Compare against baseline. Any regression — fix before pushing.

`verify:pii` must pass. `rmr_sidebar_collapsed` must contain only
`"true"` or `"false"` — never a user identifier.

Push to `develop`. Open a PR:

```bash
gh pr create --base main --head develop \
  --title "ux: persistent sidebar + parameters accordion + language selector cleanup" \
  --body "Fix 1: persistent left sidebar for logged-in users — desktop persistent 220px/56px collapsed, mobile slide-over drawer, admin-gated section, active state, localStorage persistence. Fix 2: /parameters accordion — 16 panel cards, multi-open, filter auto-expands, Expand/Collapse all. Fix 3: redundant dropdown removed from /languages. Fix 4: language selector hidden on non-parameter pages via route conditional."
```

Report the PR URL and both screenshot folders.
**DO NOT MERGE** — requires visual review before going to production.
