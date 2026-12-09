import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import {
  Trash2,
  EyeOff,
  ShieldCheck,
  Lock,
  Server,
  UserX,
  HelpCircle,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { brand } from "@/lib/brand";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Security & Privacy | ReadMyReport",
    description:
      "Learn how ReadMyReport protects your health data. Your original lab report is deleted within seconds of being read — never stored, never sold, never used to train AI models.",
    alternates: { canonical: `${baseUrl()}/security` },
    openGraph: {
      title: "Security & Privacy | ReadMyReport",
      description:
        "Learn how ReadMyReport protects your health data. Your original lab report is deleted within seconds of being read — never stored, never sold, never used to train AI models.",
      url: `${baseUrl()}/security`,
      images: [{ url: `${baseUrl()}/og-image.png`, width: 1200, height: 630 }],
    },
    twitter: {
      title: "Security & Privacy | ReadMyReport",
      description:
        "Learn how ReadMyReport protects your health data. Your original lab report is deleted within seconds of being read — never stored, never sold, never used to train AI models.",
    },
  };
}

export default async function SecurityPage() {
  const t = await getTranslations("security");

  const sections = [
    { icon: Trash2, title: t("s1Title"), body: t("s1Body") },
    { icon: EyeOff, title: t("s2Title"), body: t("s2Body") },
    { icon: UserX, title: t("s3Title"), body: t("s3Body") },
    { icon: Lock, title: t("s4Title"), body: t("s4Body") },
    { icon: Server, title: t("s5Title"), body: t("s5Body") },
    { icon: ShieldCheck, title: t("s6Title"), body: t("s6Body") },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <BreadcrumbJsonLd trail={[["Security", "/security"]]} />
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-3 text-lg text-muted">{t("subtitle")}</p>

      <div className="mt-10 space-y-6">
        {sections.map(({ icon: Icon, title, body }) => (
          <section key={title} className="flex gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-ink">{title}</h2>
              <p className="mt-1 text-muted">{body}</p>
            </div>
          </section>
        ))}

        {/* The honest "can you see my data?" answer */}
        <section className="flex gap-4 rounded-lg border border-hairline bg-surface p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
            <HelpCircle className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-ink">{t("s7Title")}</h2>
            <p className="mt-1 text-muted">{t("s7Body")}</p>
          </div>
        </section>

        {/* NIGHT23 Task 33 — explicit DPDP + GDPR posture. */}
        <section className="rounded-lg border border-hairline bg-surface p-4" data-testid="security-compliance">
          <h2 className="text-lg font-semibold text-ink">Data protection compliance</h2>
          <p className="mt-1 text-muted">
            ReadMyReport is built to comply with India&apos;s Digital Personal Data
            Protection Act, 2023 (DPDP). Your uploaded file is deleted right after
            analysis and is never stored. We process your report only to produce your
            explanation, we do not sell your data, and we do not use your report to
            train AI models. You can ask us to delete your data at any time.
          </p>
          <p className="mt-2 text-muted">
            For users in the EU/EEA and UK, we align with the General Data Protection
            Regulation (GDPR): a lawful basis for processing, data-minimisation, and
            your rights of access, correction, deletion and portability. Requests go
            to <a className="text-brand hover:underline" href="mailto:hello@readmyreport.com">hello@readmyreport.com</a>.
          </p>
        </section>
      </div>

      <MedicalDisclaimer className="mt-10" />
    </div>
  );
}
