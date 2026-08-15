import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import {
  getRetestIntervalMonths,
  shouldQueueRetestReminder,
  buildRetestReminderCopy,
  monthsBetween,
} from "@/lib/engagement/retest";
import { detectImprovement } from "@/lib/engagement/trends";
import { familyCompleteness } from "@/lib/engagement/family";
import { buildAnnualReview } from "@/lib/engagement/annual-review";
import { canEnableReminders } from "@/lib/engagement/preferences";

describe("retest reminders", () => {
  it("returns sensible intervals per parameter", () => {
    expect(getRetestIntervalMonths("HbA1c")).toBe(6);
    expect(getRetestIntervalMonths("LDL Cholesterol")).toBe(12);
    expect(getRetestIntervalMonths("Totally Unknown Test")).toBe(12); // default
  });

  it("is NOT queued without email consent", () => {
    expect(
      shouldQueueRetestReminder({
        parameterCanonical: "HbA1c",
        lastReportISO: "2025-01-01",
        nowISO: "2026-08-16",
        hasEmailConsent: false,
        remindedReportIds: [],
        reportId: "r1",
      }),
    ).toBe(false);
  });

  it("is queued once past the interval, but not twice for the same report", () => {
    const base = {
      parameterCanonical: "HbA1c",
      lastReportISO: "2025-01-01",
      nowISO: "2026-08-16",
      hasEmailConsent: true,
      reportId: "r1",
    };
    expect(shouldQueueRetestReminder({ ...base, remindedReportIds: [] })).toBe(true);
    expect(shouldQueueRetestReminder({ ...base, remindedReportIds: ["r1"] })).toBe(false);
  });

  it("is not queued before the interval elapses", () => {
    expect(
      shouldQueueRetestReminder({
        parameterCanonical: "HbA1c", // 6 months
        lastReportISO: "2026-06-01",
        nowISO: "2026-08-16", // ~2.5 months later
        hasEmailConsent: true,
        remindedReportIds: [],
        reportId: "r1",
      }),
    ).toBe(false);
    expect(monthsBetween("2026-06-01", "2026-08-16")).toBe(2);
  });

  it("copy is calm and never alarmist", () => {
    const copy = buildRetestReminderCopy("lipid panel", 6);
    expect(copy).toContain("worth asking your doctor");
    expect(copy.toLowerCase()).not.toContain("at risk");
  });

  it("reminders can only be enabled with email consent", () => {
    expect(canEnableReminders(true)).toBe(true);
    expect(canEnableReminders(false)).toBe(false);
  });
});

describe("trend improvement surfacing", () => {
  const R = (value: number, dateISO: string) => ({ value, dateISO, refLow: 30, refHigh: 100 });

  it("surfaces only when a value genuinely improved toward range", () => {
    const imp = detectImprovement([R(18, "2026-03-01"), R(31, "2026-08-01")]);
    expect(imp).not.toBeNull();
    expect(imp!.from).toBe(18);
    expect(imp!.to).toBe(31);
    expect(imp!.movedIntoRange).toBe(true);
  });

  it("does not surface when the value did not improve", () => {
    expect(detectImprovement([R(18, "2026-03-01"), R(15, "2026-08-01")])).toBeNull();
    expect(detectImprovement([R(50, "2026-03-01"), R(60, "2026-08-01")])).toBeNull(); // started in range
    expect(detectImprovement([R(18, "2026-03-01")])).toBeNull(); // single reading
  });
});

describe("family completeness (fact, not a score)", () => {
  const now = "2026-08-16";
  it("counts correctly with 0, 1, and many members", () => {
    expect(familyCompleteness([], now).label).toContain("No family members");
    expect(familyCompleteness([{ lastReportISO: "2026-06-01" }], now)).toMatchObject({
      withRecentReport: 1,
      total: 1,
    });
    const many = familyCompleteness(
      [
        { lastReportISO: "2026-06-01" }, // recent
        { lastReportISO: "2024-01-01" }, // too old
        {}, // none
        { lastReportISO: "2026-01-01" }, // recent
      ],
      now,
    );
    expect(many.total).toBe(4);
    expect(many.withRecentReport).toBe(2);
    expect(many.label).toContain("2 of 4");
  });
});

describe("annual review (no synthetic score)", () => {
  it("renders an empty review with zero reports", () => {
    const review = buildAnnualReview([], [], "2026-08-16");
    expect(review.hasData).toBe(false);
    expect(review.reportsUploaded).toBe(0);
    expect(review).not.toHaveProperty("healthScore");
    expect(review).not.toHaveProperty("score");
  });

  it("summarises many reports: changed, stable, questions", () => {
    const review = buildAnnualReview(
      [{ dateISO: "2026-02-01" }, { dateISO: "2026-07-01" }],
      [
        { canonical: "Vitamin D (25-OH)", value: 18, dateISO: "2026-02-01", outOfRange: true },
        { canonical: "Vitamin D (25-OH)", value: 31, dateISO: "2026-07-01", outOfRange: false },
        { canonical: "TSH", value: 2.0, dateISO: "2026-02-01", outOfRange: false },
        { canonical: "TSH", value: 2.02, dateISO: "2026-07-01", outOfRange: false },
      ],
      "2026-08-16",
    );
    expect(review.hasData).toBe(true);
    expect(review.reportsUploaded).toBe(2);
    expect(review.parametersTracked).toBe(2);
    expect(review.valuesChanged.map((c) => c.canonical)).toContain("Vitamin D (25-OH)");
    expect(review.valuesStable).toContain("TSH");
    expect(review.questionsRaised).toBe(1);
  });
});

describe("no dark patterns / no gamification in app code", () => {
  const ROOTS = ["app", "lib", "components"];
  const TEXT = new Set([".ts", ".tsx"]);
  const GAMIFICATION = /\b(streak|streaks|badge|badges|leaderboard|leaderboards)\b/i;
  // "points" only in a GAMIFICATION context — bare "entry points"/"data points"
  // are normal English and not dark patterns.
  const GAM_POINTS =
    /\b(reward|loyalty|xp|health|gamified|bonus)\s+points\b|\bpoints\s+(earned|balance|system|total)\b/i;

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
      else if (TEXT.has(extname(name))) out.push(full);
    }
    return out;
  }

  it("has zero streak/badge/leaderboard/points logic", () => {
    const hits: string[] = [];
    for (const root of ROOTS) {
      for (const file of walk(join(process.cwd(), root))) {
        const lines = readFileSync(file, "utf8").split("\n");
        lines.forEach((line, i) => {
          if (GAMIFICATION.test(line)) hits.push(`${file}:${i + 1}`);
          if (GAM_POINTS.test(line)) hits.push(`${file}:${i + 1} (points)`);
        });
      }
    }
    expect(hits, hits.join("\n")).toHaveLength(0);
  });
});
