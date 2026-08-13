import { getTranslations } from "next-intl/server";
import { renderMarkdown } from "@/lib/markdown";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { LEGAL_MARKDOWN } from "@/content/legal/content";

/**
 * LegalArticle — renders a legal document from the BUNDLED markdown in
 * content/legal/content.ts. Bundled (not read from the filesystem) so it works
 * on Cloudflare Workers, which have no runtime filesystem — reading the .md at
 * request time was the cause of the deployed 500s.
 */
export async function LegalArticle({
  slug,
  titleKey,
}: {
  slug: string;
  titleKey: string;
}) {
  const t = await getTranslations("legal");
  const md = LEGAL_MARKDOWN[slug] ?? "";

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
