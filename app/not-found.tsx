import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-ink">
        {t("notFoundTitle")}
      </h1>
      <p className="mt-3 text-muted">{t("notFoundBody")}</p>
      <Link
        href="/"
        className="mt-8 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
      >
        {t("backHome")}
      </Link>
    </div>
  );
}
