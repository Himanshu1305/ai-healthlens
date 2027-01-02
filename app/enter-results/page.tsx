import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { CheckCircle, FileText, ShieldCheck, Upload, UserX, FileX, PenLine } from "lucide-react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { ManualEntryForm, type TestOption } from "@/components/ManualEntryForm";
import type { UploadMember } from "@/components/UploadForm";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { MESSAGE_LOCALES, localeDir } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import en from "@/locales/en.json";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/enter-results";
const DESCRIPTION =
  "No PDF? Type your blood test results online for free and get a plain-language explanation of each value, with questions for your doctor. No sign-up needed.";

export function generateMetadata(): Metadata {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `Enter Blood Test Results Online Free | ${brand.name}`,
    description: DESCRIPTION,
    keywords: [
      "enter blood test results online free",
      "enter blood test results",
      "blood test results online",
      "enter lab results",
      "read blood test results",
    ],
    alternates: { canonical: url },
    openGraph: {
      title: "Enter Your Blood Test Results Online",
      description: DESCRIPTION,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

const TESTS: TestOption[] = PARAMETER_PAGES.map((p) => ({ name: p.canonical, aka: p.alsoKnownAs }));

/** The signed-in user's family members; a lookup problem never breaks the page. */
async function loadFamilyMembers(): Promise<UploadMember[]> {
  try {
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
  } catch {
    return [];
  }
}

export default async function EnterResultsPage() {
  const base = baseUrl();
  const url = `${base}${PATH}`;
  const pref = (await cookies()).get("rmr_lang_pref")?.value;
  const locale = pref && MESSAGE_LOCALES.has(pref) ? pref : "en";
  const t = await getTranslations({ locale, namespace: "manual" });
  const messages = await getMessages({ locale });
  const members = await loadFamilyMembers();
  // Guests (no account) tick a consent box on the form; the server checks it.
  let signedIn = false;
  try {
    signedIn = !!(await (await createClient()).auth.getUser()).data.user;
  } catch {
    signedIn = false;
  }

  // Structured data stays English, matching the page's metadata.
  const m = en.manual;
  const jsonLd = jsonLdString(
    faqPage([
      { q: m.q1, a: m.a1 },
      { q: m.q2, a: m.a2 },
      { q: m.q3, a: m.a3 },
      { q: m.q4, a: m.a4 },
    ]),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Enter results", url },
    ]),
  );

  const assurances = [
    { icon: FileX, text: t("privacyNoFile") },
    { icon: UserX, text: t("privacyNoName") },
    { icon: ShieldCheck, text: t("privacyNoTrain") },
  ];
  const steps = [
    { icon: PenLine, title: t("step1Title"), body: t("step1Body") },
    { icon: FileText, title: t("step2Title"), body: t("step2Body") },
    { icon: CheckCircle, title: t("step3Title"), body: t("step3Body") },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12" lang={locale} dir={localeDir(locale)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="space-y-4">
        <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
          {t("h1")}
        </h1>
        <p className="text-lg leading-relaxed text-muted" data-testid="enter-results-lede">
          {t("lede")}
        </p>
        <Link
          href="/upload"
          data-testid="enter-results-cta-upload"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand underline underline-offset-2"
        >
          <Upload className="size-4 shrink-0" aria-hidden />
          {t("uploadCta")}
        </Link>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {assurances.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-1.5 text-sm text-muted">
              <Icon className="size-4 shrink-0 text-brand" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="py-8">
        <NextIntlClientProvider
          locale={locale}
          messages={{ manual: messages.manual, upload: messages.upload }}
        >
          <ManualEntryForm tests={TESTS} members={members} signedIn={signedIn} />
        </NextIntlClientProvider>
      </div>

      <div className="space-y-12">
        <p className="text-xs leading-relaxed text-muted" data-testid="enter-results-privacy">
          {t("privacyDetail")}{" "}
          <Link href="/privacy-first" className="underline underline-offset-2 hover:text-ink">
            {t("privacyLink")}
          </Link>
        </p>

        <section className="space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-ink">{t("howHeading")}</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map(({ icon: Icon, title, body }) => (
              <li key={title} className="space-y-2 rounded-lg border border-hairline bg-surface p-5">
                <Icon className="size-5 text-brand" aria-hidden />
                <h3 className="text-lg font-semibold text-ink">{title}</h3>
                <p className="text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-ink">{t("faqHeading")}</h2>
          <dl className="space-y-5">
            {([1, 2, 3, 4] as const).map((n) => (
              <div key={n} className="space-y-2 border-b border-hairline pb-5">
                <dt className="font-serif text-lg font-semibold text-ink">{t(`q${n}`)}</dt>
                <dd className="leading-relaxed text-muted">{t(`a${n}`)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <MedicalDisclaimer className="max-w-2xl" />
      </div>
    </div>
  );
}
