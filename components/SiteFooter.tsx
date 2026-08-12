import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";

/** Footer with tagline + legal links. Legal pages are built in Phase 4. */
export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="border-t border-hairline">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="max-w-md font-serif text-base text-ink">{t("tagline")}</p>
        <div className="mt-6 grid grid-cols-2 gap-6 text-sm sm:grid-cols-3">
          <div>
            <p className="mb-2 font-medium text-ink">{t("product")}</p>
            <ul className="space-y-1 text-muted">
              <li>
                <Link href="/pricing" className="hover:text-ink">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/security" className="hover:text-ink">
                  Security
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-2 font-medium text-ink">{t("legal")}</p>
            <ul className="space-y-1 text-muted">
              <li>
                <Link href="/legal/privacy" className="hover:text-ink">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/legal/terms" className="hover:text-ink">
                  Terms
                </Link>
              </li>
              <li>
                <Link href="/legal/disclaimer" className="hover:text-ink">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-8 text-xs text-muted">
          © {brand.name}. {t("rightsReserved")}
        </p>
      </div>
    </footer>
  );
}
