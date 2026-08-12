import { defineConfig } from "@playwright/test";

/**
 * Playwright config for public-page smoke tests.
 * Mobile-first: the default viewport is a phone (390×844). Individual tests may
 * switch to a desktop viewport for spot checks.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "npm run build && npm run start",
    url: "http://localhost:3000",
    timeout: 180_000,
    // Always build + start a fresh server; never reuse a possibly-stale one.
    reuseExistingServer: false,
  },
});
