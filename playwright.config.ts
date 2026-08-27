import { defineConfig } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Populate process.env from .dev.vars so the built app inlines NEXT_PUBLIC_*
// and test workers can use the Supabase admin client. Inlined (no import.meta)
// because Playwright loads this config as CommonJS.
(function loadDevVars() {
  const path = join(process.cwd(), ".dev.vars");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && !(key in process.env)) process.env[key] = value;
  }
})();

/**
 * Playwright config for public-page smoke tests.
 * Mobile-first: the default viewport is a phone (390×844). Individual tests may
 * switch to a desktop viewport for spot checks.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // One retry absorbs cold-start/contention flake on the shared dev server
  // (first hit per worker). Assertions are never weakened.
  retries: 1,
  // Fewer workers → less thundering-herd contention on the single server + Supabase.
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    viewport: { width: 390, height: 844 },
    navigationTimeout: 30_000,
    actionTimeout: 15_000,
  },
  webServer: {
    command: "npm run build && npm run start",
    url: "http://localhost:3000",
    timeout: 240_000,
    // Always build + start a fresh server; never reuse a possibly-stale one
    // (lesson #2). Opt-in override PW_REUSE_SERVER=1 reuses a server the caller
    // has JUST built + started, to iterate on a single spec without rebuilding.
    reuseExistingServer: !!process.env.PW_REUSE_SERVER,
  },
});
