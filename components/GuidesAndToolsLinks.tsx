import Link from "next/link";
import { BLOG_ARTICLES } from "@/content/blog";
import { CALCULATORS } from "@/lib/calculators/registry";

/** "Hemoglobin Blood Test: Normal Range…" → "Hemoglobin Blood Test". */
function shortTitle(title: string): string {
  return title.split(":")[0].trim();
}

const PILL =
  "inline-flex rounded-md border border-hairline px-3 py-1.5 text-sm font-medium text-ink hover:border-brand/40";

/**
 * Internal-link block listing every blog guide and calculator, shown on the
 * homepage and the /learn hub so the newest pages get link equity.
 */
export function GuidesAndToolsLinks({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-xl border border-hairline bg-surface p-6 ${className}`} data-testid="guides-tools-links">
      <p className="font-semibold text-ink">Blood test guides</p>
      <ul className="flex flex-wrap gap-2 pt-3">
        {BLOG_ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link href={`/blog/${a.slug}`} className={PILL}>
              {shortTitle(a.title)}
            </Link>
          </li>
        ))}
      </ul>
      <p className="pt-6 font-semibold text-ink">Health calculators</p>
      <ul className="flex flex-wrap gap-2 pt-3">
        {CALCULATORS.map((c) => (
          <li key={c.slug}>
            <Link href={`/calculators/${c.slug}`} className={PILL}>
              {c.short}
            </Link>
          </li>
        ))}
      </ul>
      <p className="pt-4 text-sm">
        <Link href="/blog" className="font-medium text-brand hover:underline">All guides →</Link>
        <span className="px-2 text-muted">·</span>
        <Link href="/calculators" className="font-medium text-brand hover:underline">All calculators →</Link>
      </p>
    </div>
  );
}
