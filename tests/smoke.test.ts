import { describe, it, expect } from "vitest";
import { brand } from "@/lib/brand";

// Trivial test proving the vitest runner works and the "@/" alias resolves.
describe("smoke", () => {
  it("runs the test runner", () => {
    expect(1 + 1).toBe(2);
  });

  it("resolves the @/ alias and brand identity", () => {
    expect(brand.name).toBe("AI HealthLens");
    expect(brand.codename).toBe("aihealthlens");
  });
});
