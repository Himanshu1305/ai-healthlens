/**
 * tests/growth-keyword-gap.test.ts — GROWTH Task 17. The keyword-gap script runs
 * clean, writes a valid markdown brief with ≥10 gaps (each with a volume,
 * competition and suggested URL), never suggests a page that already exists, is
 * idempotent, and completes well under 60s.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const BRIEF = "/tmp/content-brief.md";

function run(): string {
  // --refresh rebuilds the existing-pages cache from live modules → deterministic.
  execSync("npx tsx scripts/keyword-gap-analysis.ts --refresh", { cwd: root, stdio: "ignore" });
  return readFileSync(BRIEF, "utf8");
}

describe("GROWTH Task 17 — keyword gap analysis", () => {
  let out: string;
  let elapsed = 0;
  beforeAll(() => {
    const t = Date.now();
    out = run();
    elapsed = Date.now() - t;
  });

  it("writes a valid markdown brief", () => {
    expect(existsSync(BRIEF)).toBe(true);
    expect(out).toMatch(/^# ReadMyReport — Content Gap Brief/);
    expect(out).toContain("| # | Keyword |");
  });

  it("identifies ≥10 gaps, each with volume, competition and a suggested URL", () => {
    const rows = out.split("\n").filter((l) => /^\| \d+ \|/.test(l));
    expect(rows.length).toBeGreaterThanOrEqual(10);
    for (const r of rows) {
      const cells = r.split("|").map((c) => c.trim());
      // | # | keyword | volume | competition | url | template |
      expect(cells[3]).toMatch(/[0-9]/); // volume
      expect(cells[4]).toMatch(/^(low|medium|high)$/); // competition
      expect(cells[5]).toMatch(/^\//); // suggested URL
    }
  });

  it("never suggests a page that already exists", async () => {
    const { publishedParameterPages } = await import("@/content/parameters/data");
    const existing = new Set(publishedParameterPages().map((p) => `/parameters/${p.slug}`));
    const suggested = out.split("\n").filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split("|")[5].trim());
    for (const url of suggested) expect(existing.has(url), url).toBe(false);
  });

  it("flags Hindi and hub structural gaps", () => {
    expect(out).toMatch(/Hindi gaps \(English page exists, no \/hi page\): \d+/);
    expect(out).toMatch(/Food pages with no linked nutrient hub: \d+/);
  });

  it("is idempotent and completes well under 60s", () => {
    expect(elapsed).toBeLessThan(60_000);
    const again = run();
    expect(again).toBe(out);
  });
});
