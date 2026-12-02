import type { Metadata } from "next";
import { LegalArticle } from "@/components/LegalArticle";
import { brand } from "@/lib/brand";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export const metadata: Metadata = {
  title: "Medical Disclaimer | ReadMyReport",
  description:
    "ReadMyReport is an educational tool, not a substitute for medical advice. Read our disclaimer to understand how to use AI-generated lab report explanations responsibly.",
  alternates: { canonical: `${baseUrl()}/legal/disclaimer` },
  openGraph: {
    title: "Medical Disclaimer | ReadMyReport",
    description:
      "ReadMyReport is an educational tool, not a substitute for medical advice. Read our disclaimer to understand how to use AI-generated lab report explanations responsibly.",
    url: `${baseUrl()}/legal/disclaimer`,
    images: [{ url: `${baseUrl()}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    title: "Medical Disclaimer | ReadMyReport",
    description:
      "ReadMyReport is an educational tool, not a substitute for medical advice. Read our disclaimer to understand how to use AI-generated lab report explanations responsibly.",
  },
};

export default function DisclaimerPage() {
  return <LegalArticle slug="disclaimer" titleKey="disclaimerTitle" />;
}
