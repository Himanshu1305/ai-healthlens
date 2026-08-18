import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { brand } from "@/lib/brand";

/**
 * Phase 3 (rebrand) — node-env invariants for pages/components.
 * Actual DOM rendering (logo text, footer copyright, page <title>, body text)
 * is asserted in e2e/rebrand.spec.ts — node-env vitest cannot import .tsx
 * (lesson #10). Here we lock the string sources those renders read from.
 */
const root = join(__dirname, "..");
const OLD = /AI HealthLens/i;
const locales = JSON.parse(readFileSync(join(root, "locales", "en.json"), "utf8")) as Record<
  string,
  Record<string, string>
>;

const interp = (s: string) => s.replaceAll("{brand}", brand.name);

describe("phase 3 (rebrand) — positive", () => {
  it("email sender field is the ReadMyReport identity", () => {
    expect(brand.emailSender).toBe("ReadMyReport <hello@readmyreport.com>");
  });

  it("footer copyright renders the brand (SiteFooter reads brand.name)", () => {
    expect(brand.name).toBe("ReadMyReport");
    const src = readFileSync(join(root, "components", "SiteFooter.tsx"), "utf8");
    expect(src).toContain("{brand.name}");
    expect(OLD.test(src)).toBe(false);
  });

  it("header logo reads brand.name, not a hardcoded string", () => {
    const src = readFileSync(join(root, "components", "SiteHeader.tsx"), "utf8");
    expect(src).toContain("{brand.name}");
    expect(OLD.test(src)).toBe(false);
  });

  it("login heading interpolates to 'Sign in to ReadMyReport'", () => {
    expect(interp(locales.login.signInTo)).toBe("Sign in to ReadMyReport");
  });

  it("disclaimer body interpolates the brand and drops the old one", () => {
    const body = interp(locales.disclaimer.body);
    expect(body).toContain("ReadMyReport");
    expect(OLD.test(body)).toBe(false);
  });
});

describe("phase 3 (rebrand) — negative", () => {
  it("no page/component source hardcodes the old brand in visible text", () => {
    const scanDirs = ["app", "components"];
    const offenders: string[] = [];
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if ([".tsx", ".ts"].includes(extname(e.name))) {
          if (OLD.test(readFileSync(p, "utf8"))) offenders.push(p);
        }
      }
    };
    for (const dir of scanDirs) walk(join(root, dir));
    expect(offenders, offenders.join(", ")).toEqual([]);
  });

  it("no page metadata title contains the old brand", () => {
    // Root layout is the default title source; page titles append `| brand.name`.
    const layout = readFileSync(join(root, "app", "layout.tsx"), "utf8");
    expect(layout).toContain("title: brand.name");
    expect(OLD.test(layout)).toBe(false);
  });
});

describe("phase 3 (rebrand) — edge", () => {
  it("brand.name flows dynamically (no stale literal) into consent copy", () => {
    // A page that uses {brand} renders ReadMyReport once brand.name changes.
    expect(interp(locales.consent.subtitle)).toContain("ReadMyReport");
    expect(interp(locales.consent.subtitle)).not.toContain("AI HealthLens");
  });

  it("login heading does not say 'Sign in to AI HealthLens'", () => {
    expect(interp(locales.login.signInTo)).not.toBe("Sign in to AI HealthLens");
  });
});
