import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getMechanicsPage } from "@/content/learn/report-mechanics";
import {
  REPORT_FORMATS,
  REPORT_FORMATS_PILLAR,
} from "@/content/learn/report-formats";
import { getParameterPage } from "@/content/parameters/data";
import { questionViolations } from "@/lib/content/plain-language";
import type { MechanicsPage } from "@/content/learn/report-mechanics";
import type { ParameterPageContent } from "@/content/parameters/types";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

/** All user-facing prose on a mechanics page (excludes the slug/keywords). */
function mechanicsProse(m: MechanicsPage): string {
  return [
    m.title,
    m.h1,
    m.metaDescription,
    m.answer,
    m.scienceNote ?? "",
    m.tableHtml ?? "",
    ...m.sections.flatMap((s) => [s.h2, ...s.paragraphs, ...(s.bullets ?? [])]),
    ...m.faqs.flatMap((f) => [f.q, f.a]),
    ...(m.questionGroups ?? []).flatMap((g) => g.questions),
  ].join(" \n ");
}

function mechQuestions(m: MechanicsPage): string[] {
  return (m.questionGroups ?? []).flatMap((g) => g.questions);
}
function paramQuestions(p: ParameterPageContent): string[] {
  return p.questionGroups.flatMap((g) => g.questions);
}

const hl = getMechanicsPage("h-and-l-flags")!;
const method = getMechanicsPage("the-method-column")!;
const sample = getMechanicsPage("sample-type")!;
const rbc = getParameterPage("rbc")!;
const wbc = getParameterPage("wbc")!;

describe("Phase 3 — C1 h-and-l-flags (positive)", () => {
  it("uses the H and L markers / H and L letters terminology", () => {
    const prose = mechanicsProse(hl);
    expect(prose).toContain("H and L markers");
    expect(prose).toContain("H and L letters");
  });

  it("has the prominent CLSI 95% science statistic", () => {
    expect(hl.scienceNote ?? "").toContain("95%");
    expect(hl.scienceNote ?? "").toMatch(/CLSI/);
  });

  it("has at least 4 specific doctor questions", () => {
    expect(mechQuestions(hl).length).toBeGreaterThanOrEqual(4);
  });

  it("shows the actual H and L letters as chips", () => {
    expect(hl.letterChips).toEqual(["H", "L"]);
  });
});

describe("Phase 3 — C1 h-and-l-flags (negative)", () => {
  it("the word 'flag' does not appear as a noun in user-facing content", () => {
    // Only the slug/code reference may contain 'flag'; prose must not.
    expect(/\bflags?\b/i.test(mechanicsProse(hl))).toBe(false);
  });
});

describe("Phase 3 — C2 the-method-column (positive)", () => {
  it("has an HPLC example naming HbA1c and an ELISA example naming TSH", () => {
    const prose = mechanicsProse(method);
    expect(prose).toContain("HPLC");
    expect(prose).toContain("HbA1c");
    expect(prose).toContain("ELISA");
    expect(prose).toContain("TSH");
  });

  it("has a practical 'what to do' section (same lab vs switching labs)", () => {
    const doSection = method.sections.find((s) => /what should i do/i.test(s.h2));
    expect(doSection).toBeDefined();
    const text = doSection!.paragraphs.join(" ").toLowerCase();
    expect(text).toContain("same lab");
    expect(text).toContain("switch labs");
  });

  it("has at least one citation per method type (HPLC, ELISA, enzymatic)", () => {
    const examples = method.sections.find((s) => /HPLC/.test(s.h2))!;
    const hplc = examples.paragraphs.find((p) => /HPLC/.test(p))!;
    const elisa = examples.paragraphs.find((p) => /ELISA/.test(p))!;
    const enzymatic = examples.paragraphs.find((p) => /[Ee]nzymatic/.test(p))!;
    for (const [name, para] of [["HPLC", hplc], ["ELISA", elisa], ["enzymatic", enzymatic]] as const)
      expect(/\[[^\]]+\]/.test(para), name).toBe(true);
  });
});

describe("Phase 3 — C3 sample-type (positive + responsive)", () => {
  it("renders a real HTML table with a header row", () => {
    const html = sample.tableHtml ?? "";
    expect(html).toContain("<table>");
    expect(html).toContain("<thead>");
    expect(html).toContain("<th");
  });

  it("covers the four sample types and cites CLSI", () => {
    const html = sample.tableHtml ?? "";
    for (const t of ["EDTA", "Serum", "Plasma", "Urine"]) expect(html).toContain(t);
    expect(sample.sources.some((s) => s.body === "CLSI")).toBe(true);
    expect(mechanicsProse(sample)).toMatch(/CLSI/);
  });

  it("the table is wrapped for responsiveness (no horizontal scroll at 390px)", () => {
    const src = read("components/MechanicsArticle.tsx");
    expect(src).toContain("overflow-x-auto");
    expect(src).toContain("page.tableHtml");
  });
});

