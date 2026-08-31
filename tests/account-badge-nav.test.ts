/**
 * Phase 1 — Pro badge and Admin nav link.
 *
 * The header paints the badge / Admin link purely from the readable plan cookie
 * (`rmr_plan`), so the DECISION functions are the unit under test here: given a
 * plan, does the badge show, does the Admin link show, and does the cookie parse
 * correctly. Rendering + viewport are covered by the Playwright journeys.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import {
  parsePlanCookie,
  proTagVisible,
  adminLinkVisible,
  PLAN_COOKIE,
} from "@/lib/auth/plan-cookie";

describe("Phase 1: Pro badge visibility (proTagVisible)", () => {
  it("positive — pro, unlimited and admin all show the badge", () => {
    expect(proTagVisible("pro")).toBe(true);
    expect(proTagVisible("unlimited")).toBe(true);
    expect(proTagVisible("admin")).toBe(true);
  });

  it("negative — a free user does NOT show the badge", () => {
    expect(proTagVisible("free")).toBe(false);
  });

  it("edge — null / undefined / empty / unknown plan fails closed to no badge", () => {
    expect(proTagVisible(null)).toBe(false);
    expect(proTagVisible(undefined)).toBe(false);
    expect(proTagVisible("")).toBe(false);
    expect(proTagVisible("superadmin")).toBe(false);
  });
});

describe("Phase 1: Admin link visibility (adminLinkVisible)", () => {
  it("positive — only the admin plan shows the Admin link", () => {
    expect(adminLinkVisible("admin")).toBe(true);
  });

  it("negative — pro and unlimited do NOT show the Admin link", () => {
    expect(adminLinkVisible("pro")).toBe(false);
    expect(adminLinkVisible("unlimited")).toBe(false);
  });

  it("negative — free and unknown do NOT show the Admin link (fails closed)", () => {
    expect(adminLinkVisible("free")).toBe(false);
    expect(adminLinkVisible(null)).toBe(false);
    expect(adminLinkVisible("superadmin")).toBe(false);
  });
});

describe("Phase 1: parsePlanCookie", () => {
  it("positive — reads the plan from a single-cookie string", () => {
    expect(parsePlanCookie(`${PLAN_COOKIE}=admin`)).toBe("admin");
  });

  it("positive — reads the plan among several cookies", () => {
    expect(
      parsePlanCookie(`rmr_auth=1; ${PLAN_COOKIE}=unlimited; other=x`),
    ).toBe("unlimited");
  });

  it("negative — an absent cookie is null (state unknown → free)", () => {
    expect(parsePlanCookie("rmr_auth=1; other=x")).toBeNull();
    expect(parsePlanCookie("")).toBeNull();
    expect(parsePlanCookie(null)).toBeNull();
    expect(parsePlanCookie(undefined)).toBeNull();
  });

  it("edge — an empty value (signed out) reads as null → free (no badge)", () => {
    // The middleware writes `rmr_plan=` when signed out; that must not paint a
    // badge. An empty value matches no [a-z]+ token, so it parses to null.
    expect(parsePlanCookie(`${PLAN_COOKIE}=; rmr_auth=0`)).toBeNull();
    expect(proTagVisible(parsePlanCookie(`${PLAN_COOKIE}=`))).toBe(false);
    expect(adminLinkVisible(parsePlanCookie(`${PLAN_COOKIE}=`))).toBe(false);
  });

  it("edge — a plan change is reflected by re-parsing the new cookie value", () => {
    // usePlan re-reads on every navigation; simulate free→admin promotion.
    let plan = parsePlanCookie(`${PLAN_COOKIE}=free`);
    expect(adminLinkVisible(plan)).toBe(false);
    plan = parsePlanCookie(`${PLAN_COOKIE}=admin`);
    expect(adminLinkVisible(plan)).toBe(true);
    expect(proTagVisible(plan)).toBe(true);
  });
});

describe("Phase 1: the Pro badge never uses the critical-red token", () => {
  it("negative — ProTag uses the botanical accent, not red/critical", () => {
    const src = readFileSync(
      fileURLToPath(new URL("../components/ProTag.tsx", import.meta.url)),
      "utf8",
    );
    // Inspect only the className attributes (not the doc comment, which is
    // allowed to explain the rule). Red is reserved for critical medical values.
    const classNames = (src.match(/className="([^"]*)"/g) ?? []).join(" ");
    expect(classNames).not.toMatch(/status-critical|text-red|bg-red|-red-/);
    // …and it must use the brand (botanical-green) accent.
    expect(classNames).toMatch(/text-brand/);
  });
});
