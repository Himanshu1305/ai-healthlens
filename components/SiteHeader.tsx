import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { AuthNav } from "@/components/AuthNav";

/** Minimal, warm header. Brand identity comes only from lib/brand.ts. */
export async function SiteHeader() {
  const t = await getTranslations("nav");

  return (
    <header className="border-b border-hairline">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="font-serif text-lg font-semibold tracking-tight text-ink"
        >
          {brand.name}
        </Link>
        <nav className="flex items-center gap-4 text-sm sm:gap-6">
          <Link href="/#how-it-works" className="text-muted hover:text-ink">
            {t("howItWorks")}
          </Link>
          <Link href="/pricing" className="text-muted hover:text-ink">
            {t("pricing")}
          </Link>
          <AuthNav />
          <Link
            href="/"
            className="rounded-md bg-brand px-3 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            {t("analyzeCta")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
