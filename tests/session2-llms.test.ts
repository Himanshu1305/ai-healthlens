/**
 * tests/session2-llms.test.ts — Session 2 Task 7. public/llms.txt carries the
 * editorial/authority section and content taxonomy, and every parameter/pattern/
 * condition URL it lists resolves to a published page (no dead links).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { getParameterPage } from "@/content/parameters/data";
import { getPatternPage } from "@/content/patterns/data";
import { getConditionPage } from "@/content/conditions/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const txt = readFileSync(join(root, "public/llms.txt"), "utf8");

describe("Task 7 — extended llms.txt", () => {
  it("first line is '# ReadMyReport'", () => {
    expect(txt.split("\n")[0].trim()).toBe("# ReadMyReport");
  });

  it("carries the editorial standards and 'what this site does not do' sections", () => {
    expect(txt).toContain("## Editorial standards");
    expect(txt).toContain("/about/methodology");
    expect(txt).toContain("## Pattern pages (multi-parameter combinations)");
    expect(txt).toContain("## What this site does not do");
    expect(txt).toContain("Does not diagnose medical conditions");
  });

  it("lists the languages section", () => {
    expect(txt).toContain("## Languages");
    expect(txt).toMatch(/Hindi/);
    expect(txt).toMatch(/Telugu/);
    expect(txt).toMatch(/Spanish/);
  });

  it("every /parameters/<slug> URL resolves to a published parameter", () => {
    for (const m of txt.matchAll(/\/parameters\/([a-z0-9-]+)(?![a-z0-9/-])/g)) {
      const slug = m[1];
      if (slug === "panels") continue;
      expect(getParameterPage(slug), `dead /parameters/${slug}`).toBeTruthy();
    }
  });

  it("every /patterns/<slug> URL resolves to a published pattern", () => {
    for (const m of txt.matchAll(/\/patterns\/([a-z0-9-]+)/g)) {
      expect(getPatternPage(m[1]), `dead /patterns/${m[1]}`).toBeTruthy();
    }
  });

  it("every /conditions/<slug> URL resolves to a published condition", () => {
    for (const m of txt.matchAll(/\/conditions\/([a-z0-9-]+)/g)) {
      expect(getConditionPage(m[1]), `dead /conditions/${m[1]}`).toBeTruthy();
    }
  });

  it("no marketing superlatives in the document", () => {
    expect(txt.toLowerCase()).not.toMatch(/\b(best|#1|number one|world.?class|guaranteed)\b/);
  });
});
