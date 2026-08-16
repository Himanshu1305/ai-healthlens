import Link from "next/link";

export interface RelatedLink {
  label: string;
  href: string;
}

export interface RelatedGroup {
  title: string;
  links: RelatedLink[];
}

/**
 * Cluster-linking block used across parameter, panel, pregnancy and article
 * pages. Renders one or more titled groups of internal links — this topical
 * interlinking is what builds ranking authority (pillar ⇄ cluster).
 */
export function RelatedContent({ groups }: { groups: RelatedGroup[] }) {
  const visible = groups.filter((g) => g.links.length > 0);
  if (visible.length === 0) return null;
  return (
    <div className="pt-10">
    <section className="rounded-xl border border-hairline bg-surface p-5" data-testid="related-content">
      <div className="grid gap-6 sm:grid-cols-2">
        {visible.map((group) => (
          <div key={group.title}>
            <h2 className="mb-2 font-serif text-lg font-semibold text-ink">{group.title}</h2>
            <ul className="space-y-1.5 text-sm">
              {group.links.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} className="text-brand hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
    </div>
  );
}
