/**
 * Content V2 — Phase 1: the direction-chip relabel.
 *
 * The founder replaced "Kept in balance" (which carried no meaning on its own)
 * with "Best within range, not higher or lower". The other two labels are
 * unchanged. The chip stays colour + icon + text, never red, and never overrides
 * the computed flag (that safety guarantee is covered in day7-direction).
 *
 * Rendered-HTML assertions live in e2e/contentv2-direction-label.spec.ts — this
 * project's tsconfig sets jsx:"preserve", so the vitest suite asserts over the
 * label data (a pure .ts module), the component source, and the locale file.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DIRECTION_LABELS } from "@/lib/content/direction";

const NEW_BALANCE = "Best within range, not higher or lower";
const OLD_BALANCE = "Kept in balance";
const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("contentv2 phase 1 — direction label (positive)", () => {
  it("the balance label reads the new founder-chosen wording", () => {
    expect(DIRECTION_LABELS.balance).toBe(NEW_BALANCE);
  });

  it("the other two labels are unchanged", () => {
    expect(DIRECTION_LABELS.higher_is_better).toBe("Higher is generally better");
    expect(DIRECTION_LABELS.lower_is_better).toBe("Lower is generally better");
  });

  it("en.json carries the three direction labels (i18n source of truth)", () => {
    const en = JSON.parse(read("locales/en.json"));
    expect(en.parameters.directionBalance).toBe(NEW_BALANCE);
    expect(en.parameters.directionHigher).toBe("Higher is generally better");
    expect(en.parameters.directionLower).toBe("Lower is generally better");
  });

  it("both call sites pass the translated labels to the chip", () => {
    // The parameter page and the results card both render the chip with labels.
    const paramPage = read("app/parameters/[slug]/page.tsx");
    expect(paramPage).toMatch(/directionBalance/);
    // Redesign Phase 3: the results card is now its own component.
    const results = read("components/ParameterCard.tsx");
    expect(results).toMatch(/directionBalance/);
  });
});

describe("contentv2 phase 1 — direction label (negative)", () => {
  it('"Kept in balance" appears in no source, component or locale', () => {
    for (const f of [
      "lib/content/direction.ts",
      "components/DirectionChip.tsx",
      "components/ParameterCard.tsx",
      "locales/en.json",
      "app/parameters/[slug]/page.tsx",
      "app/(app)/results/[id]/page.tsx",
    ]) {
      expect(read(f), `${f} still contains the old label`).not.toContain(OLD_BALANCE);
    }
  });

  it("the balance label value itself is never the old text", () => {
    expect(DIRECTION_LABELS.balance).not.toContain(OLD_BALANCE);
    expect(Object.values(DIRECTION_LABELS)).not.toContain(OLD_BALANCE);
  });

  it("the chip never uses the critical-red token", () => {
    const chipSrc = read("components/DirectionChip.tsx");
    expect(chipSrc).not.toMatch(/status-critical|text-red|bg-red|border-red/);
  });

  it("the direction chip is presentational — it never imports flag logic", () => {
    // The chip takes only `direction` + `labels`; it must not import the
    // results/flagging logic, so it can never override the computed flag. The
    // functional guarantee is covered in day7-direction.test.ts.
    const chipSrc = read("components/DirectionChip.tsx");
    expect(chipSrc).not.toMatch(/from ["']@\/lib\/(results|pipeline\/flagging)/);
    expect(chipSrc).not.toMatch(/buildResultsView|computeFlag|flagFor/);
  });
});

describe("contentv2 phase 1 — direction label (edge)", () => {
  it("a higher_is_better parameter is unaffected by the balance relabel", () => {
    expect(DIRECTION_LABELS.higher_is_better).toBe("Higher is generally better");
    expect(DIRECTION_LABELS.higher_is_better).not.toBe(NEW_BALANCE);
  });

  it("the longer balance label is a single short line (no newline, bounded length)", () => {
    // A wrap/overflow risk at 390px is guarded by keeping the label compact.
    expect(NEW_BALANCE).not.toContain("\n");
    expect(NEW_BALANCE.length).toBeLessThanOrEqual(40);
  });
});
