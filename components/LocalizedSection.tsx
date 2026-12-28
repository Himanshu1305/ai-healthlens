import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { langFontStyle } from "@/content/i18n/fonts";
import { localeDir } from "@/lib/i18n";
import { htmlLangFor } from "@/lib/i18n/home-lang";

/**
 * LocalizedSection — shows client components in the reader's language: gives them
 * only the message namespaces they use, with lang/dir and that script's font.
 * English passes straight through (the root provider already has it).
 */
export async function LocalizedSection({
  locale,
  namespaces,
  children,
}: {
  locale: string;
  namespaces: string[];
  children: React.ReactNode;
}) {
  if (locale === "en") return <>{children}</>;
  const all = (await getMessages({ locale })) as Record<string, unknown>;
  const messages = Object.fromEntries(namespaces.map((n) => [n, all[n]]));
  return (
    <NextIntlClientProvider locale={locale} messages={messages as never}>
      <div lang={htmlLangFor(locale)} dir={localeDir(locale)} style={langFontStyle(locale) as React.CSSProperties}>
        {children}
      </div>
    </NextIntlClientProvider>
  );
}
