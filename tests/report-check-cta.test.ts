import { describe, it, expect } from "vitest";
import { CTA_COPY } from "@/components/ReportCheckCta";
import { AVOID_WORDS } from "@/content/i18n/plain-words";
import { relatedLangLinks, RELATED_HEADING } from "@/lib/i18n/related-lang";
import { locales } from "@/lib/i18n";
import { entitlementsFor } from "@/lib/entitlements";

describe("ReportCheckCta copy", () => {
  it("has copy for every results language", () => {
    for (const l of locales) expect(CTA_COPY[l], l).toBeDefined();
  });
  it("uses plain words (no AVOID_WORDS) and no diagnosis wording", () => {
    for (const [l, c] of Object.entries(CTA_COPY)) {
      const text = Object.values(c).join(" ") + " " + (RELATED_HEADING[l] ?? "");
      for (const w of AVOID_WORDS[l] ?? []) expect(text, `${l}: ${w}`).not.toContain(w);
      expect(text).not.toMatch(/diagnos|you have|cure/i);
    }
  });
  it("'1 report free every month' matches the free plan", () => {
    expect(entitlementsFor("free").maxReports).toBe(1);
    expect(entitlementsFor("free").reportsPeriod).toBe("month");
  });
});

describe("relatedLangLinks", () => {
  it("links Tamil MCHC to other Tamil pages only", () => {
    const links = relatedLangLinks("ta", "mchc");
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) expect(l.href).toMatch(/^\/ta\/parameters\//);
    expect(links.some((l) => l.href.endsWith("/mchc"))).toBe(false);
  });
  it("works for Hindi", () => {
    for (const l of relatedLangLinks("hi", "neutrophils")) expect(l.href).toMatch(/^\/hi\/parameters\//);
  });
});
