import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";
import { decryptName } from "@/lib/profile/name";
import { getNewsletterPreference } from "@/lib/profile/newsletter";
import { ProfileSections, type ProfileReport } from "@/components/ProfileSections";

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

  const newsletter = await getNewsletterPreference(supabase, user.id);

  const { data: reportRows } = await supabase
    .from("reports")
    .select("id, report_date, created_at, lab_name, status, member_id, family_members(label)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const reports: ProfileReport[] = (reportRows ?? []).map((r) => {
    const row = r as {
      id: string;
      report_date: string | null;
      created_at: string;
      lab_name: string | null;
      status: string;
      member_id: string | null;
      family_members?: { label?: string | null } | null;
    };
    return {
      id: row.id,
      dateLabel: row.report_date ?? row.created_at,
      labName: row.lab_name,
      status: row.status,
      // When the report is for a family member, its label drives the deletion
      // attestation (Phase 6.2). The label is a family_members field, not PII.
      memberLabel: row.member_id ? row.family_members?.label ?? "this person" : null,
    };
  });

  const t = await getTranslations("profile");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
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
          newsletter={newsletter}
          reports={reports}
        />
      </div>
    </div>
  );
}
