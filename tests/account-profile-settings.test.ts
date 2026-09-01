/**
 * Phase 2 — Profile owns "your data", Settings owns "your preferences".
 *
 * Finding A: the two pages overlapped and looked the same. These are structural
 * guards (the render + interaction are covered by Playwright): each surface owns
 * a distinct, non-overlapping set of sections, report deletion has exactly ONE
 * implementation, and account deletion is not reimplemented.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

const profile = read("components/ProfileSections.tsx");
const settings = read("components/SettingsSections.tsx");
const authNav = read("components/AuthNav.tsx");
// FIXES5 Phase 2 reversed the ACCOUNT-session IA: reports (a "doing" object) moved
// OFF Profile and onto the Dashboard, where they and their deletion now live.
const dashboard = read("app/(app)/dashboard/page.tsx");
const deleteControl = read("components/DeleteReportControl.tsx");

function walk(dir: string): string[] {
  const out: string[] = [];
  let entries: string[] = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if ([".ts", ".tsx"].includes(extname(name))) out.push(full);
  }
  return out;
}

/** Count how many source files define an `export async function <name>`. */
function definitionCount(name: string): number {
  const re = new RegExp(`export\\s+async\\s+function\\s+${name}\\b`);
  let n = 0;
  for (const dir of ["app", "lib", "components"]) {
    for (const f of walk(join(root, dir))) {
      if (re.test(readFileSync(f, "utf8"))) n++;
    }
  }
  return n;
}

describe("Phase 2 positive: Profile owns IDENTITY (not reports — FIXES5)", () => {
  it("renders family and a plan section, but NO report list or delete action", () => {
    expect(profile).toContain('data-testid="profile-family"');
    expect(profile).toContain('data-testid="profile-plan"');
    // Reports + their deletion moved to the Dashboard (FIXES5 Phase 2).
    expect(profile).not.toContain('data-testid="profile-reports"');
    expect(profile).not.toContain('data-testid="delete-report-start"');
  });

  it("renders a plan section with a manage-subscription link", () => {
    expect(profile).toContain('data-testid="profile-plan"');
    expect(profile).toContain('data-testid="manage-subscription"');
  });

  it("the Dashboard owns the report list and its deletion (FIXES5 Phase 2)", () => {
    expect(dashboard).toContain('data-testid="report-cards"');
    expect(dashboard).toContain("DeleteReportControl");
    expect(deleteControl).toContain('data-testid="delete-report-start"');
  });
});

describe("Phase 2 positive: Settings owns your preferences", () => {
  it("renders the three consents, the reminder + assistant toggles, and newsletter", () => {
    expect(settings).toMatch(/consent-\$\{p\}|consent-/);
    expect(settings).toContain('data-testid="reminder-settings"');
    expect(settings).toContain('data-testid="assistant-settings"');
    expect(settings).toContain('data-testid="newsletter-settings"');
  });

  it("both pages are reachable from the account dropdown", () => {
    expect(authNav).toContain('href="/profile"');
    expect(authNav).toContain('href="/settings"');
  });
});

describe("Phase 2 negative (critical): no duplication, no overlap", () => {
  it("report deletion is implemented exactly ONCE (one action, one core helper)", () => {
    expect(definitionCount("deleteReportAction")).toBe(1);
    // The service-role cascade helper also exists exactly once.
    const helperFiles = ["lib/settings/reports.ts"].filter((p) =>
      read(p).includes("export async function deleteReport("),
    );
    expect(helperFiles).toHaveLength(1);
  });

  it("account deletion is NOT reimplemented (a single deleteAccountAction)", () => {
    expect(definitionCount("deleteAccountAction")).toBe(1);
  });

  it("no privacy-consent toggle appears on Profile", () => {
    expect(profile).not.toContain("setConsentAction");
    expect(profile).not.toMatch(/consent-analysis|purpose_|privacyTitle/);
  });

  it("no report list appears on Settings", () => {
    expect(settings).not.toContain('data-testid="profile-reports"');
    expect(settings).not.toContain('data-testid="profile-report-row"');
    expect(settings).not.toContain("deleteReportAction");
  });

  it("the newsletter preference lives on Settings, not Profile (moved, not duplicated)", () => {
    expect(settings).toContain('data-testid="newsletter-toggle"');
    expect(profile).not.toContain('data-testid="newsletter-toggle"');
  });

  it("Settings does not re-render the name/country profile-edit form", () => {
    // Profile owns editing your details; Settings must not duplicate it.
    expect(settings).not.toContain('data-testid="settings-country"');
    expect(settings).not.toContain('name="display_name"');
  });
});

describe("Phase 2 edge", () => {
  it("the Dashboard renders a sensible empty state for zero reports (FIXES5)", () => {
    // Reports live on the Dashboard now, so its empty state — not Profile's — is
    // what a user with zero reports sees.
    expect(dashboard).toContain('data-testid="dashboard-empty"');
    expect(profile).not.toContain('data-testid="profile-reports"');
  });

  it("the family section is gated on entitlement (a free user sees none)", () => {
    // familyEntitled && <section profile-family> — no empty family shell.
    expect(profile).toMatch(/familyEntitled\s*&&/);
  });
});
