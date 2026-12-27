import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";

/** 0032 — the India test catalogue migration stays collision-free. */
const sql = readFileSync("supabase/migrations/0032_india_test_catalogue.sql", "utf8");
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const params = [...sql.matchAll(/^\s+\('([^']+)', '((?:[^']|'')+)', '([^']*)', (?:'[^']*'|null)\)/gm)].map((m) => ({
  canonical: m[1],
  display: m[2].replace(/''/g, "'"),
}));
const synBlock = sql.slice(sql.indexOf("'india-catalogue'"));
const syns = [...synBlock.matchAll(/^\s+\('([^']+)', '((?:[^']|'')+)'\)/gm)].map((m) => ({
  canonical: m[1],
  synonym: m[2].replace(/''/g, "'"),
}));

describe("India test catalogue (0032)", () => {
  it("adds a broad set of tests", () => {
    expect(params.length).toBeGreaterThan(200);
    expect(syns.length).toBeGreaterThan(300);
  });
  it("covers the tests Indian reports print that we used to miss", () => {
    const names = new Set(params.map((p) => p.canonical));
    for (const c of ["bun", "blood_glucose", "amylase", "lipase", "rdw_sd", "plateletcrit", "p_lcr", "immature_granulocytes", "anti_ccp", "total_ige", "lead", "vitamin_d3", "widal_o", "hbsag", "urine_bilirubin", "fibrinogen", "valproate"]) {
      expect(names.has(c), c).toBe(true);
    }
  });
  it("no name is claimed by two tests", () => {
    const owner = new Map<string, string>();
    for (const p of params) for (const k of [norm(p.canonical), norm(p.display)]) {
      expect(owner.get(k) ?? p.canonical, k).toBe(p.canonical);
      owner.set(k, p.canonical);
    }
    for (const s of syns) {
      const k = norm(s.synonym);
      expect(owner.get(k) ?? s.canonical, k).toBe(s.canonical);
      owner.set(k, s.canonical);
    }
  });
  it("never adds risky 1–2 letter element symbols or generic words as synonyms", () => {
    const bad = new Set(["u", "v", "co", "cr", "pct", "colour", "volume", "bacteria", "appearance"]);
    for (const s of syns) expect(bad.has(norm(s.synonym)), s.synonym).toBe(false);
  });
  it("unhooks the two wrong old synonyms before inserting", () => {
    expect(sql).toMatch(/delete from public\.parameter_synonyms[\s\S]*rdw-sd[\s\S]*urea\/creatinine ratio/);
  });
});
