import type { Metadata } from "next";
import { LegalArticle } from "@/components/LegalArticle";
import { brand } from "@/lib/brand";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export const metadata: Metadata = {
  title: "Refund Policy | ReadMyReport",
  description:
    "ReadMyReport refund policy: understand our cancellation and refund process for paid plans. We want you to feel confident using our service.",
  alternates: { canonical: `${baseUrl()}/legal/refunds` },
  openGraph: {
    title: "Refund Policy | ReadMyReport",
    description:
      "ReadMyReport refund policy: understand our cancellation and refund process for paid plans. We want you to feel confident using our service.",
    url: `${baseUrl()}/legal/refunds`,
    images: [{ url: `${baseUrl()}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    title: "Refund Policy | ReadMyReport",
    description:
      "ReadMyReport refund policy: understand our cancellation and refund process for paid plans. We want you to feel confident using our service.",
  },
};

export default function RefundsPage() {
  return <LegalArticle slug="refunds" titleKey="refundsTitle" />;
}
