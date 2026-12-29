import type { Metadata } from "next";
import { headers } from "next/headers";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FeedbackButton } from "@/components/FeedbackButton";
import { AppShell } from "@/components/AppShell";
import { HideOnNativeHome } from "@/components/home/native/HideOnNativeHome";
import { localeDir } from "@/lib/i18n";
import { HOME_LANG_HEADER, UI_LANG_HEADER, htmlLangFor, isHomeLang, parseUiLang } from "@/lib/i18n/home-lang";
import "./globals.css";

// Self-hosted (build-time inlined) subsets. Inter is banned by the design system.
// OVERNIGHT2 Task 18: Fraunces is the SERIF/display face, used only for headings
// (--font-serif). next/font preloads every family by default, so on body-heavy pages
// the browser warned "preloaded with link preload was not used within a few seconds"
// for the serif woff2. `preload: false` drops the eager <link rel=preload> — the face
// still loads on demand and display:swap prevents invisible text. The BODY font
// (Source Sans, used immediately) keeps its preload.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
  preload: false,
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

const OG_DESCRIPTION =
  "Understand your lab results, track your health over time, and prepare better questions for your doctor.";
const OG_IMAGE = `${brand.deployedUrl}/og-default.png`;

const STANDARD_PORTS = new Set(["", "80", "443"]);

/**
 * GSC FIX — dynamic metadata to noindex non-standard-port requests.
 *
 * cPanel/WHM exposes this app on :2096 (Webmail SSL) and :2083 (cPanel SSL).
 * Those ports bypass Cloudflare entirely, so middleware.ts never fires for them.
 * Google crawled and indexed those URLs (e.g. readmyreport.com:2096/ml/parameters/mch)
 * with real clicks, diluting ranking signals for the canonical readmyreport.com URLs.
 *
 * generateMetadata runs at the Next.js render layer — it fires even when the
 * Cloudflare Worker is not in the request path — and injects
 *   <meta name="robots" content="noindex,nofollow">
 * into every page served on a non-standard port, so Googlebot de-indexes those
 * URLs on its next crawl.
 */
export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const host = headersList.get("host") ?? "";
  const port = host.split(":")[1] ?? "";
  const onNonStandardPort = !STANDARD_PORTS.has(port);

  const baseMetadata: Metadata = {
    metadataBase: new URL(brand.deployedUrl),
    title: brand.name,
    description: OG_DESCRIPTION,
    // Next picks up app/favicon.ico automatically; the apple-touch icon must be
    // declared explicitly so iOS home-screen bookmarks use the mark, not a
    // screenshot. No competing icon declaration exists elsewhere.
    icons: {
      icon: "/favicon.ico",
      apple: "/apple-touch-icon.png",
    },
    // Default share card for the homepage and any page that doesn't set its own.
    // The referenced file is the PNG (several platforms don't render SVG), at an
    // ABSOLUTE URL — a relative OG path produces no preview at all.
    openGraph: {
      type: "website",
      siteName: brand.name,
      title: brand.name,
      description: OG_DESCRIPTION,
      url: brand.deployedUrl,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: brand.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: brand.name,
      description: OG_DESCRIPTION,
      images: [OG_IMAGE],
    },
    verification: {
      google: "nx_YFTrRGijBeeFpdYRN5-ERaQIl7Jp5gRIeAHnFPU4",
    },
  };

  if (onNonStandardPort) {
    // Stamp noindex on every page rendered on a non-standard port so Google
    // de-indexes the cPanel-port URLs (:2096, :2083) on its next crawl.
    baseMetadata.robots = {
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    };
  }

  return baseMetadata;
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const h = await headers();
  // Set by middleware for /hi, /ta, … so <html lang dir> is right in the HTML.
  const homeLang = h.get(HOME_LANG_HEADER);
  // Dec 2026 — on /<lang>/… pages and on the reader's own upload/results pages the
  // top menu, footer and every client component speak the reader's language.
  const ui = isHomeLang(homeLang) ? null : parseUiLang(h.get(UI_LANG_HEADER));
  const messages = ui ? await getMessages({ locale: ui.lang }) : await getMessages();
  const htmlLang = isHomeLang(homeLang) ? htmlLangFor(homeLang) : ui ? htmlLangFor(ui.lang) : locale;
  const htmlDir = isHomeLang(homeLang) ? localeDir(homeLang) : ui?.fromPath ? localeDir(ui.lang) : undefined;
  const chromeLang = isHomeLang(homeLang) ? homeLang : ui?.lang ?? locale;
  const feedbackLabel = (await getTranslations({ locale: chromeLang, namespace: "feedback" }))("button");

  return (
    <html
      lang={htmlLang}
      dir={htmlDir}
      className={`${fraunces.variable} ${sourceSans.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-paper text-ink">
        <NextIntlClientProvider locale={ui?.lang ?? locale} messages={messages}>
          {/* NAV_UX Fix 1 — AppShell adds the persistent left sidebar for signed-in
              users and shifts this content right on desktop via a CSS margin. It
              renders nothing extra for signed-out users or on /share/[token]. */}
          <AppShell>
            <HideOnNativeHome>
              <SiteHeader />
            </HideOnNativeHome>
            <main className="flex-1">{children}</main>
            <HideOnNativeHome>
              <SiteFooter lang={ui?.lang} />
            </HideOnNativeHome>
            <FeedbackButton label={feedbackLabel} />
          </AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
