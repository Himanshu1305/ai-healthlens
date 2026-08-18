import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

const entries = sitemap();
const r = robots();
const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
const disallow = rules.flatMap((rule) =>
  Array.isArray(rule.disallow) ? rule.disallow : rule.disallow ? [rule.disallow] : [],
);
const agents = rules.flatMap((rule) =>
  Array.isArray(rule.userAgent) ? rule.userAgent : rule.userAgent ? [rule.userAgent] : [],
);

describe("sitemap — positive", () => {
  it("contains the home entry with priority 1.0", () => {
    const home = entries.find((e) => e.priority === 1.0);
    expect(home).toBeTruthy();
    expect(home!.url.endsWith("/")).toBe(true);
  });
  it("contains at least one /parameters/ entry", () => {
    expect(entries.some((e) => e.url.includes("/parameters/"))).toBe(true);
  });
  it("contains the /learn hub", () => {
    expect(entries.some((e) => e.url.endsWith("/learn"))).toBe(true);
  });
});

describe("sitemap — negative", () => {
  it("does not contain private pages or api routes", () => {
    expect(entries.every((e) => !e.url.includes("/dashboard"))).toBe(true);
    expect(entries.every((e) => !e.url.includes("/family"))).toBe(true);
    expect(entries.every((e) => !e.url.includes("/api/"))).toBe(true);
    expect(entries.every((e) => !e.url.includes("/admin"))).toBe(true);
  });
});

describe("sitemap — edge (valid entries)", () => {
  it("every entry has a well-formed absolute url and a numeric priority", () => {
    for (const e of entries) {
      expect(typeof e.url).toBe("string");
      expect(e.url.startsWith("http")).toBe(true);
      expect(/\s/.test(e.url)).toBe(false); // no unescaped spaces
      expect(typeof e.priority).toBe("number");
    }
  });
});

describe("robots", () => {
  it("disallows api, dashboard, settings, admin", () => {
    expect(disallow).toContain("/api/");
    expect(disallow).toContain("/dashboard");
    expect(disallow).toContain("/settings");
    expect(disallow).toContain("/admin/");
  });
  it("does NOT disallow learn or parameters (public content)", () => {
    expect(disallow.some((d) => d.startsWith("/learn"))).toBe(false);
    expect(disallow.some((d) => d.startsWith("/parameters"))).toBe(false);
  });
  it("welcomes search + AI crawlers", () => {
    expect(agents).toContain("Googlebot");
    expect(agents).toContain("GPTBot");
    expect(agents).toContain("ClaudeBot");
    expect(agents).toContain("PerplexityBot");
  });
  it("references the sitemap", () => {
    expect(String(r.sitemap)).toContain("/sitemap.xml");
  });
});

describe("llms.txt", () => {
  it("exists with the expected content", () => {
    const txt = readFileSync(join(process.cwd(), "public", "llms.txt"), "utf8");
    expect(txt).toContain("ReadMyReport");
    expect(txt).not.toContain("AI HealthLens");
    expect(txt).toContain("informational only");
    expect(txt).toContain("## Allowed");
    expect(txt).toContain("## Disallowed");
    expect(txt).toContain("/api/*");
  });
});
