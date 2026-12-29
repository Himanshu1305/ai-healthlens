import { describe, expect, it } from "vitest";
import { VALUE_BANDS } from "@/content/parameters/value-bands";
import { BAND_LABEL_KEYS, bandLabel, bandText } from "@/lib/i18n/band-labels";
import { parseUiLang, uiLangFor } from "@/lib/i18n/home-lang";

const LANGS = ["hi", "bn", "te", "ta", "kn", "ml", "es", "pt", "ar"];

describe("result-card scale labels in the reader's language (Dec 2026)", () => {
  const labels = new Set(
    Object.values(VALUE_BANDS).flatMap((sets) => sets.flatMap((s) => s.bands.map((b) => b.label))),
  );

  it("every authored band label has a native version in every language", () => {
    for (const label of labels) {
      expect(BAND_LABEL_KEYS, label).toContain(label);
      for (const l of LANGS) {
        const out = bandLabel(label, l);
        expect(out.trim().length, `${l}: ${label}`).toBeGreaterThan(0);
        // Indic and Arabic labels must not still be the English words
        // (Spanish/Portuguese may share a word with English, e.g. "Normal").
        if (!["es", "pt"].includes(l)) expect(out, `${l}: ${label}`).not.toBe(label);
      }
    }
  });

  it("English and unknown languages are untouched", () => {
    expect(bandLabel("Borderline high", "en")).toBe("Borderline high");
    expect(bandText("under 100", "en")).toBe("under 100");
    expect(bandLabel("Something new", "hi")).toBe("Something new");
  });

  it("only the worded bound is rewritten; numbers stay the same", () => {
    expect(bandText("under 100", "hi")).toBe("100 से कम");
    expect(bandText("130–160", "hi")).toBe("130–160");
    expect(bandText("190+", "ta")).toBe("190+");
    expect(bandText("under 5.7", "es")).toBe("menos de 5.7");
  });
});

describe("menu and footer language for a page (Dec 2026)", () => {
  it("a /<lang>/… page uses that language, and may flip direction", () => {
    expect(uiLangFor("/hi/parameters/hba1c", null)).toBe("path:hi");
    expect(uiLangFor("/ar/parameters", "hi")).toBe("path:ar");
    expect(parseUiLang("path:ar")).toEqual({ lang: "ar", fromPath: true });
  });
  it("the reader's own upload and results pages follow the saved language", () => {
    expect(uiLangFor("/results/abc", "hi")).toBe("saved:hi");
    expect(uiLangFor("/upload", "ta")).toBe("saved:ta");
    expect(parseUiLang("saved:ta")).toEqual({ lang: "ta", fromPath: false });
  });
  it("everything else stays English (native homepages have their own header)", () => {
    expect(uiLangFor("/", "hi")).toBeNull();
    expect(uiLangFor("/hi", null)).toBeNull();
    expect(uiLangFor("/parameters/hba1c", "hi")).toBeNull();
    expect(uiLangFor("/results/abc", "en")).toBeNull();
    expect(uiLangFor("/results/abc", "fr")).toBeNull();
  });
  it("a forged header value is ignored", () => {
    expect(parseUiLang("path:fr")).toBeNull();
    expect(parseUiLang("hi")).toBeNull();
    expect(parseUiLang("path:hi; x")).toBeNull();
  });
});
