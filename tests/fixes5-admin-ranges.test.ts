/**
 * tests/fixes5-admin-ranges.test.ts — FIXES5 Phase 3: /admin/ranges removed.
 *
 * The page managed the `reference_ranges` table, which is INTENTIONALLY empty:
 * for 147 of 151 parameters no published Indian national reference interval
 * exists, so the product compares against the range printed on the user's own
 * report. An admin editor for an empty table only invites inventing ranges — a
 * future session would find it and "helpfully" populate it. Structural guards;
 * the 404 is asserted by the admin e2e spec.
 */
import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("fixes5 admin — /admin/ranges removed", () => {
  it("the route no longer exists (so the URL 404s)", () => {
    expect(existsSync(join(root, "app/admin/ranges/page.tsx"))).toBe(false);
    expect(existsSync(join(root, "app/admin/ranges"))).toBe(false);
  });

  it("the admin nav no longer lists ranges", () => {
    const layout = read("app/admin/layout.tsx");
    expect(layout).not.toContain('href: "/admin/ranges"');
    expect(layout).not.toContain("nav_ranges");
  });

  it("the range-verify server action is gone (nothing to verify in an empty table)", () => {
    expect(read("app/admin/actions.ts")).not.toContain("export async function setRangeVerified");
  });

  it("the remaining admin sections still exist (nothing else broke)", () => {
    for (const p of ["app/admin/page.tsx", "app/admin/users/page.tsx", "app/admin/dictionary/page.tsx", "app/admin/queue/page.tsx"]) {
      expect(existsSync(join(root, p)), `${p} must still exist`).toBe(true);
    }
    const layout = read("app/admin/layout.tsx");
    for (const href of ["/admin", "/admin/users", "/admin/dictionary", "/admin/queue"]) {
      expect(layout).toContain(`href: "${href}"`);
    }
  });

  it("nothing in the app still links to or revalidates /admin/ranges", () => {
    for (const p of ["app/admin/layout.tsx", "app/admin/actions.ts"]) {
      expect(read(p)).not.toMatch(/revalidatePath\(["']\/admin\/ranges["']\)/);
    }
  });
});
