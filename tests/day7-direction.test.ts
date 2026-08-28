import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PARAMETER_PAGES, getParameterPageByCanonical } from "@/content/parameters/data";
import { DIRECTION_OVERRIDES, directionFor } from "@/content/parameters/directions";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";

const DIRS = new Set(["higher_is_better", "lower_is_better", "balance"]);

describe("day7 direction — data (positive)", () => {
  it("every parameter has a valid direction + non-empty explanation", () => {
    for (const p of PARAMETER_PAGES) {
      expect(DIRS.has(p.direction)).toBe(true);
      expect(p.directionExplanation.trim().length).toBeGreaterThan(0);
    }
  });

  it("HDL is higher_is_better with a citation; LDL is lower_is_better with a citation", () => {
    const hdl = getParameterPageByCanonical("HDL Cholesterol")!;
    expect(hdl.direction).toBe("higher_is_better");
    expect(hdl.directionSource?.body).toBeTruthy();
    const ldl = getParameterPageByCanonical("LDL Cholesterol")!;
    expect(ldl.direction).toBe("lower_is_better");
    expect(ldl.directionSource?.body).toBeTruthy();
  });

  it("sodium is balance (default) and corrects the misconception", () => {
    const na = getParameterPageByCanonical("Sodium")!;
    expect(na.direction).toBe("balance");
    expect(na.directionExplanation.toLowerCase()).toContain("higher or lower");
    expect(na.directionSource).toBeUndefined();
  });

  it("balance dominates (default) — far more balance than directional", () => {
    const balance = PARAMETER_PAGES.filter((p) => p.direction === "balance").length;
    const directional = PARAMETER_PAGES.length - balance;
    expect(balance).toBeGreaterThan(directional);
  });
});

describe("day7 direction — citation discipline (negative)", () => {
  it("NO non-balance direction lacks a directionSource (across ALL parameters)", () => {
    for (const p of PARAMETER_PAGES) {
      if (p.direction !== "balance") {
        expect(p.directionSource, `${p.canonical} missing directionSource`).toBeTruthy();
        expect(p.directionSource!.body.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("every override entry is non-balance and carries a source", () => {
    for (const [name, o] of Object.entries(DIRECTION_OVERRIDES)) {
      expect(o.direction === "higher_is_better" || o.direction === "lower_is_better").toBe(true);
      expect(o.source.body.trim().length, name).toBeGreaterThan(0);
    }
  });

  it("the direction chip never uses the critical-red token", () => {
    const src = readFileSync(join(process.cwd(), "components/DirectionChip.tsx"), "utf8");
    expect(src).not.toMatch(/status-critical/);
    expect(src).not.toMatch(/\bred-\d|text-red|bg-red/);
    // colour + icon + text label present for all three states. Content V2
    // (Phase 1): the founder-chosen labels now live in lib/content/direction.ts
    // (a pure .ts module) so vitest can import them under jsx:"preserve".
    const labels = readFileSync(join(process.cwd(), "lib/content/direction.ts"), "utf8");
    expect(labels).toMatch(/Higher is generally better/);
    expect(labels).toMatch(/Lower is generally better/);
    expect(labels).toMatch(/Best within range, not higher or lower/);
    expect(labels).not.toMatch(/Kept in balance/);
  });
});

describe("day7 direction — never overrides the computed flag (safety-critical)", () => {
  it("a high HDL value keeps its computed flag; direction is only context", () => {
    // HDL direction is higher_is_better, yet a value above the lab range must
    // still surface as flagged — the direction must NOT flip it to 'good'.
    expect(directionFor("HDL Cholesterol")).toBe("higher_is_better");
    const rows: DbReportParameter[] = [
      {
        parameter_id: null,
        raw_name: "HDL Cholesterol",
        value: 95,
        canonical_value: 95,
        unit: "mg/dL",
        ref_low: 40,
        ref_high: 60,
        ref_source: "printed_range",
        flag: "high",
        quality_flags: [],
        parameters: null,
      },
    ];
    const view = buildResultsView(rows, null);
    const hdl = view.params.find((p) => p.canonical === "HDL Cholesterol");
    expect(hdl?.flag).toBe("high"); // unchanged by direction
  });
});

describe("day7 direction — edge cases", () => {
  it("a parameter with no override is balance (never guessed)", () => {
    expect(directionFor("Creatinine")).toBe("balance");
    expect(directionFor("TSH")).toBe("balance");
    expect(directionFor("Hemoglobin")).toBe("balance");
  });
});
