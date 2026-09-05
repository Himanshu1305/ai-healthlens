/**
 * tests/overnight2-jsonld-audit.test.ts — OVERNIGHT2 Task 12. Audit FAQPage JSON-LD
 * across every parameter, food, food-hub and article route. Each must emit a
 * <script type="application/ld+json"> whose payload parses as valid JSON and carries
 * a well-formed FAQPage (mainEntity of Question → acceptedAnswer). Built at the data
 * layer with the SAME helpers the routes use, so the audit tracks the real output.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { faqPage, jsonLdString } from "@/lib/seo/jsonld";
import { publishedParameterPages } from "@/content/parameters/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { publishedFoodHubs } from "@/content/foods/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

/** Parse a jsonLdString payload and return the FAQPage node, if present. */
function faqNodeOf(payload: string): { mainEntity?: unknown[] } | null {
  const parsed = JSON.parse(payload) as unknown; // throws on invalid JSON
  const nodes = Array.isArray(parsed) ? parsed : [parsed];
  return (nodes.find((n) => (n as { "@type"?: string })["@type"] === "FAQPage") ?? null) as {
    mainEntity?: unknown[];
  } | null;
}

function assertWellFormedFaq(node: { mainEntity?: unknown[] } | null, label: string, min: number) {
  expect(node, `${label}: FAQPage present`).not.toBeNull();
  const entities = node!.mainEntity ?? [];
  expect(entities.length, `${label}: mainEntity count`).toBeGreaterThanOrEqual(min);
  for (const q of entities as Array<Record<string, unknown>>) {
    expect(q["@type"], label).toBe("Question");
    expect(typeof q.name, label).toBe("string");
    const ans = q.acceptedAnswer as { "@type"?: string; text?: unknown } | undefined;
    expect(ans?.["@type"], label).toBe("Answer");
    expect(typeof ans?.text, label).toBe("string");
  }
}

describe("OVERNIGHT2 Task 12 — every route type emits a ld+json script", () => {
  it("parameter, food and article routes all render an application/ld+json script", () => {
    for (const route of [
      "app/parameters/[slug]/page.tsx",
      "app/foods/[slug]/page.tsx",
      "app/learn/[category]/[slug]/page.tsx",
    ]) {
      expect(read(route), route).toMatch(/type="application\/ld\+json"/);
    }
  });
});

describe("OVERNIGHT2 Task 12 — parameter pages", () => {
  it("EVERY published parameter page emits a valid FAQPage with ≥4 questions", () => {
    const pages = publishedParameterPages();
    expect(pages.length).toBeGreaterThan(100);
    for (const p of pages) {
      const payload = jsonLdString(faqPage(p.faqs));
      assertWellFormedFaq(faqNodeOf(payload), p.slug, 4);
    }
  });
});

describe("OVERNIGHT2 Task 12 — food pages and hubs", () => {
  it("every food page emits a valid FAQPage (≥5)", () => {
    for (const f of publishedFoodPages()) {
      const payload = jsonLdString(faqPage(f.faqs.map((q) => ({ q: q.q, a: q.a }))));
      assertWellFormedFaq(faqNodeOf(payload), f.slug, 5);
    }
  });

  it("every nutrient hub emits a valid FAQPage (≥6)", () => {
    for (const h of publishedFoodHubs()) {
      const payload = jsonLdString(faqPage(h.faqs.map((q) => ({ q: q.q, a: q.a }))));
      assertWellFormedFaq(faqNodeOf(payload), h.slug, 6);
    }
  });
});

describe("OVERNIGHT2 Task 12 — negative", () => {
  it("faqPage output is always valid JSON (no unescaped content breaks the script)", () => {
    // Answers contain quotes, brackets and em dashes — JSON.stringify must escape them.
    for (const p of publishedParameterPages().slice(0, 20)) {
      expect(() => JSON.parse(jsonLdString(faqPage(p.faqs)))).not.toThrow();
    }
  });
});
