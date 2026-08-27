/**
 * tests/sessionA-plans.test.ts — Session A, Phase 1.
 *
 * lib/payments/plans.ts is the SINGLE SOURCE OF TRUTH for Razorpay plan
 * selection. These tests assert: the founding-window boundary is correct to the
 * IST second (the classic off-by-one), amounts are in the smallest unit, no plan
 * ID leaks outside plans.ts, and the two ignored plans appear nowhere in the
 * product code.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  planIdFor,
  amountFor,
  lifetimeAmountFor,
  isFoundingWindowOpen,
  LIFETIME_AMOUNTS,
  FOUNDING_WINDOW_ENDS,
} from "@/lib/payments/plans";

const REPO = join(__dirname, "..");

// A date inside the founding window and one after it.
const BEFORE = new Date("2026-08-27T12:00:00+05:30");
const AFTER = new Date("2026-10-15T12:00:00+05:30");

// The eight test plan IDs from the pricing table.
const FOUNDING = {
  INR: { monthly: "plan_TUlfXxIMzp1yXh", annual: "plan_TUloJRgnaZ7ELi" },
  USD: { monthly: "plan_TUlgtiUJtO7DpQ", annual: "plan_TUliVhl5QSyEDI" },
};
const STANDARD = {
  INR: { monthly: "plan_TUlQ9b4VuIU5Ug", annual: "plan_TUlcIlxaF56VUI" },
  USD: { monthly: "plan_TUlRIKsbcGNZst", annual: "plan_TUlSRw8gb7d7j3" },
};
const IGNORED = ["plan_TUlQhK75MuYVWn", "plan_TUljjtIj6NxVER"];

/** Recursively collect source files under the given dirs. */
function sourceFiles(dirs: string[]): string[] {
  const out: string[] = [];
  const exts = [".ts", ".tsx", ".sql", ".mjs", ".js"];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      if (entry === "node_modules" || entry === ".next" || entry === ".open-next") continue;
      const p = join(dir, entry);
      const s = statSync(p);
      if (s.isDirectory()) walk(p);
      else if (exts.some((e) => p.endsWith(e))) out.push(p);
    }
  };
  for (const d of dirs) walk(join(REPO, d));
  return out;
}

describe("sessionA plans — positive", () => {
  it("planIdFor before the cut-off returns founding IDs; after returns standard", () => {
    expect(planIdFor("INR", "monthly", BEFORE)).toBe(FOUNDING.INR.monthly);
    expect(planIdFor("INR", "monthly", AFTER)).toBe(STANDARD.INR.monthly);
  });

  it("all four founding and all four standard IDs are reachable", () => {
    for (const c of ["INR", "USD"] as const) {
      for (const cy of ["monthly", "annual"] as const) {
        expect(planIdFor(c, cy, BEFORE)).toBe(FOUNDING[c][cy]);
        expect(planIdFor(c, cy, AFTER)).toBe(STANDARD[c][cy]);
      }
    }
  });

  it("amounts are in the smallest unit and match the plan (founding)", () => {
    expect(amountFor("INR", "monthly", BEFORE)).toBe(19_900); // ₹199
    expect(amountFor("INR", "annual", BEFORE)).toBe(149_900); // ₹1,499
    expect(amountFor("USD", "monthly", BEFORE)).toBe(499); // $4.99
    expect(amountFor("USD", "annual", BEFORE)).toBe(3_999); // $39.99
  });

  it("amounts are in the smallest unit and match the plan (standard)", () => {
    expect(amountFor("INR", "monthly", AFTER)).toBe(29_900); // ₹299
    expect(amountFor("INR", "annual", AFTER)).toBe(199_900); // ₹1,999
    expect(amountFor("USD", "monthly", AFTER)).toBe(799); // $7.99
    expect(amountFor("USD", "annual", AFTER)).toBe(4_900); // $49
  });

  it("lifetime amounts: ₹4,999 → 499900 paise; $99 → 9900 cents", () => {
    expect(lifetimeAmountFor("INR")).toBe(499_900);
    expect(lifetimeAmountFor("USD")).toBe(9_900);
    expect(LIFETIME_AMOUNTS).toEqual({ INR: 499_900, USD: 9_900 });
  });
});

describe("sessionA plans — negative", () => {
  it("an unknown currency/cycle combination throws (never a wrong plan)", () => {
    // @ts-expect-error deliberately invalid currency
    expect(() => planIdFor("EUR", "monthly", BEFORE)).toThrow();
    // @ts-expect-error deliberately invalid cycle
    expect(() => planIdFor("INR", "weekly", BEFORE)).toThrow();
    // @ts-expect-error deliberately invalid
    expect(() => amountFor("GBP", "annual", BEFORE)).toThrow();
    // @ts-expect-error deliberately invalid
    expect(() => lifetimeAmountFor("EUR")).toThrow();
  });

  it("neither ignored plan ID appears anywhere in the product code", () => {
    const files = sourceFiles(["app", "lib", "components", "scripts", "supabase"]);
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      for (const id of IGNORED) {
        expect(text.includes(id), `${id} must not appear in ${f}`).toBe(false);
      }
    }
  });

  it("no plan ID appears outside lib/payments/plans.ts", () => {
    const planIdRe = /plan_[A-Za-z0-9]{10,}/g;
    const files = sourceFiles(["app", "lib", "components", "scripts", "supabase"]);
    const plansPath = join(REPO, "lib", "payments", "plans.ts");
    for (const f of files) {
      if (f === plansPath) continue;
      const text = readFileSync(f, "utf8");
      const hits = text.match(planIdRe);
      expect(hits, `plan IDs leaked into ${f}: ${hits}`).toBeNull();
    }
  });
});

describe("sessionA plans — edge (founding-window boundary in IST)", () => {
  it("exactly 2026-09-30T23:59:59+05:30 is inside the window", () => {
    expect(isFoundingWindowOpen(new Date(FOUNDING_WINDOW_ENDS))).toBe(true);
    expect(planIdFor("INR", "monthly", new Date(FOUNDING_WINDOW_ENDS))).toBe(
      FOUNDING.INR.monthly,
    );
  });

  it("2026-10-01T00:00:00+05:30 is outside the window", () => {
    const justAfter = new Date("2026-10-01T00:00:00+05:30");
    expect(isFoundingWindowOpen(justAfter)).toBe(false);
    expect(planIdFor("INR", "monthly", justAfter)).toBe(STANDARD.INR.monthly);
  });

  it("a UTC-supplied date is interpreted in IST, not UTC (the classic off-by-one)", () => {
    // 2026-09-30T20:00:00Z is 2026-10-01T01:30 IST — AFTER the IST boundary.
    // A naive UTC comparison would wrongly treat it as inside the window.
    const utcAfterInIst = new Date("2026-09-30T20:00:00Z");
    expect(isFoundingWindowOpen(utcAfterInIst)).toBe(false);
    expect(planIdFor("USD", "annual", utcAfterInIst)).toBe(STANDARD.USD.annual);

    // 2026-09-30T17:00:00Z is 2026-09-30T22:30 IST — still inside the window.
    const utcStillInIst = new Date("2026-09-30T17:00:00Z");
    expect(isFoundingWindowOpen(utcStillInIst)).toBe(true);
    expect(planIdFor("USD", "annual", utcStillInIst)).toBe(FOUNDING.USD.annual);
  });
});
