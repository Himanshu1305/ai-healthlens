import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";
import { decryptName } from "@/lib/profile/name";
import { getUserEntitlements } from "@/lib/plans/current";
import { ProfileSections } from "@/components/ProfileSections";
import type { Member } from "@/components/FamilyManager";

export const metadata: Metadata = {
  title: `Your profile | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fprofile");

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "display_name, country_code, language, plan, subscription_status, subscription_current_period_end",
    )
    .eq("id", user.id)
    .maybeSingle();

  // FIXES5 Phase 2 — Profile no longer fetches or lists reports; the report list
  // + deletion live on the Dashboard, where reports (a "doing" object) belong.

  // Family members the account holder manages (Phase 2 — Profile owns "your
  // data"). Same source as the /family page; the section only renders when the
  // user is entitled to family (paid).
  const { data: memberRows } = await supabase
    .from("family_members")
    .select("id, label, year_of_birth, sex, known_conditions")
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  const members = (memberRows ?? []) as Member[];
  const entitlements = await getUserEntitlements(supabase, user.id);

  const t = await getTranslations("profile");

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>
      <div className="mt-8">
        <ProfileSections
          displayName={decryptName(profile?.display_name)}
          country={profile?.country_code ?? ""}
          language={profile?.language ?? "en"}
          email={user.email ?? ""}
          plan={profile?.plan ?? "free"}
          subscriptionStatus={profile?.subscription_status ?? null}
          renewalDate={profile?.subscription_current_period_end ?? null}
          members={members}
          familyEntitled={entitlements.familyMembers > 0}
          maxFamilyMembers={entitlements.familyMembers}
          currentYear={new Date().getFullYear()}
        />
      </div>
    </div>
  );
}
