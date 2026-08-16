import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPageByCanonical } from "@/content/parameters/data";
import { VALUE_BANDS } from "@/content/parameters/value-bands";
import { isApprovedBody, BODY_DOMAINS } from "@/lib/content/citations";
import { DRUG_RE, DOSAGE_RE, SELF_DIAGNOSIS_RE } from "@/lib/content/plain-language";
import type { ValueBand } from "@/content/parameters/types";

const allBands = (): { canonical: string; band: ValueBand }[] =>
  PARAMETER_PAGES.flatMap((p) =>
    (p.valueBandSets ?? []).flatMap((s) =>
      s.bands.map((band) => ({ canonical: p.canonical, band })),
    ),
  );

const numericLow = (b: ValueBand) => (b.low === null ? -Infinity : b.low);
const numericHigh = (b: ValueBand) => (b.high === null ? Infinity : b.high);

describe("Phase 1 — value bands (positive)", () => {
  it("every band names a non-empty source", () => {
    for (const { canonical, band } of allBands())
      expect(band.source?.body, `${canonical}/${band.label}`).toBeTruthy();
  });

  it("bands within a set do not overlap and are ordered ascending", () => {
    for (const p of PARAMETER_PAGES)
      for (const set of p.valueBandSets ?? []) {
        for (let i = 1; i < set.bands.length; i++) {
          const prev = set.bands[i - 1];
          const cur = set.bands[i];
          // ascending by low bound
          expect(numericLow(cur)).toBeGreaterThanOrEqual(numericLow(prev));
          // [low, high) semantics: previous high == current low (contiguous, no overlap)
          expect(numericHigh(prev)).toBeLessThanOrEqual(numericLow(cur));
        }
      }
  });

  it("every commonValue falls inside its band's [low, high) range", () => {
    for (const { canonical, band } of allBands())
      for (const v of band.commonValues) {
        const n = Number(v);
        expect(Number.isFinite(n), `${canonical}/${band.label}/${v}`).toBe(true);
        if (band.low !== null) expect(n, `${canonical}/${v}`).toBeGreaterThanOrEqual(band.low);
        if (band.high !== null) expect(n, `${canonical}/${v}`).toBeLessThan(band.high);
      }
  });

  it("HbA1c, Fasting Glucose, LDL, Hemoglobin, eGFR all have bands", () => {
    for (const name of ["HbA1c", "Fasting Glucose", "LDL Cholesterol", "Hemoglobin", "eGFR"]) {
      const p = getParameterPageByCanonical(name)!;
      expect(p.valueBandSets?.length, name).toBeGreaterThan(0);
    }
  });

  it("band sources cover the band's parameter domain (T4)", () => {
    const panelOf = (canonical: string) =>
      getParameterPageByCanonical(canonical)!.panel;
    for (const { canonical, band } of allBands()) {
      const domains = BODY_DOMAINS[band.source.body];
      if (!domains) continue; // body not in the domain map is checked elsewhere
      expect(domains, `${band.source.body} for ${canonical}`).toContain(panelOf(canonical));
    }
  });
});

describe("Phase 1 — value bands (negative)", () => {
  it("no band exists without a recognised citation body (across ALL parameters)", () => {
    for (const { canonical, band } of allBands())
      expect(isApprovedBody(band.source.body), `${canonical}/${band.label}`).toBe(true);
  });

  it("no band prose or question names a drug or dosage", () => {
    for (const { band } of allBands()) {
      expect(DRUG_RE.test(band.whatItMeans)).toBe(false);
      expect(DOSAGE_RE.test(band.whatItMeans)).toBe(false);
      for (const q of band.discussWithDoctor) {
        expect(DRUG_RE.test(q)).toBe(false);
        expect(DOSAGE_RE.test(q)).toBe(false);
      }
    }
  });

  it("no band label or prose uses a diagnosis/self-diagnosis phrase", () => {
    for (const { band } of allBands()) {
      expect(/\byou have (?:diabetes|cancer|anaemia)\b/i.test(band.whatItMeans)).toBe(false);
      for (const q of band.discussWithDoctor)
        expect(SELF_DIAGNOSIS_RE.test(q)).toBe(false);
    }
  });

  it("no band is styled critical/red unless the band is marked critical", () => {
    // No current band is a panic level; assert none is flagged critical, so no
    // red styling can render (the component only reddens critical bands).
    for (const { band } of allBands()) expect(band.critical ?? false).toBe(false);
  });
});

describe("Phase 1 — value bands (edge)", () => {
  it("open-ended bands use null for the open side exactly once per set edge", () => {
    for (const p of PARAMETER_PAGES)
      for (const set of p.valueBandSets ?? []) {
        expect(set.bands[0].low).toBeNull(); // lowest band open below
        expect(set.bands[set.bands.length - 1].high).toBeNull(); // highest band open above
      }
  });

  it("a decimal boundary value belongs to exactly one band ([low, high))", () => {
    const hba1c = getParameterPageByCanonical("HbA1c")!;
    const bands = hba1c.valueBandSets![0].bands;
    const owning = bands.filter(
      (b) => (b.low === null || 5.7 >= b.low) && (b.high === null || 5.7 < b.high),
    );
    expect(owning).toHaveLength(1);
    expect(owning[0].label).toContain("Prediabetes");
  });

  it("sex-specific parameters render two sets (male + female)", () => {
    for (const name of ["Hemoglobin", "HDL Cholesterol"]) {
      const sets = getParameterPageByCanonical(name)!.valueBandSets!;
      expect(sets.map((s) => s.sex).sort()).toEqual(["female", "male"]);
    }
  });

  it("exactly the intended 10 parameters carry bands; the rest use the fallback", () => {
    const banded = PARAMETER_PAGES.filter((p) => (p.valueBandSets?.length ?? 0) > 0);
    expect(banded.map((p) => p.canonical).sort()).toEqual(Object.keys(VALUE_BANDS).sort());
    expect(banded.length).toBe(10);
  });
});
