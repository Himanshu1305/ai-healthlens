import type { ReactNode } from "react";

/**
 * lib/markdown.tsx — a tiny, dependency-free Markdown renderer for legal/content
 * pages. Supports: ## / ### headings, `- ` bullet lists, paragraphs, and
 * **bold** inline. Deliberately minimal (no raw HTML, no dangerouslySetInnerHTML)
 * so it is safe and portable on Cloudflare Workers.
 */

function renderInline(text: string, keyBase: string): ReactNode[] {
  // Split on **bold**; odd segments are bold.
  return text.split(/\*\*(.+?)\*\*/g).map((seg, i) =>
    i % 2 === 1 ? (
      <strong key={`${keyBase}-b${i}`} className="font-semibold text-ink">
        {seg}
      </strong>
    ) : (
      <span key={`${keyBase}-t${i}`}>{seg}</span>
    ),
  );
}

export function renderMarkdown(md: string): ReactNode {
  const blocks = md.trim().split(/\n{2,}/);

  return blocks.map((block, i) => {
    const key = `b${i}`;
    const lines = block.split("\n");

    // Bullet list
    if (lines.length > 0 && lines.every((l) => l.trim().startsWith("- "))) {
      return (
        <ul key={key} className="mt-3 list-disc space-y-1 pl-5 text-muted">
          {lines.map((l, j) => (
            <li key={`${key}-${j}`}>
              {renderInline(l.trim().slice(2), `${key}-${j}`)}
            </li>
          ))}
        </ul>
      );
    }

    // Heading
    const heading = block.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      if (level <= 2) {
        return (
          <h2 key={key} className="mt-8 font-serif text-xl font-semibold text-ink">
            {renderInline(text, key)}
          </h2>
        );
      }
      return (
        <h3 key={key} className="mt-6 text-lg font-semibold text-ink">
          {renderInline(text, key)}
        </h3>
      );
    }

    // Paragraph
    return (
      <p key={key} className="mt-3 leading-relaxed text-muted">
        {renderInline(lines.join(" "), key)}
      </p>
    );
  });
}
