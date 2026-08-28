/**
 * tests/bugfix-schema.test.ts — Phase 7: publisher + date + author trust fields
 * in Article/MedicalWebPage JSON-LD, for AI-citation confidence. Honest author
 * (Organization, never a fabricated person); dateModified is a real per-page
 * date, never a build timestamp.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import {
  medicalWebPage,
  article,
  organizationNode,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { brand } from "@/lib/brand";

describe("bugfix-schema: publisher/author entity node (positive)", () => {
  it("is an Organization with name, URL and logo", () => {
    const o = organizationNode() as Record<string, unknown>;
    expect(o["@type"]).toBe("Organization");
    expect(o.name).toBe(brand.name);
    expect(typeof o.url).toBe("string");
    expect((o.url as string).length).toBeGreaterThan(0);
    const logo = o.logo as Record<string, unknown>;
    expect(logo["@type"]).toBe("ImageObject");
    expect(typeof logo.url).toBe("string");
  });
});

describe("bugfix-schema: MedicalWebPage trust fields (positive)", () => {
  const m = medicalWebPage({
    name: "HbA1c Normal Range",
    description: "d",
    url: "https://readmyreport.com/parameters/hba1c",
    aboutName: "HbA1c",
    lastReviewed: "2026-08-16",
    dateModified: "2026-08-16",
  }) as Record<string, unknown>;

  it("carries publisher, author, datePublished and dateModified", () => {
    expect((m.publisher as Record<string, unknown>)["@type"]).toBe("Organization");
    expect((m.author as Record<string, unknown>)["@type"]).toBe("Organization");
    expect(m.datePublished).toBeTruthy();
    expect(m.dateModified).toBeTruthy();
  });

  it("dateModified matches the page's lastReviewed value", () => {
    expect(m.dateModified).toBe("2026-08-16");
    expect(m.lastReviewed).toBe("2026-08-16");
  });
});

describe("bugfix-schema: Article trust fields (positive)", () => {
  const a = article({
    headline: "Understanding HbA1c",
    description: "d",
    url: "https://readmyreport.com/learn/diabetes/hba1c",
    datePublished: "2026-08-18",
  }) as Record<string, unknown>;

  it("carries publisher, author and dates", () => {
    expect((a.publisher as Record<string, unknown>)["@type"]).toBe("Organization");
    expect((a.author as Record<string, unknown>)["@type"]).toBe("Organization");
    expect(a.datePublished).toBe("2026-08-18");
    // dateModified defaults to publishedAt (not modified since) — a real date.
    expect(a.dateModified).toBe("2026-08-18");
  });
});

describe("bugfix-schema: no fabricated author, no build timestamp (negative)", () => {
  it("the author is the Organization, NEVER a Person", () => {
    const m = medicalWebPage({
      name: "n",
      description: "d",
      url: "u",
      aboutName: "x",
      lastReviewed: "2026-08-16",
    }) as Record<string, unknown>;
    const author = m.author as Record<string, unknown>;
    expect(author["@type"]).toBe("Organization");
    expect(author["@type"]).not.toBe("Person");
    expect(author.name).toBe(brand.name);
  });

  it("no content page emits a Person author in JSON-LD", () => {
    // Grep the rendered-schema sources for a fabricated human author.
    const hits = execSync(
      `grep -rn '"@type": *"Person"' app/ lib/seo/ || true`,
      { cwd: process.cwd(), encoding: "utf8" },
    ).trim();
    expect(hits).toBe("");
  });

  it("dateModified is the supplied per-page date, not identical across pages / a build time", () => {
    const a = medicalWebPage({ name: "n", description: "d", url: "u", aboutName: "x", lastReviewed: "2026-08-16" }) as Record<string, unknown>;
    const b = article({ headline: "h", description: "d", url: "u", datePublished: "2026-08-18" }) as Record<string, unknown>;
    expect(a.dateModified).toBe("2026-08-16");
    expect(b.dateModified).toBe("2026-08-18");
    expect(a.dateModified).not.toBe(b.dateModified);
  });

  it("the JSON-LD still serialises after the additions", () => {
    const s = jsonLdString(
      medicalWebPage({ name: "n", description: "d", url: "u", aboutName: "x", lastReviewed: "2026-08-16" }),
    );
    expect(() => JSON.parse(s)).not.toThrow();
    expect(JSON.parse(s)["@type"]).toBe("MedicalWebPage");
  });
});

describe("bugfix-schema: edge — a field genuinely unavailable", () => {
  it("no lastReviewed/dates → no invalid date emitted, schema still valid", () => {
    const m = medicalWebPage({ name: "n", description: "d", url: "u", aboutName: "x" }) as Record<string, unknown>;
    expect("dateModified" in m).toBe(false);
    expect("datePublished" in m).toBe(false);
    // Publisher + author are still present (they don't depend on a date).
    expect((m.publisher as Record<string, unknown>)["@type"]).toBe("Organization");
    expect(() => JSON.parse(jsonLdString(m))).not.toThrow();
  });

  it("an article with only a publish date still parses and carries publisher", () => {
    const a = article({ headline: "h", description: "d", url: "u", datePublished: "2026-08-18" }) as Record<string, unknown>;
    expect(a.datePublished).toBe("2026-08-18");
    expect((a.publisher as Record<string, unknown>).name).toBe(brand.name);
  });

  it("the learn-article page uses the shared builder (no fabricated inline author)", () => {
    const src = readFileSync(
      "app/learn/[category]/[slug]/page.tsx",
      "utf8",
    );
    expect(src).toContain("articleLd(");
    expect(src).not.toContain('"@type": "Person"');
  });
});
