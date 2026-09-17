# SIDEBAR CLEANUP + ASK MEERA IN NAV + PRICING BY LOCATION

**Project:** ReadMyReport (ai-healthlens)
**Created:** 17 September 2026
**Branch:** run on `develop`
**Scope:** 3 targeted fixes — sidebar restructure, Ask Meera in nav, INR/USD pricing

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
Read prompts/SIDEBAR_PRICING_FIXES.md and execute it completely.
All 3 fixes. Each gets its own commit.
Emit [N/3 DONE] after each fix.
```

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN
- Never `git add -A`
- `pageerror` listener on every Playwright journey from step 1
- `toBeVisible()` not DOM presence
- Both viewports: 390×844 (mobile) and 1280×800 (desktop)
- Screenshots saved to `screenshots/sidebar-pricing/`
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
# Find the sidebar component
grep -rn "AppSidebar\|SidebarContext\|AppShell" \
  components/ app/ --include="*.tsx" -l | head -10

# Find the current sidebar structure
cat components/AppSidebar.tsx 2>/dev/null | head -100

# Find the top nav / HeaderNav
cat components/HeaderNav.tsx 2>/dev/null | head -80

# Find the pricing page and plan display
grep -rn "price\|INR\|USD\|\$\|₹\|plan" \
  app/pricing/ components/ --include="*.tsx" -l | head -10

# Find how Cloudflare geolocation is available
grep -rn "CF-IPCountry\|cf-ipcountry\|geo\|country" \
  app/ middleware.ts 2>/dev/null | head -20

# Find the PricingPlans component
cat components/PricingPlans.tsx 2>/dev/null | head -60
```

Record: sidebar component path, HeaderNav path, pricing component
path, whether CF-IPCountry is already read anywhere.

---

## FIX 1 — Sidebar restructure

### What the sidebar currently has (to remove/move)

Based on the live screenshot:
- "Analyze a report (free)" button at the top — **REMOVE** (already in top nav)
- NAVIGATION section with My Reports, Parameters, Languages, Ask Meera — **KEEP only My Reports**, remove Parameters, Languages, Ask Meera
- ACCOUNT section with Profile, Settings, Billing, Pro badge — **KEEP**
- Admin — **KEEP** (admin-gated)
- Sign out — **KEEP**
- Collapse sidebar — **KEEP**

### Target sidebar structure

```
[ReadMyReport logo — links to /]
────────────────────────────────
📊  My Reports
────────────────────────────────
ACCOUNT                [Pro badge]
👤  Profile
⚙️  Settings
💳  Billing
────────────────────────────────
🔧  Admin              (admin-gated — hidden for non-admins)
────────────────────────────────
↪  Sign out
────────────────────────────────
[‹ Collapse sidebar]   (pinned to bottom)
```

### Tighten the spacing

The current sidebar has too much white space and padding between
sections and items. Reduce:
- Padding between nav items: from current to 8px top/bottom per item
- Section header margin: from current to 12px top, 4px bottom
- Overall sidebar feels dense and useful, not airy

Use the existing design token values — do not introduce new CSS
variables. Find the current padding values first and reduce them.

### Top nav changes for logged-in users

**Add Ask Meera to the top nav** — place it between the Search icon
and the "Analyze a report (free)" button. It should be visible to
ALL users (logged in and logged out) as a nudge toward the Pro plan.

Style: a text link or a subtle button, consistent with the existing
nav item style. Do NOT make it the same style as the primary CTA
"Analyze a report (free)" — it is a secondary nav item.

**Remove from top nav (for logged-in users only):**
The top nav already had Admin and Account removed in the previous fix.
Confirm those are still gone. No further top nav removals needed.

### Critical constraints

- My Reports must remain in the sidebar — it is the only sidebar
  nav item that is NOT in the top nav
- Do not change any URLs or auth logic
- The sidebar collapse/expand behaviour and localStorage persistence
  must be unchanged
- `verify:pii` must pass

### Tests

```
describe('Fix 1 — Sidebar restructure')
  it('POSITIVE: My Reports visible in sidebar when logged in')
  it('POSITIVE: Parameters NOT in sidebar')
  it('POSITIVE: Languages NOT in sidebar')
  it('POSITIVE: Ask Meera NOT in sidebar')
  it('POSITIVE: "Analyze a report" button NOT in sidebar')
  it('POSITIVE: Profile, Settings, Billing visible in sidebar')
  it('POSITIVE: Admin visible for admin user')
  it('POSITIVE: Admin hidden for non-admin user')
  it('POSITIVE: Sign out visible in sidebar')
  it('POSITIVE: Ask Meera visible in top nav for logged-in users')
  it('POSITIVE: Ask Meera visible in top nav for logged-out users')
  it('POSITIVE: sidebar items have tighter spacing than before')
  it('NEGATIVE: sidebar collapse/expand still works')
  it('NEGATIVE: localStorage persistence still works')
  it('NEGATIVE: no existing route returns 404')
  it('EDGE: collapsed sidebar still shows My Reports icon with tooltip')
```

**Screenshots required:**
- Desktop 1280×800 logged in — new sidebar structure
- Desktop 1280×800 — collapsed sidebar (icon-only)
- Top nav showing Ask Meera
- Mobile 390×844 — drawer with new structure

**Emit:** `[1/3 DONE] Fix 1 — sidebar restructure — <tests> tests — commit <sha>`

---

## FIX 2 — Ask Meera in top nav (if not fully done in Fix 1)

Fix 1 adds Ask Meera to the top nav. This fix verifies it works
correctly and adds the Pro nudge behaviour.

