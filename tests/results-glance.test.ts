import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { buildGlance, plainLabel, retestIcs, googleCalendarUrl, RETEST_WEEKS, ROUTINE_RETEST_WEEKS } from "@/lib/results/glance";

const P = (canonical: string, flag: string, hasRange = true) => ({ canonical, flag, hasRange });

describe("At a glance — score", () => {
  it("is the honest share of comparable results inside the lab range", () => {
    const g = buildGlance([P("TSH", "high"), P("Hemoglobin", "normal"), P("MCV", "normal"), P("Ferritin", "normal")]);
    expect(g.score).toBe(75);
    expect(g.comparable).toBe(4);
    expect(g.flagged).toBe(1);
  });
  it("ignores results with no printed range and qualitative results", () => {
    const g = buildGlance([P("TSH", "normal"), P("Mystery", "unparsed", false), { canonical: "HBsAg", flag: "normal", hasRange: true, isQualitative: true }]);
    expect(g.score).toBe(100);
    expect(g.comparable).toBe(1);
  });
  it("is null when nothing is comparable", () => {
    expect(buildGlance([P("X", "unparsed", false)]).score).toBeNull();
  });
});

describe("At a glance — body systems", () => {
  it("groups by guide-page system, flags the system, critical beats attention", () => {
    const g = buildGlance([P("TSH", "high"), P("Total T4", "normal"), P("Hemoglobin", "critical_low"), P("RBC", "normal")]);
    const thyroid = g.systems.find((s) => s.slug === "thyroid")!;
    expect(thyroid.status).toBe("attention");
    expect(thyroid.outOfRange).toBe(1);
    expect(g.systems[0].status).toBe("urgent");
  });
  it("places tests without a guide page by dictionary category", () => {
    const g = buildGlance([P("Lipase", "high")], (c) => (c === "Lipase" ? "pancreas" : null));
    expect(g.systems[0].slug).toBe("pancreas");
  });
  it("unknown category → Other tests", () => {
    const g = buildGlance([P("Something", "normal")]);
    expect(g.systems[0].slug).toBe("other");
  });
});

describe("At a glance — retest", () => {
  it("uses the shortest typical interval among flagged systems", () => {
    const g = buildGlance([P("TSH", "high"), P("HbA1c", "high")]);
    expect(g.retest.weeks).toBe(RETEST_WEEKS.thyroid);
    expect(g.retest.tests).toEqual(["TSH", "HbA1c"]);
  });
  it("all within range → yearly", () => {
    expect(buildGlance([P("TSH", "normal")]).retest.weeks).toBe(ROUTINE_RETEST_WEEKS);
  });
  it("never says everything is in range when a result could not be compared", () => {
    const reactive = { canonical: "HBsAg", flag: "unparsed", hasRange: false, isQualitative: true };
    expect(buildGlance([reactive]).retest.weeks).toBe(0);
    expect(buildGlance([P("TSH", "normal"), reactive]).retest.weeks).toBe(0);
    expect(buildGlance([P("X", "unparsed", false)]).retest.weeks).toBe(0);
  });
  it("never suggests a schedule for tumour markers alone (left to the doctor)", () => {
    const g = buildGlance([P("CA-125", "high")]);
    expect(g.retest.weeks).toBe(0);
  });
  it("writes a valid all-day calendar event with no values", () => {
    const ics = retestIcs(new Date("2027-02-01T00:00:00Z"), ["TSH"], new Date("2026-12-27T10:00:00Z"));
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270201");
    expect(ics).toContain("DTEND;VALUE=DATE:20270202");
    expect(ics).toContain("Recheck: TSH");
    expect(googleCalendarUrl(new Date("2027-02-01T00:00:00Z"), ["TSH"])).toContain("dates=20270201%2F20270202");
  });
});

describe("At a glance — food tips + plain labels", () => {
  it("food tips only for LOW results with a food hub, de-duplicated", () => {
    const g = buildGlance([P("Vitamin D (25-OH)", "low"), P("TSH", "high")]);
    expect(g.foodTips.length).toBeGreaterThan(0);
    expect(g.foodTips.every((f) => f.href.startsWith("/foods/"))).toBe(true);
    expect(buildGlance([P("Vitamin D (25-OH)", "high")]).foodTips).toEqual([]);
  });
  it("plain label adds meaning, never repeats the name", () => {
    expect(plainLabel("LDL Cholesterol")).toBe("bad cholesterol");
    expect(plainLabel("Hemoglobin")).toBeNull();
    expect(plainLabel("Not A Real Test")).toBeNull();
  });
});

describe("results page wiring", () => {
  const page = readFileSync("app/(app)/results/[id]/page.tsx", "utf8");
  it("renders the glance and passes cached explanations to every card", () => {
    expect(page).toContain("<ReportGlance");
    expect(page).toContain('from("parameter_fallbacks")');
    expect((page.match(/fallbackDescription=\{fallbackByCanonical/g) ?? []).length).toBe(5);
  });
  it("every locale has the glance strings", () => {
    const en = JSON.parse(readFileSync("locales/en.json", "utf8")).glance;
    for (const l of ["hi", "bn", "ta", "te", "kn", "ml", "es", "pt", "ar"]) {
      const g = JSON.parse(readFileSync(`locales/${l}.json`, "utf8")).glance;
      expect(Object.keys(g).sort(), l).toEqual(Object.keys(en).sort());
    }
  });
});

describe("medicine levels never colour a body-system chip (29 Dec review)", () => {
  it("Lithium and Valproic Acid sit under other tests, not vitamins or liver", async () => {
    const { systemFor } = await import("@/lib/results/glance");
    expect(systemFor("Lithium", "minerals")).toBe("other");
    expect(systemFor("Valproic Acid", null)).toBe("other");
    expect(systemFor("Something", "drug_levels")).toBe("other");
    expect(systemFor("Hemoglobin", "cbc")).toBe("blood-haemoglobin");
  });
});