describe("Phase 3 — C4 formats pillar (positive)", () => {
  it("links to all four format sub-pages", () => {
    expect(REPORT_FORMATS).toHaveLength(4);
    const pageSrc = read("app/learn/reading-your-report/formats/page.tsx");
    expect(pageSrc).toContain("formats-list");
    expect(pageSrc).toContain("REPORT_FORMATS.map");
  });

  it("names NABL as a source and cites it in prose", () => {
    expect(REPORT_FORMATS_PILLAR.sources.some((s) => s.body === "NABL")).toBe(true);
    expect(mechanicsProse(REPORT_FORMATS_PILLAR)).toMatch(/NABL/);
  });

  it("has a 'how to read any unfamiliar format' section", () => {
    const s = REPORT_FORMATS_PILLAR.sections.find((x) => /unfamiliar format/i.test(x.h2));
    expect(s).toBeDefined();
  });

  it("has a 'what all formats have in common' section", () => {
    const s = REPORT_FORMATS_PILLAR.sections.find((x) => /have in common/i.test(x.h2));
    expect(s).toBeDefined();
  });

  it("has at least 4 doctor questions", () => {
    expect(mechQuestions(REPORT_FORMATS_PILLAR).length).toBeGreaterThanOrEqual(4);
  });
});

describe("Phase 3 — C5 rbc (positive)", () => {
  it("has a compliant inPlainWords line (≤20 words, no digit)", () => {
    expect(rbc.inPlainWords.trim().length).toBeGreaterThan(0);
    expect(/\d/.test(rbc.inPlainWords)).toBe(false);
    expect(rbc.inPlainWords.trim().split(/\s+/).length).toBeLessThanOrEqual(20);
  });

  it("has at least 6 grouped doctor questions", () => {
    expect(paramQuestions(rbc).length).toBeGreaterThanOrEqual(6);
    expect(rbc.questionGroups.length).toBeGreaterThanOrEqual(3);
    for (const g of rbc.questionGroups) expect(g.questions.length).toBeGreaterThan(0);
  });

  it("cites WHO 2011 for RBC function and has the ICMR 2017 India context", () => {
    expect(rbc.whatItIs).toContain("[WHO, 2011]");
    const india = (rbc.indiaContext ?? "").toLowerCase();
    expect(india).toContain("icmr");
    expect(india).toContain("2017");
    expect(india).toContain("anaemia");
  });
});

describe("Phase 3 — C5 rbc (negative)", () => {
  it("does not fall back on 'see your doctor' as the only escalation", () => {
    const prose = [rbc.whatItIs, rbc.whyTested, rbc.highMeans, rbc.lowMeans, rbc.indiaContext ?? ""]
      .join(" ")
      .toLowerCase();
    expect(prose).not.toContain("see your doctor");
    expect(paramQuestions(rbc).length).toBeGreaterThanOrEqual(6);
  });
});

describe("Phase 3 — C6 wbc (positive + negative)", () => {
  it("has ≥6 questions, the differential subtypes, and cites CLSI", () => {
    expect(paramQuestions(wbc).length).toBeGreaterThanOrEqual(6);
    expect(wbc.whyTested.toLowerCase()).toContain("differential");
    for (const sub of ["neutrophils", "lymphocytes", "monocytes", "eosinophils", "basophils"])
      expect(wbc.whyTested.toLowerCase()).toContain(sub);
    expect(wbc.sources.some((s) => s.body === "CLSI")).toBe(true);
    expect(wbc.whyTested).toContain("[CLSI, 2010]");
  });

  it("no wbc doctor question names a drug or makes a diagnostic claim", () => {
    for (const q of paramQuestions(wbc)) expect(questionViolations(q), q).toEqual([]);
  });
});

describe("Phase 3 — safety across all rewritten questions (edge)", () => {
  it("every rewritten doctor question is drug/dose/self-diagnosis free", () => {
    const all = [
      ...mechQuestions(hl),
      ...mechQuestions(REPORT_FORMATS_PILLAR),
      ...paramQuestions(rbc),
      ...paramQuestions(wbc),
    ];
    for (const q of all) expect(questionViolations(q), q).toEqual([]);
  });
});
