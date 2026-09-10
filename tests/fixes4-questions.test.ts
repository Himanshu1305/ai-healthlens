/**
 * FIXES4 Phase 8 — questions that use age and sex and ask WHAT TO DO (M), and
 * HbA1c's diabetic vs non-diabetic thresholds (N).
 *
 * A question earns its place only if the app cannot answer it: it is about what
 * to DO, not what a number means. Age/sex is used only where it changes the
 * clinical question, cited. The patient asks ("would you recommend…"); the app
 * never advises, names a medication/dose, diagnoses, or asserts whether the
 * reader has diabetes (S5).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { generateReportQuestions, type EngineParam } from "@/lib/questions/generate";
import { buildActionableQuestion, buildHba1cQuestion } from "@/lib/questions/actionable";

const hba1cFact = (() => {
  const facts = JSON.parse(
    readFileSync(fileURLToPath(new URL("../content/parameters/facts/thyroid-diabetes.json", import.meta.url)), "utf8"),
  ) as Array<{ canonical: string; groupRanges?: { group: string; range: string; source: { body: string } }[] }>;
  return facts.find((f) => f.canonical === "HbA1c")!;
})();

const flat = (gs: { questions: string[] }[]) => gs.flatMap((g) => g.questions);
const P = (canonical: string, value: number, unit: string, flag: string, refLow: number, refHigh: number): EngineParam => ({
  canonical, value, unit, flag, refLow, refHigh,
});

describe("FIXES4 P8 positive (M): actionable questions using age/sex where citable", () => {
  it("an LDL question uses age and asks what to do, cited, with NO number/unit (Session 3 Task 8)", () => {
    const q = buildActionableQuestion(
      { canonical: "LDL Cholesterol", flag: "high" },
      { sexNoun: null, hasAge: true },
    )!;
    expect(q).not.toMatch(/mg\/dL|g\/dL|\d/); // no number or unit
    expect(q).toMatch(/came back above range/); // plain description
    expect(q).toMatch(/at my age/);
    expect(q).toMatch(/what would you suggest|would you recommend/); // what to do
    expect(q).toMatch(/\[ACC\/AHA\]/); // cited
  });

  it("an HDL question uses sex context and asks what to do, with no number", () => {
    const q = buildActionableQuestion(
      { canonical: "HDL Cholesterol", flag: "low" },
      { sexNoun: "man", hasAge: false },
    )!;
    expect(q).not.toMatch(/mg\/dL|\d/);
    expect(q).toMatch(/men and women/);
    expect(q).toMatch(/anything I could do/i);
  });

  it("a question asks what to do rather than what a number means", () => {
    const qs = flat(generateReportQuestions([P("Calcium", 8.2, "mg/dL", "low", 8.5, 10.5)]));
    expect(
      qs.some((q) => /would you recommend|would you want|anything you would suggest|look for a cause/i.test(q)),
    ).toBe(true);
  });
});

describe("FIXES4 P8 positive (N): HbA1c shows both thresholds, cited; the question presents both", () => {
  it("the HbA1c content carries diabetic + non-diabetic groupRanges (ADA + RSSDI)", () => {
    const groups = hba1cFact.groupRanges ?? [];
    expect(groups.length).toBe(2);
    const bodies = groups.map((g) => g.source.body).sort();
    expect(bodies).toEqual(["ADA", "RSSDI"]);
    const labels = groups.map((g) => g.group.toLowerCase()).join(" | ");
    expect(labels).toMatch(/not.*diagnosed/);
    expect(labels).toMatch(/already.*diabetes|have diabetes/);
  });

  it("the HbA1c question presents BOTH framings and never decides which the reader is", () => {
    const q = buildHba1cQuestion({ canonical: "HbA1c", flag: "high" })!;
    // No value or unit (the name "HbA1c" is fine; a measurement is not).
    expect(q).not.toMatch(/\d+(\.\d+)?\s*%/);
    expect(q).not.toContain("6.9");
    expect(q).toMatch(/came back (a little |well )?above range/);
    expect(q).toMatch(/not been diagnosed/i); // undiagnosed framing
    expect(q).toMatch(/if I have/i); // diagnosed framing
    expect(q).toMatch(/\[ADA; RSSDI\]/);
    // The app never asserts the reader HAS diabetes.
    expect(q).not.toMatch(/you (have|are) .*diabet/i);
  });
});

describe("FIXES4 P8 negative (critical)", () => {
  const flagged: EngineParam[] = [
    P("HDL Cholesterol", 31, "mg/dL", "low", 40, 60),
    P("LDL Cholesterol", 160, "mg/dL", "high", 0, 100),
    P("Calcium", 8.2, "mg/dL", "low", 8.5, 10.5),
    P("HbA1c", 6.9, "%", "high", 4, 5.6),
  ];
  const all = flat(generateReportQuestions(flagged, { sex: "Male", ageBand: "40-49" })).join("  ");

  it("no question asks the doctor to explain a value (banned report-reading patterns)", () => {
    for (const re of [/how do you read mine/i, /what does (that|this) mean/i, /can you explain/i]) {
      expect(re.test(all), `banned pattern ${re}`).toBe(false);
    }
  });

  it("no question names a medication or a dose", () => {
    expect(/\b(statin|metformin|insulin|dosage|dose)\b/i.test(all)).toBe(false);
    // A dose like "500 mg" — but NOT a concentration unit like "mg/dL".
    expect(/\b\d+\s*mg(?![/A-Za-z])/i.test(all)).toBe(false);
  });

  it("no question tells the reader what to do (advice), nor asserts a diagnosis", () => {
    // Imperative advice ("take X", "start Y", "you should"): forbidden. The
    // patient may ASK ("would you recommend…") — that is allowed.
    expect(/\byou should\b|^take |\. take |\bstart taking\b/i.test(all)).toBe(false);
    expect(/\byou have (diabetes|anaemia|anemia)\b/i.test(all)).toBe(false);
  });
});

describe("FIXES4 P8 edge", () => {
  it("with no age or sex, the question omits them (never implied)", () => {
    const q = buildActionableQuestion(
      { canonical: "LDL Cholesterol", flag: "high" },
      { sexNoun: null, hasAge: false },
    )!;
    expect(q).not.toMatch(/at my age/);
    const hdl = buildActionableQuestion(
      { canonical: "HDL Cholesterol", flag: "low" },
      { sexNoun: null, hasAge: false },
    )!;
    expect(hdl).not.toMatch(/men and women/);
  });

  it("a parameter with no curated rule falls back to the generic prompt (no crash)", () => {
    expect(buildActionableQuestion({ canonical: "MCV", flag: "low" }, { sexNoun: null, hasAge: false })).toBeNull();
    const qs = flat(generateReportQuestions([P("MCV", 70, "fL", "low", 80, 100)]));
    expect(qs.length).toBeGreaterThan(0); // generic what-to-do prompts still appear
  });

  it("an all-normal report generates a calm maintenance question, not a manufactured one", () => {
    const qs = flat(generateReportQuestions([P("Hemoglobin", 14, "g/dL", "normal", 12, 15)]));
    expect(qs.length).toBeGreaterThanOrEqual(1);
    expect(qs.some((q) => /within range/i.test(q))).toBe(true);
  });
});
