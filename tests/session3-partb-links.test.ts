/**
 * tests/session3-partb-links.test.ts — Session 3 Task 7. Part B statements link
 * to the matching pattern page via patternPageSlug; rules with no pattern have no
 * link; the render uses neutral "Learn more" text, never the pattern name.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildSynthesisPartB, patternSlugForRule, type SynthParam } from "@/lib/results/synthesis";
import { getPatternPage } from "@/content/patterns/data";

const root = fileURLToPath(new URL("..", import.meta.url));

const P = (canonical: string, flag: string): SynthParam => ({
  canonical,
  value: 5,
  unit: "u",
  flag,
  refLow: 0,
  refHigh: 10,
});

describe("Task 7 — link pattern pages from Part B", () => {
  it("the b12-mcv rule links to /patterns/low-hemoglobin-high-mcv", () => {
    const partB = buildSynthesisPartB([P("Vitamin B12", "low"), P("MCV", "high")]);
    const stmt = partB.find((b) => b.ruleId === "b12-mcv");
    expect(stmt).toBeTruthy();
    expect(stmt!.patternPageSlug).toBe("low-hemoglobin-high-mcv");
    expect(getPatternPage(stmt!.patternPageSlug!)).toBeTruthy();
  });

  it("every mapped rule's pattern slug resolves to a published pattern page", () => {
    // Fire each mappable rule via patternSlugForRule and confirm resolution.
    for (const ruleId of [
      "alt-ggt", "tsh-ft4", "creatinine-egfr", "normocytic-anaemia",
      "hb-mcv-macrocytic", "hb-rdw-anisocytosis", "wbc-neutrophils-neutrophilia",
      "tsh-ft4-overt-hypothyroid", "tsh-ft4-hyperthyroid", "tsh-antitpo-autoimmune",
      "hba1c-tg-hdl-metabolic", "glucose-hba1c-acute-vs-chronic",
      "alt-ast-bilirubin-hepatocellular", "alp-ggt-cholestatic", "creatinine-normal-egfr-low",
      "tg-hdl", "ferritin-hb", "b12-mcv",
    ]) {
      const slug = patternSlugForRule(ruleId);
      expect(slug, ruleId).toBeTruthy();
      expect(getPatternPage(slug!), `${ruleId} → ${slug}`).toBeTruthy();
    }
  });

  it("negative: a rule with no matching pattern has no link", () => {
    expect(patternSlugForRule("vitd-calcium")).toBeUndefined();
    expect(patternSlugForRule("platelets-mpv")).toBeUndefined();
    expect(patternSlugForRule("glucose-hba1c")).toBeUndefined();
  });

  it("negative: the link text is neutral ('Learn more'), not the pattern name", () => {
    const src = readFileSync(join(root, "components/ReportSummary.tsx"), "utf8");
    const block = src.slice(src.indexOf("partb-pattern-link") - 300, src.indexOf("partb-pattern-link") + 200);
    // NIGHT4 — the neutral link text is now i18n-wired (labels.learnMore, sourced
    // from results.learnMoreArrow in en.json), so assert both the wiring and the
    // English value — still neutral, still never the pattern name.
    expect(block).toContain("labels.learnMore");
    expect(block).not.toMatch(/patternName|\{b\.text\}\s*pattern/);
    const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
    expect(en.results.learnMoreArrow).toMatch(/^Learn more/);
  });
});
