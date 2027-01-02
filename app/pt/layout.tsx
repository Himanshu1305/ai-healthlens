import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HideOnLangHome, HtmlLang } from "@/components/LangChrome";
import { localeDir } from "@/lib/i18n";
import { htmlLangFor } from "@/lib/i18n/home-lang";

// Native-language section chrome (see components/LangChrome.tsx). Reads no
// request headers, so every page under /pt stays pre-built.
const LANG = "pt";

export default async function LangLayout({ children }: { children: React.ReactNode }) {
  const messages = await getMessages({ locale: LANG });
  const dir = localeDir(LANG);
  return (
    <NextIntlClientProvider locale={LANG} messages={messages}>
      <HtmlLang lang={htmlLangFor(LANG)} dir={dir} />
      <div lang={htmlLangFor(LANG)} dir={dir}>
        <HideOnLangHome>
          <SiteHeader />
        </HideOnLangHome>
        {children}
        <HideOnLangHome>
          <SiteFooter lang={LANG} />
        </HideOnLangHome>
      </div>
    </NextIntlClientProvider>
  );
}
