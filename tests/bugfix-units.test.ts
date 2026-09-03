/**
 * tests/bugfix-units.test.ts — BUG 6: Indian lab unit conventions.
 *
 * The platelet count printed as "1.61 Lakhs/cumm" was rendering as "1.61 /µL"
 * (clinically absurd). The unit was NOT truncated in storage — extraction and
 * report_parameters.unit keep it verbatim — the DISPLAY layer overrode it with
 * the dictionary `canonical_unit` while the value stayed the printed value.
 * These cover both halves: extraction preserves the printed unit, and the
 * display shows the printed value + printed unit (never a relabel).
 */
import { describe, it, expect } from "vitest";
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import type { OcrResult } from "@/lib/types";

// EXTRACTION F-MODE 2 canonicalises the standard Indian haematology spellings to
// one form (e.g. "mill/cumm" → "Millions/cumm"); every other unit is kept verbatim.
// Canonicalisation standardises spelling — it never mangles or relabels the unit.
const INDIAN_UNITS: Array<[input: string, expected: string]> = [
  ["Lakhs/cumm", "Lakhs/cumm"],
  ["lakhs/cmm", "lakhs/cmm"], // "cmm" (not "cumm") is outside the canon map → verbatim
  ["Millions/cumm", "Millions/cumm"],
  ["mill/cumm", "Millions/cumm"], // canonicalised (F-MODE 2)
  ["/cumm", "/cumm"],
  ["cells/cumm", "cells/cumm"],
  ["thousands/cumm", "thousands/cumm"],
];

function ocrWithTable(name: string, value: string, unit: string, range: string): OcrResult {
  return {
    rawText: "",
    avgConfidence: 0.95,
    pages: [
      {
        pageNumber: 1,
        formFields: [],
        tables: [
          {
            headers: ["Parameter", "Value", "Unit", "Reference Range"],
            rows: [[name, value, unit, range]],
            confidence: 0.95,
          },
        ],
      },
    ],
  };
}

function ocrWithRawText(line: string): OcrResult {
  return { rawText: line, avgConfidence: 0.9, pages: [] };
}

function row(over: Partial<DbReportParameter> = {}): DbReportParameter {
  return {
    parameter_id: "p-plt",
    raw_name: "Platelet Count",
    value: 1.61,
    canonical_value: 1.61,
    unit: "Lakhs/cumm",
    ref_low: 1.5,
    ref_high: 4,
    ref_source: "printed_range",
    flag: "normal",
    quality_flags: [],
    parameters: { display_name: "Platelet Count", canonical_unit: "/µL" },
    ...over,
  };
}

describe("bugfix-units: extraction preserves the printed unit (positive)", () => {
  it("keeps or canonicalises every Indian unit convention from a table cell (never mangles)", () => {
    for (const [input, expected] of INDIAN_UNITS) {
      const rows = extractCandidateRows(ocrWithTable("Platelet Count", "1.61", input, "1.5-4"));
      expect(rows[0]?.unit, input).toBe(expected);
    }
  });

  it("keeps 'Lakhs/cumm' from the raw-text fallback line", () => {
    const rows = extractCandidateRows(
      ocrWithRawText("Platelet Count 1.61 Lakhs/cumm 1.5-4"),
    );
    expect(rows[0]?.unit).toBe("Lakhs/cumm");
  });

  it("repairs the reconstruction whitespace that truncated the live report (the ACTUAL bug)", () => {
    // Positional text reconstruction rendered "Lakhs/cumm" as "Lakhs/ cumm",
    // and the old regex captured only "Lakhs/" (this is what the live DB stored).
    for (const [line, expected] of [
      ["Platelet Count 1.61 Lakhs/ cumm 1.5-4", "Lakhs/cumm"],
      ["Platelet Count 1.61 Lakhs / cumm 1.5-4", "Lakhs/cumm"],
      ["RBC Count 4.5 Millions/ cumm 4.5-5.5", "Millions/cumm"],
      ["Total Leucocyte Count 7000 cells/ cumm 4000-11000", "cells/cumm"],
    ] as const) {
      const rows = extractCandidateRows(ocrWithRawText(line));
      expect(rows[0]?.unit).toBe(expected);
    }
  });

  it("still parses the range after the (now longer) unit", () => {
    const rows = extractCandidateRows(
      ocrWithRawText("Platelet Count 1.61 Lakhs/ cumm 1.5-4"),
    );
    expect(rows[0]?.printedRangeLow).toBe(1.5);
    expect(rows[0]?.printedRangeHigh).toBe(4);
  });

  it("does not invent a unit for a unit-less ratio", () => {
    const rows = extractCandidateRows(ocrWithRawText("TC/HDL Ratio 3.2 0.8-4.5"));
    expect(rows[0]?.unit).toBe("");
    expect(rows[0]?.printedRangeLow).toBe(0.8);
  });
});

describe("bugfix-units: display shows the printed value + unit (positive)", () => {
  it("a platelet of 1.61 Lakhs/cumm renders as printed, not /µL", () => {
    const view = buildResultsView([row()], null);
    const p = view.params[0];
    expect(p.unit).toBe("Lakhs/cumm");
    expect(p.value).toBe(1.61);
  });

  it("Millions/cumm and /cumm are preserved on display", () => {
    for (const u of ["Millions/cumm", "/cumm"]) {
      const view = buildResultsView([row({ unit: u })], null);
      expect(view.params[0].unit).toBe(u);
    }
  });
});

describe("bugfix-units: no silent relabel (negative)", () => {
  it("the displayed unit equals the printed unit, NEVER the dictionary canonical_unit", () => {
    // The exact BUG 6 regression: printed Lakhs/cumm, dictionary /µL, printed
    // range → must show Lakhs/cumm.
    const view = buildResultsView([row()], null);
    expect(view.params[0].unit).toBe("Lakhs/cumm");
    expect(view.params[0].unit).not.toBe("/µL");
  });

  it("the value is not converted when no conversion happened (printed value shown)", () => {
    // canonical_value differs (a stale/partial value) but the printed range is
    // authoritative → show the printed value, consistent with the printed unit.
    const view = buildResultsView(
      [row({ value: 1.61, canonical_value: 161000 })],
      null,
    );
    expect(view.params[0].value).toBe(1.61);
    expect(view.params[0].unit).toBe("Lakhs/cumm");
  });

  it("when the range genuinely comes from the canonical dictionary, value+unit are canonical (still consistent)", () => {
    const view = buildResultsView(
      [
        row({
          ref_source: "WHO",
          value: 1.61,
          canonical_value: 161000,
          unit: "Lakhs/cumm",
          parameters: { display_name: "Platelet Count", canonical_unit: "/µL" },
        }),
      ],
      null,
    );
    // Range is canonical → show the canonical scale so value/range/unit agree.
    expect(view.params[0].unit).toBe("/µL");
    expect(view.params[0].value).toBe(161000);
  });
});

describe("bugfix-units: edge", () => {
  it("a unit with a superscript / µ survives", () => {
    const rows = extractCandidateRows(ocrWithTable("Platelet Count", "161", "×10³/µL", "150-450"));
    expect(rows[0]?.unit).toBe("×10³/µL");
  });

  it("an absent unit is empty, never a wrong unit", () => {
    const view = buildResultsView([row({ unit: null, parameters: { display_name: "X", canonical_unit: null } })], null);
    expect(view.params[0].unit).toBe("");
  });

  it("a long unit string is not clipped", () => {
    const rows = extractCandidateRows(ocrWithTable("WBC", "7000", "thousands/cumm", "4000-11000"));
    expect(rows[0]?.unit).toBe("thousands/cumm");
  });
});
