import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

/** Dec 2026 — acute markers carry "get help now" signs (NHS emergency guidance). */
const ACUTE: Record<string, string> = {
  "Troponin I": "troponin-i",
  "High-Sensitivity Troponin T": "high-sensitivity-troponin-t",
  "CK-MB": "ck-mb",
  Myoglobin: "myoglobin",
  BNP: "bnp",
  "NT-proBNP": "nt-probnp",
  Procalcitonin: "procalcitonin",
  "Beta-hCG": "beta-hcg",
  // 27 Dec batch (native versions follow in the next native-guides run).
  "High-Sensitivity Troponin I": "high-sensitivity-troponin-i",
  Lactate: "lactate",
};
/** Guides that already have native versions carrying the signs. */
const NATIVE_DONE = ["troponin-i", "high-sensitivity-troponin-t", "ck-mb", "myoglobin", "bnp", "nt-probnp", "procalcitonin", "beta-hcg"];
const LANGS = ["hi", "bn", "te", "ta", "kn", "ml", "es", "pt", "ar"];

describe("urgent-help signs on acute-marker guides", () => {
  it("every acute English guide has a get-help-now box that passes the safety line", () => {
    for (const canonical of Object.keys(ACUTE)) {
      const p = PARAMETER_PAGES.find((x) => x.canonical === canonical);
      expect(p, canonical).toBeTruthy();
      expect(p!.urgentHelp, canonical).toMatch(/emergency/);
      expect(diagnosticInferenceViolations(p!.urgentHelp!)).toEqual([]);
      expect(predictionViolations(p!.urgentHelp!)).toEqual([]);
    }
  });

  it("other guides do not get the box", () => {
    const others = PARAMETER_PAGES.filter((p) => !(p.canonical in ACUTE) && p.urgentHelp);
    expect(others.map((p) => p.canonical)).toEqual([]);
  });

  it("every native version of those guides carries the same signs", () => {
    const marker: Record<string, RegExp> = {
      hi: /इमरजेंसी/, bn: /ইমার্জেন্সি/, te: /ఎమర్జెన్సీ/, ta: /எமர்ஜென்சி/, kn: /ಎಮರ್ಜೆನ್ಸಿ/,
      ml: /എമർജൻസി/, es: /emergencias/, pt: /emergência/, ar: /الطوارئ/,
    };
    for (const lang of LANGS) {
      const dir = `content/i18n/${lang}`;
      const all = readdirSync(dir).filter((f) => f.startsWith("part-")).map((f) => readFileSync(`${dir}/${f}`, "utf8")).join("\n");
      for (const slug of NATIVE_DONE) {
        const at = all.search(new RegExp(`"?enSlug"?:\\s*"${slug}"`));
        expect(at, `${lang}/${slug}`).toBeGreaterThan(-1);
        const block = all.slice(at, all.indexOf("\n  }", at));
        expect(block, `${lang}/${slug}`).toMatch(marker[lang]);
      }
    }
  });
});