**Ask Meera behaviour by user state:**

- **Logged-out user:** clicking Ask Meera shows a prompt to sign up
  or log in first — "Ask Meera is available for Pro users. Sign up
  free to get started." Do not redirect silently to a broken state.
- **Free logged-in user:** clicking Ask Meera shows the Meera
  interface with an upgrade nudge visible — "Ask Meera is a Pro
  feature. Upgrade to unlock unlimited questions."
- **Pro logged-in user:** clicking Ask Meera opens Meera directly,
  no nudge.

Read the current Ask Meera implementation before changing anything —
confirm how the existing Pro gate works and replicate the same pattern.

### Tests

```
describe('Fix 2 — Ask Meera in top nav')
  it('POSITIVE: Ask Meera visible in top nav at 1280×800')
  it('POSITIVE: Ask Meera visible in top nav at 390×844')
  it('POSITIVE: logged-out click shows sign-up prompt')
  it('POSITIVE: free user click shows upgrade nudge')
  it('POSITIVE: Pro user click opens Meera directly')
  it('NEGATIVE: Ask Meera does not appear twice (not in sidebar AND nav)')
```

**Emit:** `[2/3 DONE] Fix 2 — Ask Meera nav — <tests> tests — commit <sha>`

---

## FIX 3 — Pricing by user location (INR for India, USD for others)

### Context

The pricing page currently shows USD for all users. Indian users
(the primary market) should see INR pricing. Cloudflare Workers
expose a `CF-IPCountry` request header with the 2-letter country
code — use this to detect India and show INR.

### What to build

**Server-side country detection:**
Read `CF-IPCountry` from the request headers in the pricing page's
server component or middleware. If the value is `IN`, the user is
in India. For all other values (or if the header is absent), default
to USD.

**INR pricing (India):**
Define INR equivalents for each plan. Use round numbers that feel
natural in the Indian market — not a direct currency conversion.

Suggested INR pricing (confirm these make sense in context of the
existing USD pricing before using — read the current USD prices
first):

| Plan | USD (current) | INR (India) |
|------|--------------|-------------|
| Free | $0 | ₹0 |
| Pro Monthly | [read from code] | ₹X |
| Pro Annual | [read from code] | ₹X |

Read the current USD prices from the pricing component before setting
INR prices. Set INR at approximately 0.012× the USD price as a
starting point, then round to the nearest ₹X9 or ₹X99 (Indian
pricing convention — e.g. ₹499, ₹999, ₹1,999).

**Display:**
- INR shows the ₹ symbol, not "INR" text
- USD shows the $ symbol as currently
- The billing period ("per month", "billed annually") wording
  stays the same in both currencies

**Implementation approach:**
- Server component: read the header, pass the currency as a prop
  to the PricingPlans component
- The PricingPlans component accepts a `currency: 'INR' | 'USD'`
  prop and renders the correct price and symbol
- No client-side geolocation — server-side only via the CF header

**DDL:** no database changes needed. Prices are hardcoded in the
component — this is intentional for a simple implementation.

**Write DDL for future use:** create `NOTES_PRICING_CURRENCY.md`
documenting the currency detection approach and the INR prices
chosen, for future reference if prices need to change.

**Important:** Do NOT use the CF-IPCountry header value anywhere
that gets logged, stored, or sent to a third party. Read it,
use it to pick a currency, discard it. `verify:pii` must pass.

### Tests

```
describe('Fix 3 — Pricing by location')
  it('POSITIVE: pricing page renders ₹ symbol when CF-IPCountry is IN')
  it('POSITIVE: pricing page renders $ symbol when CF-IPCountry is US')
  it('POSITIVE: pricing page renders $ symbol when CF-IPCountry is absent')
  it('POSITIVE: INR prices are round numbers ending in 9 or 99')
  it('POSITIVE: Free plan shows ₹0 for IN users')
  it('NEGATIVE: CF-IPCountry header value is not logged or stored')
  it('NEGATIVE: verify:pii passes after this change')
  it('EDGE: CF-IPCountry is an unexpected value (e.g. "XX") → defaults to USD')
  it('EDGE: pricing page renders correctly at 390×844 in both currencies')
```

**Screenshots required:**
- Pricing page at 1280×800 — INR view (simulate CF-IPCountry: IN)
- Pricing page at 1280×800 — USD view
- Pricing page at 390×844 — INR view (mobile)

**Emit:** `[3/3 DONE] Fix 3 — pricing by location — <tests> tests — commit <sha>`

---

## FINAL

```bash
npm test 2>&1 | tail -5
node scripts/verify-seo.ts 2>&1 | tail -3  # verify:seo
node scripts/verify-pii.ts 2>&1 | tail -3  # verify:pii
```

Compare against baseline. Any regression — fix before pushing.

`verify:pii` must pass — CF-IPCountry header must not be stored
or logged anywhere.

Push to `develop`. Open a PR:

```bash
gh pr create --base main --head develop \
  --title "ux: sidebar cleanup + Ask Meera in nav + INR pricing for India" \
  --body "Fix 1: sidebar restructured — My Reports only nav item, removed Analyze CTA/Parameters/Languages/Ask Meera, tighter spacing. Ask Meera added to top nav for all users. Fix 2: Ask Meera Pro gate in nav — correct behaviour for logged-out/free/Pro users. Fix 3: pricing page shows INR for Indian users via CF-IPCountry header, USD for all others."
```

Report the PR URL. **DO NOT MERGE** — requires visual review.
