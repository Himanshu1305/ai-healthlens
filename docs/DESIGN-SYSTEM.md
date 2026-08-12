# AI HealthLens — Design System

The single source of truth for visual + behavioral design. Tokens here are
implemented as CSS variables in `app/globals.css` (Tailwind v4 `@theme`). If a
color, font, or behavior isn't described here, it does not ship.

## Positioning

Warm, calm, **editorial clarity**. We are the opposite of a hospital intake form.

Explicitly **NOT**:

- clinical hospital blue
- Healthline content-green
- dark biohacker / neon dashboard
- generic AI-tool styling (gradient hero, glowing orbs)

## Palette

| Token                 | Hex       | Use                                        |
| --------------------- | --------- | ------------------------------------------ |
| `paper`               | `#FAF7F2` | warm paper background (app default)        |
| `surface`             | `#FFFFFF` | white cards — used **sparingly**           |
| `hairline`            | `#E7E0D6` | warm hairline borders                      |
| `ink`                 | `#1C2B3A` | charcoal-navy — primary text               |
| `muted`               | `#5B6673` | muted gray — secondary text                |
| `brand`               | `#1F6B4A` | deep botanical green — accent / primary CTA |
| `status-good`         | `#2E7D52` | in-range green                             |
| `status-warn`         | `#B45309` | slightly-outside amber                     |
| `status-critical`     | `#B91C1C` | **critical values ONLY**                   |

**Red is reserved EXCLUSIVELY for critical values — never for mildly
out-of-range.** Slightly-outside uses amber.

### WCAG AA verification (on paper `#FAF7F2`)

Every text/background pair passes WCAG AA (≥ 4.5:1 for normal text). Measured
contrast ratios against paper:

| Pair                    | Ratio  | Result       |
| ----------------------- | ------ | ------------ |
| ink on paper            | ~13:1  | ✓ AAA        |
| muted on paper          | ~5.5:1 | ✓ AA         |
| brand on paper          | ~6.0:1 | ✓ AA         |
| status-good on paper    | ~4.7:1 | ✓ AA         |
| status-warn on paper    | ~4.7:1 | ✓ AA         |
| status-critical on paper| ~6.0:1 | ✓ AA         |
| white on brand (button) | ~6.4:1 | ✓ AA         |

`status-good` and `status-warn` sit just above the 4.5:1 threshold; if either is
ever placed on white cards at small sizes, prefer bolder weight. No pair failed;
no shade adjustment was required beyond choosing `muted = #5B6673`.

## Status is NEVER communicated by color alone

Every flag is rendered as **color + icon + text label** (e.g. amber dot + a
"slightly outside" icon + the words "Slightly outside"). This is mandatory for
accessibility and for the color-blind. A color swatch with no label is a bug.

## Typography

- **Fraunces** (serif) for headings — warm, editorial.
- **Source Sans 3** for UI and body.
- Both **self-hosted subsets** (build-time inlined via `next/font`, no runtime
  Google requests).
- **Inter is banned.**
- **Tabular numerals** for all lab values (`font-variant-numeric: tabular-nums`).
- PDFs (later) use **system fonts only**.

## Banned

- purple/blue gradients
- glassmorphism
- emoji bullets
- stock-photo doctors / stethoscopes
- dark heroes
- Inter
- default shadcn purple

## Layout

**Mobile-first structurally.** Every screen is designed phone-first and scaled
up. **Camera upload is a first-class flow** (not hidden behind a file picker).

---

## Behavioral principles annex (verbatim)

1. **Design for the anxious scanner** — overall picture first ("11 of 14 within
   range"), progressive disclosure, never open on the scariest number; critical
   values override and lead.
2. **Counts before exceptions**; "slightly outside" language; show trend
   direction.
3. **Processing wait is narrated honestly** stage-by-stage.
4. **Trust microcopy at the upload button:** "Deleted within seconds. Your name
   never reaches the AI."
5. **Sessions end with agency** — "Questions for your doctor" closes.
6. **Never monetize anxiety:** no fear upsells, fake urgency, guilt
   cancellations, streaks; safety information is never paywalled.
