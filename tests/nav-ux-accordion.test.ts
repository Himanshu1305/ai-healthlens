/**
 * tests/nav-ux-accordion.test.ts — NAV_UX Fix 2 (deterministic checks). The
 * /parameters index is a two-level panel accordion. Interactive / visual checks
 * live in e2e/nav-ux-accordion.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const browser = read("components/ParametersBrowser.tsx");
const page = read("app/parameters/page.tsx");

describe("NAV_UX Fix 2 — parameters accordion structure", () => {
  it("renders panel cards, an expand/collapse-all control and the filter box", () => {
    expect(browser).toContain('data-testid="panel-card"');
    expect(browser).toContain('data-testid="panels-toggle-all"');
    // NIGHT6 Task 2 — the English literals are now the defaults behind
    // `locale?.… ??` fallbacks (the language index pages reuse this component).
    expect(browser).toMatch(/data-testid=(?:"parameters-filter"|\{locale\?\.filterTestId \?\? "parameters-filter"\})/);
    expect(browser).toMatch(/Collapse all[\s\S]*?Expand all|allOpen \? "Collapse all" : "Expand all"/);
  });

  it("all panels start collapsed (open set empty on first render)", () => {
    expect(browser).toMatch(/useState<Set<string>>\(new Set\(\)\)/);
  });

  it("supports multiple panels open at once (a Set, never single-select)", () => {
    expect(browser).toMatch(/openKeys\.has\(g\.key\)/);
    // toggle adds/deletes from a Set rather than replacing a single active key.
    expect(browser).toMatch(/next\.has\(key\)\) next\.delete\(key\)/);
    expect(browser).toMatch(/else next\.add\(key\)/);
  });

  it("the filter auto-expands panels that contain a match", () => {
    // While filtering, a panel is open iff it has at least one match.
    expect(browser).toMatch(/filtering \? matched\.length > 0 : openKeys\.has\(g\.key\)/);
  });

  it("EDGE: an empty filter result shows a no-match message, no throw", () => {
    expect(browser).toMatch(/filtering && !anyMatch/);
    expect(browser).toMatch(/data-testid=(?:"parameters-nomatch"|\{locale\?\.noMatchTestId \?\? "parameters-nomatch"\})/);
  });

  it("has a smooth open/close animation (200ms grid-rows technique)", () => {
    expect(browser).toMatch(/grid-rows-\[1fr\][\s\S]*?grid-rows-\[0fr\]|open \? "grid-rows-\[1fr\]" : "grid-rows-\[0fr\]"/);
    expect(browser).toMatch(/transition-all duration-200/);
  });

  it("the expanded panel card is visually distinct (brand border/background)", () => {
    expect(browser).toMatch(/data-open=\{open \? "true" : "false"\}/);
    // NIGHT6 — LTR keeps border-l-2; RTL mirrors it to border-r-2.
    expect(browser).toMatch(/border-l-2"?\}? border-brand bg-brand\/10/);
  });

  it("parameter tiles keep the exact link + URL, panel heading links to the pillar", () => {
    expect(browser).toMatch(/href=\{`\/parameters\/\$\{p\.slug\}`\}|\(p: BrowserParam\) => `\/parameters\/\$\{p\.slug\}`/);
    expect(browser).toMatch(/href=\{`\/parameters\/panels\/\$\{g\.slug\}`\}/);
    // Tile keeps name (bold) + aliases (smaller) as before.
    expect(browser).toMatch(/text-sm font-medium text-ink[\s\S]*?p\.canonical/);
    expect(browser).toMatch(/text-xs text-muted[\s\S]*?p\.aka\.slice/);
  });
});

describe("NAV_UX Fix 2 — the page keeps the banner, count line and browser", () => {
  it("does NOT remove the language banner, the count line, or the browser", () => {
    expect(page).toContain("LanguageAvailabilityBanner");
    expect(page).toContain("tests across");
    expect(page).toContain("ParametersBrowser");
  });
});
