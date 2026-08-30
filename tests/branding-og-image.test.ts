import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { brand } from "@/lib/brand";

/**
 * Phase 5 (branding) — the OpenGraph share card. A real PNG at exactly
 * 1200×630, referenced at an absolute URL. The old placeholder SVG is no longer
 * referenced by any page.
 */
const ROOT = process.cwd();
const PNG = join(ROOT, "public/og-default.png");
const SVG_SOURCE = join(ROOT, "public/og-default.svg");
const layout = readFileSync(join(ROOT, "app/layout.tsx"), "utf8");

/** Read width/height from a PNG's IHDR chunk (big-endian, bytes 16–23). */
function pngSize(path: string): { width: number; height: number } {
  const b = readFileSync(path);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) {
      if (["node_modules", ".next", ".open-next", ".git"].includes(entry)) continue;
      walk(p, out);
    } else if (/\.(ts|tsx)$/.test(entry)) out.push(p);
  }
  return out;
}

describe("OG image — positive", () => {
  it("public/og-default.png exists at exactly 1200×630", () => {
    expect(existsSync(PNG)).toBe(true);
    expect(pngSize(PNG)).toEqual({ width: 1200, height: 630 });
  });

  it("the metadata references the PNG at an absolute URL", () => {
    expect(layout).toContain("/og-default.png");
    expect(layout).toMatch(/\$\{brand\.deployedUrl\}\/og-default\.png/);
    // The deployed URL is always absolute (has a scheme+host); production is https.
    expect(brand.deployedUrl).toMatch(/^https?:\/\/[^/]+/);
    expect(brand.productionUrl).toMatch(/^https:\/\//);
  });

  it("the tagline appears in the image (present in the SVG source it is built from)", () => {
    expect(existsSync(SVG_SOURCE)).toBe(true);
    const src = readFileSync(SVG_SOURCE, "utf8");
    expect(src).toContain(brand.tagline);
    expect(src).toContain(brand.name);
  });
});

describe("OG image — negative", () => {
  it("no page references the old og-default.svg", () => {
    const offenders = walk(join(ROOT, "app"))
      .concat(walk(join(ROOT, "lib")))
      .filter((f) => readFileSync(f, "utf8").includes("og-default.svg"));
    expect(offenders.map((f) => f.replace(ROOT + "/", ""))).toEqual([]);
  });

  it("no OpenGraph image URL is relative (every og-default.png ref carries a base)", () => {
    const bad: string[] = [];
    for (const f of walk(join(ROOT, "app")).concat(walk(join(ROOT, "lib")))) {
      const src = readFileSync(f, "utf8");
      for (const line of src.split("\n")) {
        if (!line.includes("og-default.png")) continue;
        const absolute = /\$\{[^}]*\}\/og-default\.png/.test(line) || /https:\/\/[^\s"'`]*og-default\.png/.test(line);
        if (!absolute) bad.push(`${f.replace(ROOT + "/", "")}: ${line.trim()}`);
      }
    }
    expect(bad, `relative OG refs: ${bad.join(" | ")}`).toEqual([]);
  });
});

describe("OG image — edge", () => {
  it("the file size is reasonable for fast loading (< 200KB)", () => {
    expect(statSync(PNG).size).toBeLessThan(200 * 1024);
  });

  it("text is large enough to stay legible in a small preview thumbnail", () => {
    // Proxy for the manual thumbnail check (the card was visually inspected at
    // full size): the wordmark and tagline are set large relative to 1200×630.
    const src = readFileSync(SVG_SOURCE, "utf8");
    const sizes = [...src.matchAll(/font-size="(\d+)"/g)].map((m) => Number(m[1]));
    const wordmark = Math.max(...sizes);
    expect(wordmark).toBeGreaterThanOrEqual(64); // wordmark
    expect(src).toMatch(new RegExp(`font-size="[3-9]\\d"[^>]*>${brand.tagline.slice(0, 10)}`)); // tagline ≥ 30px
  });
});
