import type { Metadata } from "next";
import { LegalArticle } from "@/components/LegalArticle";
import { brand } from "@/lib/brand";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export const metadata: Metadata = {
  title: "Cookie Policy | ReadMyReport",
  description:
    "ReadMyReport cookie policy: how we use essential cookies to keep the app working. No tracking or advertising cookies — your privacy comes first.",
  alternates: { canonical: `${baseUrl()}/legal/cookies` },
  openGraph: {
    title: "Cookie Policy | ReadMyReport",
    description:
      "ReadMyReport cookie policy: how we use essential cookies to keep the app working. No tracking or advertising cookies — your privacy comes first.",
    url: `${baseUrl()}/legal/cookies`,
    images: [{ url: `${baseUrl()}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    title: "Cookie Policy | ReadMyReport",
    description:
      "ReadMyReport cookie policy: how we use essential cookies to keep the app working. No tracking or advertising cookies — your privacy comes first.",
  },
};

export default function CookiesPage() {
  return <LegalArticle slug="cookies" titleKey="cookiesTitle" />;
}
