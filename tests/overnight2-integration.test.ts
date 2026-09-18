/**
 * tests/overnight2-integration.test.ts — OVERNIGHT2 Task 26. Upstream/downstream
 * validation that the session's pieces work TOGETHER, at the data layer (runs
 * anywhere; the full live journeys run in the e2e sweep):
 *  • 26.5 Meera reads the printed range verbatim (refText) and never invents one,
 *    and her context carries a food-hub slug for hub-linked parameters;
 *  • 26.6 all 14 food hubs are published + in the sitemap, and the Explore dropdown
 *    exposes its four destinations;
 *  • cross-task: 5 new articles, 9 new hubs (→14), 50 food pages, cancer-marker on
 *    all 12 tumour pages, dietary sections on the diet-responsive parameters.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildContextBlock, type AgentContext, type AgentParameter } from "@/lib/ai/agent";
import { publishedFoodHubs } from "@/content/foods/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { publishedParameterPages } from "@/content/parameters/data";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";
import sitemap from "@/app/sitemap";

const root = fileURLToPath(new URL("..", import.meta.url));
const agentContext = readFileSync(join(root, "lib/ai/agent-context.ts"), "utf8");
const nav = readFileSync(join(root, "components/HeaderNav.tsx"), "utf8");

function param(over: Partial<AgentParameter> = {}): AgentParameter {
  return { name: "Platelet Count", value: 4.73, unit: "Lakhs/cumm", refLow: 1.5, refHigh: 4.0, refText: "1.5-4.0", flag: "high", oneLiner: "Platelets help blood clot.", slug: "platelet-count", foodHub: null, ...over };
}

describe("OVERNIGHT2 Task 26.5 — Meera upstream/downstream", () => {
  const ctx: AgentContext = {
    profile: { ageBand: "40-49", sex: "Male" },
    report: { label: "MedPlus, 01 Aug 2026" },
    patternSummary: null,
    parameters: [param(), param({ name: "Hemoglobin", value: 14.2, unit: "g/dL", refLow: 13, refHigh: 17, refText: "13-17", flag: "normal", slug: "hemoglobin", foodHub: "iron-rich-foods" })],
  };

  it("her context reads ref_low, ref_high AND ref_text from report_parameters", () => {
    expect(agentContext).toMatch(/ref_low, ref_high, ref_text/);
    expect(agentContext).toMatch(/refText:/);
  });

  it("the prompt quotes the PRINTED range verbatim (never inferred)", () => {
    const block = buildContextBlock(ctx);
    expect(block).toMatch(/range 1\.5-4\.0 \(as printed\)/);
    expect(block).toMatch(/range 13-17 \(as printed\)/);
  });

  it("a hub-linked parameter carries its food-hub slug for Meera's food awareness", () => {
    const block = buildContextBlock(ctx);
    expect(block).toMatch(/foods: readmyreport\.com\/foods\/iron-rich-foods/);
  });

  it("when no range was printed, Meera is told NOT to infer one", () => {
    const block = buildContextBlock({ ...ctx, parameters: [param({ refLow: null, refHigh: null, refText: null })] });
    expect(block).toMatch(/NO REFERENCE RANGE WAS PRINTED/);
  });
});

describe("OVERNIGHT2 Task 26.6 — navigation + content integrity", () => {
  it("all 14 food hubs are published and in the sitemap", () => {
    const hubs = publishedFoodHubs();
    expect(hubs.length).toBe(14);
    const urls = sitemap().map((e) => e.url);
    for (const h of hubs) expect(urls.some((u) => u.endsWith(`/foods/${h.slug}`)), h.slug).toBe(true);
  });

  it("the Explore dropdown exposes articles, parameters, foods and glossary", () => {
    for (const t of ["explore-all-articles", "explore-patterns", "explore-conditions", "explore-foods", "explore-glossary"]) {
      expect(nav).toMatch(new RegExp(`testid: "${t}"`));
    }
  });
});

describe("OVERNIGHT2 Task 26 — cross-task content sits together", () => {
  it("50 food pages, 12 tumour markers all naming 'cancer marker', dietary sections present", () => {
    expect(publishedFoodPages().length).toBeGreaterThanOrEqual(50);
    const tumour = publishedParameterPages().filter((p) => p.panel === "tumour");
    expect(tumour.length).toBe(16); // NIGHT5 Task 8-10: +CYFRA 21-1, NSE, Chromogranin A
    for (const p of tumour) {
      const body = [p.purpose, p.inPlainWords, p.whatItIs].filter(Boolean).join(" ");
      expect(/cancer marker/i.test(body), p.canonical).toBe(true);
    }
    for (const slug of ["fasting-glucose", "hba1c", "ldl-cholesterol", "triglycerides", "urea", "creatinine"]) {
      expect(parameterFoodSection(slug)?.framing, slug).toBe("dietary");
    }
  });
});
