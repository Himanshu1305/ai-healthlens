import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FeedbackButton } from "@/components/FeedbackButton";
import { AppShell } from "@/components/AppShell";
import { HideOnLangPaths } from "@/components/LangChrome";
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


/**
 * Site-wide metadata. Jan 2027: no request headers are read here (that made
 * every page dynamic). Non-standard-port requests (:2096 / :2083) are 301'd to
 * the clean address by middleware.ts before any page renders.
 */
export async function generateMetadata(): Promise<Metadata> {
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


  return baseMetadata;
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Jan 2027 — NO request headers or cookies are read here. Reading them in the root
  // layout made EVERY page dynamic, so the Worker rebuilt each page on every
  // visit and hit Cloudflare's "Worker exceeded resource limits" (503). Pages are
  // now pre-built and served from the static cache. Native-language sections
  // (/hi, /ta, … and /<lang>/…) bring their own header, footer and messages via
  // app/<lang>/layout.tsx; see components/LangChrome.tsx.
  const locale = await getLocale();
  const messages = await getMessages();
  const feedbackLabel = (await getTranslations({ locale, namespace: "feedback" }))("button");

  return (
    <html
      lang={locale}
      className={`${fraunces.variable} ${sourceSans.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-paper text-ink">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {/* NAV_UX Fix 1 — AppShell adds the persistent left sidebar for signed-in
              users and shifts this content right on desktop via a CSS margin. It
              renders nothing extra for signed-out users or on /share/[token]. */}
          <AppShell>
            <HideOnLangPaths>
              <SiteHeader />
            </HideOnLangPaths>
            <main className="flex-1">{children}</main>
            <HideOnLangPaths>
              <SiteFooter />
            </HideOnLangPaths>
            <FeedbackButton label={feedbackLabel} />
          </AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
