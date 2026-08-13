import type { Metadata } from "next";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { ResetForm } from "@/components/ResetForm";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

export const metadata: Metadata = {
  title: `Reset password | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("reset");
  const hasError = !!sp.error;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="font-serif text-lg font-semibold tracking-tight text-ink"
      >
        {brand.name}
      </Link>

      <h1 className="mt-8 font-serif text-2xl font-semibold text-ink sm:text-3xl">
        {t("title")}
      </h1>

      {hasError && (
        <p
          data-testid="reset-error"
          className="mt-4 flex items-center gap-2 rounded-md border border-status-warn/30 bg-status-warn/5 p-3 text-sm text-status-warn"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {t("expiredTitle")}
        </p>
      )}

      <div className="mt-8">
        <ResetForm />
      </div>

      <p className="mt-6 text-sm text-muted">
        <Link href="/login" className="font-medium text-brand hover:underline">
          {t("backToLogin")}
        </Link>
      </p>

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
