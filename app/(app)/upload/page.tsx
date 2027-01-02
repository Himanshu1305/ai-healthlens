import { reportCountSince } from "@/lib/entitlements";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { UploadForm, type UploadMember } from "@/components/UploadForm";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { canUploadReportNow } from "@/lib/entitlements";
import { LocalizedSection } from "@/components/LocalizedSection";
import { LangCookieSync } from "@/components/LangCookieSync";
import { savedLocale } from "@/lib/i18n/saved-lang";
import { langFontStyle } from "@/content/i18n/fonts";
import { localeDir } from "@/lib/i18n";
import { htmlLangFor } from "@/lib/i18n/home-lang";
import { documentsAvailable } from "@/lib/documents/store";

export const metadata: Metadata = {
  title: `Upload your report | ${brand.name}`,
  robots: { index: false, follow: false },
};

/**
 * Decide the gated state on the SERVER before the file picker is shown — a user
 * at the limit should see the upgrade prompt up front, not after selecting and
 * uploading a file. Only authenticated users are gated here (guests are metered
 * at POST time and get to try the flow).
 */
async function atReportLimit(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const service = createServiceClient();
  const { data: profile } = await service
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .single();
  const { count } = await service
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .neq("status", "failed")
    .gte("created_at", reportCountSince(profile?.plan ?? "free") ?? "1970-01-01T00:00:00Z");

  return !canUploadReportNow(profile?.plan ?? "free", count ?? 0);
}

/** The account holder's family members, for the "whose report is this?" selector. */
async function loadFamilyMembers(): Promise<UploadMember[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("family_members")
    .select("id, label, is_minor")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });
  return (data ?? []).map((m) => ({
    id: m.id as string,
    label: (m.label as string) ?? "",
    isMinor: !!m.is_minor,
  }));
}

export default async function UploadPage() {
  // The language picked on the homepage (cookie), else English.
  const locale = await savedLocale();
  const t = await getTranslations({ locale, namespace: "upload" });
  const g = await getTranslations({ locale, namespace: "gating" });
  const m = await getTranslations({ locale, namespace: "manual" });
  const d = await getTranslations({ locale, namespace: "documents" });
  // New copy only once migration 0035 is applied, so the page never over-promises.
  const documents = await documentsAvailable(createServiceClient());
  const gated = await atReportLimit();
  const members = gated ? [] : await loadFamilyMembers();
  // Guests (no account) tick a consent box on the form; the server checks it.
  const signedIn = !!(await (await createClient()).auth.getUser()).data.user;

  return (
    <div
      className="mx-auto max-w-lg px-4 py-12 sm:px-6"
      lang={htmlLangFor(locale)}
      dir={localeDir(locale)}
      style={langFontStyle(locale) as React.CSSProperties}
    >
      <LangCookieSync />
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">
        {t("title")}
      </h1>
      {documents && (
        <p className="mt-2 text-muted" data-testid="upload-accepts">
          {d("uploadAccepts")}
        </p>
      )}

      {gated ? (
        <div className="mt-8" data-testid="upload-gated">
          <UpgradePrompt
            heading={g("uploadHeading")}
            body={g("uploadBody")}
            benefits={[g("benefitReports"), g("benefitTrends"), g("benefitPdf")]}
            ctaLabel={g("cta")}
            safetyNote={g("safety")}
          />
        </div>
      ) : (
        <>
          <div className="mt-8">
            <LocalizedSection locale={locale} namespaces={["upload", "documents"]}>
              <UploadForm members={members} documents={documents} signedIn={signedIn} />
            </LocalizedSection>
          </div>
          <p className="mt-4 text-sm" data-testid="upload-manual-link">
            <Link href="/enter-results" className="font-medium text-brand underline underline-offset-2">
              {m("noPdfLink")}
            </Link>
          </p>
          <p className="mt-4 text-xs text-muted" data-testid="upload-privacy-link">
            {t("privacyNote")}{" "}
            <Link href="/privacy-first" className="text-brand hover:underline">
              {t("privacyLink")}
            </Link>
            .
          </p>
          {documents && (
            <p className="mt-2 text-xs text-muted" data-testid="upload-documents-privacy">
              {d("uploadPrivacy")}
            </p>
          )}
          <p className="mt-2 text-xs text-muted" data-testid="upload-mechanics-link">
            {t("mechanicsQ")}{" "}
            <Link
              href="/learn/reading-your-report"
              className="text-brand hover:underline"
            >
              {t("mechanicsLink")}
            </Link>
            .
          </p>
        </>
      )}

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" locale={locale} />
      </div>
    </div>
  );
}
