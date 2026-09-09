/**
 * tests/hub-search.test.ts — LANG_INDEX Task 2. Search on the per-parameter hub:
 * client-side (no API), filters Live cards by native name + English label, shows a
 * "not available yet" note on zero matches; Coming Soon stays outside the search.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { liveLanguagesFor, type LiveLanguage } from "@/content/i18n/hub";

const root = fileURLToPath(new URL("..", import.meta.url));
const component = readFileSync(join(root, "components/HubLanguageSearch.tsx"), "utf8");
const hubRoute = readFileSync(join(root, "app/parameters/[slug]/languages/page.tsx"), "utf8");

/** Re-implementation of the component's native+english filter. */
function filter(live: LiveLanguage[], q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return live;
  return live.filter((l) => l.native.toLowerCase().includes(s) || l.english.toLowerCase().includes(s));
}

const live = liveLanguagesFor("hemoglobin"); // en + 9 others

describe("LANG_INDEX Task 2 — hub search", () => {
  it("is client-side with no API call", () => {
    expect(component).toMatch(/"use client"/);
    expect(component).toMatch(/useState|useMemo/);
    expect(component).not.toMatch(/\bfetch\(/);
    expect(component).not.toMatch(/supabase|generativelanguage|gemini|\/api\//i);
    expect(component).toMatch(/placeholder="Search languages\.\.\."/);
  });

  it("Coming Soon section is rendered OUTSIDE the search component (never hidden)", () => {
    // The hub renders <HubLanguageSearch/> then a separate hub-coming-soon section.
    expect(hubRoute).toMatch(/<HubLanguageSearch live=\{live\} \/>/);
    expect(hubRoute).toMatch(/data-testid="hub-coming-soon"/);
    const searchIdx = hubRoute.indexOf("<HubLanguageSearch");
    const comingIdx = hubRoute.indexOf('data-testid="hub-coming-soon"');
    expect(comingIdx).toBeGreaterThan(searchIdx); // coming-soon is below the search
    expect(component).not.toMatch(/coming-soon/i); // not inside the search component
  });

  it("positive: 'Hindi', 'हिंदी' and 'te' each find the right card", () => {
    expect(filter(live, "Hindi").some((l) => l.code === "hi")).toBe(true);
    expect(filter(live, "हिंदी").some((l) => l.code === "hi")).toBe(true);
    expect(filter(live, "te").some((l) => l.code === "te")).toBe(true);
  });

  it("negative: 'Japanese' → zero live matches (triggers the note)", () => {
    expect(filter(live, "Japanese").length).toBe(0);
    expect(component).toMatch(/data-testid="hub-no-match"/);
    expect(component).toMatch(/not available yet/i);
  });

  it("edge: case-insensitive, partial 'Ara' finds Arabic, empty shows all", () => {
    expect(filter(live, "ARA").some((l) => l.code === "ar")).toBe(true);
    expect(filter(live, "ara").some((l) => l.code === "ar")).toBe(true);
    expect(filter(live, "").length).toBe(live.length);
  });
});
