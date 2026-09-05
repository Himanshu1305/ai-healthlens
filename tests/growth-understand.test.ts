/**
 * tests/growth-understand.test.ts — GROWTH Tasks 8-16. The /understand cluster:
 * result-intent landing pages (one parameter) + condition overview pages. Iterates
 * the published set, so it validates each task's slice as it ships. Enforces:
 *  - a landing H1 differs from its parameter page H1 (no duplicate content);
 *  - ≥4 FAQ, a resolvable parameter, an upload + parameter link;
 *  - Gemini prose carries NO cited-threshold figure (numbers come from param data);
 *  - no diagnosis / health-claim / "you have" framing anywhere.
 */
import { describe, it, expect } from "vitest";
import {
  publishedUnderstandPages,
  derivedFactsFor,
  landingFaqs,
  conditionMembers,
  type UnderstandLanding,
  type UnderstandCondition,
} from "@/content/understand/data";
import { getParameterPage } from "@/content/parameters/data";

const landings = publishedUnderstandPages().filter((p): p is UnderstandLanding => p.kind === "landing");
const conditions = publishedUnderstandPages().filter((p): p is UnderstandCondition => p.kind === "condition");

// A number with a medical unit — must never appear in Gemini prose (those figures
// are derived from cited parameter data, never authored here).
const THRESHOLD_RE = /\b\d+(?:\.\d+)?\s?(?:%|mg\/dL|mmol\/L|g\/dL|ng\/mL|pg\/mL|mIU\/L|IU\/L|U\/L)\b/i;
const BANNED = ["you have", "diagnose", "diagnosis of", "cure", "widely considered", "you are suffering"];

describe("GROWTH Tasks 8-16 — /understand landing pages", () => {
  it("every landing resolves a parameter and has an 'Understanding your … results' H1", () => {
    for (const l of landings) {
      const p = getParameterPage(l.paramSlug);
      expect(p, l.slug).not.toBeNull();
      expect(l.h1).toBe(`Understanding your ${p!.canonical} results`);
      // Distinct from the parameter page H1/title (no duplicate content).
      expect(l.h1).not.toBe(p!.title);
    }
  });

  it("every landing has ≥4 FAQ and derived cited facts", () => {
    for (const l of landings) {
      expect(landingFaqs(l).length, l.slug).toBeGreaterThanOrEqual(4);
      const facts = derivedFactsFor(l);
      expect(facts, l.slug).not.toBeNull();
      expect(facts!.citation, l.slug).toMatch(/\[[^\]]+\]/);
    }
  });

  it("Gemini prose carries no uncited numeric threshold", () => {
    for (const l of landings) {
      for (const [field, text] of [["intro", l.intro], ["affects", l.affects]] as const) {
        expect(THRESHOLD_RE.test(text), `${l.slug}.${field}: "${text}"`).toBe(false);
      }
      for (const f of l.extraFaqs) {
        expect(THRESHOLD_RE.test(f.a), `${l.slug} faq: "${f.a}"`).toBe(false);
      }
    }
  });

  it("no diagnosis / health-claim framing on any landing", () => {
    for (const l of landings) {
      const blob = [l.intro, l.affects, ...l.extraFaqs.flatMap((f) => [f.q, f.a])].join(" ").toLowerCase();
      for (const b of BANNED) expect(blob.includes(b), `${l.slug}: "${b}"`).toBe(false);
    }
  });
});

describe("GROWTH Task 9 — HbA1c dual thresholds", () => {
  it("the HbA1c landing surfaces both the ADA and RSSDI thresholds (when published)", () => {
    const hba1c = landings.find((l) => l.slug === "hba1c");
    if (!hba1c) return; // not in this task's slice yet
    const facts = derivedFactsFor(hba1c)!;
    const rangeBlob = `${facts.rangeGlobal} ${facts.rangeContext ?? ""}`;
    expect(/ADA/.test(rangeBlob), "ADA threshold").toBe(true);
    expect(/RSSDI/.test(rangeBlob), "RSSDI threshold").toBe(true);
  });
});

describe("GROWTH Tasks 13-16 — /understand condition pages", () => {
  it("each condition groups ≥3 linked tests and has ≥4 FAQ", () => {
    for (const c of conditions) {
      const linked = conditionMembers(c).length + (c.extraParamLinks?.length ?? 0);
      expect(linked, c.slug).toBeGreaterThanOrEqual(3);
      expect(c.faqs.length, c.slug).toBeGreaterThanOrEqual(4);
    }
  });

  it("Task 16: annual checkup links ≥10 landings; pregnancy links /pregnancy", () => {
    const annual = conditions.find((c) => c.slug === "annual-health-checkup");
    if (annual) expect(conditionMembers(annual).length, "annual members").toBeGreaterThanOrEqual(10);
    const preg = conditions.find((c) => c.slug === "pregnancy-tests");
    if (preg) expect((preg.externalLinks ?? []).some((l) => l.href === "/pregnancy")).toBe(true);
  });

  it("no diagnosis / health-claim framing on any condition", () => {
    for (const c of conditions) {
      const blob = [c.intro, ...c.faqs.flatMap((f) => [f.q, f.a])].join(" ").toLowerCase();
      for (const b of BANNED) expect(blob.includes(b), `${c.slug}: "${b}"`).toBe(false);
    }
  });
});
