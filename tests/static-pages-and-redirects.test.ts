import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { canonicalHostTarget } from "@/middleware";
import { gluedSlugTarget, gluedParamRedirect } from "@/lib/i18n/slug-redirects";
import { HOME_LANGS } from "@/lib/i18n/home-lang";

describe("pages stay pre-built (Worker resource-limit outage, Jan 2027)", () => {
  it("root layout never reads request headers or cookies", () => {
    const src = readFileSync("app/layout.tsx", "utf8");
    expect(src).not.toMatch(/next\/headers/);
    expect(src).not.toMatch(/\bheaders\(\)|\bcookies\(\)/);
  });
  it("next-intl config never resolves requestLocale (that reads headers)", () => {
    const src = readFileSync("i18n/request.ts", "utf8");
    expect(src).not.toMatch(/await requestLocale/);
  });
  it("every native-language section has its own chrome layout", () => {
    for (const l of HOME_LANGS) {
      expect(existsSync(`app/${l}/layout.tsx`), l).toBe(true);
      expect(readFileSync(`app/${l}/layout.tsx`, "utf8")).not.toMatch(/next\/headers/);
    }
  });
});

describe("canonical host redirect — one hop, no port", () => {
  it("www + port goes straight to the clean address", () => {
    expect(canonicalHostTarget("www.readmyreport.com:2083", "/foods/zinc-rich-foods")).toBe("https://readmyreport.com/foods/zinc-rich-foods");
    expect(canonicalHostTarget("readmyreport.com:2096", "/parameters/tsh?x=1")).toBe("https://readmyreport.com/parameters/tsh?x=1");
    expect(canonicalHostTarget("www.readmyreport.com", "/")).toBe("https://readmyreport.com/");
  });
  it("leaves the real host, localhost and workers.dev alone", () => {
    expect(canonicalHostTarget("readmyreport.com", "/x")).toBeNull();
    expect(canonicalHostTarget("readmyreport.com:443", "/x")).toBeNull();
    expect(canonicalHostTarget("localhost:3000", "/x")).toBeNull();
    expect(canonicalHostTarget("aihealthlens.example.workers.dev", "/x")).toBeNull();
    expect(canonicalHostTarget("notreadmyreport.com", "/x")).toBeNull();
  });
});

describe("glued slugs (link text stuck onto the slug)", () => {
  it("handles lowercase-first glued names", () => {
    expect(gluedParamRedirect("hs-crphs-CRP")).toBe("/parameters/hs-crp");
    expect(gluedParamRedirect("egfreGFR")).toBe("/parameters/egfr");
    expect(gluedParamRedirect("rbcRBC")).toBe("/parameters/rbc");
    expect(gluedParamRedirect("ca-125CA-125")).toBe("/parameters/ca-125");
  });
  it("works for pregnancy slugs and never matches a real lowercase slug", () => {
    expect(gluedSlugTarget("tshTSH", ["tsh", "hemoglobin"])).toBe("tsh");
    expect(gluedSlugTarget("hemoglobinHemoglobin", ["tsh", "hemoglobin"])).toBe("hemoglobin");
    expect(gluedSlugTarget("tsh-levels", ["tsh"])).toBeNull();
    expect(gluedParamRedirect("not-a-testNope")).toBeNull();
  });
});
