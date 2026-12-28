import { describe, it, expect } from "vitest";
import { homepageSource } from "./_homepage";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import en from "@/locales/en.json";
import {
  PERSONA_CONTEXTS,
  framingForContext,
  isPersonaContext,
  PERSONA_STORAGE_KEY,
} from "@/lib/context/persona";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

// The landing namespace is a flat map of copy keys → strings; typing it this way
// lets the tests index it dynamically (e.g. how1Title…how4Title) without `any`.
const landing = (en as { landing: Record<string, string> }).landing;

describe("Task 34 — 4-step explainer + persona tiles + session context flag", () => {
  it("POSITIVE: the hero shows the product working (orbit topics + sample report)", () => {
    // Dec 2026 orbit homepage — the data-flow diagram became a live sample: health
    // topics with sample markers and a "Try a sample report" dialog.
    const hero = read("components/home/HomeHero.tsx");
    expect(hero).toContain("ORBIT_TOPICS");
    expect(hero).toContain("t.trySample");
    expect(read("content/home/i18n/en.ts")).toContain("Try a sample report");
    expect(read("components/home/SampleReport.tsx")).toContain('role="dialog"');
  });

  it("POSITIVE: the persona tiles reuse the session context flag (no new enum)", () => {
    expect(PERSONA_CONTEXTS.length).toBe(5); // the enum is unchanged
    const tiles = read("components/PersonaTiles.tsx");
    expect(tiles).toMatch(/data-testid="persona-tiles"/);
    expect(tiles).toMatch(/writePersonaContext/);
  });

  it("POSITIVE: the context flag is session-scoped — sessionStorage, never localStorage", () => {
    const src = read("lib/context/persona.ts");
    expect(PERSONA_STORAGE_KEY).toBe("rmr_context");
    expect(src).toMatch(/sessionStorage/);
    expect(src).not.toMatch(/localStorage/);
  });

  it("POSITIVE: framingForContext maps every persona to a mode + a note", () => {
    for (const ctx of PERSONA_CONTEXTS) {
      const f = framingForContext(ctx);
      expect(["reassurance", "continuity", "neutral"]).toContain(f.mode);
      expect(f.note.length).toBeGreaterThan(0);
    }
  });

  it("NEGATIVE: unknown/garbage context is rejected and framed neutrally (no crash)", () => {
    expect(isPersonaContext("hacker")).toBe(false);
    expect(isPersonaContext(undefined)).toBe(false);
    const f = framingForContext("'; DROP TABLE users; --");
    expect(f.mode).toBe("neutral");
    expect(f.note).toBe("");
  });

  it("SAFETY: no persona framing note states a diagnosis or predicts an outcome (T2)", () => {
    for (const ctx of PERSONA_CONTEXTS) {
      const note = framingForContext(ctx).note;
      expect(diagnosticInferenceViolations(note), note).toHaveLength(0);
      expect(predictionViolations(note), note).toHaveLength(0);
    }
  });

  it("SAFETY: the persona tiles collect no PII — a fixed enum, not free text", () => {
    const tiles = read("components/PersonaTiles.tsx");
    expect(tiles).not.toMatch(/<input|<textarea|contentEditable/i);
  });
});

describe("Task 35 — lab-agnostic + no-test-selling positioning", () => {
  it("POSITIVE: the homepage carries the lab-agnostic + no-test-selling positioning (comparison)", () => {
    // Dec 2026 orbit homepage — positioning line under the trust strip.
    const page = homepageSource();
    expect(page).toMatch(/Works with any lab worldwide/);
    expect(page).toMatch(/No ads in the app\. No test-selling\. Zero conflict of interest\./);
    // the en.landing positioning copy is retained + T2-clean (checked below).
    const l = landing;
    expect(l.positionLabAgnostic.toLowerCase()).toMatch(/not tied to one lab/);
    expect(l.positionNoSelling.toLowerCase()).toMatch(/do not sell|no commission|not earn/);
  });

  it("POSITIVE: /why-readmyreport mirrors the same positioning", () => {
    const why = read("app/(marketing)/why-readmyreport/page.tsx");
    expect(why).toMatch(/data-testid="why-positioning"/);
    expect(why.toLowerCase()).toMatch(/not tied to one lab/);
    expect(why.toLowerCase()).toMatch(/do not sell lab tests/);
  });

  it("SAFETY: positioning copy is T2-clean (no diagnosis, no prediction)", () => {
    const l = landing;
    for (const s of [l.positionLabAgnostic, l.positionNoSelling]) {
      expect(diagnosticInferenceViolations(s), s).toHaveLength(0);
      expect(predictionViolations(s), s).toHaveLength(0);
    }
  });
});
