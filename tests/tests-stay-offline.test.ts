import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("a plain npm test never reaches the live database (29 Dec 2026)", () => {
  it("setup loads .dev.vars only behind RMR_TESTS_LIVE_DB=1", () => {
    const setup = readFileSync("tests/setup.ts", "utf8");
    expect(setup).toMatch(/if \(process\.env\.RMR_TESTS_LIVE_DB === "1"\) \{\s*loadDevVars\(\);/);
    expect(setup.match(/loadDevVars\(\)/g)).toHaveLength(1);
  });
  it("without the opt-in there is no service-role key in this run", () => {
    if (process.env.RMR_TESTS_LIVE_DB === "1") return;
    expect(process.env.SUPABASE_SERVICE_ROLE_KEY).toBeUndefined();
  });
});
