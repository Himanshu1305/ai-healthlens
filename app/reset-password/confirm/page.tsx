import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";
import { ResetConfirmForm } from "@/components/ResetConfirmForm";

export const metadata: Metadata = {
  title: `Choose a new password | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function ResetConfirmPage() {
  // Only reachable with a valid recovery session (set by the callback route).
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/reset-password");
  }

  const t = await getTranslations("reset");

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
        {t("confirmTitle")}
      </h1>
      <div className="mt-8">
        <ResetConfirmForm />
      </div>
    </div>
  );
}
