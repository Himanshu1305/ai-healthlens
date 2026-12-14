import { describe, expect, it } from "vitest";
import { langParamRedirect, gluedParamRedirect } from "@/lib/i18n/slug-redirects";

// Dec 2026 Search Console "Not found (404)" URLs, each mapped to a live page.
describe("404 redirects for wrong parameter slugs", () => {
  it("sends an English slug under a language prefix to that language's own slug", () => {
    expect(langParamRedirect("ta", "ast-sgot")).toBe("/ta/parameters/sgot-ast");
    expect(langParamRedirect("te", "vitamin-d-25-oh")).toBe("/te/parameters/vitamin-d");
    expect(langParamRedirect("pt", "alt-sgpt")).toBe("/pt/parameters/sgpt-alt");
    expect(langParamRedirect("kn", "vldl-cholesterol")).toBe("/kn/parameters/vldl");
    expect(langParamRedirect("bn", "total-bilirubin")).toBe("/bn/parameters/bilirubin");
    expect(langParamRedirect("ml", "alkaline-phosphatase-alp")).toBe("/ml/parameters/alkaline-phosphatase");
  });
  it("falls back to the English page when no translation exists", () => {
    expect(langParamRedirect("ta", "fructosamine")).toBe("/parameters/fructosamine");
  });
  it("leaves genuinely unknown slugs as 404", () => {
    expect(langParamRedirect("ta", "no-such-test")).toBeNull();
    expect(gluedParamRedirect("no-such-test")).toBeNull();
  });
  it("strips link text glued onto the slug", () => {
    expect(gluedParamRedirect("neutrophilsNeutrophils")).toBe("/parameters/neutrophils");
    expect(gluedParamRedirect("d-dimerD-dimer")).toBe("/parameters/d-dimer");
    expect(gluedParamRedirect("homa-irHOMA-IR")).toBe("/parameters/homa-ir");
    expect(gluedParamRedirect("hba1cHbA1c")).toBe("/parameters/hba1c");
  });
});
