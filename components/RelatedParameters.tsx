import Link from "next/link";
import type { ParameterNetwork } from "@/lib/parameters/related-network";
import { hasNetwork } from "@/lib/parameters/related-network";

/**
 * RelatedParameters — Session 2 Task 8. The knowledge-graph block below the FAQ:
 * the parameters this one is read together with, the pattern pages it appears on,
 * and the condition pages where it is commonly ordered. Renders nothing when the
 * parameter has no network (so a lone parameter shows no empty sections).
 */
export function RelatedParameters({ network }: { network: ParameterNetwork }) {
  if (!hasNetwork(network)) return null;
  const groups: Array<{ title: string; testId: string; links: ParameterNetwork["patterns"] }> = [
    { title: "Read together with", testId: "related-read-together", links: network.readTogether },
    { title: "Relevant patterns", testId: "related-patterns", links: network.patterns },
    { title: "Relevant condition pages", testId: "related-conditions", links: network.conditions },
  ];
  return (
    <section
      data-testid="related-parameters"
      className="mt-10 rounded-xl border border-hairline bg-surface p-5"
    >
      <h2 className="font-serif text-xl font-semibold text-ink">Related parameters and pages</h2>
      <div className="mt-3 space-y-4">
        {groups.map((g) =>
          g.links.length > 0 ? (
            <div key={g.testId} data-testid={g.testId}>
              <p className="text-sm font-semibold text-ink">{g.title}</p>
              <ul className="mt-1 space-y-1">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-brand underline underline-offset-4">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null,
        )}
      </div>
    </section>
  );
}
