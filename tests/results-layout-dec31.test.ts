/** 31 Dec 2026 — founder layout feedback on the results page. */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const page = readFileSync(join(root, "app/(app)/results/[id]/page.tsx"), "utf8");
const card = readFileSync(join(root, "components/ParameterCard.tsx"), "utf8");

describe("results page order", () => {
  it("the appointment guide comes AFTER the results, with a jump link at the top", () => {
    const jump = page.indexOf('data-testid="results-jump"');
    const attention = page.indexOf('data-testid="attention-section"');
    const systems = page.indexOf('id="system-results"');
    const guide = page.indexOf('data-testid="appointment-guide-slot"');
    expect(jump).toBeGreaterThan(0);
    expect(jump).toBeLessThan(attention);
    expect(guide).toBeGreaterThan(systems);
    expect(page).toMatch(/href="#appointment-guide"/);
  });
  it("says 'What to carry'", () => {
    const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
    expect(en.localize.apptBring).toBe("What to carry");
  });
});

describe("result cards", () => {
  it("fold with an arrow (never a tumour marker)", () => {
    expect(card).toMatch(/const collapsible = !m\.isTumourMarker/);
    expect(card).toMatch(/collapsible \? "details" : "div"/);
    expect(card).toMatch(/data-testid="card-chevron"/);
  });
  it("show 'lower/higher is generally better' before the explanation", () => {
    expect(card.indexOf("<DirectionChip")).toBeLessThan(card.indexOf('data-testid="param-oneliner"'));
  });
  it("body-system groups show an arrow", () => {
    const sys = readFileSync(join(root, "components/SystemResults.tsx"), "utf8");
    expect(sys).toMatch(/data-testid="system-chevron"/);
  });
});
