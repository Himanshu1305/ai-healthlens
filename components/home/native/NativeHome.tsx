import { getTranslations } from "next-intl/server";
import { HomeView } from "@/components/home/HomeView";
import { NativeHeader } from "@/components/home/native/NativeHeader";
import { NativeLangEffects } from "@/components/home/native/NativeLangEffects";
import { SiteFooter } from "@/components/SiteFooter";
import { langFontStyle } from "@/content/i18n/fonts";
import { htmlLangFor, type HomeLang } from "@/lib/i18n/home-lang";
import { localeDir } from "@/lib/i18n";

/**
 * NativeHome — a homepage in one language: its own header and footer (the root
 * layout hides the English ones here), the shared body, and that script's Noto
 * font. Server component; next-intl gets the locale explicitly.
 */
export async function NativeHome({ lang }: { lang: HomeLang }) {
  const t = await getTranslations({ locale: lang, namespace: "chrome" });
  const htmlLang = htmlLangFor(lang);
  const dir = localeDir(lang);
  // Set on <html> so header, body and footer all pick the script's font.
  const vars = Object.entries(langFontStyle(lang)).map(([k, v]) => `${k}:${v}`).join(";");

  return (
    <div lang={htmlLang} dir={dir} data-testid="native-home">
      {vars && <style dangerouslySetInnerHTML={{ __html: `html[lang="${htmlLang}"]{${vars}}` }} />}
      <NativeLangEffects lang={lang} htmlLang={htmlLang} dir={dir} />
      <NativeHeader
        lang={lang}
        labels={{
          tests: t("tests"),
          languages: t("languages"),
          families: t("families"),
          pricing: t("pricing"),
          signIn: t("signIn"),
          upload: t("upload"),
          openMenu: t("openMenu"),
          closeMenu: t("closeMenu"),
          chooseLanguage: t("chooseLanguage"),
        }}
      />
      <HomeView lang={lang} />
      <SiteFooter lang={lang} />
    </div>
  );
}
