/**
 * tests/bugfix-batch.test.ts — the BUGFIX session (fixes 1-13). One describe per
 * fix; each asserts the fix and guards against the regression it targets. Extended
 * as each fix lands so the suite is the green baseline for the session.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  formatAgeBand,
  titleCase,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { parseDisplayBands, bandIndexForValue } from "@/lib/results/bands";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const param = (
  over: Partial<DoctorSummaryParamInput> & { canonical: string; value: number; flag: string },
): DoctorSummaryParamInput => ({ unit: "u", refLow: 0, refHigh: 10, hasRange: true, ...over });

const baseInput = (extra: Partial<Parameters<typeof buildDoctorSummaryData>[0]> = {}) => ({
  params: [param({ canonical: "HbA1c", value: 6.9, unit: "%", flag: "high", refLow: 4, refHigh: 5.6 })],
  priorParams: [],
  questionGroups: [],
  reportDate: "2026-08-01",
  uploadDate: "2026-08-02",
  labName: "Acme Labs",
  personName: null,
  generatedOn: "2026-09-10",
  ...extra,
});

describe("fix-1 — named bands marked with the reader's value", () => {
  it("places HbA1c 6.9% on the Diabetes band", () => {
    const bands = parseDisplayBands("Normal: <5.7 Prediabetes: 5.7-6.4 Diabetes: >=6.5");
    expect(bands.map((b) => b.label)).toEqual(["Normal", "Prediabetes", "Diabetes"]);
    expect(bandIndexForValue(bands, 6.9)).toBe(2);
  });

  it("PDF shows the full named-band table for a flagged multi-band param", () => {
    const data = buildDoctorSummaryData(
      baseInput({
        params: [
          param({
            canonical: "HbA1c",
            value: 6.9,
            unit: "%",
            flag: "high",
            refLow: 4,
            refHigh: 5.6,
            refText: "Normal: <5.7 Prediabetes: 5.7-6.4 Diabetes: >=6.5",
          }),
        ],
      }),
    );
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Prediabetes");
    expect(html).toContain("Diabetes");
  });
});

describe("fix-2 — patient age + sex in the PDF header (display fix, banded age)", () => {
  it("formatAgeBand + titleCase normalise for display", () => {
    expect(formatAgeBand("40-49")).toBe("40–49 years");
    expect(formatAgeBand("under 18")).toBe("under 18 years");
    expect(titleCase("male")).toBe("Male");
  });

  it("age band + sex render in the header when present", () => {
    const data = buildDoctorSummaryData(baseInput({ patientAge: "40-49", patientSex: "male" }));
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Age: 40–49 years");
    expect(html).toContain("Sex: Male");
  });

  it("no demographics → no age/sex lines (never invented)", () => {
    const data = buildDoctorSummaryData(baseInput());
    const html = buildDoctorSummaryHtml(data);
    expect(html).not.toContain("Age:");
    expect(html).not.toContain("Sex:");
  });
});

describe("fix-3 — new lipid + liver combination rules", () => {
  it("ldl-high-hdl-low fires on LDL high + HDL low and feeds Section D", async () => {
    const { COMBINATION_RULES } = await import("@/lib/questions/combinations");
    const { buildAppointmentGuide } = await import("@/lib/results/appointment-guide");
    const rule = COMBINATION_RULES.find((r) => r.id === "ldl-high-hdl-low");
    expect(rule).toBeTruthy();
    expect(rule!.nextTests).toBeTruthy();
    const guide = buildAppointmentGuide({
      params: [
        { canonical: "LDL Cholesterol", flag: "high" },
        { canonical: "HDL Cholesterol", flag: "low" },
      ],
      questions: [],
    });
    expect(guide.nextChecks.some((c) => /lipid profile/i.test(c))).toBe(true);
  });

  it("liver rule (alt-ggt) now carries a pattern + nextTests", async () => {
    const { COMBINATION_RULES } = await import("@/lib/questions/combinations");
    const rule = COMBINATION_RULES.find((r) => r.id === "alt-ggt");
    expect(rule!.patternName).toBeTruthy();
    expect(rule!.nextTests).toBeTruthy();
  });

  it("every new rule's Part B strings stay behind the T2 line", async () => {
    const { COMBINATION_RULES } = await import("@/lib/questions/combinations");
    for (const id of ["ldl-high-hdl-low", "non-hdl-high-hdl-low", "alt-ggt"]) {
      const r = COMBINATION_RULES.find((x) => x.id === id)!;
      for (const s of [r.groupLabel, r.readTogether, r.patternName ?? "", r.nextTests ?? "", r.cannotConclude ?? ""]) {
        expect(diagnosticInferenceViolations(s), `${id}:${s}`).toEqual([]);
        expect(predictionViolations(s), `${id}:${s}`).toEqual([]);
      }
    }
  });
});

describe("fix-4 — cannot-tell-us section has a chevron, teaser + opens on critical", () => {
  const src = readFileSync(join(fileURLToPath(new URL(".", import.meta.url)), "../components/ReportSummary.tsx"), "utf8");
  it("renders a chevron indicator", () => {
    expect(src).toMatch(/ChevronDown/);
    expect(src).toMatch(/data-testid="cannot-determine-chevron"/);
  });
  it("shows a collapsed teaser of the first item", () => {
    expect(src).toMatch(/data-testid="cannot-determine-teaser"/);
    expect(src).toMatch(/group-open:hidden/);
    expect(src).toMatch(/cannotDetermineTeaser/);
  });
  it("opens by default only when a critical flag is present (triageLevel timely)", () => {
    expect(src).toMatch(/open=\{summary\.triageLevel === "timely"\}/);
  });
});

describe("fix-5 — range label rendered once (no doubled 'Your lab's range')", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const valueLine = readFileSync(join(root, "components/ValueLine.tsx"), "utf8");
  const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));

  it("the rangeLabel template carries the label exactly once", () => {
    for (const tpl of [en.results.rangeLabel, en.review.rangeLabel]) {
      const occurrences = (tpl.match(/Your lab's range/g) ?? []).length;
      expect(occurrences).toBe(1);
    }
  });

  it("the sr-only sentence no longer prepends the label onto the labelled range", () => {
    // The old bug: `Your lab's range is ${rangeText}` where rangeText already began
    // "Your lab's range:". The sr-only must not contain that framing any more.
    expect(valueLine).not.toMatch(/Your lab's range is \$\{rangeText\}/);
    expect(valueLine).not.toMatch(/Your lab's range is \$\{rangeSentence\}/);
    // The visible chip is the single source of the range label.
    expect(valueLine).toMatch(/tabular-nums">\{rangeText\}<\/span>/);
  });
});

describe("fix-6 — one-sided printed ranges render as < or > (not em-dash)", () => {
  it("PDF rangeText: null low → '<high', null high → '>low'", async () => {
    const { buildDoctorSummaryData, buildDoctorSummaryHtml } = await import("@/lib/pdf/doctor-summary");
    const data = buildDoctorSummaryData(
      baseInput({
        params: [
          param({ canonical: "GGT", value: 80, unit: "U/L", flag: "high", refLow: null, refHigh: 55, hasRange: true }),
          param({ canonical: "LDL Cholesterol", value: 140, unit: "mg/dL", flag: "high", refLow: null, refHigh: 100, hasRange: true }),
        ],
      }),
    );
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("&lt;55 U/L");
    expect(html).toContain("&lt;100 mg/dL");
    expect(html).not.toMatch(/—–55|—-55|null/);
  });

  it("locale carries one-sided range templates; card + value-line use them", () => {
    const root = fileURLToPath(new URL("..", import.meta.url));
    const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
    expect(en.results.rangeLabelMax).toContain("<{high}");
    expect(en.results.rangeLabelMin).toContain(">{low}");
    const card = readFileSync(join(root, "components/ParameterCard.tsx"), "utf8");
    expect(card).toMatch(/rangeLabelMax/);
    expect(card).toMatch(/rangeLabelMin/);
    const vl = readFileSync(join(root, "components/ValueLine.tsx"), "utf8");
    // The fallback builds "<high" / ">low", not an em-dash with an empty side.
    expect(vl).toMatch(/`<\$\{highText\} \$\{unit\}`/);
    expect(vl).toMatch(/`>\$\{lowText\} \$\{unit\}`/);
  });
});

describe("fix-7 — PDF lists all flagged params; screen shows an anchor", () => {
  it("PDF (uncapped) lists every flagged param; screen caps + overflows", async () => {
    const { buildReportSummary, MAX_PART_A_SENTENCES } = await import("@/lib/results/synthesis");
    const params = Array.from({ length: 9 }, (_, i) => ({
      canonical: `P${i}`,
      value: 100,
      unit: "u",
      flag: "high",
      refLow: 0,
      refHigh: 10,
    }));
    const pdf = buildReportSummary(params, { partACap: Infinity });
    expect(pdf.partA.length).toBe(9);
    expect(pdf.partAOverflow).toBe(0);
    const screen = buildReportSummary(params);
    expect(screen.partA.length).toBe(MAX_PART_A_SENTENCES);
    expect(screen.partAOverflow).toBe(9 - MAX_PART_A_SENTENCES);
  });

  it("the screen renders the overflow as a clickable anchor to the cards", () => {
    const src = readFileSync(join(fileURLToPath(new URL(".", import.meta.url)), "../components/ReportSummary.tsx"), "utf8");
    expect(src).toMatch(/data-testid="summary-part-a-more"/);
    expect(src).toMatch(/href="#attention-section"/);
    expect(src).toMatch(/partAOverflow > 0/);
  });
});

describe("fix-8 — the aggregate opener is not duplicated in the summary", () => {
  const src = readFileSync(join(fileURLToPath(new URL(".", import.meta.url)), "../components/ReportSummary.tsx"), "utf8");
  it("ReportSummary no longer renders a summary-opener (headline is the one source)", () => {
    expect(src).not.toMatch(/data-testid="summary-opener"/);
  });
  it("the opener field is still computed on the data (callers/tests may read it)", async () => {
    const { buildReportSummary } = await import("@/lib/results/synthesis");
    const s = buildReportSummary([
      { canonical: "HbA1c", value: 6.9, unit: "%", flag: "high", refLow: 4, refHigh: 5.6 },
    ]);
    expect(s.opener).toMatch(/outside your lab's reference range/);
  });
});

describe("fix-9 — PDF medication notes only for flagged / read-together params", () => {
  it("a within-range param with a medication note is excluded from the PDF", () => {
    const data = buildDoctorSummaryData(
      baseInput({
        params: [
          param({ canonical: "Vitamin B12", value: 311, unit: "pg/mL", flag: "normal", refLow: 211, refHigh: 911 }),
        ],
      }),
    );
    expect(data.factorNotes.some((n) => n.name === "Vitamin B12")).toBe(false);
  });

  it("a flagged param with a medication note is included", () => {
    const data = buildDoctorSummaryData(
      baseInput({
        params: [param({ canonical: "TSH", value: 6, unit: "mIU/L", flag: "high", refLow: 0.4, refHigh: 4 })],
      }),
    );
    expect(data.factorNotes.some((n) => n.name === "TSH")).toBe(true);
  });
});

describe("fix-10 — sign out clears the client-side session", () => {
  const src = readFileSync(join(fileURLToPath(new URL(".", import.meta.url)), "../components/AuthNav.tsx"), "utf8");
  it("signOut calls the browser client's auth.signOut() before navigating", () => {
    expect(src).toMatch(/createClient\(\)\.auth\.signOut\(\)/);
    expect(src).toMatch(/fetch\("\/api\/auth\/signout"/);
    expect(src).toMatch(/window\.location\.href = "\/"/);
  });
});

describe("fix-11 — language switcher sits immediately below the H1", () => {
  // UX FIX 2 — the inline globe link was consolidated into the share/language bar
  // (ParameterShareLanguageBar), which now occupies the same slot: below the H1,
  // before the secondary language-preference banner.
  const src = readFileSync(
    join(fileURLToPath(new URL(".", import.meta.url)), "../app/parameters/[slug]/page.tsx"),
    "utf8",
  );
  it("the share/language bar appears before the language-preference banner (right after H1)", () => {
    const h1 = src.indexOf("{p.title}");
    const bar = src.indexOf("<ParameterShareLanguageBar");
    const banner = src.indexOf("LanguagePreferenceBanner slug");
    expect(h1).toBeGreaterThan(-1);
    expect(bar).toBeGreaterThan(h1); // below the H1
    expect(bar).toBeLessThan(banner); // and before the (secondary) preference banner
  });
  it("carries no flag/emoji glyph (design uses tokens + text only)", () => {
    expect(src).toMatch(/ParameterShareLanguageBar/);
    // The standing rule: never a flag/emoji.
    expect(src).not.toMatch(/🌐/);
  });
});

describe("fix-12 — Meera context carries family/time/medication notes for flagged params", () => {
  it("buildContextBlock emits a CARE CONTEXT section from the flagged params' notes", async () => {
    const { buildContextBlock } = await import("@/lib/ai/agent");
    const block = buildContextBlock({
      profile: { ageBand: null, sex: null },
      report: { label: "MedPlus · 2026-08-01" },
      patternSummary: null,
      parameters: [
        {
          name: "HbA1c",
          value: 6.9,
          unit: "%",
          refLow: 4,
          refHigh: 5.6,
          flag: "high",
          oneLiner: "average blood sugar",
          slug: "hba1c",
          familyContext: "Type 2 diabetes clusters in families [ICMR, 2018].",
          timeContext: "HbA1c reflects ~3 months [ADA, 2024].",
          medicationNote: "Biotin can affect some assays [ATA, 2019].",
        },
      ],
    });
    expect(block).toMatch(/CARE CONTEXT/);
    expect(block).toMatch(/Family context for HbA1c/);
    expect(block).toMatch(/How quickly HbA1c typically changes/);
    expect(block).toMatch(/Factors that can affect HbA1c/);
  });

  it("omits care context when no flagged param carries a note", async () => {
    const { buildContextBlock } = await import("@/lib/ai/agent");
    const block = buildContextBlock({
      profile: { ageBand: null, sex: null },
      report: { label: "r" },
      patternSummary: null,
      parameters: [
        { name: "Calcium", value: 9, unit: "mg/dL", refLow: 8.5, refHigh: 10.5, flag: "normal", oneLiner: "", slug: null },
      ],
    });
    expect(block).not.toMatch(/CARE CONTEXT/);
  });
});

describe("fix-13 — Meera replies never start with a lowercase letter", () => {
  it("capitalizeReply fixes a dropped leading capital", async () => {
    const { capitalizeReply } = await import("@/lib/ai/agent");
    expect(capitalizeReply("hat is a thoughtful question.")).toBe("Hat is a thoughtful question.");
    expect(capitalizeReply("  that's fine")).toBe("  That's fine");
    expect(capitalizeReply("Already capital")).toBe("Already capital");
    expect(capitalizeReply("123 then text")).toBe("123 Then text");
  });

  it("the whole agent turn capitalises the model reply", async () => {
    const { runAgentTurn } = await import("@/lib/ai/agent");
    const ctx = {
      profile: { ageBand: null, sex: null },
      report: { label: "r" },
      patternSummary: null,
      parameters: [],
    };
    const res = await runAgentTurn(ctx, [], "hi", async () => "hat is a thoughtful question about your results.");
    expect(res.message[0]).toBe("H");
  });

  it("the system prompt instructs against lowercase sentence starts", async () => {
    const { AGENT_SYSTEM_PROMPT } = await import("@/lib/ai/agent");
    expect(AGENT_SYSTEM_PROMPT).toMatch(/capital letter/i);
  });
});

describe("BUGFIX — new display strings stay behind the T2 line", () => {
  it("age/band display strings carry no diagnostic/prediction language", () => {
    for (const s of ["40–49 years", "Prediabetes", "Diabetes", "↑ Your result"]) {
      expect(diagnosticInferenceViolations(s)).toEqual([]);
      expect(predictionViolations(s)).toEqual([]);
    }
  });
});
