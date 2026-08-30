/**
 * tests/fixes2-cancer-results.test.ts — FIXES2 Part B, Phase 11: tumour markers
 * within the redesigned results page.
 *
 * Decisions (stated + tested):
 *  11.1 — tumour markers are NEVER collapsed, even in range (option 1). An
 *         in-range marker is exactly the result a reader most wants context on;
 *         collapsing would hide the C1 framing when it is most reassuring.
 *  11.2 — a no-band marker renders the honest no-range state, never a fabricated
 *         band, never a broken line.
 *  11.3 — the C4 banner + C1 framing render PER-CARD, so a reader scanning cards
 *         never has to have read a page-level banner.
 *  C5   — a critical tumour marker still renders its urgent message first, ungated
 *         (it goes to the critical bucket, not the markers bucket).
 */
import { describe, it, expect } from "vitest";
import { triageParams } from "@/lib/results/triage";
import { buildCardModel } from "@/lib/results/parameter-card";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { isTumourMarkerPage } from "@/content/parameters/types";
import type { DisplayParam } from "@/lib/results/build";

const isMarker = (c: string) => getParameterPageByCanonical(c)?.isTumourMarker === true;
const P = (over: Partial<DisplayParam> & { canonical: string; flag: string }): DisplayParam =>
  ({
    canonical: over.canonical,
    value: over.value ?? 3,
    unit: over.unit ?? "ng/mL",
    flag: over.flag,
    refLow: over.refLow ?? null,
    refHigh: over.refHigh ?? null,
    hasRange: over.hasRange ?? false,
    matched: over.matched ?? true,
    unparsedReason: over.unparsedReason,
  }) as DisplayParam;

describe("FIXES2 Phase 11 — the content is really tagged", () => {
  it("PSA and CA-125 are tumour markers in content", () => {
    expect(isMarker("PSA")).toBe(true);
    expect(isMarker("CA-125")).toBe(true);
    // A guard sanity check.
    const psa = getParameterPageByCanonical("PSA")!;
    expect(isTumourMarkerPage(psa)).toBe(true);
    expect(psa.cannotTellYou).toMatch(/not a test for cancer/i);
  });
});

describe("FIXES2 Phase 11 — never collapsed (positive + negative)", () => {
  it("an IN-RANGE tumour marker goes to the always-expanded markers bucket, not a collapsed group", () => {
    const t = triageParams(
      [P({ canonical: "PSA", flag: "normal", hasRange: true, refLow: 0, refHigh: 4, value: 1.2 })],
      () => ({ key: "hormones", label: "Hormones" }),
      isMarker,
    );
    expect(t.markers.map((p) => p.canonical)).toContain("PSA");
    // NOT hidden in a collapsed within-range group.
    expect(t.withinGroups.flatMap((g) => g.params.map((p) => p.canonical))).not.toContain("PSA");
  });

  it("a NO-BAND (unparsed) tumour marker is in markers, not the uncomparable collapsed group", () => {
    const t = triageParams(
      [P({ canonical: "CA-125", flag: "unparsed", hasRange: false })],
      () => ({ key: "hormones", label: "Hormones" }),
      isMarker,
    );
    expect(t.markers.map((p) => p.canonical)).toContain("CA-125");
    expect(t.uncomparable.map((p) => p.canonical)).not.toContain("CA-125");
  });

  it("C5 — a CRITICAL tumour marker still goes to the critical bucket, ungated", () => {
    const t = triageParams(
      [P({ canonical: "PSA", flag: "critical_high", hasRange: true, refLow: 0, refHigh: 4, value: 200 })],
      () => ({ key: "hormones", label: "Hormones" }),
      isMarker,
    );
    expect(t.critical.map((p) => p.canonical)).toContain("PSA");
    expect(t.markers.map((p) => p.canonical)).not.toContain("PSA");
  });
});

describe("FIXES2 Phase 11 — the card model (C1 + no fabricated band)", () => {
  it("a tumour marker card carries the C1 framing and the banner flag", () => {
    const m = buildCardModel(
      P({ canonical: "PSA", flag: "normal", hasRange: true, refLow: 0, refHigh: 4, value: 1.2 }),
      undefined,
    );
    expect(m.isTumourMarker).toBe(true);
    expect(m.cannotTellYou).toMatch(/not a test for cancer/i);
  });

  it("a no-band marker never fabricates a band — the card model marks it unparsed", () => {
    const m = buildCardModel(P({ canonical: "CA-125", flag: "unparsed", hasRange: false }), undefined);
    expect(m.isUnparsed).toBe(true);
    // The one-liner still comes from content (never invented).
    expect(m.oneLiner.length).toBeGreaterThan(0);
    expect(m.isTumourMarker).toBe(true);
  });

  it("an ordinary parameter is NOT a tumour marker and shows no C1 framing", () => {
    const m = buildCardModel(
      P({ canonical: "Hemoglobin", flag: "normal", hasRange: true, refLow: 12, refHigh: 15, value: 13 }),
      undefined,
    );
    expect(m.isTumourMarker).toBe(false);
    expect(m.cannotTellYou).toBeUndefined();
  });
});

describe("FIXES2 Phase 11 — edges", () => {
  it("several markers + ordinary params do not disrupt triage ordering", () => {
    const t = triageParams(
      [
        P({ canonical: "Hemoglobin", flag: "low", hasRange: true, refLow: 12, refHigh: 15, value: 10 }),
        P({ canonical: "PSA", flag: "normal", hasRange: true, refLow: 0, refHigh: 4, value: 1 }),
        P({ canonical: "CA-125", flag: "high", hasRange: true, refLow: 0, refHigh: 35, value: 50 }),
        P({ canonical: "MCV", flag: "normal", hasRange: true, refLow: 80, refHigh: 100, value: 90 }),
      ],
      (c) => (c === "MCV" ? { key: "cbc", label: "CBC" } : { key: "hormones", label: "Hormones" }),
      isMarker,
    );
    // Ordinary out-of-range → attention; markers (in or out of range) → markers;
    // ordinary in-range → collapsed group. Each marker rendered once (per-card
    // banner is the stated 11.3 handling of repetition).
    expect(t.attention.map((p) => p.canonical)).toEqual(["Hemoglobin"]);
    expect(t.markers.map((p) => p.canonical).sort()).toEqual(["CA-125", "PSA"]);
    expect(t.withinGroups.flatMap((g) => g.params.map((p) => p.canonical))).toEqual(["MCV"]);
  });
});
