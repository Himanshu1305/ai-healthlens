import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { UploadForm } from "@/components/UploadForm";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

export const metadata: Metadata = {
  title: `Upload your report | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function UploadPage() {
  const t = await getTranslations("upload");
  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">
        {t("title")}
      </h1>
      <div className="mt-8">
        <UploadForm />
      </div>
      <p className="mt-4 text-xs text-muted" data-testid="upload-privacy-link">
        Your name is removed before analysis and the original is deleted within
        seconds.{" "}
        <Link href="/privacy-first" className="text-brand hover:underline">
          See exactly where your data goes
        </Link>
        .
      </p>
      <p className="mt-2 text-xs text-muted" data-testid="upload-mechanics-link">
        New to lab reports?{" "}
        <Link href="/learn/reading-your-report" className="text-brand hover:underline">
          Learn how to read a blood test report
        </Link>
        .
      </p>
      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
