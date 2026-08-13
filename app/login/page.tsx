import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { sanitizeNext } from "@/lib/auth/redirect";
import { LoginForm } from "@/components/LoginForm";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("login");
  const next = sanitizeNext(sp.next, "/dashboard");
  const hasError = sp.error === "auth_failed";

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

      <div className="mt-8">
        <LoginForm next={next} error={hasError} />
      </div>

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
