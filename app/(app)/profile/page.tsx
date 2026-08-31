import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";
import { decryptName } from "@/lib/profile/name";
import { getUserEntitlements } from "@/lib/plans/current";
import { formatDmy, reportDateLine } from "@/lib/dashboard/report-card";
import { ProfileSections, type ProfileReport } from "@/components/ProfileSections";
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

  const { data: reportRows } = await supabase
    .from("reports")
    .select("id, report_date, created_at, lab_name, status, patient_name, member_id, family_members(label)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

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

  const reports: ProfileReport[] = (reportRows ?? []).map((r) => {
    const row = r as {
      id: string;
      report_date: string | null;
      created_at: string;
      lab_name: string | null;
      status: string;
      patient_name: string | null;
      member_id: string | null;
      family_members?: { label?: string | null } | null;
    };
    // Always a LABELLED date, never bare (Phase 3.1) — the same shared helper
    // the dashboard cards use, so the two lists read identically.
    const dateLine = reportDateLine({
      label: formatDmy(row.report_date ?? row.created_at),
      isUpload: !row.report_date,
    });
    return {
      id: row.id,
      dateLine,
      labName: row.lab_name,
      status: row.status,
      // Whose report (Phase 3.3) — shown where a name exists, nothing where null.
      patientName: decryptName(row.patient_name) || null,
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
          reports={reports}
          members={members}
          familyEntitled={entitlements.familyMembers > 0}
          maxFamilyMembers={entitlements.familyMembers}
          currentYear={new Date().getFullYear()}
        />
      </div>
    </div>
  );
}
