import { describe, it, expect } from "vitest";
import { isProtectedPath } from "@/lib/auth/routes";

describe("admin route protection (middleware)", () => {
  it("protects /admin and its subpaths", () => {
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/admin/dictionary")).toBe(true);
    expect(isProtectedPath("/admin/ranges")).toBe(true);
    expect(isProtectedPath("/admin/queue")).toBe(true);
  });
  it("does not over-match unrelated paths", () => {
    expect(isProtectedPath("/administrator-guide")).toBe(false);
    expect(isProtectedPath("/")).toBe(false);
  });
});
