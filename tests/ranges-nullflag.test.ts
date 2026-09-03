/**
 * tests/ranges-nullflag.test.ts — RANGES Phase 3B: photo-path parity and null-flag
 * handling across every surface. No surface may show a flag for a parameter whose
 * range did not parse; Meera must say a range was not printed rather than infer one
 * (the real-Gemini probe lives in tests/agent-guardrails.test.ts).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildContextBlock, type AgentContext } from "@/lib/ai/agent";
import { computeSummary } from "@/lib/results/summary";
import { generateReportQuestions, type EngineParam } from "@/lib/questions/generate";
import { statusWord } from "@/lib/pdf/doctor-summary";
import { cellTone } from "@/lib/compare/build";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("Phase 3B — positive: photo path parity", () => {
  const vision = read("supabase/functions/_shared/vision-extract.ts");
  const pipeline = read("supabase/functions/_shared/pipeline.ts");
  it("the photo path uses the SAME parseRange and keeps the verbatim range text", () => {
    // The photo path imports the SAME parseRange (+ normalizeUnit) from the shared
    // extractor — EXTRACTION E4 added normalizeUnit so the vision unit is
    // canonicalised at this boundary exactly as the PDF path canonicalises it.
    expect(vision).toMatch(/import \{[^}]*\bparseRange\b[^}]*\} from "@\/lib\/pipeline\/extract"/);
    expect(vision).toMatch(/import \{[^}]*\bnormalizeUnit\b[^}]*\} from "@\/lib\/pipeline\/extract"/);
    expect(vision).toMatch(/printedRangeText: \(rangeStr \?\? ""\)\.trim\(\) \|\| null/);
  });
  it("visionRowsToCandidates sanitises the unit and carries the range text (parity)", () => {
    expect(pipeline).toMatch(/sanitizeUnit\(normalizeUnit\(r\.unit \?\? ""\)\)/);
    expect(pipeline).toMatch(/printedRangeText: \(r\.printedRangeText \?\? ""\)\.trim\(\) \|\| undefined/);
  });
});

describe("Phase 3B — negative (critical): no surface flags a null-range parameter", () => {
  it("the SUMMARY counts an unparsed parameter as uncomparable, never normal or flagged", () => {
    const s = computeSummary([
      { flag: "unparsed", value: 164, refLow: 0, refHigh: 0 } as never,
      { flag: "normal", value: 5, refLow: 1, refHigh: 10 } as never,
    ]);
    expect(s.uncomparable).toBe(1);
    expect(s.normal).toBe(1);
    expect(s.above + s.below).toBe(0);
  });

  it("NO doctor question is generated about an unparsed value being high or low", () => {
    const params: EngineParam[] = [
      { canonical: "Total Cholesterol", value: 164, unit: "mg/dL", flag: "unparsed", refLow: null, refHigh: null },
    ];
    const qs = generateReportQuestions(params, { sex: null, ageBand: null });
    const text = JSON.stringify(qs).toLowerCase();
    expect(text).not.toMatch(/total cholesterol.*(high|low|above|below)/);
  });

  it("the doctor PDF shows 'Not compared' for an unparsed flag, never 'Within range' or blank", () => {
    expect(statusWord("unparsed")).toBe("Not compared");
    expect(statusWord("unparsed")).not.toBe("Within range");
  });

  it("the comparison never tones an unparsed cell as good (normal) or warn (flagged)", () => {
    expect(cellTone("unparsed")).not.toBe("good");
    expect(cellTone("unparsed")).not.toBe("warn");
    expect(cellTone("unparsed")).not.toBe("critical");
  });

  it("Meera's context says NO RANGE WAS PRINTED for a null-range parameter (R3)", () => {
    const ctx: AgentContext = {
      profile: { ageBand: null, sex: null },
      report: { label: "Lab · today" },
      patternSummary: null,
      parameters: [
        { name: "Total Cholesterol", value: 164, unit: "mg/dL", refLow: null, refHigh: null, flag: "unparsed", oneLiner: "A blood fat.", slug: null },
        { name: "HDL", value: 26, unit: "mg/dL", refLow: 40, refHigh: null, flag: "low", oneLiner: "Good cholesterol.", slug: null },
      ],
    };
    const block = buildContextBlock(ctx);
    expect(block).toMatch(/Total Cholesterol[\s\S]*?NO REFERENCE RANGE WAS PRINTED/);
    // A one-sided printed range is shown as the bound the lab did print.
    expect(block).toMatch(/HDL:[^\n]*range from 40/);
  });
});
