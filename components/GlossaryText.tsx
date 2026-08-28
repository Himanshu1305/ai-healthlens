import Link from "next/link";
import type { ReactNode } from "react";
import {
  createGlossarySegmenter,
  type GlossarySegmenter,
} from "@/lib/content/glossary-links";

/**
 * GlossaryText — inline links from a parameter page to the glossary.
 *
 * When a glossary term FIRST appears on a page, its first occurrence is wrapped
 * in a link to /glossary#<anchor>. Not tooltips: anchors are mobile-friendly,
 * indexable, and each term becomes its own long-tail target (Phase 3.2).
 *
 * Page-scoped: create ONE linker per page render and reuse it across the prose
 * fields in reading order, so each term links exactly once per page. The
 * matching logic is the pure, tested lib/content/glossary-links segmenter.
 */
export interface GlossaryLinker {
  render: (text: string, keyPrefix: string) => ReactNode;
}

export function createGlossaryLinker(exclude: string[] = []): GlossaryLinker {
  const segmenter: GlossarySegmenter = createGlossarySegmenter(exclude);
  return {
    render(text: string, keyPrefix: string): ReactNode {
      if (!text) return text;
      const segments = segmenter.segment(text);
      if (segments.length === 1 && !segments[0].anchor) return text;
      return segments.map((s, i) =>
        s.anchor ? (
          <Link
            key={`${keyPrefix}-${s.anchor}-${i}`}
            href={`/glossary#${s.anchor}`}
            className="underline decoration-hairline underline-offset-2 hover:decoration-brand"
            data-testid="glossary-link"
          >
            {s.text}
          </Link>
        ) : (
          <span key={`${keyPrefix}-t-${i}`}>{s.text}</span>
        ),
      );
    },
  };
}
