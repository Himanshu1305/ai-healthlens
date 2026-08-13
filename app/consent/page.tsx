import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";
import { sanitizeNext } from "@/lib/auth/redirect";
import { ConsentForm } from "@/components/ConsentForm";

export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fconsent");
  }

  const next = sanitizeNext(sp.next, "/dashboard");
  const t = await getTranslations("consent");

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
        {t("title")}
      </h1>
      <p className="mt-2 text-muted">{t("subtitle", { brand: brand.name })}</p>

      <div className="mt-8">
        <ConsentForm next={next} />
      </div>
    </div>
  );
}
