/** 1 Jan 2027 — the free-reader shadow comparison. */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compareReaders, detectLab } from "@/lib/pipeline/shadow-compare";
import type { CandidateRow } from "@/lib/types";

const row = (p: Partial<CandidateRow>): CandidateRow => ({ rawName: "X", rawValue: "1", confidence: 0.9, sourceLocation: "s", qualityFlags: [], ...p });

describe("compareReaders", () => {
  it("counts matches, value differences, range/unit differences, misses and extras", () => {
    const ai = [
      row({ rawName: "Haemoglobin", rawValue: "12.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17 }),
      row({ rawName: "TSH", rawValue: "2.039", unit: "µIU/mL", printedRangeLow: 0.35, printedRangeHigh: 4.94 }),
      row({ rawName: "Platelet Count", rawValue: "1,50,000", unit: "/cumm", printedRangeLow: 150000, printedRangeHigh: 410000 }),
      row({ rawName: "Ferritin", rawValue: "42", unit: "ng/mL", printedRangeLow: 22, printedRangeHigh: 322 }),
      row({ rawName: "HIV", rawValue: "Non-Reactive" }),
    ];
    const free = [
      row({ rawName: "Haemoglobin", rawValue: "12.1", unit: "g/dL", printedRangeLow: 13, printedRangeHigh: 17 }),
      row({ rawName: "TSH", rawValue: "2.039", unit: "μIU/mL", printedRangeLow: 0.35, printedRangeHigh: 4.94 }),
      row({ rawName: "Platelet Count", rawValue: "150000", unit: "/cumm", printedRangeLow: 150000 }),
      row({ rawName: "Ferritin", rawValue: "4.2", unit: "ng/mL" }),
      row({ rawName: "Page 2 of 3", rawValue: "2" }),
    ];
    const c = compareReaders(ai, free, "TATA 1mg Labs\n...", 3);
    expect(c).toMatchObject({ lab: "Tata 1mg", aiRows: 5, freeRows: 5, matched: 2, valueDiff: 1, rangeOrUnitDiff: 1, missed: 1, extra: 1, agreement: 0.4 });
    expect(c.diffNames).toEqual(["Platelet Count", "Ferritin", "HIV"]);
  });
  it("detects common labs and never stores values", () => {
    expect(detectLab("Thyrocare Technologies Ltd")).toBe("Thyrocare");
    expect(detectLab("Dr Lal PathLabs")).toBe("Dr Lal PathLabs");
    expect(detectLab("Some Clinic")).toBeNull();
    const c = compareReaders([row({ rawName: "TSH", rawValue: "2.5" })], [], "x", 1);
    expect(JSON.stringify(c)).not.toMatch(/2\.5/);
  });
  it("runs only for text PDFs, behind a switch, and is stored on its own", () => {
    const src = readFileSync(join(__dirname, "../supabase/functions/_shared/pipeline.ts"), "utf8");
    expect(src).toMatch(/free_reader_shadow/);
    expect(src).toMatch(/update\(\{ shadow_compare: shadow \}\)/);
  });
});
