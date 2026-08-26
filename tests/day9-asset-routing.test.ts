/**
 * tests/day9-asset-routing.test.ts — Error 1102 ("Exceeded CPU Limit") fix.
 *
 * ROOT CAUSE (not what the bug report assumed): the `ASSETS` binding was
 * already present in wrangler.toml. The real problem was the OpenNext
 * incremental cache defaulting to `"dummy"` — with no readable cache, the
 * Worker RE-RENDERS every prerendered (SSG) page through React on every
 * request, including every `?_rsc=` client navigation. Large pages
 * (parameters/rbc, ~96 KB of value-band tables) then exceed the 10 ms
 * free-plan CPU limit.
 *
 * FIX: open-next.config.ts wires `staticAssetsIncrementalCache` +
 * `enableCacheInterception`, so prerendered HTML/RSC is served straight from
 * Cloudflare's static assets (the ASSETS binding) with no re-render.
 *
 * These tests guard the CONFIG (always present) and, when a build+populate has
 * run, the populated cache artifacts. Live HTTP / CPU behaviour is verified on
 * the deployed Worker (wrangler tail) and in e2e/asset-routing.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const wranglerToml = readFileSync(join(ROOT, "wrangler.toml"), "utf8");
const openNextConfig = readFileSync(join(ROOT, "open-next.config.ts"), "utf8");

// Strip the placeholder-binding comment block so we assert on ACTIVE config.
const activeToml = wranglerToml
  .split("\n")
  .filter((l) => !l.trimStart().startsWith("#"))
  .join("\n");

/** The build id under the populated static-assets cache dir, or null if unbuilt. */
function cacheBuildDir(): string | null {
  const dir = join(ROOT, ".open-next/assets/cdn-cgi/_next_cache");
  if (!existsSync(dir)) return null;
  const ids = readdirSync(dir).filter((n) => !n.startsWith("."));
  return ids.length ? join(dir, ids[0]) : null;
}

// -----------------------------------------------------------------------------
describe("day9 asset-routing — positive (config is the fix)", () => {
  it("wrangler.toml declares an active [assets] binding named ASSETS", () => {
    expect(activeToml).toMatch(/\[assets\]/);
    expect(activeToml).toMatch(/binding\s*=\s*"ASSETS"/);
    expect(activeToml).toMatch(/directory\s*=\s*"\.open-next\/assets"/);
  });

  it("open-next.config.ts wires the static-assets incremental cache", () => {
    expect(openNextConfig).toMatch(
      /from\s+"@opennextjs\/cloudflare\/overrides\/incremental-cache\/static-assets-incremental-cache"/,
    );
    expect(openNextConfig).toMatch(/incrementalCache\s*:\s*staticAssetsIncrementalCache/);
  });

  it("open-next.config.ts enables cache interception (serve cached, no re-render)", () => {
    expect(openNextConfig).toMatch(/enableCacheInterception\s*:\s*true/);
  });
});

// -----------------------------------------------------------------------------
describe("day9 asset-routing — negative (guards against the CPU-limit regression)", () => {
  it("does NOT ship the bare defineCloudflareConfig() with no cache (the dummy-cache bug)", () => {
    // The exact broken state that caused Error 1102: a no-arg config → dummy
    // incremental cache → every SSG page re-rendered in the Worker.
    expect(openNextConfig).not.toMatch(/defineCloudflareConfig\(\s*\)/);
  });

  it("the ASSETS binding is active, not commented out", () => {
    const bindingLine = wranglerToml
      .split("\n")
      .find((l) => /binding\s*=\s*"ASSETS"/.test(l));
    expect(bindingLine).toBeTruthy();
    expect(bindingLine!.trimStart().startsWith("#")).toBe(false);
  });
});

// -----------------------------------------------------------------------------
// Build-artifact checks: only meaningful after `cf:build` + populateCache.
// Skipped (not failed) in a clean checkout so the suite is environment-robust.
describe("day9 asset-routing — build artifacts (prerendered pages are static)", () => {
  const buildDir = cacheBuildDir();
  const maybe = buildDir ? it : it.skip;

  maybe("parameter, panel and learn pages are populated as static .cache entries", () => {
    expect(existsSync(join(buildDir!, "parameters/rbc.cache"))).toBe(true);
    expect(existsSync(join(buildDir!, "parameters/hemoglobin.cache"))).toBe(true);
    expect(existsSync(join(buildDir!, "parameters/panels/cbc.cache"))).toBe(true);
    expect(
      existsSync(join(buildDir!, "learn/reading-your-report/h-and-l-flags.cache")),
    ).toBe(true);
  });

  // Edge: the large value-bands page (rbc, ~96 KB) is prerendered with BOTH the
  // HTML and the RSC payload, so page loads AND ?_rsc= navigations are served
  // from the CDN — never re-rendered in the Worker.
  maybe("the large rbc page is a valid cache entry carrying html AND rsc", () => {
    const entry = JSON.parse(
      readFileSync(join(buildDir!, "parameters/rbc.cache"), "utf8"),
    );
    expect(entry.type).toBe("app");
    expect(typeof entry.html).toBe("string");
    expect(entry.html.length).toBeGreaterThan(50_000);
    expect(entry.html).toContain("<h1");
    expect(typeof entry.rsc).toBe("string");
    expect(entry.rsc.length).toBeGreaterThan(0);
  });
});
