# SEO Fix 3 — Meta descriptions for MPV and MCV pages

## Context
Fix 1+2 added primaryKeyword, titleOverride, answerLede, openingNote, groupRanges, and extraFaqs
to the MPV and MCV objects in cbc.json. Two acceptance checks still fail: the meta descriptions
for both pages do not contain the target keywords. This prompt fixes that with minimal changes.

## Root cause
`buildMeta()` in `content/parameters/data.ts` builds the description from `f.canonical` and
`f.whatItIs`. It does not read `primaryKeyword` or `titleOverride`. The fix is a new optional
field `metaOverride` that bypasses `buildMeta()` entirely when present.

## Constraints
- All new strings MUST pass `diagnosticInferenceViolations()` and `predictionViolations()`
- Do NOT touch `scrub.ts`, `flagging.ts`, or `pii-strip.ts` — FROZEN
- Never `git add -A` — stage files individually
- Meta descriptions must be 120–160 characters

## PART 1 — Add `metaOverride?` to `content/parameters/types.ts`

Check whether `metaOverride?: string` exists on `ParameterFact`. If missing, add it alongside
the other optional SEO fields (`titleOverride`, `primaryKeyword`, etc.).

## PART 2 — Use `metaOverride` in `buildMeta()` in `content/parameters/data.ts`

Find `function buildMeta(f: ParameterFact, sit?: { bodies: string[] }): string {`

Change the function to return `f.metaOverride` immediately when it is present:

```ts
function buildMeta(f: ParameterFact, sit?: { bodies: string[] }): string {
  if (f.metaOverride) return f.metaOverride;
  // Phase 3: when a body governs the thresholds, name it in the meta too.
  const base = sit
    ? `${f.canonical}: ${f.whatItIs} ${sit.bodies.join(" and ")} thresholds, what high and low may mean, and questions for your doctor.`
    : `${f.canonical}: ${f.whatItIs} Normal ranges, what high and low may mean, and questions for your doctor.`;
  let out = clampMeta(base);
  if (out.length < 120) {
    out = clampMeta(
      `${base} Understand your ${f.layTerm} result in plain language and what to ask your doctor.`,
    );
  }
  return out;
}
```

**No other changes to `data.ts`.**

## PART 3 — Add `metaOverride` to MPV and MCV in `content/parameters/facts/cbc.json`

Find the object where `"canonical": "MPV"` and add:

```json
"metaOverride": "Blood test MPV measures average platelet size. Normal adult range is 7.5–12.5 fL. Learn what high and low blood test MPV results mean."
```

Find the object where `"canonical": "MCV"` and add:

```json
"metaOverride": "MCV blood test measures average red blood cell size. High MCV is linked to low B12 or folate. Learn what your MCV blood test result means."
```

Both strings must pass `diagnosticInferenceViolations()` and `predictionViolations()` — verify
before committing.

Character counts: MPV meta = 141 chars, MCV meta = 143 chars. Both within 120–160.

## Acceptance tests

Run TypeScript check first:
```bash
npx tsc --noEmit
```

Then verify via `getParameterPage()` or equivalent:

**MPV page:**
1. `metaDescription` contains "blood test MPV" ✓
2. Character length 120–160 ✓

**MCV page:**
1. `metaDescription` contains "MCV blood test" and "high MCV" ✓
2. Character length 120–160 ✓

## Files to change (only these)
- `content/parameters/types.ts` — add `metaOverride?: string` if missing
- `content/parameters/data.ts` — add early-return for `f.metaOverride` in `buildMeta()`
- `content/parameters/facts/cbc.json` — add `metaOverride` to MPV and MCV objects

## Files NOT to touch
- `lib/content/synthesis-safety.ts`
- `lib/content/scrub.ts`
- `lib/content/flagging.ts`
- `lib/content/pii-strip.ts`
- Any file under `app/api/`
- `wrangler.toml`
