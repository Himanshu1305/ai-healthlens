import Link from "next/link";
import { Globe } from "lucide-react";

/**
 * LanguageAvailabilityBanner — UX FIX 1. A prominent (not fine-print) invitation on
 * every parameter INDEX page announcing the 9 language versions and linking to
 * /languages. Uses only existing design tokens (brand tint + hairline). RTL-aware:
 * in an rtl container the row flows right-to-left and the arrow points left.
 */
export function LanguageAvailabilityBanner({
  text,
  linkLabel,
  dir = "ltr",
}: {
  text: string;
  linkLabel: string;
  dir?: "ltr" | "rtl";
}) {
  const arrow = dir === "rtl" ? "←" : "→";
  return (
    <div
      data-testid="language-availability-banner"
      dir={dir}
      // D4: no mt-* in components — callers own vertical spacing (space-y parent
      // or an explicit wrapper on the mt-convention pages).
      className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-brand/30 bg-brand/5 px-4 py-2.5 text-sm"
    >
      <Globe className="size-4 shrink-0 text-brand" aria-hidden />
      <span className="font-medium text-ink">{text}</span>
      <span className="text-brand" aria-hidden>{arrow}</span>
      <Link
        href="/languages"
        data-testid="language-availability-link"
        className="font-semibold text-brand underline underline-offset-4 hover:opacity-90"
      >
        {linkLabel}
      </Link>
    </div>
  );
}
