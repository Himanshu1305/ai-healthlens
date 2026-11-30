import type { Metadata } from "next";
import { LegalArticle } from "@/components/LegalArticle";
import { brand } from "@/lib/brand";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export const metadata: Metadata = {
  title: "Terms of Service | ReadMyReport",
  description:
    "ReadMyReport terms of service: the rules for using our AI-powered lab report explainer. By uploading a report you agree to these terms.",
  alternates: { canonical: `${baseUrl()}/legal/terms` },
  openGraph: {
    title: "Terms of Service | ReadMyReport",
    description:
      "ReadMyReport terms of service: the rules for using our AI-powered lab report explainer. By uploading a report you agree to these terms.",
    url: `${baseUrl()}/legal/terms`,
    images: [{ url: `${baseUrl()}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    title: "Terms of Service | ReadMyReport",
    description:
      "ReadMyReport terms of service: the rules for using our AI-powered lab report explainer. By uploading a report you agree to these terms.",
  },
};

export default function TermsPage() {
  return <LegalArticle slug="terms" titleKey="termsTitle" />;
}
