import { Info } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * MedicalDisclaimer — the single source of truth for the "not medical advice"
 * message. Two variants:
 *   - inline: a compact strip (e.g. under the upload button / in the footer)
 *   - block:  a full bordered notice (legal pages, end of flows)
 */
export async function MedicalDisclaimer({
  variant = "block",
  className,
  locale,
}: {
  variant?: "inline" | "block";
  className?: string;
  /** Only for surfaces shown in the reader's language; default is English. */
  locale?: string;
}) {
  const t = locale
    ? await getTranslations({ locale, namespace: "disclaimer" })
    : await getTranslations("disclaimer");

  if (variant === "inline") {
    return (
      <p
        data-testid="medical-disclaimer"
        data-variant="inline"
        className={cn(
          "inline-flex items-center gap-2 text-sm text-muted",
          className,
        )}
      >
        <Info className="size-4 shrink-0" aria-hidden />
        <span>{t("inline")}</span>
      </p>
    );
  }

  return (
    <aside
      data-testid="medical-disclaimer"
      data-variant="block"
      role="note"
      className={cn(
        "rounded-lg border border-hairline bg-surface p-4 text-sm text-muted",
        className,
      )}
    >
      <p className="mb-1 flex items-center gap-2 font-medium text-ink">
        <Info className="size-4 shrink-0" aria-hidden />
        {t("title")}
      </p>
      <p>{t("body", { brand: brand.name })}</p>
    </aside>
  );
}
