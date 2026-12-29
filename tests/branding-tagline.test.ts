import { describe, it, expect } from "vitest";
import { homepageSource } from "./_homepage";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { brand } from "@/lib/brand";

/**
 * Phase 2 (branding) — the finalised tagline is verbatim and singular, lives in
 * exactly one place (lib/brand.ts) and is imported everywhere it appears, so it
 * can never drift. These lock the single-source contract; visible rendering is
 * asserted in e2e/branding-tagline.spec.ts.
 */
const ROOT = process.cwd();
const FINAL_TAGLINE = "Understand your results. Ask better questions.";

const footer = readFileSync(join(ROOT, "components/SiteFooter.tsx"), "utf8");
const home = homepageSource();
const layout = readFileSync(join(ROOT, "app/layout.tsx"), "utf8");

/** Every source file under the given dirs (skips node_modules/.next/etc.). */
function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) {
      if (["node_modules", ".next", ".open-next", ".git", ".wrangler"].includes(entry)) continue;
      walk(p, out);
    } else if (/\.(ts|tsx|js|jsx|json)$/.test(entry)) {
      out.push(p);
    }
  }
  return out;
}

describe("branding tagline — positive", () => {
  it("the finalised tagline constant exists in lib/brand.ts", () => {
    expect(brand.tagline).toBe(FINAL_TAGLINE);
  });

  it("the footer renders the tagline from lib/brand (not a hardcoded string)", () => {
    expect(footer).toMatch(/\{brand\.tagline\}/);
  });

  it("the homepage renders the tagline from lib/brand", () => {
    expect(home).toMatch(/\{brand\.tagline\}/);
  });
});

describe("branding tagline — negative (critical)", () => {
  it("the tagline string is NOT hardcoded anywhere outside lib/brand.ts", () => {
    const offenders: string[] = [];
    for (const dir of ["app", "components", "lib", "locales"]) {
      for (const file of walk(join(ROOT, dir))) {
        if (file.endsWith(join("lib", "brand.ts"))) continue; // the single source
        if (readFileSync(file, "utf8").includes(FINAL_TAGLINE)) {
          offenders.push(file.replace(ROOT + "/", ""));
        }
      }
    }
    expect(offenders, `tagline hardcoded in: ${offenders.join(", ")}`).toEqual([]);
  });

  it("no variant or paraphrase: it is a SINGLE line, exact, 46 chars", () => {
    expect(brand.tagline).not.toContain("\n");
    expect(brand.tagline.length).toBe(46);
    // The earlier, rejected multi-clause forms must not be the tagline.
    expect(brand.tagline).not.toContain("Track your health over time");
    expect(brand.tagline).not.toContain("Prepare better questions for your doctor");
  });

  it("no meta description exceeds 155 chars (homepage/layout description)", () => {
    // The layout description flows from the OG_DESCRIPTION constant.
    const m = layout.match(/OG_DESCRIPTION\s*=\s*\n?\s*"([^"]+)"/);
    expect(m, "layout metadata description found").not.toBeNull();
    expect((m![1]).length).toBeLessThanOrEqual(155);
  });
});

describe("branding tagline — edge", () => {
  it("the tagline is short enough to wrap on one or two lines on a phone", () => {
    // 46 chars ≈ well under the ~72-char single-line budget; guards against a
    // future edit growing it into a paragraph that would overflow at 390px.
    expect(brand.tagline.length).toBeLessThan(60);
  });

  it("the tagline appears exactly once in lib/brand.ts (no accidental dup)", () => {
    const src = readFileSync(join(ROOT, "lib/brand.ts"), "utf8");
    const count = src.split(FINAL_TAGLINE).length - 1;
    expect(count).toBe(1);
  });
});
