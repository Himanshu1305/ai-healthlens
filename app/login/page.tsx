import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { sanitizeNext } from "@/lib/auth/redirect";
import { LoginForm } from "@/components/LoginForm";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

export const metadata: Metadata = {
  title: `Sign in | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; message?: string }>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("login");
  const next = sanitizeNext(sp.next, "/dashboard");
  const hasError = sp.error === "auth_failed";
  const resetSuccess = sp.message === "password_reset_success";
  const emailConfirmed = sp.message === "email_confirmed";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="font-serif text-lg font-semibold tracking-tight text-ink"
      >
        {brand.name}
      </Link>

      <h1 className="mt-8 font-serif text-2xl font-semibold text-ink sm:text-3xl">
        {t("signInTo", { brand: brand.name })}
      </h1>

      {resetSuccess && (
        <p
          data-testid="reset-success"
          className="mt-4 flex items-center gap-2 rounded-md border border-status-good/30 bg-status-good/5 p-3 text-sm text-status-good"
        >
          <Check className="size-4 shrink-0" aria-hidden />
          {t("resetSuccess")}
        </p>
      )}

      {emailConfirmed && (
        <p
          data-testid="email-confirmed"
          className="mt-4 flex items-center gap-2 rounded-md border border-status-good/30 bg-status-good/5 p-3 text-sm text-status-good"
        >
          <Check className="size-4 shrink-0" aria-hidden />
          {t("emailConfirmed")}
        </p>
      )}

      <div className="mt-8">
        <LoginForm next={next} error={hasError} />
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <Link href="/reset-password" className="text-brand hover:underline">
          {t("forgotPassword")}
        </Link>
      </div>

      <p className="mt-6 text-sm text-muted">
        {t("noAccount")}{" "}
        <Link href={next === "/dashboard" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`} className="font-medium text-brand hover:underline">
          {t("signUpLink")}
        </Link>
      </p>

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
