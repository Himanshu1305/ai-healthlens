import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getTranslations } from "next-intl/server";
import { renderMarkdown } from "@/lib/markdown";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

/**
 * LegalArticle — renders a legal document from content/legal/<slug>.md.
 * These pages are static (no dynamic params), so the file is read at build-time
 * during prerender and baked into the HTML (works on Cloudflare too).
 */
export async function LegalArticle({
  slug,
  titleKey,
}: {
  slug: string;
  titleKey: string;
}) {
  const t = await getTranslations("legal");
  const md = readFileSync(
    join(process.cwd(), "content", "legal", `${slug}.md`),
    "utf8",
  );

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {t("versionBanner")}
      </p>
      <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t(titleKey)}
      </h1>

      <MedicalDisclaimer className="mt-6" />

      <div className="mt-4">{renderMarkdown(md)}</div>
    </article>
  );
}
