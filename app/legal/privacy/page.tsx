import type { Metadata } from "next";
import { LegalArticle } from "@/components/LegalArticle";
import { brand } from "@/lib/brand";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export const metadata: Metadata = {
  title: "Privacy Policy | ReadMyReport",
  description:
    "ReadMyReport privacy policy: we collect only what we need, delete your original lab report within seconds of being read, and never sell your data or use it to train AI models.",
  alternates: { canonical: `${baseUrl()}/legal/privacy` },
  openGraph: {
    title: "Privacy Policy | ReadMyReport",
    description:
      "ReadMyReport privacy policy: we collect only what we need, delete your original lab report within seconds of being read, and never sell your data or use it to train AI models.",
    url: `${baseUrl()}/legal/privacy`,
    images: [{ url: `${baseUrl()}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    title: "Privacy Policy | ReadMyReport",
    description:
      "ReadMyReport privacy policy: we collect only what we need, delete your original lab report within seconds of being read, and never sell your data or use it to train AI models.",
  },
};

export default function PrivacyPage() {
  return <LegalArticle slug="privacy" titleKey="privacyTitle" />;
}
