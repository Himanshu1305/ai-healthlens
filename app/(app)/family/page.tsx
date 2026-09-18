import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { FamilyManager, type Member } from "@/components/FamilyManager";
import { getUserEntitlements } from "@/lib/plans/current";

export default async function FamilyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Ffamily");

  const t = await getTranslations("family");
  const { data } = await supabase
    .from("family_members")
    .select("id, label, year_of_birth, sex, known_conditions")
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  const members = (data ?? []) as Member[];
  const currentYear = new Date().getFullYear();
  const entitlements = await getUserEntitlements(supabase, user.id);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
      <div className="mt-8">
        <FamilyManager
          members={members}
          currentYear={currentYear}
          entitled={entitlements.familyMembers > 0}
          maxMembers={entitlements.familyMembers}
        />
      </div>
    </div>
  );
}
