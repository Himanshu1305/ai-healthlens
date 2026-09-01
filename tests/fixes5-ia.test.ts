/**
 * tests/fixes5-ia.test.ts — FIXES5 Phase 2: the information architecture.
 *
 * The founder: "dashboard, profile, settings is still confusing and overlapping.
 * Reports are available in dashboard as well as in profile." The resolving test:
 * would a user come here to DO something with reports, or CHANGE something about
 * their account?  Reports are a "doing" object → the Dashboard owns them (list +
 * deletion). Profile owns identity. Settings owns preferences. Structural guards;
 * the render + interaction are covered by the IA journey specs.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { describe, it, expect } from "vitest";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const dashboard = read("app/(app)/dashboard/page.tsx");
const deleteControl = read("components/DeleteReportControl.tsx");
const profile = read("components/ProfileSections.tsx");
const profilePage = read("app/(app)/profile/page.tsx");
const settings = read("components/SettingsSections.tsx");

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

/** Every source file whose text matches `re`. */
function filesMatching(re: RegExp): string[] {
  const hits: string[] = [];
  for (const dir of ["app", "lib", "components"]) {
    for (const f of walk(join(root, dir))) {
      if (re.test(readFileSync(f, "utf8"))) hits.push(f);
    }
  }
  return hits;
}

describe("fixes5 IA — Dashboard owns reports", () => {
  it("the Dashboard renders the report list, the person selector, and report deletion", () => {
    expect(dashboard).toContain('data-testid="report-cards"');
    expect(dashboard).toContain("PersonSelector");
    expect(dashboard).toContain("DeleteReportControl");
    expect(deleteControl).toContain('data-testid="delete-report-start"');
    expect(deleteControl).toContain('data-testid="delete-report-confirm-button"');
  });
});

describe("fixes5 IA — Profile owns identity, not reports", () => {
  it("Profile renders identity + family, and NO report list", () => {
    expect(profile).toContain('data-testid="profile-plan"');
    expect(profile).toContain('data-testid="profile-family"');
    expect(profile).toContain('name="display_name"'); // edit your details
    expect(profile).toContain("deleteAccountAction"); // delete account stays
    // The report list + deletion are GONE from Profile.
    expect(profile).not.toContain('data-testid="profile-reports"');
    expect(profile).not.toContain('data-testid="profile-report-row"');
    expect(profile).not.toContain("deleteReportAction");
  });

  it("the Profile page no longer queries the reports table", () => {
    expect(profilePage).not.toMatch(/\.from\(["']reports["']\)/);
  });
});

describe("fixes5 IA — Settings owns preferences, not reports", () => {
  it("Settings renders consents/toggles/invoices and NO report list", () => {
    expect(settings).toContain('data-testid="newsletter-toggle"');
    expect(settings).not.toContain('data-testid="profile-reports"');
    expect(settings).not.toContain("deleteReportAction");
  });
});

describe("fixes5 IA — negative (critical): no duplication", () => {
  it("report deletion is implemented EXACTLY ONCE, and it lives on the Dashboard", () => {
    const defs = filesMatching(/export\s+async\s+function\s+deleteReportAction\b/);
    expect(defs).toHaveLength(1);
    expect(defs[0].replace(/\\/g, "/")).toContain("app/(app)/dashboard/actions.ts");
  });

  it("account deletion is NOT reimplemented (one deleteAccountAction)", () => {
    expect(filesMatching(/export\s+async\s+function\s+deleteAccountAction\b/)).toHaveLength(1);
  });

  it("the report-deletion core helper exists exactly once", () => {
    expect(filesMatching(/export\s+async\s+function\s+deleteReport\b/)).toHaveLength(1);
  });
});

describe("fixes5 IA — edge", () => {
  it("the Dashboard has a sensible empty state for zero reports", () => {
    expect(dashboard).toContain('data-testid="dashboard-empty"');
  });

  it("Profile with no family renders no family section (gated on entitlement)", () => {
    expect(profile).toMatch(/familyEntitled\s*&&/);
  });

  it("the account-dropdown labels distinguish the three surfaces", () => {
    const authNav = read("components/AuthNav.tsx");
    expect(authNav).toContain('href="/profile"');
    expect(authNav).toContain('href="/settings"');
    expect(authNav).toContain('data-testid="nav-dashboard"');
  });
});
