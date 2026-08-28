/**
 * lib/content/glossary-links.ts — pure segmentation for inline glossary links.
 *
 * Kept as a PURE .ts module (no JSX) so it is unit-testable in vitest — the
 * .tsx tsconfig uses jsx:preserve, which vitest cannot import (lesson #41). The
 * component (components/GlossaryText.tsx) renders <Link> from these segments.
 *
 * Page-scoped: create one segmenter per page and reuse it across the prose
 * fields in reading order, so each term links exactly once (its first
 * appearance on the page).
 */
import { GLOSSARY } from "@/content/glossary/data";

export interface GlossarySegment {
  text: string;
  /** Present when this segment links to /glossary#<anchor>. */
  anchor?: string;
}

export interface GlossarySegmenter {
  segment: (text: string) => GlossarySegment[];
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface Candidate {
  start: number;
  end: number;
  anchor: string;
  text: string;
}

/**
 * @param exclude lowercased strings (e.g. a page canonical + lay term) whose
 *                terms are never linked (a page never links itself).
 */
export function createGlossarySegmenter(exclude: string[] = []): GlossarySegmenter {
  const used = new Set<string>();
  const excludeLower = exclude.map((s) => s.toLowerCase());

  const entries = GLOSSARY.map((e) => {
    const forms = [e.term, ...(e.aka ?? [])];
    const excluded = forms.some((f) =>
      excludeLower.some((x) => x.includes(f.toLowerCase()) || f.toLowerCase().includes(x)),
    );
    const re = new RegExp("\\b(" + forms.map((f) => escapeRe(f)).join("|") + ")\\b", "i");
    return { anchor: e.anchor, re, excluded };
  });

  return {
    segment(text: string): GlossarySegment[] {
      if (!text) return [{ text: text ?? "" }];
      const candidates: Candidate[] = [];
      for (const e of entries) {
        if (e.excluded || used.has(e.anchor)) continue;
        const m = e.re.exec(text);
        if (m) candidates.push({ start: m.index, end: m.index + m[0].length, anchor: e.anchor, text: m[0] });
      }
      if (candidates.length === 0) return [{ text }];
      candidates.sort((a, b) => a.start - b.start);

      const segments: GlossarySegment[] = [];
      let cursor = 0;
      let lastEnd = -1;
      for (const c of candidates) {
        if (c.start < lastEnd) continue; // overlap — keep the earlier one
        used.add(c.anchor);
        if (c.start > cursor) segments.push({ text: text.slice(cursor, c.start) });
        segments.push({ text: c.text, anchor: c.anchor });
        cursor = c.end;
        lastEnd = c.end;
      }
      if (cursor < text.length) segments.push({ text: text.slice(cursor) });
      return segments;
    },
  };
}
