import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { phenoAge, phenoAgeXb, phenoAgeBand, type PhenoAgeInputs } from "@/lib/calculators/phenoage";

const base: PhenoAgeInputs = {
  age: 50, albuminGdl: 4.5, creatinineMgdl: 0.9, glucoseMgdl: 90, crpMgL: 1,
  lymphocytePct: 30, mcvFl: 90, rdwPct: 13, alpUL: 70, wbcThousand: 6,
};

describe("PhenoAge (Levine 2018, BioAge closed form)", () => {
  it("matches the Gompertz mortality-score form exactly", () => {
    const g = 0.007692696;
    const xb = phenoAgeXb(base);
    const M = 1 - Math.exp((-Math.exp(xb) * (Math.exp(120 * g) - 1)) / g);
    const alt = 141.50225 + Math.log(-0.0055305 * Math.log(1 - M)) / 0.090165;
    expect(phenoAge(base)).toBeCloseTo(alt, 4);
  });
  it("gives plausible values", () => {
    expect(phenoAge(base)).toBeCloseTo(41.78, 1);
    const worse = phenoAge({ ...base, glucoseMgdl: 160, crpMgL: 12, rdwPct: 16, albuminGdl: 3.6, wbcThousand: 10 });
    expect(worse).toBeGreaterThan(phenoAge(base) + 20);
  });
  it("refuses missing or implausible inputs", () => {
    expect(phenoAge({ ...base, rdwPct: NaN })).toBeNaN();
    expect(phenoAge({ ...base, creatinineMgdl: 90 })).toBeNaN(); // µmol/L typed into mg/dL
  });
  it("floors undetectable CRP instead of returning -Infinity", () => {
    expect(Number.isFinite(phenoAge({ ...base, crpMgL: 0 }))).toBe(true);
  });
  it("bands the gap honestly", () => {
    expect(phenoAgeBand(45, 50).key).toBe("younger");
    expect(phenoAgeBand(50.5, 50).key).toBe("similar");
    expect(phenoAgeBand(55, 50).key).toBe("older");
  });
  it("page cites the source and never promises lifespan", () => {
    const src = readFileSync("app/calculators/biological-age/page.tsx", "utf8");
    expect(src).toMatch(/Levine ME/);
    expect(src).toMatch(/does not predict how long you will live/);
    expect(src).not.toMatch(/you will live to|life expectancy of/i);
  });
});
