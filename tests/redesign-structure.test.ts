/**
 * tests/redesign-structure.test.ts — PHASE 4. Triage by attention. The bucketing
 * that puts critical above everything, out-of-range in the expanded attention
 * section, and within-range in collapsed panel groups. The on-screen behaviour
 * (expand reveals the full card; critical visible to free users) is in
 * e2e/redesign-structure.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { triageParams, isCriticalFlag } from "@/lib/results/triage";

interface P {
  canonical: string;
  flag: string;
}
const p = (canonical: string, flag: string): P => ({ canonical, flag });

// A deterministic panel resolver for the test (no content dependency).
const PANEL: Record<string, string> = {
  Hemoglobin: "cbc",
  RBC: "cbc",
  "Platelet Count": "cbc",
  MCV: "cbc",
  "LDL Cholesterol": "lipid",
  "HDL Cholesterol": "lipid",
  Potassium: "electrolytes",
};
const panelOf = (c: string) => ({ key: PANEL[c] ?? "other", label: (PANEL[c] ?? "other").toUpperCase() });

describe("PHASE 4 — triage buckets (positive)", () => {
  it("out-of-range parameters go to the attention bucket; in-range to collapsed groups", () => {
    const t = triageParams(
      [p("Hemoglobin", "low"), p("MCV", "normal"), p("Platelet Count", "normal"), p("LDL Cholesterol", "high")],
      panelOf,
    );
    expect(t.attention.map((x) => x.canonical)).toEqual(["Hemoglobin", "LDL Cholesterol"]);
    // In-range grouped by panel.
    const cbc = t.withinGroups.find((g) => g.key === "cbc");
    expect(cbc?.params.map((x) => x.canonical)).toEqual(["MCV", "Platelet Count"]);
  });

  it("the group carries the correct count", () => {
    const t = triageParams([p("MCV", "normal"), p("Platelet Count", "normal")], panelOf);
    expect(t.withinGroups[0].params.length).toBe(2);
    expect(t.withinCount).toBe(2);
  });

  it("borderline values are attention (expanded), not within-range", () => {
    const t = triageParams([p("Hemoglobin", "borderline_low")], panelOf);
    expect(t.attention).toHaveLength(1);
    expect(t.withinGroups).toHaveLength(0);
  });
});

describe("PHASE 4 — critical is separated (negative / safety)", () => {
  it("a critical value is NEVER in a collapsed group or the attention bucket — it is in `critical`", () => {
    const t = triageParams(
      [p("Potassium", "critical_high"), p("MCV", "normal"), p("LDL Cholesterol", "high")],
      panelOf,
    );
    expect(t.critical.map((x) => x.canonical)).toEqual(["Potassium"]);
    // Not in any within group…
    for (const g of t.withinGroups) expect(g.params.map((x) => x.canonical)).not.toContain("Potassium");
    // …nor in attention.
    expect(t.attention.map((x) => x.canonical)).not.toContain("Potassium");
  });

  it("both critical flags are recognised", () => {
    expect(isCriticalFlag("critical_low")).toBe(true);
    expect(isCriticalFlag("critical_high")).toBe(true);
    expect(isCriticalFlag("high")).toBe(false);
    expect(isCriticalFlag("borderline_high")).toBe(false);
  });

  it("a collapsed group never contains a flagged value — a flagged group's members are elsewhere", () => {
    // CBC has one flagged (Hemoglobin low) and two normal. The flagged one is in
    // attention; only the normal ones form the collapsed CBC group.
    const t = triageParams(
      [p("Hemoglobin", "low"), p("MCV", "normal"), p("Platelet Count", "normal")],
      panelOf,
    );
    const cbc = t.withinGroups.find((g) => g.key === "cbc")!;
    for (const x of cbc.params) expect(["normal"]).toContain(x.flag);
    expect(t.attention.map((x) => x.canonical)).toContain("Hemoglobin");
  });
});

describe("PHASE 4 — edges", () => {
  it("an all-normal report has only collapsed groups, no attention", () => {
    const t = triageParams([p("MCV", "normal"), p("Platelet Count", "normal")], panelOf);
    expect(t.attention).toHaveLength(0);
    expect(t.critical).toHaveLength(0);
    expect(t.withinGroups.length).toBeGreaterThan(0);
  });

  it("an all-flagged report has no collapsed within-range section", () => {
    const t = triageParams([p("Hemoglobin", "low"), p("LDL Cholesterol", "high")], panelOf);
    expect(t.withinGroups).toHaveLength(0);
    expect(t.attention).toHaveLength(2);
  });

  it("a single-parameter report triages sensibly", () => {
    expect(triageParams([p("MCV", "normal")], panelOf).withinGroups).toHaveLength(1);
    expect(triageParams([p("Hemoglobin", "low")], panelOf).attention).toHaveLength(1);
  });

  it("an unparsed value lands in its own uncomparable bucket, not within-range", () => {
    const t = triageParams([p("Creatinine", "unparsed"), p("MCV", "normal")], panelOf);
    expect(t.uncomparable.map((x) => x.canonical)).toEqual(["Creatinine"]);
    expect(t.withinGroups.flatMap((g) => g.params.map((x) => x.canonical))).not.toContain("Creatinine");
  });
});
