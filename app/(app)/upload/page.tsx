import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { UploadForm, type UploadMember } from "@/components/UploadForm";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { canUploadReport } from "@/lib/entitlements";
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
    .neq("status", "failed");

  return !canUploadReport(profile?.plan ?? "free", count ?? 0);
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
  const t = await getTranslations("upload");
  const g = await getTranslations("gating");
  const m = await getTranslations("manual");
  const d = await getTranslations("documents");
  // New copy only once migration 0035 is applied, so the page never over-promises.
  const documents = await documentsAvailable(createServiceClient());
  const gated = await atReportLimit();
  const members = gated ? [] : await loadFamilyMembers();

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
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
            <UploadForm members={members} documents={documents} />
          </div>
          <p className="mt-4 text-sm" data-testid="upload-manual-link">
            <Link href="/enter-results" className="font-medium text-brand underline underline-offset-2">
              {m("noPdfLink")}
            </Link>
          </p>
          <p className="mt-4 text-xs text-muted" data-testid="upload-privacy-link">
            For a {documents ? "lab report PDF" : "PDF"}, your name never reaches the AI. The original is deleted
            within seconds of being read. For a photo of a printed report, the
            full image — including any name printed on it — is read by our AI
            to transcribe the numbers; we do not store the image after it is
            read.{" "}
            <Link href="/privacy-first" className="text-brand hover:underline">
              See exactly where your data goes
            </Link>
            .
          </p>
          {documents && (
            <p className="mt-2 text-xs text-muted" data-testid="upload-documents-privacy">
              {d("uploadPrivacy")}
            </p>
          )}
          <p className="mt-2 text-xs text-muted" data-testid="upload-mechanics-link">
            New to lab reports?{" "}
            <Link
              href="/learn/reading-your-report"
              className="text-brand hover:underline"
            >
              Learn how to read a blood test report
            </Link>
            .
          </p>
        </>
      )}

      <div className="mt-10">
        <MedicalDisclaimer variant="inline" />
      </div>
    </div>
  );
}
