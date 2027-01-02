import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { SignupForm } from "@/components/SignupForm";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { countryFromRequest } from "@/lib/region";
import { redirect } from "next/navigation";
import { sanitizeNext } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `Sign up | ${brand.name}`,
  description:
    "Create a free account to understand your lab results, track them over time, and prepare better questions for your doctor.",
  robots: { index: false, follow: false },
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const next = sanitizeNext(sp.next, "/dashboard");
  // Already signed in (e.g. a returning user clicking "check my report free")
  // → skip sign-up and go straight to where they were headed.
  let signedIn = false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    signedIn = !!data?.user;
  } catch {
    /* no session / auth unavailable → show the form */
  }
  if (signedIn) redirect(next);
  const t = await getTranslations("signup");
  const tl = await getTranslations("login");
  // Prefill the country from the Cloudflare edge header — a DEFAULT, overridable.
  const hdrs = await headers();
  const detected = countryFromRequest(
    new Request("https://x", { headers: { "cf-ipcountry": hdrs.get("cf-ipcountry") ?? "" } }),
  );

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="font-serif text-lg font-semibold tracking-tight text-ink"
      >
        {brand.name}
      </Link>

      <h1 className="mt-8 font-serif text-2xl font-semibold text-ink sm:text-3xl">
        {t("title", { brand: brand.name })}
      </h1>

      <div className="mt-8">
        <SignupForm defaultCountry={detected ?? ""} next={next} />
      </div>

      <p className="mt-6 text-sm text-muted">
        {t("haveAccount")}{" "}
        <Link href={next === "/dashboard" ? "/login" : `/login?next=${encodeURIComponent(next)}`} className="font-medium text-brand hover:underline">
          {tl("passwordSignIn")}
        </Link>
      </p>

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
