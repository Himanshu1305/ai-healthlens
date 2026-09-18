import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { SettingsSections } from "@/components/SettingsSections";
import type { ConsentPurpose } from "@/lib/consent/write";
import { getReminderPreference } from "@/lib/engagement/preferences";
import { hasAiChatConsent } from "@/lib/ai/assistant-consent";
import { getUserEntitlements } from "@/lib/plans/current";
import { getNewsletterPreference } from "@/lib/profile/newsletter";
import { readEducationalEmailPreference } from "@/lib/profile/notifications";
import { InvoicesSection, type InvoiceListItem } from "@/components/InvoicesSection";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const t = await getTranslations("settings");
  const { data: consentRows } = await supabase
    .from("user_consents")
    .select("granted, consent_versions(purpose)")
    .eq("user_id", user.id);

  const consents: Record<ConsentPurpose, boolean> = {
    analysis: false,
    longitudinal_storage: false,
    email: false,
  };
  for (const row of consentRows ?? []) {
    const cv = (row as { consent_versions?: { purpose?: string } | { purpose?: string }[] }).consent_versions;
    const purpose = Array.isArray(cv) ? cv[0]?.purpose : cv?.purpose;
    if (purpose && purpose in consents) {
      consents[purpose as ConsentPurpose] = !!(row as { granted: boolean }).granted;
    }
  }

  const reminderEnabled = await getReminderPreference(supabase, user.id);
  const aiChatEnabled = await hasAiChatConsent(supabase, user.id);
  const entitlements = await getUserEntitlements(supabase, user.id);
  const newsletter = await getNewsletterPreference(supabase, user.id);
  // NIGHT6 Task 10 — default ON (NULL / column not yet provisioned → true).
  const educational = await readEducationalEmailPreference(supabase, user.id);

  const { data: invoiceRows } = await supabase
    .from("invoices")
    .select("invoice_no, created_at, gross_amount, currency, tax_mode")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
      <div className="mt-8">
        <SettingsSections
          consents={consents}
          reminderEnabled={reminderEnabled}
          aiChatEnabled={aiChatEnabled}
          retestEntitled={entitlements.retestReminders}
          newsletter={newsletter}
          educationalEmails={educational.enabled}
        />
      </div>
      <div className="mt-8">
        <InvoicesSection invoices={(invoiceRows ?? []) as InvoiceListItem[]} />
      </div>
    </div>
  );
}
