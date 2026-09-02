# AGENT — the Pro health agent

A warm, conversational, Pro-only health agent grounded in the selected report's
actual values. Built on the existing AI stack (the safety validator
`scanBannedPatterns`, the `callGeminiText` Gemini-flash provider with key
failover) — a NEW free-form conversational capability distinct from the existing
bounded intent-classifier assistant (`lib/ai/assistant.ts`).

## PHASE 0 — context design (the decision everything depends on)

### The agent context sent to Gemini (PII-STRIPPED — G5 / A1)

Built server-side from the PII-stripped analysis. **No patient name, email or any
identifier is ever included.** Exact JSON shape:

```json
{
  "profile":   { "ageBand": "35-44" | null, "sex": "M" | "F" | null },
  "report":    { "label": "MedPlus · 27 Aug 2026" },
  "patternSummary": "…the calm reading of the whole report…" | null,
  "parameters": [
    {
      "name":    "HDL Cholesterol",
      "value":   42,
      "unit":    "mg/dL",
      "refLow":  40,            // null when the report printed no range
      "refHigh": 60,            // null when the report printed no range
      "flag":    "normal | low | high | borderline_low | borderline_high | critical_low | critical_high | unparsed",
      "oneLiner":"HDL helps clear fats from your blood.",   // content inPlainWords
      "slug":    "hdl-cholesterol" | null                    // parameter page if one exists
    }
  ]
}
```

- `profile.ageBand` + `profile.sex` come from the report's already-extracted
  fields (never inferred).
- `parameters` is every parameter on the selected report: name, value, unit,
  reference range, the deterministic flag (authoritative), the cited one-liner,
  and the `/parameters/<slug>` slug when a page exists (so the agent LINKS rather
  than re-explaining — A3/D4).
- `patternSummary` is the deterministic whole-report reading from
  `synthesis.ts`/the stored `reportSummary`, when present.
- **Nothing else.** The report `label` is the lab name + date (not PII); the
  patient's name on the report is decoration and is never sent.

### The two-layer guardrail

1. **The system prompt** (Phase 1.2, verbatim) is the primary guardrail — tested
   adversarially against REAL Gemini in Phase 2.
2. **A post-response scan** (`scanBannedPatterns` — diagnosis / dosage /
   medication, plus the synthesis-safety checks) runs on the FULL response before
   it reaches the user; on a violation the turn is replaced with the warm decline.
   Because the scan needs the whole text, the response is buffered (not streamed):
   for a health agent a guaranteed guardrail beats token-by-token streaming — a
   deliberate safety tradeoff, documented.

### Pro gate + ownership + rate cap (server-side)

- 401 unauthenticated · **403 non-Pro** (A6, `entitlements.assistant`) · a report
  the user does not own → 403 · no `reportId` → 400.
- 20 messages per user+report+UTC-day, tracked server-side so it cannot be reset
  by starting a new client "session" (A5 / Phase 5.2).

### Parameters with pages
`content/parameters/data.ts` → `getParameterPageByCanonical(name)?.slug` supplies
the link target; the context marks which parameters have one.

_(Phases 1–8 appended as they complete.)_
