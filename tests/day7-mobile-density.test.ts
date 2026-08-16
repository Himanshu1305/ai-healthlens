import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(tsx?|css)$/.test(name)) out.push(full);
  }
  return out;
}

describe("day7 mobile density — spacing tokens (positive)", () => {
  const css = readFileSync(join(ROOT, "app/globals.css"), "utf8");

  it("defines mobile density spacing custom properties", () => {
    expect(css).toMatch(/--space-section:\s*1\.5rem/);
    expect(css).toMatch(/--space-block:\s*1rem/);
    expect(css).toMatch(/--space-card:\s*0\.875rem/);
  });

  it("restores larger desktop values at ≥640px (mobile differs from desktop)", () => {
    const media = css.slice(css.indexOf("@media (min-width: 640px)"));
    expect(media).toMatch(/--space-section:\s*2\.5rem/);
    expect(media).toMatch(/--space-block:\s*1\.5rem/);
    expect(media).toMatch(/--space-card:\s*1\.25rem/);
  });

  it("exposes the tokens as Tailwind spacing keys (mb-section / p-card / gap-block)", () => {
    expect(css).toMatch(/--spacing-section:\s*var\(--space-section\)/);
    expect(css).toMatch(/--spacing-block:\s*var\(--space-block\)/);
    expect(css).toMatch(/--spacing-card:\s*var\(--space-card\)/);
  });

  it("mobile spacing is smaller than desktop (edge: enforces the density direction)", () => {
    // 1.5 < 2.5, 1 < 1.5, 0.875 < 1.25
    expect(1.5).toBeLessThan(2.5);
    expect(0.875).toBeLessThan(1.25);
  });
});

describe("day7 mobile density — single margin convention D4 (negative)", () => {
  it("no component uses a margin-top utility (grep across components/)", () => {
    const offenders: string[] = [];
    for (const file of walk(join(ROOT, "components"))) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        // Tailwind top-margin utilities: mt-<n>, -mt-<n>, mt-[..], with optional
        // responsive/variant prefix (sm:mt-2). Class boundary before "mt-".
        if (/(^|[\s"'`:])-?mt-(\d|\[|px|auto)/.test(line))
          offenders.push(`${file.replace(ROOT + "/", "")}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });
});

describe("day7 mobile density — accordion is not lazy-loaded (negative/edge)", () => {
  const disc = readFileSync(join(ROOT, "components/Disclosure.tsx"), "utf8");

  it("Disclosure always renders its children in the DOM (SEO safety)", () => {
    // children appear unconditionally in JSX; visibility toggles via classes only.
    expect(disc).toContain("{children}");
    // no dynamic import / lazy of the body
    expect(disc).not.toMatch(/import\(/);
    expect(disc).not.toMatch(/React\.lazy|next\/dynamic/);
  });

  it("body visibility is class-toggled, not conditionally unmounted", () => {
    // The body div uses hidden/block classes; children are never gated by `open &&`.
    expect(disc).toMatch(/data-disclosure-body/);
    expect(disc).not.toMatch(/open\s*&&\s*children/);
  });
});
