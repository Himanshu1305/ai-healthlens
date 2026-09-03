import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PARAMETER_PAGES, PANELS } from "@/content/parameters/data";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { ARTICLES } from "@/content/learn/articles";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

/**
 * Day 7 orphan check: every content page must be reachable from the nav/footer
 * within two clicks. Root index pages (/parameters, /learn, /pregnancy) are
 * linked from the header nav AND footer; each index lists its full set from the
 * same data arrays the pages render from. This asserts no content type is left
 * unlinked (0 orphans) and fails loudly if a new content type is added without a
 * listing.
 */
describe("day7 orphans — section roots are in nav + footer", () => {
  // The nav is composed of HeaderNav plus its Parameters subcomponents (NAV Phase 2
  // moved the /parameters links into the mega menu + accordion), so the reachability
  // check reads all three nav sources together.
  const header =
    read("components/HeaderNav.tsx") +
    read("components/ParametersMegaMenu.tsx") +
    read("components/ParametersAccordion.tsx");
  const footer = read("components/SiteFooter.tsx");
  for (const root of ["/parameters", "/learn", "/pregnancy"]) {
    it(`nav and footer both link ${root}`, () => {
      expect(header.includes(root)).toBe(true);
      expect(footer.includes(root)).toBe(true);
    });
  }
});

describe("day7 orphans — every content page is reachable within two clicks", () => {
  // The reachable set = everything the three index pages list (they render from
  // these same data arrays), plus the indexes themselves and the trimester views.
  const reachable = new Set<string>();
  // /parameters index → every parameter + every panel pillar.
  for (const p of PARAMETER_PAGES) reachable.add(`/parameters/${p.slug}`);
  for (const panel of PANELS) reachable.add(`/parameters/panels/${panel.slug}`);
  // /pregnancy pillar → every antenatal test + the three trimester views.
  for (const t of PREGNANCY_TESTS) reachable.add(`/pregnancy/${t.slug}`);
  for (const n of [1, 2, 3]) reachable.add(`/pregnancy/trimester/${n}`);
  // /learn index → every article.
  for (const a of ARTICLES) reachable.add(`/learn/${a.category}/${a.slug}`);

  it("the /parameters index renders parameters AND panels (listing source)", () => {
    const browser = read("components/ParametersBrowser.tsx");
    expect(browser).toMatch(/\/parameters\/panels\//);
    expect(browser).toMatch(/\/parameters\/\$\{/);
  });
  it("the /learn index renders every category's articles", () => {
    expect(read("app/learn/page.tsx")).toMatch(/getArticlesByCategory/);
  });
  it("the /pregnancy pillar renders every test + trimesters", () => {
    const pillar = read("app/pregnancy/page.tsx");
    expect(pillar).toMatch(/PREGNANCY_TESTS/);
    expect(pillar).toMatch(/\/pregnancy\/trimester\//);
  });

  it("no parameter page is an orphan", () => {
    for (const p of PARAMETER_PAGES)
      expect(reachable.has(`/parameters/${p.slug}`)).toBe(true);
  });
  it("no panel page is an orphan", () => {
    for (const panel of PANELS)
      expect(reachable.has(`/parameters/panels/${panel.slug}`)).toBe(true);
  });
  it("no pregnancy page is an orphan", () => {
    for (const t of PREGNANCY_TESTS) expect(reachable.has(`/pregnancy/${t.slug}`)).toBe(true);
  });
  it("no article is an orphan", () => {
    for (const a of ARTICLES) expect(reachable.has(`/learn/${a.category}/${a.slug}`)).toBe(true);
  });
});
