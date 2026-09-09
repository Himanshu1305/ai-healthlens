/**
 * tests/fixes2-ordering.test.ts — FIXES2 Phase 1: value/name BEFORE explanation.
 *
 * The founder's findings 1 & 5: on the comparison table, the change summary, and
 * the results page, the explanation arrived before the reader knew what it was
 * explaining. The reader needs the anchor first — WHAT am I looking at and WHAT
 * is the number — then the elaboration.
 *
 * These are pure DOM-ORDER / STRING-ORDER assertions (not mere presence), per the
 * permanent testing standard. The Playwright bounding-box checks live in
 * e2e/fixes2-journey.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { buildSynthesisPartA } from "@/lib/results/synthesis";
import { buildCompareChangeSummary } from "@/lib/compare/summary";
import { buildComparison, type CompareReportInput } from "@/lib/compare/build";
import { getParameterPageByCanonical } from "@/content/parameters/data";

const roleOf = (c: string) => getParameterPageByCanonical(c)?.inPlainWords ?? undefined;

describe("FIXES2 Phase 1 — synthesis Part A: value before explanation (positive)", () => {
  it("Part A is a value anchor and no longer repeats the card one-liner (FIXES3 finding 7)", () => {
    const role = "Haemoglobin is what carries oxygen from your lungs to the rest of your body";
    const [entry] = buildSynthesisPartA([
      {
        canonical: "Hemoglobin",
        value: 11.4,
        unit: "g/dL",
        flag: "borderline_low",
        refLow: 12,
        refHigh: 15,
        bodyRole: role,
      },
    ]);
    expect(entry).toContain("Your Hemoglobin is");
    expect(entry).toContain("11.4 g/dL");
    // FIXES3 finding 7: the card one-liner (bodyRole) is NO LONGER woven into
    // Part A — that verbatim duplication is what the founder rejected.
    expect(entry).not.toContain(role);
    expect(entry.trimStart().startsWith("Your Hemoglobin")).toBe(true);
  });
});

describe("FIXES2 Phase 1 — compare change summary: change before explanation (positive)", () => {
  const reports = (): CompareReportInput[] => [
    {
      id: "new",
      report_date: "2026-02-01",
      created_at: "2026-02-01",
      params: [{ canonical: "Hemoglobin", category: "cbc", value: 11.4, unit: "g/dL", flag: "borderline_low" }],
    },
    {
      id: "old",
      report_date: "2026-01-01",
      created_at: "2026-01-01",
      params: [{ canonical: "Hemoglobin", category: "cbc", value: 15.1, unit: "g/dL", flag: "normal" }],
    },
  ];

  it("the change text is the movement only — no restated one-liner (FIXES3 finding 14)", () => {
    const s = buildCompareChangeSummary(buildComparison(reports()));
    const hb = s.changes.find((c) => c.canonical === "Hemoglobin")!;
    expect(hb.text).toContain("fell from 15.1 to 11.4");
    // The card one-liner is NOT appended (the compare table shows it).
    expect(hb.text).not.toContain(roleOf("Hemoglobin")!);
    expect(hb.text.trimStart().startsWith("Your Hemoglobin fell")).toBe(true);
  });
});

describe("FIXES2 Phase 1 — negative: no rendered surface places explanation before value", () => {
  it("ParameterCard renders name+value (rows 1-2) before the one-liner and AI prose", () => {
    const src = readFileSync("components/ParameterCard.tsx", "utf8");
    const iName = src.indexOf("{p.canonical}");
    // FINAL task-2: the value slot now renders {valueLabel} (detection-limit /
    // qualitative aware) under data-testid="card-value" — still rows 1-2.
    const iValue = src.indexOf('data-testid="card-value"');
    const iOneLiner = src.indexOf('data-testid="param-oneliner"');
    const iMeaning = src.indexOf('data-testid="ai-explanation"');
    expect(iName).toBeGreaterThan(-1);
    expect(iValue).toBeGreaterThan(-1);
    expect(iName).toBeLessThan(iValue);
    expect(iValue).toBeLessThan(iOneLiner);
    expect(iOneLiner).toBeLessThan(iMeaning);
  });

  it("CompareTable renders the value row before the one-liner row (finding 1)", () => {
    const src = readFileSync("components/CompareTable.tsx", "utf8");
    const iValueRow = src.indexOf('data-testid="compare-row"');
    const iOneLinerRow = src.indexOf('data-testid="compare-oneliner-row"');
    expect(iValueRow).toBeGreaterThan(-1);
    expect(iOneLinerRow).toBeGreaterThan(-1);
    // The value row is emitted before the one-liner row in the same row group.
    expect(iValueRow).toBeLessThan(iOneLinerRow);
    // The one-liner is no longer inside the sticky parameter <th>.
    const thBlock = src.slice(iValueRow, iOneLinerRow);
    expect(thBlock).not.toContain('data-testid="compare-oneliner"');
  });
});

describe("FIXES2 Phase 1 — edges", () => {
  it("a flagged parameter with no body-role renders the value sentence alone (no gap)", () => {
    const [entry] = buildSynthesisPartA([
      { canonical: "Widget", value: 9, unit: "u", flag: "high", refLow: 1, refHigh: 5 },
    ]);
    expect(entry).toBe("Your Widget is above your lab's range, at 9 u.");
    expect(entry).not.toMatch(/\s{2,}/); // no double space where a role would sit
  });

  it("a change with no body-role is just the movement sentence", () => {
    const s = buildCompareChangeSummary(
      buildComparison([
        {
          id: "n",
          report_date: "2026-02-01",
          created_at: "2026-02-01",
          params: [{ canonical: "ZZZ Unknown Assay", category: null, value: 9, unit: "u", flag: "normal" }],
        },
        {
          id: "o",
          report_date: "2026-01-01",
          created_at: "2026-01-01",
          params: [{ canonical: "ZZZ Unknown Assay", category: null, value: 5, unit: "u", flag: "normal" }],
        },
      ]),
    );
    expect(s.changes[0].text).toBe("Your ZZZ Unknown Assay rose from 5 to 9 u.");
  });
});
