import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Phase 1 (branding) — the header lockup composes the mark (an image) and the
 * wordmark (LIVE text in Fraunces) separately, per the founder decision. There
 * is no component-render harness in this repo (no RTL); visible behaviour is
 * asserted in e2e/branding-header.spec.ts. These lock the source-level
 * structure that guarantees the accessibility contract.
 */
const ROOT = process.cwd();
const header = readFileSync(join(ROOT, "components/SiteHeader.tsx"), "utf8");
const nav = readFileSync(join(ROOT, "components/HeaderNav.tsx"), "utf8");
const layout = readFileSync(join(ROOT, "app/layout.tsx"), "utf8");

describe("branding header — positive", () => {
  it("renders the mark as an image sourced from /logo.svg", () => {
    expect(header).toMatch(/src=["']\/logo\.svg["']/);
  });

  it("renders the wordmark as LIVE text ({brand.name}) inside a <span>", () => {
    // A <span> whose child expression is {brand.name} — not an <img>.
    expect(header).toMatch(/<span[^>]*>\s*\{brand\.name\}\s*<\/span>/);
  });

  it("the whole lockup links to /", () => {
    expect(header).toMatch(/<Link[\s\S]*?href=["']\/["'][\s\S]*?src=["']\/logo\.svg["']/);
  });

  it("declares the apple-touch icon and favicon in layout metadata", () => {
    expect(layout).toMatch(/icons:\s*\{[\s\S]*?apple:\s*["']\/apple-touch-icon\.png["']/);
    expect(layout).toMatch(/icons:\s*\{[\s\S]*?icon:\s*["']\/favicon\.ico["']/);
  });
});

describe("branding header — negative", () => {
  it("the wordmark is live text, not an image (brand name never used as alt)", () => {
    expect(header).not.toMatch(/alt=["']ReadMyReport["']/);
    expect(header).not.toMatch(/alt=\{brand\.name\}/);
    // The wordmark flows from lib/brand — it is rendered as {brand.name}, never
    // as an <img> or an alt attribute.
    expect(header).toMatch(/>\s*\{brand\.name\}\s*</);
  });

  it("the mark carries NO redundant alt text duplicating the wordmark (empty alt + aria-hidden)", () => {
    // The <img> in the header uses alt="" and aria-hidden="true".
    const imgTag = header.match(/<img[\s\S]*?\/>/)?.[0] ?? "";
    expect(imgTag).toMatch(/alt=["']["']/);
    expect(imgTag).toMatch(/aria-hidden=["']?(true|\{true\})/);
  });

  it("no tailwind.config.ts was created (Tailwind v4: tokens live in globals.css @theme)", () => {
    expect(existsSync(join(ROOT, "tailwind.config.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "tailwind.config.js"))).toBe(false);
    expect(existsSync(join(ROOT, "tailwind.config.mjs"))).toBe(false);
  });
});

describe("branding header — edge", () => {
  it("the mark is a compact, non-wrapping sibling of the wordmark (survives if the SVG fails)", () => {
    // img and the wordmark text are siblings inside the lockup: if the image
    // fails to load, the live text still identifies the brand.
    const lockup = header.match(/<Link[\s\S]*?<\/Link>/)?.[0] ?? "";
    expect(lockup).toMatch(/src=["']\/logo\.svg["']/);
    expect(lockup).toMatch(/\{brand\.name\}/);
    // shrink-0 keeps the mark from forcing the nav to wrap at narrow widths.
    expect(lockup).toMatch(/shrink-0/);
  });

  it("the mark has explicit width/height to avoid layout shift at any viewport", () => {
    const imgTag = header.match(/<img[\s\S]*?\/>/)?.[0] ?? "";
    expect(imgTag).toMatch(/width=\{?\d+\}?/);
    expect(imgTag).toMatch(/height=\{?\d+\}?/);
  });

  it("the mobile menu panel also shows the mark beside the wordmark", () => {
    expect(nav).toMatch(/src=["']\/logo\.svg["']/);
  });
});
