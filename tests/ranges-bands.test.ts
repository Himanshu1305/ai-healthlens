/**
 * tests/ranges-bands.test.ts — RANGES Phase 3: show every printed band on the
 * results page. parseDisplayBands is display-only (never affects flagging, never
 * invents a band); ParameterCard renders the bands beneath the value line.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parseDisplayBands } from "@/lib/results/bands";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";

const root = fileURLToPath(new URL("..", import.meta.url));
const card = readFileSync(join(root, "components/ParameterCard.tsx"), "utf8");

describe("Phase 3 — positive: every band is shown", () => {
  it("a banded parameter shows every band with human-readable bounds", () => {
    const bands = parseDisplayBands(
      "Low (desirable): < 200 Moderate (borderline): 200–239 mg/dL High: >/= 240 mg/dL",
    );
    expect(bands.map((b) => `${b.label}: ${b.text}`)).toEqual([
      "Desirable: under 200",
      "Borderline: 200–239",
      "High: 240 and above",
    ]);
  });

  it("the value line still marks the desirable range (ref_low/ref_high) for a banded param", () => {
    const row: DbReportParameter = {
      parameter_id: null, raw_name: "Cholesterol - Total", value: 164, canonical_value: 164,
      unit: "mg/dL", ref_low: null, ref_high: 200, ref_source: "printed_range",
      ref_text: "Low (desirable): < 200 Moderate (borderline): 200–239 High: >/= 240", flag: "normal",
      quality_flags: [], parameters: null,
    };
    const p = buildResultsView([row], null).params[0];
    expect(p.hasRange).toBe(true);
    expect(p.refHigh).toBe(200);
    expect(parseDisplayBands(p.refText).length).toBe(3);
  });

  it("a simple range renders no extra bands (the ValueLine already shows it)", () => {
    expect(parseDisplayBands("3.5 - 8.5")).toEqual([]);
    expect(parseDisplayBands("13-17")).toEqual([]);
  });

  it("the card renders the bands beneath the value line, wrapping on mobile", () => {
    expect(card).toMatch(/const bands = parseDisplayBands\(p\.refText\)/);
    expect(card).toMatch(/data-testid="printed-bands"/);
    expect(card).toMatch(/bands\.length > 0 &&/);
    expect(card).toMatch(/flex-wrap/); // wraps rather than overflowing at 390px
  });
});

describe("Phase 3 — negative", () => {
  it("a parameter with no range shows no bands (and no flag)", () => {
    expect(parseDisplayBands(null)).toEqual([]);
    expect(parseDisplayBands("")).toEqual([]);
    const row: DbReportParameter = {
      parameter_id: null, raw_name: "X", value: 164, canonical_value: 164, unit: "mg/dL",
      ref_low: null, ref_high: null, ref_source: "none", ref_text: null, flag: "unparsed",
      quality_flags: [], parameters: null,
    };
    const p = buildResultsView([row], null).params[0];
    expect(p.flag).toBe("unparsed");
    expect(parseDisplayBands(p.refText)).toEqual([]);
  });

  it("bands are never invented from unparseable text", () => {
    expect(parseDisplayBands("see comment")).toEqual([]);
    expect(parseDisplayBands("refer clinician")).toEqual([]);
  });
});

describe("Phase 3 — edge", () => {
  it("five bands all render (LDL)", () => {
    const bands = parseDisplayBands(
      "Desirable: <100 Above desirable: 100 - 129 Borderline high: 130 - 159 High: 160 - 189 Very high: >=190",
    );
    expect(bands.length).toBe(5);
    expect(bands[0]).toEqual({ label: "Desirable", text: "under 100" });
    expect(bands[4]).toEqual({ label: "Very high", text: "190 and above" });
  });
});
