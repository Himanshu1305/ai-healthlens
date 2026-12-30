import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";
import { sanitizeNext } from "@/lib/auth/redirect";
import { ConsentForm } from "@/components/ConsentForm";
import { LocalizedSection } from "@/components/LocalizedSection";
import { savedLocale } from "@/lib/i18n/saved-lang";
import { localeDir } from "@/lib/i18n";
import { htmlLangFor } from "@/lib/i18n/home-lang";
import { langFontStyle } from "@/content/i18n/fonts";

export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fconsent");
  }

  const next = sanitizeNext(sp.next, "/dashboard");
  const locale = await savedLocale();
  const t = await getTranslations({ locale, namespace: "consent" });

  return (
    <div
      className="mx-auto max-w-lg px-4 py-12 sm:px-6"
      lang={htmlLangFor(locale)}
      dir={localeDir(locale)}
      style={langFontStyle(locale) as React.CSSProperties}
    >
      <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted">{t("subtitle", { brand: brand.name })}</p>

      <div className="mt-8">
        <LocalizedSection locale={locale} namespaces={["consent"]}>
          <ConsentForm next={next} />
        </LocalizedSection>
      </div>
    </div>
  );
}
